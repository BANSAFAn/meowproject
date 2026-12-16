/**
 * MeowLab Cloudflare Worker
 * ---------------------------------------------------------------------------
 * Serves the static Astro build (./dist) and adds a tiny API that lets people
 * leave a review with a 1-click Discord login (no GitHub/GitLab/Codeberg needed).
 *
 * Flow (no long-lived sessions are stored anywhere):
 *   1. POST /api/review/start   — the site sends {slug, score, text, back}.
 *      The draft is stored in a short-lived (10 min) HttpOnly cookie signed with
 *      HMAC-SHA256 (SESSION_SECRET), and the browser is sent to Discord OAuth.
 *   2. GET /api/auth/discord/callback — Discord returns ?code&state.
 *      The Worker verifies the signed cookie + one-time nonce (CSRF protection),
 *      asks Discord who the user is, checks the account age and posts/updates
 *      a single comment in the project's GitHub issue via GITHUB_BOT_TOKEN.
 *      The draft cookie is deleted immediately.
 *
 * Required secrets (Cloudflare → Workers → meowproject → Settings → Variables):
 *   DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, GITHUB_BOT_TOKEN, SESSION_SECRET
 * Optional vars: GITHUB_REPOSITORY (default BANSAFAn/meowproject)
 *
 * Secrets are NEVER stored in this repository.
 */

import { DurableObject } from 'cloudflare:workers';

const DRAFT_COOKIE = 'ml_review_draft';
const DRAFT_TTL_SEC = 600;
const MAX_TEXT = 1000;
const MIN_TEXT = 3;
const MIN_ACCOUNT_AGE_DAYS = 14;
const DISCORD_EPOCH = 1420070400000n;
const MARKER_PREFIX = 'meowlab-discord:';

const enc = new TextEncoder();
const dec = new TextDecoder();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function b64urlEncode(input) {
  const bytes = typeof input === 'string' ? enc.encode(input) : new Uint8Array(input);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecodeToString(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return dec.decode(bytes);
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function sign(secret, data) {
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return b64urlEncode(sig);
}

async function verify(secret, data, signature) {
  const expected = await sign(secret, data);
  if (expected.length !== signature.length) return false;
  // constant-time compare
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

function randomToken(bytes = 24) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return b64urlEncode(arr);
}

function getCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function safeBackPath(back) {
  if (typeof back !== 'string') return '/';
  if (!back.startsWith('/') || back.startsWith('//') || back.includes('\\')) return '/';
  return back.slice(0, 300);
}

function withResult(backPath, result, code) {
  const url = new URL(backPath, 'https://x.invalid');
  url.searchParams.set('mlreview', result);
  if (code) url.searchParams.set('mlcode', code);
  return url.pathname + url.search + '#reviews';
}

function redirect(location, clearCookie = false) {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
  if (clearCookie) {
    headers.append('Set-Cookie', `${DRAFT_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  }
  return new Response(null, { status: 302, headers });
}

function sanitizeText(str, max) {
  return String(str || '')
    .replace(/\r\n?/g, '\n')
    // strip control chars except newline/tab
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    // never allow fake markers / bot tags / HTML comments inside the review text
    .replace(/<!--|-->/g, '')
    .replace(/\[MeowProject Bot\]/gi, '')
    .replace(/meowlab-discord:/gi, '')
    .replace(/@(?=[A-Za-z0-9-])/g, '@\u200B') // don't ping GitHub users
    .trim()
    .slice(0, max);
}

function sanitizeName(str) {
  return String(str || '')
    .replace(/[<>`*_~|\[\]()#\\]/g, '')
    .replace(/--/g, '-')
    .trim()
    .slice(0, 40) || 'discord-user';
}

function reviewAuthor(env) {
  // GitHub login that owns GITHUB_BOT_TOKEN (defaults to the repository owner)
  return String(env.DISCORD_REVIEW_AUTHOR || (env.GITHUB_REPOSITORY || 'BANSAFAn/meowproject').split('/')[0]).toLowerCase();
}

function trimSecret(v) {
  return String(v || '').trim();
}

function hasConfig(env) {
  return Boolean(
    trimSecret(env.DISCORD_CLIENT_ID) &&
    trimSecret(env.DISCORD_CLIENT_SECRET) &&
    trimSecret(env.GITHUB_BOT_TOKEN) &&
    trimSecret(env.SESSION_SECRET)
  );
}

async function loadReviewsIndex(env, origin) {
  try {
    const res = await env.ASSETS.fetch(new Request(`${origin}/data/reviews.json`));
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function githubApi(env, path, init = {}) {
  const repo = trimSecret(env.GITHUB_REPOSITORY) || 'BANSAFAn/meowproject';
  const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${trimSecret(env.GITHUB_BOT_TOKEN)}`,
      'User-Agent': 'MeowLab-Review-Worker',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty */ }
  return { ok: res.ok, status: res.status, data };
}

// ---------------------------------------------------------------------------
// 1. Start: store a signed draft and redirect to Discord
// ---------------------------------------------------------------------------
async function handleStart(request, env, url) {
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  if (!hasConfig(env)) return json({ ok: false, error: 'not_configured' }, 503);

  // Same-origin only (prevents other sites from abusing the endpoint)
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) return json({ ok: false, error: 'origin' }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'bad_json' }, 400);
  }

  const slug = String(body.slug || '').toLowerCase();
  const score = Number(body.score);
  const text = sanitizeText(body.text, MAX_TEXT);
  const back = safeBackPath(body.back);

  if (!/^[a-z0-9][a-z0-9_-]{0,80}$/.test(slug)) return json({ ok: false, error: 'bad_slug' }, 400);
  if (!Number.isInteger(score) || score < 0 || score > 100) return json({ ok: false, error: 'bad_score' }, 400);
  if (text.length < MIN_TEXT) return json({ ok: false, error: 'text_short' }, 400);

  const index = await loadReviewsIndex(env, url.origin);
  const proj = index?.projects?.[slug];
  if (!proj || !proj.issueNumber) return json({ ok: false, error: 'no_issue' }, 404);

  const nonce = randomToken(18);
  const payload = b64urlEncode(JSON.stringify({
    s: slug,
    r: score,
    t: text,
    b: back,
    n: nonce,
    e: Date.now() + DRAFT_TTL_SEC * 1000,
  }));
  const cookieValue = `${payload}.${await sign(trimSecret(env.SESSION_SECRET), payload)}`;

  const authUrl = new URL('https://discord.com/oauth2/authorize');
  authUrl.searchParams.set('client_id', trimSecret(env.DISCORD_CLIENT_ID));
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'identify');
  authUrl.searchParams.set('redirect_uri', `${url.origin}/api/auth/discord/callback`);
  authUrl.searchParams.set('state', nonce);
  authUrl.searchParams.set('prompt', 'none');

  return json({ ok: true, url: authUrl.toString() }, 200, {
    'Set-Cookie': `${DRAFT_COOKIE}=${cookieValue}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=${DRAFT_TTL_SEC}`,
  });
}

// ---------------------------------------------------------------------------
// 2. Callback: verify, identify the Discord user, publish the review
// ---------------------------------------------------------------------------
async function handleCallback(request, env, url) {
  if (!hasConfig(env)) return redirect(withResult('/', 'error', 'not_configured'), true);

  const raw = getCookie(request, DRAFT_COOKIE);
  if (!raw || !raw.includes('.')) return redirect(withResult('/', 'error', 'expired'), true);

  const [payload, signature] = raw.split('.');
  if (!(await verify(trimSecret(env.SESSION_SECRET), payload, signature))) {
    return redirect(withResult('/', 'error', 'bad_signature'), true);
  }

  let draft;
  try {
    draft = JSON.parse(b64urlDecodeToString(payload));
  } catch {
    return redirect(withResult('/', 'error', 'expired'), true);
  }
  const back = safeBackPath(draft.b);

  if (!draft.e || Date.now() > draft.e) return redirect(withResult(back, 'error', 'expired'), true);

  const state = url.searchParams.get('state') || '';
  if (!state || state !== draft.n) return redirect(withResult(back, 'error', 'bad_state'), true);

  if (url.searchParams.get('error')) return redirect(withResult(back, 'error', 'cancelled'), true);
  const code = url.searchParams.get('code');
  if (!code) return redirect(withResult(back, 'error', 'cancelled'), true);

  // Exchange the code for an access token
  const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: trimSecret(env.DISCORD_CLIENT_ID),
      client_secret: trimSecret(env.DISCORD_CLIENT_SECRET),
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${url.origin}/api/auth/discord/callback`,
    }),
  });
  if (!tokenRes.ok) return redirect(withResult(back, 'error', `discord_token_${tokenRes.status}`), true);
  const token = await tokenRes.json();

  const userRes = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${token.access_token}` },
  });
  if (!userRes.ok) return redirect(withResult(back, 'error', `discord_user_${userRes.status}`), true);
  const user = await userRes.json();

  // Revoke the token right away — we only needed it once.
  try {
    await fetch('https://discord.com/api/oauth2/token/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: trimSecret(env.DISCORD_CLIENT_ID),
        client_secret: trimSecret(env.DISCORD_CLIENT_SECRET),
        token: token.access_token,
      }),
    });
  } catch { /* not critical */ }

  if (!user?.id || !/^\d{15,22}$/.test(String(user.id))) return redirect(withResult(back, 'error', 'discord_user'), true);
  if (user.bot) return redirect(withResult(back, 'error', 'bot'), true);

  // Anti-spam: the account must be older than N days (creation date is encoded in the Discord ID)
  const createdAt = Number((BigInt(user.id) >> 22n) + DISCORD_EPOCH);
  if (Date.now() - createdAt < MIN_ACCOUNT_AGE_DAYS * 86400000) {
    return redirect(withResult(back, 'error', 'account_young'), true);
  }

  const index = await loadReviewsIndex(env, url.origin);
  const issueNumber = index?.projects?.[draft.s]?.issueNumber;
  if (!issueNumber) return redirect(withResult(back, 'error', 'no_issue'), true);

  const name = sanitizeName(user.global_name || user.username);
  const meta = {
    id: String(user.id),
    name,
    avatar: typeof user.avatar === 'string' && /^(a_)?[0-9a-f]{32}$/.test(user.avatar) ? user.avatar : '',
  };
  const marker = `<!-- ${MARKER_PREFIX}${b64urlEncode(JSON.stringify(meta))} -->`;
  const text = sanitizeText(draft.t, MAX_TEXT);
  const score = Math.max(0, Math.min(100, Math.round(Number(draft.r) || 0)));
  const commentBody = `${marker}\n[rating](${score})\n\n${text}\n\n— via MeowLab · Discord: ${name}`;

  // One Discord account = one review per project: update the existing comment if present
  let existingId = null;
  for (let page = 1; page <= 5 && !existingId; page++) {
    const list = await githubApi(env, `/issues/${issueNumber}/comments?per_page=100&page=${page}`);
    if (!list.ok || !Array.isArray(list.data)) break;
    for (const c of list.data) {
      // Only trust markers inside comments written by the review bot account itself
      if (String(c.user?.login || '').toLowerCase() !== reviewAuthor(env)) continue;
      const m = String(c.body || '').match(/<!--\s*meowlab-discord:([A-Za-z0-9_-]+)\s*-->/);
      if (!m) continue;
      try {
        const parsed = JSON.parse(b64urlDecodeToString(m[1]));
        if (parsed?.id === meta.id) { existingId = c.id; break; }
      } catch { /* ignore */ }
    }
    if (list.data.length < 100) break;
  }

  const result = existingId
    ? await githubApi(env, `/issues/comments/${existingId}`, { method: 'PATCH', body: JSON.stringify({ body: commentBody }) })
    : await githubApi(env, `/issues/${issueNumber}/comments`, { method: 'POST', body: JSON.stringify({ body: commentBody }) });

  if (!result.ok) return redirect(withResult(back, 'error', `github_${result.status}`), true);
  return redirect(withResult(back, existingId ? 'updated' : 'ok'), true);
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function handleBadgeSvg(env, url, slug) {
  const cleanSlug = String(slug || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (!cleanSlug) return new Response('Not Found', { status: 404 });

  const idx = await loadReviewsIndex(env, url.origin);
  const rev = idx?.projects?.[cleanSlug];
  const hasRating = rev && typeof rev.averageRating === 'number' && rev.totalRatings > 0;

  const leftText = 'MeowLab';
  const rightText = hasRating ? `★ ${rev.averageRating}/100` : 'Listed';
  const leftW = 86;
  const rightW = hasRating ? 78 : 54;
  const totalW = leftW + rightW;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="24" role="img" aria-label="${escapeXml(leftText)}: ${escapeXml(rightText)}">
  <title>${escapeXml(leftText)} — ${escapeXml(rightText)}</title>
  <rect x="0.75" y="0.75" width="${totalW - 1.5}" height="22.5" rx="4" fill="#171714" stroke="#f59e0b" stroke-width="1.5"/>
  <path d="M1.5 4.5A3 3 0 0 1 4.5 1.5H${leftW}V22.5H4.5A3 3 0 0 1 1.5 19.5Z" fill="#1d1d19"/>
  <rect x="${leftW}" y="1.5" width="${rightW - 1.5}" height="21" rx="2.5" fill="${hasRating ? '#f59e0b' : '#22c55e'}"/>
  <rect x="${leftW}" y="1.5" width="4" height="21" fill="${hasRating ? '#f59e0b' : '#22c55e'}"/>
  <g fill="#f3efe4" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" font-weight="800">
    <circle cx="12" cy="12" r="3.2" fill="#f59e0b"/>
    <text x="21" y="15.5">${escapeXml(leftText)}</text>
  </g>
  <g fill="#11110f" font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace" font-size="11" font-weight="900" text-anchor="middle">
    <text x="${leftW + rightW / 2}" y="15.5">${escapeXml(rightText)}</text>
  </g>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
    },
  });
}

// ---------------------------------------------------------------------------
// Project Views & Live Viewers (SQLite Durable Object — Free Plan compatible)
// ---------------------------------------------------------------------------
const LIVE_VIEWER_TTL_MS = 45_000;
const VALID_SLUG_RE = /^[a-z0-9_-]{1,80}$/i;
const VALID_SID_RE = /^[a-zA-Z0-9_-]{4,64}$/;

export class ProjectStatsDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.active = new Map();
    this.siteActive = new Map();
    this._lastCleanupDay = '';
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS project_views (
          slug TEXT PRIMARY KEY,
          views INTEGER NOT NULL DEFAULT 0
        )
      `);
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS site_daily (
          day TEXT PRIMARY KEY,
          pageviews INTEGER NOT NULL DEFAULT 0,
          unique_visitors INTEGER NOT NULL DEFAULT 0
        )
      `);
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS site_daily_sids (
          day TEXT NOT NULL,
          sid TEXT NOT NULL,
          PRIMARY KEY (day, sid)
        )
      `);
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS site_totals (
          key TEXT PRIMARY KEY,
          val INTEGER NOT NULL DEFAULT 0
        )
      `);
    });
  }

  _todayKey(now) {
    // Kyiv-friendly UTC+2 date string (YYYY-MM-DD)
    return new Date(now + 2 * 3600 * 1000).toISOString().slice(0, 10);
  }

  _prune(slug, now) {
    const map = this.active.get(slug);
    if (!map) return 0;
    for (const [sid, ts] of map.entries()) {
      if (now - ts > LIVE_VIEWER_TTL_MS) map.delete(sid);
    }
    if (map.size === 0) {
      this.active.delete(slug);
      return 0;
    }
    return map.size;
  }

  _pruneSite(now) {
    for (const [sid, ts] of this.siteActive.entries()) {
      if (now - ts > LIVE_VIEWER_TTL_MS) this.siteActive.delete(sid);
    }
    return this.siteActive.size;
  }

  _recordSiteActivity(sid, hit, now) {
    this.siteActive.set(sid, now);
    const day = this._todayKey(now);

    if (this._lastCleanupDay !== day) {
      this._lastCleanupDay = day;
      const cutoff = this._todayKey(now - 2 * 86400 * 1000);
      this.ctx.storage.sql.exec('DELETE FROM site_daily_sids WHERE day < ?', cutoff);
    }

    const exists = this.ctx.storage.sql.exec(
      'SELECT 1 FROM site_daily_sids WHERE day = ? AND sid = ? LIMIT 1',
      day,
      sid
    ).toArray();

    let isNewUnique = false;
    if (exists.length === 0) {
      this.ctx.storage.sql.exec('INSERT OR IGNORE INTO site_daily_sids (day, sid) VALUES (?, ?)', day, sid);
      isNewUnique = true;
    }

    const pvInc = hit ? 1 : 0;
    const uvInc = isNewUnique ? 1 : 0;
    if (pvInc > 0 || uvInc > 0) {
      this.ctx.storage.sql.exec(
        `INSERT INTO site_daily (day, pageviews, unique_visitors)
         VALUES (?, ?, ?)
         ON CONFLICT(day) DO UPDATE SET
           pageviews = pageviews + excluded.pageviews,
           unique_visitors = unique_visitors + excluded.unique_visitors`,
        day,
        pvInc,
        uvInc
      );
    }
    if (pvInc > 0) {
      this.ctx.storage.sql.exec(
        `INSERT INTO site_totals (key, val) VALUES ('pageviews', 1)
         ON CONFLICT(key) DO UPDATE SET val = val + 1`
      );
    }
  }

  _getViews(slug) {
    const rows = this.ctx.storage.sql.exec('SELECT views FROM project_views WHERE slug = ?', slug).toArray();
    return rows.length > 0 ? Number(rows[0].views || 0) : 0;
  }

  _incrementViews(slug) {
    this.ctx.storage.sql.exec(
      'INSERT INTO project_views (slug, views) VALUES (?, 1) ON CONFLICT(slug) DO UPDATE SET views = views + 1',
      slug
    );
    return this._getViews(slug);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const now = Date.now();

    if (url.pathname === '/ping' && request.method === 'POST') {
      let body = {};
      try { body = await request.json(); } catch {}
      const slug = String(body.slug || '').trim().toLowerCase();
      const sid = String(body.sid || '').trim();
      const hit = Boolean(body.hit);
      if (!VALID_SLUG_RE.test(slug) || !VALID_SID_RE.test(sid)) {
        return json({ ok: false, error: 'invalid_params' }, 400);
      }

      this._recordSiteActivity(sid, hit, now);

      let map = this.active.get(slug);
      if (!map) {
        map = new Map();
        this.active.set(slug, map);
      }
      map.set(sid, now);
      const watching = this._prune(slug, now);
      const views = hit ? this._incrementViews(slug) : this._getViews(slug);
      return json({ ok: true, slug, views, watching });
    }

    if (url.pathname === '/site-ping' && request.method === 'POST') {
      let body = {};
      try { body = await request.json(); } catch {}
      const sid = String(body.sid || '').trim();
      const hit = Boolean(body.hit);
      if (!VALID_SID_RE.test(sid)) {
        return json({ ok: false, error: 'invalid_params' }, 400);
      }
      this._recordSiteActivity(sid, hit, now);
      const onlineNow = this._pruneSite(now);
      return json({ ok: true, onlineNow });
    }

    if (url.pathname === '/leave' && request.method === 'POST') {
      let body = {};
      try {
        const txt = await request.text();
        if (txt) body = JSON.parse(txt);
      } catch {}
      const slug = String(body.slug || '').trim().toLowerCase();
      const sid = String(body.sid || '').trim();
      if (VALID_SID_RE.test(sid)) {
        if (body.siteLeave) this.siteActive.delete(sid);
        if (VALID_SLUG_RE.test(slug)) {
          const map = this.active.get(slug);
          if (map) {
            map.delete(sid);
            if (map.size === 0) this.active.delete(slug);
          }
        }
      }
      return json({ ok: true });
    }

    if (url.pathname === '/summary' && request.method === 'GET') {
      const views = {};
      const watching = {};
      const rows = this.ctx.storage.sql.exec('SELECT slug, views FROM project_views').toArray();
      for (const row of rows) {
        if (row.slug) views[String(row.slug)] = Number(row.views || 0);
      }
      for (const slug of Array.from(this.active.keys())) {
        const count = this._prune(slug, now);
        if (count > 0) watching[slug] = count;
      }
      return json({ ok: true, views, watching }, 200, {
        'Cache-Control': 'public, max-age=5, s-maxage=10',
      });
    }

    if (url.pathname === '/dashboard' && request.method === 'GET') {
      const onlineNow = this._pruneSite(now);
      const today = this._todayKey(now);

      const todayRows = this.ctx.storage.sql.exec(
        'SELECT pageviews, unique_visitors FROM site_daily WHERE day = ?',
        today
      ).toArray();
      const todayPageviews = todayRows.length > 0 ? Number(todayRows[0].pageviews || 0) : 0;
      const todayVisitors = todayRows.length > 0 ? Number(todayRows[0].unique_visitors || 0) : 0;

      const totalRows = this.ctx.storage.sql.exec(
        "SELECT val FROM site_totals WHERE key = 'pageviews'"
      ).toArray();
      const totalPageviews = totalRows.length > 0 ? Number(totalRows[0].val || 0) : 0;

      const last7Days = this.ctx.storage.sql.exec(
        'SELECT day, pageviews, unique_visitors FROM site_daily ORDER BY day DESC LIMIT 7'
      ).toArray().reverse().map((r) => ({
        day: String(r.day),
        pageviews: Number(r.pageviews || 0),
        uniqueVisitors: Number(r.unique_visitors || 0),
      }));

      const viewMap = new Map();
      let totalProjectViews = 0;
      const projRows = this.ctx.storage.sql.exec('SELECT slug, views FROM project_views ORDER BY views DESC').toArray();
      for (const r of projRows) {
        const s = String(r.slug);
        const v = Number(r.views || 0);
        viewMap.set(s, v);
        totalProjectViews += v;
      }

      const watchMap = new Map();
      for (const slug of Array.from(this.active.keys())) {
        const count = this._prune(slug, now);
        if (count > 0) watchMap.set(slug, count);
      }

      const topLiveProjects = Array.from(watchMap.entries())
        .map(([slug, watching]) => ({ slug, watching, views: viewMap.get(slug) || 0 }))
        .sort((a, b) => b.watching - a.watching || b.views - a.views)
        .slice(0, 15);

      const topViewedProjects = projRows.slice(0, 20).map((r) => {
        const slug = String(r.slug);
        return {
          slug,
          views: Number(r.views || 0),
          watching: watchMap.get(slug) || 0,
        };
      });

      return json({
        ok: true,
        updatedAt: new Date(now).toISOString(),
        site: {
          onlineNow,
          todayVisitors,
          todayPageviews,
          totalPageviews,
          totalProjectViews,
          last7Days,
        },
        topLiveProjects,
        topViewedProjects,
      }, 200, { 'Cache-Control': 'no-store' });
    }

    return json({ ok: false, error: 'not_found' }, 404);
  }
}

async function handleServersApi(request, env, url) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'method_not_allowed' }, 405, corsHeaders);
  }

  const assetUrl = new URL('/api/servers.json', url.origin);
  const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
  if (!res.ok) {
    return json({ ok: false, error: 'servers_data_missing' }, 500, corsHeaders);
  }

  const lang = (url.searchParams.get('lang') || '').trim().toLowerCase();
  const mode = (url.searchParams.get('mode') || '').trim().toLowerCase();
  const country = (url.searchParams.get('country') || '').trim().toUpperCase();
  const tag = (url.searchParams.get('tag') || '').trim().toLowerCase();
  const verifiedOnly = url.searchParams.get('verified') === '1' || url.searchParams.get('verified') === 'true';
  const compact = url.searchParams.get('compact') === '1' || url.searchParams.get('compact') === 'true';
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();

  // Fast path: no query filters -> return static JSON directly with CORS
  if (!lang && !mode && !country && !tag && !verifiedOnly && !compact && !q) {
    return new Response(request.method === 'HEAD' ? null : res.body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400',
        ...corsHeaders,
      },
    });
  }

  const data = await res.json();
  let list = Array.isArray(data.servers) ? data.servers : [];

  if (mode === 'license' || mode === 'offline') {
    list = list.filter((s) => (s.accessMode || 'license') === mode);
  }
  if (country) {
    list = list.filter((s) => String(s.country || '').toUpperCase() === country);
  }
  if (verifiedOnly) {
    list = list.filter((s) => Boolean(s.verified));
  }
  if (tag) {
    list = list.filter((s) => Array.isArray(s.tags) && s.tags.some((t) => String(t).toLowerCase().includes(tag)));
  }
  if (q) {
    list = list.filter((s) => {
      const hay = `${s.name} ${s.shortName} ${s.slug} ${s.ip} ${(s.tags || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }

  if (lang || compact) {
    list = list.map((s) => {
      const loc = (lang && s.locales && s.locales[lang]) || (s.locales && s.locales.en) || (s.locales && s.locales.uk) || null;
      const next = {
        ...s,
        ...(loc ? { tagline: loc.tagline || s.tagline, description: loc.description || s.description } : {}),
      };
      if (compact) delete next.locales;
      return next;
    });
  }

  const out = {
    ...data,
    total: list.length,
    filters: {
      ...(lang ? { lang } : {}),
      ...(country ? { country } : {}),
      ...(tag ? { tag } : {}),
      ...(verifiedOnly ? { verified: true } : {}),
      ...(compact ? { compact: true } : {}),
      ...(q ? { q } : {}),
    },
    servers: list,
  };

  return new Response(request.method === 'HEAD' ? null : JSON.stringify(out, null, 2) + '\n', {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400',
      ...corsHeaders,
    },
  });
}

async function handleSafetyApi(request, env, url) {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'method_not_allowed' }, 405, corsHeaders);
  }

  const assetUrl = new URL('/api/safety.json', url.origin);
  const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
  if (!res.ok) return json({ ok: false, error: 'safety_api_unavailable' }, 503, corsHeaders);

  const data = await res.json();
  let list = Array.isArray(data.projects) ? data.projects : [];

  const statusFilter = (url.searchParams.get('status') || '').trim().toLowerCase();
  const category = (url.searchParams.get('category') || '').trim().toLowerCase();
  const slug = (url.searchParams.get('slug') || '').trim().toLowerCase();
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();

  if (statusFilter === 'verified' || statusFilter === 'dangerous' || statusFilter === 'unverified') {
    list = list.filter((p) => p.status === statusFilter);
  }
  if (category) {
    list = list.filter((p) => String(p.category || '').toLowerCase() === category);
  }
  if (slug) {
    list = list.filter((p) => String(p.slug || '').toLowerCase() === slug);
  }
  if (q) {
    list = list.filter((p) => `${p.name || ''} ${p.slug || ''} ${p.category || ''}`.toLowerCase().includes(q));
  }

  const out = {
    ...data,
    total: list.length,
    filters: {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(category ? { category } : {}),
      ...(slug ? { slug } : {}),
      ...(q ? { q } : {}),
    },
    projects: list,
  };

  return new Response(request.method === 'HEAD' ? null : JSON.stringify(out, null, 2) + '\n', {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400',
      ...corsHeaders,
    },
  });
}

// ---------------------------------------------------------------------------
// Serverless Discord Bot (HTTP Interactions — Ed25519 verified, 0 VPS needed)
// Required Cloudflare Secret: DISCORD_PUBLIC_KEY
// Endpoint URL in Discord Developer Portal: https://meowlab.fun/api/discord/interactions
// ---------------------------------------------------------------------------
function hexToBytes(hex) {
  const clean = String(hex || '').trim();
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function verifyDiscordSignature(publicKeyHex, signatureHex, timestamp, rawBody) {
  try {
    const pubBytes = hexToBytes(publicKeyHex);
    const sigBytes = hexToBytes(signatureHex);
    if (!pubBytes || !sigBytes || pubBytes.length !== 32 || sigBytes.length !== 64) return false;
    const key = await crypto.subtle.importKey('raw', pubBytes, { name: 'Ed25519' }, false, ['verify']);
    const msg = enc.encode(String(timestamp || '') + rawBody);
    return await crypto.subtle.verify('Ed25519', key, sigBytes, msg);
  } catch {
    return false;
  }
}

function discordEmbedResponse(embed, ephemeral = false) {
  return json({
    type: 4,
    data: {
      embeds: [embed],
      ...(ephemeral ? { flags: 64 } : {}),
    },
  });
}

function getOptionValue(options, name) {
  if (!Array.isArray(options)) return '';
  const found = options.find((o) => o && o.name === name);
  return found && found.value !== undefined ? String(found.value).trim() : '';
}

async function handleDiscordInteraction(request, env, url) {
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'method_not_allowed' }, 405);
  }
  const publicKey = (env.DISCORD_PUBLIC_KEY || '').trim();
  if (!publicKey) {
    return json({ ok: false, error: 'discord_public_key_not_configured' }, 503);
  }

  const signature = request.headers.get('X-Signature-Ed25519') || '';
  const timestamp = request.headers.get('X-Signature-Timestamp') || '';
  const rawBody = await request.text();

  const valid = await verifyDiscordSignature(publicKey, signature, timestamp, rawBody);
  if (!valid) {
    return new Response('Invalid request signature', { status: 401 });
  }

  let interaction;
  try {
    interaction = JSON.parse(rawBody);
  } catch {
    return new Response('Bad JSON', { status: 400 });
  }

  // Type 1: Discord PING verification
  if (interaction.type === 1) {
    return json({ type: 1 });
  }

  // Type 2: Slash Command
  if (interaction.type === 2) {
    const cmdName = String(interaction.data?.name || '').toLowerCase();
    const opts = interaction.data?.options || [];

    if (cmdName === 'server') {
      const q = getOptionValue(opts, 'query').toLowerCase();
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/servers.json', url.origin).toString()));
      if (!assetRes.ok) {
        return discordEmbedResponse({ title: 'MeowLab API недоступний', description: 'Спробуй ще раз за хвилину.', color: 0xef4444 }, true);
      }
      const data = await assetRes.json();
      const servers = Array.isArray(data.servers) ? data.servers : [];
      const match = servers.find((s) =>
        String(s.slug || '').toLowerCase() === q ||
        String(s.name || '').toLowerCase() === q ||
        String(s.ip || '').toLowerCase() === q
      ) || servers.find((s) =>
        `${s.name} ${s.ip} ${(s.tags || []).join(' ')}`.toLowerCase().includes(q)
      );

      if (!match) {
        return discordEmbedResponse({
          title: `🔍 Сервер «${q}» не знайдено`,
          description: `У каталозі MeowLab зараз **${servers.length}** серверів. Переглянь усі на [meowlab.fun/category/server/](https://meowlab.fun/category/server/) або перевір будь-який IP на [meowlab.fun/tools/](https://meowlab.fun/tools/).`,
          color: 0xf59e0b,
        }, true);
      }

      let liveText = 'Невідомо';
      let isOnline = false;
      try {
        const mcRes = await fetch(`https://api.mcstatus.io/v2/status/java/${encodeURIComponent(match.ip)}`);
        if (mcRes.ok) {
          const mc = await mcRes.json();
          isOnline = Boolean(mc?.online);
          liveText = isOnline
            ? `🟢 Онлайн · **${Number(mc.players?.online ?? 0).toLocaleString()} / ${Number(mc.players?.max ?? 0).toLocaleString()}**`
            : '🔴 Офлайн';
        }
      } catch {}

      const modeLabel = match.accessMode === 'offline' ? '🔓 Без ліцензії (Піратка)' : '🛡️ Ліцензія (Microsoft)';
      const desc = (match.locales?.uk?.tagline || match.tagline || match.description || '').slice(0, 260);
      return discordEmbedResponse({
        title: `${match.name}`,
        url: match.url || `https://meowlab.fun/project/${match.slug}/`,
        description: desc,
        color: isOnline ? 0x22c55e : 0xf59e0b,
        thumbnail: match.icon ? { url: match.icon } : undefined,
        fields: [
          { name: 'IP-адреса', value: `\`${match.ip}\``, inline: true },
          { name: 'Статус', value: liveText, inline: true },
          { name: 'Доступ', value: modeLabel, inline: true },
          { name: 'Версії', value: (match.platforms || ['Java Edition']).join(', '), inline: true },
          { name: 'Теги', value: (match.tags || []).slice(0, 5).join(', ') || '—', inline: true },
        ],
        footer: { text: 'MeowLab Open API · meowlab.fun/api' },
      });
    }

    if (cmdName === 'safe') {
      const q = getOptionValue(opts, 'project').toLowerCase();
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/safety.json', url.origin).toString()));
      if (!assetRes.ok) {
        return discordEmbedResponse({ title: 'MeowLab Safety API недоступний', description: 'Спробуй ще раз пізніше.', color: 0xef4444 }, true);
      }
      const data = await assetRes.json();
      const list = Array.isArray(data.projects) ? data.projects : [];
      const match = list.find((p) => String(p.slug || '').toLowerCase() === q || String(p.name || '').toLowerCase() === q)
        || list.find((p) => `${p.name} ${p.slug}`.toLowerCase().includes(q));

      if (!match) {
        return discordEmbedResponse({
          title: `🔍 Проєкт «${q}» не знайдено`,
          description: `У базі безпеки MeowLab зараз **${list.length}** проєктів. Переглянь каталог: [meowlab.fun](https://meowlab.fun).`,
          color: 0xf59e0b,
        }, true);
      }

      const statusMeta = match.status === 'dangerous'
        ? { badge: '🚨 НЕБЕЗПЕЧНИЙ (DANGEROUS)', color: 0xef4444 }
        : match.status === 'verified'
          ? { badge: '✅ ВЕРИФІКОВАНИЙ (VERIFIED)', color: 0x22c55e }
          : { badge: 'ℹ️ НЕВЕРИФІКОВАНИЙ (UNVERIFIED)', color: 0xf59e0b };

      const fields = [
        { name: 'Статус безпеки', value: statusMeta.badge, inline: true },
        { name: 'Категорія', value: String(match.category || 'project').toUpperCase(), inline: true },
        { name: 'Код / Ліцензія', value: `${match.openSource ? 'Open Source' : 'Закритий'} · ${match.license || '—'}`, inline: true },
      ];
      if (match.dangerReport?.summary) {
        fields.push({ name: '⚠️ Причина попередження', value: String(match.dangerReport.summary).slice(0, 400), inline: false });
      }
      return discordEmbedResponse({
        title: `Перевірка безпеки: ${match.name}`,
        url: match.url || `https://meowlab.fun/project/${match.slug}/`,
        color: statusMeta.color,
        fields,
        footer: { text: 'MeowLab Safety Registry · meowlab.fun/api/safety' },
      });
    }

    if (cmdName === 'top-servers') {
      const mode = getOptionValue(opts, 'mode').toLowerCase();
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/servers.json', url.origin).toString()));
      if (!assetRes.ok) {
        return discordEmbedResponse({ title: 'MeowLab API недоступний', color: 0xef4444 }, true);
      }
      const data = await assetRes.json();
      let list = Array.isArray(data.servers) ? data.servers : [];
      if (mode === 'license' || mode === 'offline') {
        list = list.filter((s) => s.accessMode === mode);
      }
      const top = list.slice(0, 10);
      const lines = top.map((s, idx) =>
        `**${idx + 1}. ${s.name}** — \`${s.ip}\` (${s.accessMode === 'offline' ? 'Без ліцензії' : 'Ліцензія'})`
      );
      const titleMode = mode === 'offline' ? 'без ліцензії' : mode === 'license' ? 'ліцензійні' : 'усі режими';
      return discordEmbedResponse({
        title: `🎮 Топ серверів MeowLab (${titleMode})`,
        url: 'https://meowlab.fun/category/server/',
        description: `${lines.join('\n')}\n\nУсього знайдено: **${list.length}** серверів · [Відкрити весь каталог →](https://meowlab.fun/category/server/)`,
        color: 0x22c55e,
        footer: { text: 'MeowLab Servers API · meowlab.fun/api/servers' },
      });
    }

    return discordEmbedResponse({
      title: '🐱 MeowLab — Відкритий каталог Minecraft',
      url: 'https://meowlab.fun/',
      description: 'Відкритий некомерційний каталог лаунчерів, модів, шейдерів, ресурспаків, клієнтів і 128+ живих серверів.',
      color: 0xf59e0b,
      fields: [
        { name: '🌐 Сайт', value: '[meowlab.fun](https://meowlab.fun)', inline: true },
        { name: '🛠️ Інструменти', value: '[meowlab.fun/tools/](https://meowlab.fun/tools/)', inline: true },
        { name: '🔌 Open API', value: '[meowlab.fun/api/](https://meowlab.fun/api/)', inline: true },
      ],
      footer: { text: 'Команди: /server · /safe · /top-servers · /meowlab' },
    });
  }

  return json({ ok: false, error: 'unsupported_interaction_type' }, 400);
}

function getStatsStub(env) {
  if (!env.PROJECT_STATS) return null;
  const id = env.PROJECT_STATS.idFromName('global');
  return env.PROJECT_STATS.get(id);
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------
const CANONICAL_HOST = 'meowlab.fun';
const REDIRECT_HOSTS = new Set(['meowlab.pp.ua', 'www.meowlab.pp.ua', 'www.meowlab.fun']);
const BLOCKED_BOT_RE = /(AhrefsBot|KeenableBot|SemrushBot|MJ12bot|Bytespider|PetalBot|GPTBot|CCBot|ClaudeBot|DataForSeoBot|sitewatch\/)/i;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const ua = request.headers.get('User-Agent') || '';

    // Block aggressive SEO/AI scrapers at the edge before touching assets
    if (ua && BLOCKED_BOT_RE.test(ua) && !url.pathname.startsWith('/robots.txt')) {
      return new Response('Forbidden', {
        status: 403,
        headers: { 'Cache-Control': 'public, max-age=86400', 'Content-Type': 'text/plain' },
      });
    }

    // 301 Permanent Redirect from legacy/www domains to canonical meowlab.fun
    // (Skip OAuth callback so in-flight Discord logins never break)
    if (REDIRECT_HOSTS.has(url.hostname.toLowerCase()) && !url.pathname.startsWith('/api/')) {
      const target = `https://${CANONICAL_HOST}${url.pathname}${url.search}`;
      return new Response(null, {
        status: 301,
        headers: {
          Location: target,
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    if (url.pathname.startsWith('/badge/') && url.pathname.endsWith('.svg')) {
      const slug = url.pathname.slice('/badge/'.length, -'.svg'.length);
      return handleBadgeSvg(env, url, slug);
    }

    if (url.pathname === '/api/servers' || url.pathname === '/api/servers/' || url.pathname === '/api/servers.json') {
      try { return await handleServersApi(request, env, url); }
      catch { return json({ ok: false, error: 'servers_api_error' }, 500, { 'Access-Control-Allow-Origin': '*' }); }
    }
    if (url.pathname === '/api/safety' || url.pathname === '/api/safety/' || url.pathname === '/api/safety.json') {
      try { return await handleSafetyApi(request, env, url); }
      catch { return json({ ok: false, error: 'safety_api_error' }, 500, { 'Access-Control-Allow-Origin': '*' }); }
    }
    if (url.pathname === '/api/discord/interactions') {
      try { return await handleDiscordInteraction(request, env, url); }
      catch { return json({ ok: false, error: 'discord_interaction_error' }, 500); }
    }

    if (url.pathname === '/api/views/ping' && request.method === 'POST') {
      const stub = getStatsStub(env);
      if (!stub) return json({ ok: true, views: 0, watching: 1 });
      try { return await stub.fetch('https://stats.internal/ping', { method: 'POST', body: request.body, headers: request.headers }); }
      catch { return json({ ok: false, error: 'stats_error' }, 500); }
    }
    if (url.pathname === '/api/views/site-ping' && request.method === 'POST') {
      const stub = getStatsStub(env);
      if (!stub) return json({ ok: true, onlineNow: 1 });
      try { return await stub.fetch('https://stats.internal/site-ping', { method: 'POST', body: request.body, headers: request.headers }); }
      catch { return json({ ok: true, onlineNow: 0 }); }
    }
    if (url.pathname === '/api/views/leave' && request.method === 'POST') {
      const stub = getStatsStub(env);
      if (!stub) return json({ ok: true });
      try { return await stub.fetch('https://stats.internal/leave', { method: 'POST', body: request.body, headers: request.headers }); }
      catch { return json({ ok: true }); }
    }
    if (url.pathname === '/api/views/summary' && request.method === 'GET') {
      const stub = getStatsStub(env);
      if (!stub) return json({ ok: true, views: {}, watching: {} });
      try { return await stub.fetch('https://stats.internal/summary', { method: 'GET' }); }
      catch { return json({ ok: true, views: {}, watching: {} }); }
    }
    if (url.pathname === '/api/views/dashboard' && request.method === 'GET') {
      const stub = getStatsStub(env);
      if (!stub) {
        return json({
          ok: true,
          updatedAt: new Date().toISOString(),
          site: { onlineNow: 0, todayVisitors: 0, todayPageviews: 0, totalPageviews: 0, totalProjectViews: 0, last7Days: [] },
          topLiveProjects: [],
          topViewedProjects: [],
        });
      }
      try { return await stub.fetch('https://stats.internal/dashboard', { method: 'GET' }); }
      catch { return json({ ok: false, error: 'dashboard_error' }, 500); }
    }

    if (url.pathname === '/api/review/start') {
      try { return await handleStart(request, env, url); }
      catch { return json({ ok: false, error: 'internal' }, 500); }
    }
    if (url.pathname === '/api/auth/discord/callback') {
      try { return await handleCallback(request, env, url); }
      catch { return redirect(withResult('/', 'error', 'internal'), true); }
    }
    if (url.pathname === '/api/review/status') {
      return json({ ok: true, enabled: hasConfig(env) });
    }
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/') {
      return json({ ok: false, error: 'not_found' }, 404);
    }

    // 301 Permanent Redirect for extensionless paths missing trailing slash (avoids uncached 307s)
    if (
      (request.method === 'GET' || request.method === 'HEAD') &&
      url.pathname.length > 1 &&
      !url.pathname.endsWith('/') &&
      !/\.[a-z0-9]{1,8}$/i.test(url.pathname)
    ) {
      return new Response(null, {
        status: 301,
        headers: {
          Location: `${url.pathname}/${url.search}`,
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    // Cache static GET/HEAD pages at Cloudflare Edge (boosts Cache Hit Rate on Worker-routed paths)
    const isCacheable = (request.method === 'GET' || request.method === 'HEAD') && !url.searchParams.has('mlreview');
    if (isCacheable && typeof caches !== 'undefined' && caches.default) {
      const cacheKey = new Request(url.toString(), { method: 'GET' });
      const cached = await caches.default.match(cacheKey);
      if (cached) {
        return request.method === 'HEAD'
          ? new Response(null, { status: cached.status, headers: cached.headers })
          : cached;
      }

      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.ok) {
        const headers = new Headers(assetRes.headers);
        if (!headers.has('Cache-Control')) {
          headers.set('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
        }
        const toCache = new Response(assetRes.body, { status: assetRes.status, headers });
        if (request.method === 'GET') {
          ctx.waitUntil(caches.default.put(cacheKey, toCache.clone()));
        }
        return toCache;
      }
      return assetRes;
    }

    return env.ASSETS.fetch(request);
  },
};
