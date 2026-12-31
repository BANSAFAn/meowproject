
import { DurableObject } from 'cloudflare:workers';
import { handleDiscordInteraction } from '../KFQrncrqoiwqumrcqwoinrqwrcqwoiqwrqwoicuqwcmqwoemqwmcqw/bot.js';
import { ensureSkinsSchema, handleSkinsDO, handleSkinsHttp, createSkinSessionCookie } from './meow-skins-api.js';

const DRAFT_COOKIE = 'ml_review_draft';
const DRAFT_TTL_SEC = 600;
const MAX_TEXT = 1000;
const MIN_TEXT = 3;
const MIN_ACCOUNT_AGE_DAYS = 14;
const DISCORD_EPOCH = 1420070400000n;
const MARKER_PREFIX = 'meowlab-discord:';

const enc = new TextEncoder();
const dec = new TextDecoder();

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

function withResult(backPath, result, code, slug) {
  const url = new URL(backPath, 'https://x.invalid');
  url.searchParams.set('mlreview', result);
  if (code) url.searchParams.set('mlcode', code);
  if (slug) url.searchParams.set('mlslug', slug);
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
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<!--|-->/g, '')
    .replace(/\[MeowProject Bot\]/gi, '')
    .replace(/meowlab-discord:/gi, '')
    .replace(/@(?=[A-Za-z0-9-])/g, '@\u200B') 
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
  return String(env.DISCORD_REVIEW_AUTHOR || (env.GITHUB_REPOSITORY || 'BANSAFAn/meowproject').split('/')[0]).toLowerCase();
}

function trimSecret(v) {
  return String(v || '').trim();
}

function hasDiscordAuth(env) {
  return Boolean(
    trimSecret(env.DISCORD_CLIENT_ID) &&
    trimSecret(env.DISCORD_CLIENT_SECRET) &&
    trimSecret(env.SESSION_SECRET)
  );
}

function hasConfig(env) {
  return Boolean(hasDiscordAuth(env) && trimSecret(env.GITHUB_BOT_TOKEN));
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
  try { data = await res.json(); } catch {  }
  return { ok: res.ok, status: res.status, data };
}

async function handleStart(request, env, url) {
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  if (!hasDiscordAuth(env)) return json({ ok: false, error: 'not_configured' }, 503);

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

  if (!/^[a-z0-9][a-z0-9_.-]{0,90}$/.test(slug)) return json({ ok: false, error: 'bad_slug' }, 400);
  if (!Number.isInteger(score) || score < 0 || score > 100) return json({ ok: false, error: 'bad_score' }, 400);
  if (text.length < MIN_TEXT) return json({ ok: false, error: 'text_short' }, 400);

  const index = await loadReviewsIndex(env, url.origin);
  const proj = index?.projects?.[slug];
  const useGithub = Boolean(proj && proj.issueNumber && trimSecret(env.GITHUB_BOT_TOKEN));

  if (!useGithub && !getStatsStub(env)) {
    return json({ ok: false, error: 'not_configured' }, 503);
  }

  const nonce = randomToken(18);
  const payload = b64urlEncode(JSON.stringify({
    s: slug,
    r: score,
    t: text,
    b: back,
    n: nonce,
    m: useGithub ? 'gh' : 'do',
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

async function handleCallback(request, env, url) {
  if (!hasDiscordAuth(env)) return redirect(withResult('/', 'error', 'not_configured'), true);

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
  } catch {  }

  if (!user?.id || !/^\d{15,22}$/.test(String(user.id))) return redirect(withResult(back, 'error', 'discord_user'), true);
  if (user.bot) return redirect(withResult(back, 'error', 'bot'), true);

  if (draft.m === 'skin') {
    const name = sanitizeName(user.global_name || user.username);
    const skinCookie = await createSkinSessionCookie(trimSecret(env.SESSION_SECRET), {
      id: String(user.id),
      name,
      avatar: typeof user.avatar === 'string' && /^(a_)?[0-9a-f]{32}$/.test(user.avatar) ? user.avatar : '',
    });
    const headers = new Headers({
      Location: '/skins/?skinlogin=ok',
      'Cache-Control': 'no-store',
    });
    headers.append('Set-Cookie', `${DRAFT_COOKIE}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    headers.append('Set-Cookie', skinCookie);
    return new Response(null, { status: 302, headers });
  }

  const createdAt = Number((BigInt(user.id) >> 22n) + DISCORD_EPOCH);
  if (Date.now() - createdAt < MIN_ACCOUNT_AGE_DAYS * 86400000) {
    return redirect(withResult(back, 'error', 'account_young'), true);
  }

  const index = await loadReviewsIndex(env, url.origin);
  const issueNumber = index?.projects?.[draft.s]?.issueNumber;
  const name = sanitizeName(user.global_name || user.username);
  const meta = {
    id: String(user.id),
    name,
    avatar: typeof user.avatar === 'string' && /^(a_)?[0-9a-f]{32}$/.test(user.avatar) ? user.avatar : '',
  };
  const text = sanitizeText(draft.t, MAX_TEXT);
  const score = Math.max(0, Math.min(100, Math.round(Number(draft.r) || 0)));

  if (!issueNumber || draft.m === 'do' || !trimSecret(env.GITHUB_BOT_TOKEN)) {
    const stub = getStatsStub(env);
    if (!stub) return redirect(withResult(back, 'error', 'storage_unavailable', draft.s), true);
    const saveRes = await stub.fetch('https://stats.internal/dynamic-review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: draft.s,
        authorId: meta.id,
        authorName: meta.name,
        authorAvatar: meta.avatar,
        rating: score,
        text,
      }),
    });
    if (!saveRes.ok) return redirect(withResult(back, 'error', `save_${saveRes.status}`, draft.s), true);
    let saved = {};
    try { saved = await saveRes.json(); } catch {}
    return redirect(withResult(back, saved.updated ? 'updated' : 'ok', undefined, draft.s), true);
  }

  const marker = `<!-- ${MARKER_PREFIX}${b64urlEncode(JSON.stringify(meta))} -->`;
  const commentBody = `${marker}\n[rating](${score})\n\n${text}\n\n— via MeowLab · Discord: ${name}`;

  let existingId = null;
  for (let page = 1; page <= 5 && !existingId; page++) {
    const list = await githubApi(env, `/issues/${issueNumber}/comments?per_page=100&page=${page}`);
    if (!list.ok || !Array.isArray(list.data)) break;
    for (const c of list.data) {
      if (String(c.user?.login || '').toLowerCase() !== reviewAuthor(env)) continue;
      const m = String(c.body || '').match(/<!--\s*meowlab-discord:([A-Za-z0-9_-]+)\s*-->/);
      if (!m) continue;
      try {
        const parsed = JSON.parse(b64urlDecodeToString(m[1]));
        if (parsed?.id === meta.id) { existingId = c.id; break; }
      } catch {  }
    }
    if (list.data.length < 100) break;
  }

  const result = existingId
    ? await githubApi(env, `/issues/comments/${existingId}`, { method: 'PATCH', body: JSON.stringify({ body: commentBody }) })
    : await githubApi(env, `/issues/${issueNumber}/comments`, { method: 'POST', body: JSON.stringify({ body: commentBody }) });

  if (!result.ok) return redirect(withResult(back, 'error', `github_${result.status}`, draft.s), true);
  return redirect(withResult(back, existingId ? 'updated' : 'ok', undefined, draft.s), true);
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

const LIVE_VIEWER_TTL_MS = 45_000;
const VALID_SLUG_RE = /^[a-z0-9][a-z0-9_.-]{0,90}$/i;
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
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS dynamic_reviews (
          slug TEXT NOT NULL,
          author_id TEXT NOT NULL,
          author_name TEXT NOT NULL,
          author_avatar TEXT NOT NULL DEFAULT '',
          rating INTEGER NOT NULL,
          text TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          PRIMARY KEY (slug, author_id)
        )
      `);
      ensureSkinsSchema(this.ctx.storage.sql);
    });
  }

  _todayKey(now) {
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

    if (url.pathname.startsWith('/skins/')) {
      return handleSkinsDO(request, this.ctx.storage.sql);
    }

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

    if (url.pathname === '/dynamic-review' && request.method === 'POST') {
      let body = {};
      try { body = await request.json(); } catch {}
      const slug = String(body.slug || '').trim().toLowerCase();
      const authorId = String(body.authorId || '').trim();
      const authorName = String(body.authorName || 'Discord User').trim().slice(0, 40) || 'Discord User';
      const authorAvatar = String(body.authorAvatar || '').trim().slice(0, 64);
      const rating = Math.max(0, Math.min(100, Math.round(Number(body.rating) || 0)));
      const text = String(body.text || '').trim().slice(0, MAX_TEXT);
      if (!VALID_SLUG_RE.test(slug) || !/^\d{15,22}$/.test(authorId) || text.length < MIN_TEXT) {
        return json({ ok: false, error: 'invalid_review' }, 400);
      }
      const existing = this.ctx.storage.sql.exec(
        'SELECT 1 FROM dynamic_reviews WHERE slug = ? AND author_id = ? LIMIT 1',
        slug,
        authorId
      ).toArray();
      const updated = existing.length > 0;
      if (updated) {
        this.ctx.storage.sql.exec(
          `UPDATE dynamic_reviews
           SET author_name = ?, author_avatar = ?, rating = ?, text = ?, updated_at = ?
           WHERE slug = ? AND author_id = ?`,
          authorName,
          authorAvatar,
          rating,
          text,
          now,
          slug,
          authorId
        );
      } else {
        this.ctx.storage.sql.exec(
          `INSERT INTO dynamic_reviews (slug, author_id, author_name, author_avatar, rating, text, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          slug,
          authorId,
          authorName,
          authorAvatar,
          rating,
          text,
          now,
          now
        );
      }
      return json({ ok: true, updated, slug });
    }

    if (url.pathname === '/dynamic-reviews' && request.method === 'GET') {
      const slug = String(url.searchParams.get('slug') || '').trim().toLowerCase();
      if (!VALID_SLUG_RE.test(slug)) return json({ ok: false, error: 'bad_slug' }, 400);
      const rows = this.ctx.storage.sql.exec(
        `SELECT author_id, author_name, author_avatar, rating, text, created_at, updated_at
         FROM dynamic_reviews
         WHERE slug = ?
         ORDER BY updated_at DESC
         LIMIT 50`,
        slug
      ).toArray();
      const totalRatings = rows.length;
      const sum = rows.reduce((acc, r) => acc + Number(r.rating || 0), 0);
      const averageRating = totalRatings > 0 ? Math.round(sum / totalRatings) : 0;
      const reviews = rows.map((r) => ({
        authorId: String(r.author_id),
        authorName: String(r.author_name),
        avatarUrl: r.author_avatar
          ? `https://cdn.discordapp.com/avatars/${encodeURIComponent(String(r.author_id))}/${encodeURIComponent(String(r.author_avatar))}.png?size=64`
          : '',
        rating: Number(r.rating || 0),
        text: String(r.text || ''),
        createdAt: new Date(Number(r.created_at || now)).toISOString(),
        updatedAt: new Date(Number(r.updated_at || now)).toISOString(),
      }));
      return json({ ok: true, slug, totalRatings, averageRating, reviews }, 200, {
        'Cache-Control': 'no-store',
      });
    }

    if (url.pathname === '/dynamic-reviews-summary' && request.method === 'GET') {
      const rows = this.ctx.storage.sql.exec(
        `SELECT slug, COUNT(*) AS cnt, AVG(rating) AS avg_rating
         FROM dynamic_reviews
         GROUP BY slug`
      ).toArray();
      const projects = {};
      for (const r of rows) {
        if (!r.slug) continue;
        projects[String(r.slug)] = {
          totalRatings: Number(r.cnt || 0),
          averageRating: Math.round(Number(r.avg_rating || 0)),
        };
      }
      return json({ ok: true, projects }, 200, {
        'Cache-Control': 'public, max-age=15, s-maxage=30',
      });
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
  const featuredOnly = url.searchParams.get('featured') === '1' || url.searchParams.get('featured') === 'true';
  const compact = url.searchParams.get('compact') === '1' || url.searchParams.get('compact') === 'true';
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const limitRaw = Number(url.searchParams.get('limit') || 0);
  const offsetRaw = Number(url.searchParams.get('offset') || 0);
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(1500, Math.floor(limitRaw)) : 0;
  const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? Math.floor(offsetRaw) : 0;

  if (!lang && !mode && !country && !tag && !verifiedOnly && !featuredOnly && !compact && !q && !limit && !offset) {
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
  if (featuredOnly) {
    list = list.filter((s) => Boolean(s.featured));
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

  const matchedTotal = list.length;
  if (offset > 0 || limit > 0) {
    list = list.slice(offset, limit > 0 ? offset + limit : undefined);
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
    total: matchedTotal,
    returned: list.length,
    filters: {
      ...(lang ? { lang } : {}),
      ...(mode ? { mode } : {}),
      ...(country ? { country } : {}),
      ...(tag ? { tag } : {}),
      ...(verifiedOnly ? { verified: true } : {}),
      ...(featuredOnly ? { featured: true } : {}),
      ...(compact ? { compact: true } : {}),
      ...(q ? { q } : {}),
      ...(limit ? { limit } : {}),
      ...(offset ? { offset } : {}),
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

function getStatsStub(env) {
  if (!env.PROJECT_STATS) return null;
  const id = env.PROJECT_STATS.idFromName('global');
  return env.PROJECT_STATS.get(id);
}

const CANONICAL_HOST = 'meowlab.fun';
const REDIRECT_HOSTS = new Set(['meowlab.pp.ua', 'www.meowlab.pp.ua', 'www.meowlab.fun']);
const BLOCKED_BOT_RE = /(AhrefsBot|KeenableBot|SemrushBot|MJ12bot|Bytespider|PetalBot|GPTBot|CCBot|ClaudeBot|DataForSeoBot|Reflectio|ElevenlabsCrawler|meta-externalagent|YandexBot|YandexImages|YandexAccessibilityBot|YandexMobileBot|sitewatch\/)/i;
const SEARCH_CRAWLER_RE = /(Googlebot|Mediapartners-Google|Google-InspectionTool|Bingbot|Applebot|OAI-SearchBot|DuckDuckBot|Slurp|facebookexternalhit|Twitterbot|Discordbot|TelegramBot|WhatsApp|archive\.org_bot|LinkedInBot)/i;
const SUPPORTED_SITE_LANGS = new Set(['uk', 'en', 'de', 'pl', 'be', 'kk', 'cs', 'ro', 'mo', 'hu', 'fr', 'es', 'tr', 'zh', 'ja', 'en-ca', 'en-sg', 'pt-br']);
const COUNTRY_TO_LANG = {
  UA: 'uk',
  DE: 'de', AT: 'de', CH: 'de',
  PL: 'pl',
  BY: 'be',
  KZ: 'kk',
  CZ: 'cs',
  RO: 'ro',
  MD: 'mo',
  HU: 'hu',
  FR: 'fr', BE: 'fr',
  ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', UY: 'es', EC: 'es',
  TR: 'tr',
  CN: 'zh', TW: 'zh', HK: 'zh',
  CA: 'en-ca',
  SG: 'en-sg',
  BR: 'pt-br',
  JP: 'ja',
};

function detectPreferredLang(request) {
  const accept = (request.headers.get('Accept-Language') || '').trim();
  if (accept) {
    const parts = accept
      .split(',')
      .map((item) => {
        const [rawTag, ...params] = item.trim().split(';');
        const qParam = params.find((p) => p.trim().startsWith('q='));
        const q = qParam ? parseFloat(qParam.trim().slice(2)) : 1;
        return { tag: (rawTag || '').toLowerCase(), q: Number.isFinite(q) ? q : 0 };
      })
      .sort((a, b) => b.q - a.q);
    for (const { tag } of parts) {
      if (!tag || tag === '*') continue;
      const base = tag.split('-')[0];
      if (tag === 'ro-md') return 'mo';
      if (SUPPORTED_SITE_LANGS.has(tag)) return tag;
      if (base === 'pt') return 'pt-br';
      if (SUPPORTED_SITE_LANGS.has(base)) return base;
    }
  }
  const country = String(request.cf?.country || '').toUpperCase();
  if (country && COUNTRY_TO_LANG[country]) return COUNTRY_TO_LANG[country];
  return 'en';
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const ua = request.headers.get('User-Agent') || '';

    if (ua && BLOCKED_BOT_RE.test(ua) && !url.pathname.startsWith('/robots.txt')) {
      return new Response('Forbidden', {
        status: 403,
        headers: { 'Cache-Control': 'public, max-age=86400', 'Content-Type': 'text/plain' },
      });
    }

    if (REDIRECT_HOSTS.has(url.hostname.toLowerCase())) {
      const target = `https://${CANONICAL_HOST}${url.pathname}${url.search}`;
      return new Response(null, {
        status: 301,
        headers: {
          Location: target,
          'Cache-Control': 'public, max-age=86400, s-maxage=604800',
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

    if (url.pathname === '/api/skins' || url.pathname.startsWith('/api/skins/')) {
      try { return await handleSkinsHttp(request, env, url, getStatsStub(env)); }
      catch { return json({ ok: false, error: 'skins_api_error' }, 500); }
    }

    if (url.pathname === '/api/review/start') {
      try { return await handleStart(request, env, url); }
      catch { return json({ ok: false, error: 'internal' }, 500); }
    }
    if (url.pathname === '/api/auth/discord/callback') {
      try { return await handleCallback(request, env, url); }
      catch { return redirect(withResult('/', 'error', 'internal'), true); }
    }
    if ((url.pathname === '/api/reviews' || url.pathname === '/api/reviews/') && request.method === 'GET') {
      const stub = getStatsStub(env);
      const slug = (url.searchParams.get('slug') || '').trim().toLowerCase();
      if (!stub) {
        return slug
          ? json({ ok: true, slug, totalRatings: 0, averageRating: 0, reviews: [] })
          : json({ ok: true, projects: {} });
      }
      try {
        const target = slug
          ? `https://stats.internal/dynamic-reviews?slug=${encodeURIComponent(slug)}`
          : 'https://stats.internal/dynamic-reviews-summary';
        return await stub.fetch(target, { method: 'GET' });
      } catch {
        return json({ ok: false, error: 'reviews_error' }, 500);
      }
    }
    if (url.pathname === '/api/reviews/summary' && request.method === 'GET') {
      const stub = getStatsStub(env);
      if (!stub) return json({ ok: true, projects: {} });
      try { return await stub.fetch('https://stats.internal/dynamic-reviews-summary', { method: 'GET' }); }
      catch { return json({ ok: true, projects: {} }); }
    }
    if (url.pathname === '/api/review/status') {
      return json({ ok: true, enabled: hasDiscordAuth(env) });
    }
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/') {
      if (url.pathname === '/dynamic-review' && request.method === 'POST') {
      let body = {};
      try { body = await request.json(); } catch {}
      const slug = String(body.slug || '').trim().toLowerCase();
      const authorId = String(body.authorId || '').trim();
      const authorName = String(body.authorName || 'Discord User').trim().slice(0, 40) || 'Discord User';
      const authorAvatar = String(body.authorAvatar || '').trim().slice(0, 64);
      const rating = Math.max(0, Math.min(100, Math.round(Number(body.rating) || 0)));
      const text = String(body.text || '').trim().slice(0, MAX_TEXT);
      if (!VALID_SLUG_RE.test(slug) || !/^\d{15,22}$/.test(authorId) || text.length < MIN_TEXT) {
        return json({ ok: false, error: 'invalid_review' }, 400);
      }
      const existing = this.ctx.storage.sql.exec(
        'SELECT 1 FROM dynamic_reviews WHERE slug = ? AND author_id = ? LIMIT 1',
        slug,
        authorId
      ).toArray();
      const updated = existing.length > 0;
      if (updated) {
        this.ctx.storage.sql.exec(
          `UPDATE dynamic_reviews
           SET author_name = ?, author_avatar = ?, rating = ?, text = ?, updated_at = ?
           WHERE slug = ? AND author_id = ?`,
          authorName,
          authorAvatar,
          rating,
          text,
          now,
          slug,
          authorId
        );
      } else {
        this.ctx.storage.sql.exec(
          `INSERT INTO dynamic_reviews (slug, author_id, author_name, author_avatar, rating, text, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          slug,
          authorId,
          authorName,
          authorAvatar,
          rating,
          text,
          now,
          now
        );
      }
      return json({ ok: true, updated, slug });
    }

    if (url.pathname === '/dynamic-reviews' && request.method === 'GET') {
      const slug = String(url.searchParams.get('slug') || '').trim().toLowerCase();
      if (!VALID_SLUG_RE.test(slug)) return json({ ok: false, error: 'bad_slug' }, 400);
      const rows = this.ctx.storage.sql.exec(
        `SELECT author_id, author_name, author_avatar, rating, text, created_at, updated_at
         FROM dynamic_reviews
         WHERE slug = ?
         ORDER BY updated_at DESC
         LIMIT 50`,
        slug
      ).toArray();
      const totalRatings = rows.length;
      const sum = rows.reduce((acc, r) => acc + Number(r.rating || 0), 0);
      const averageRating = totalRatings > 0 ? Math.round(sum / totalRatings) : 0;
      const reviews = rows.map((r) => ({
        authorId: String(r.author_id),
        authorName: String(r.author_name),
        avatarUrl: r.author_avatar
          ? `https://cdn.discordapp.com/avatars/${encodeURIComponent(String(r.author_id))}/${encodeURIComponent(String(r.author_avatar))}.png?size=64`
          : '',
        rating: Number(r.rating || 0),
        text: String(r.text || ''),
        createdAt: new Date(Number(r.created_at || now)).toISOString(),
        updatedAt: new Date(Number(r.updated_at || now)).toISOString(),
      }));
      return json({ ok: true, slug, totalRatings, averageRating, reviews }, 200, {
        'Cache-Control': 'no-store',
      });
    }

    if (url.pathname === '/dynamic-reviews-summary' && request.method === 'GET') {
      const rows = this.ctx.storage.sql.exec(
        `SELECT slug, COUNT(*) AS cnt, AVG(rating) AS avg_rating
         FROM dynamic_reviews
         GROUP BY slug`
      ).toArray();
      const projects = {};
      for (const r of rows) {
        if (!r.slug) continue;
        projects[String(r.slug)] = {
          totalRatings: Number(r.cnt || 0),
          averageRating: Math.round(Number(r.avg_rating || 0)),
        };
      }
      return json({ ok: true, projects }, 200, {
        'Cache-Control': 'public, max-age=15, s-maxage=30',
      });
    }

    return json({ ok: false, error: 'not_found' }, 404);
    }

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
          'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        },
      });
    }

    if (
      request.method === 'GET' &&
      url.pathname === '/' &&
      !url.searchParams.has('mlreview') &&
      !SEARCH_CRAWLER_RE.test(ua)
    ) {
      const savedLang = (getCookie(request, 'ml_lang') || '').toLowerCase();
      if (!savedLang) {
        const preferred = detectPreferredLang(request);
        if (preferred && preferred !== 'uk' && SUPPORTED_SITE_LANGS.has(preferred)) {
          return new Response(null, {
            status: 302,
            headers: {
              Location: `/${preferred}/${url.search}`,
              'Cache-Control': 'private, no-store',
              Vary: 'Accept-Language, Cookie',
            },
          });
        }
      }
    }

    const isCacheable = (request.method === 'GET' || request.method === 'HEAD') && !url.searchParams.has('mlreview');
    if (isCacheable && typeof caches !== 'undefined' && caches.default) {
      const cacheKey = new Request(url.toString(), { method: 'GET' });
      const cached = await caches.default.match(cacheKey);
      if (cached) {
        if (url.pathname === '/') {
          const h = new Headers(cached.headers);
          h.set('Cache-Control', 'private, max-age=120');
          h.set('Vary', 'Accept-Language, Cookie');
          return new Response(request.method === 'HEAD' ? null : cached.body, { status: cached.status, headers: h });
        }
        return request.method === 'HEAD'
          ? new Response(null, { status: cached.status, headers: cached.headers })
          : cached;
      }

      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.ok) {
        const headers = new Headers(assetRes.headers);
        const isImmutable = url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/fonts/') || /\.(jpg|jpeg|png|webp|svg|woff2|woff|otf)$/i.test(url.pathname);
        const isDataOrScript = url.pathname.startsWith('/data/') || url.pathname.startsWith('/scripts/') || url.pathname.startsWith('/i18n/');
        if (isImmutable) {
          headers.set('Cache-Control', 'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400');
        } else if (isDataOrScript) {
          headers.set('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
        } else {
          headers.set('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
        }
        const toCache = new Response(assetRes.body, { status: assetRes.status, headers });
        if (request.method === 'GET') {
          ctx.waitUntil(caches.default.put(cacheKey, toCache.clone()));
        }
        if (url.pathname === '/') {
          const clientHeaders = new Headers(headers);
          clientHeaders.set('Cache-Control', 'private, max-age=120');
          clientHeaders.set('Vary', 'Accept-Language, Cookie');
          return new Response(request.method === 'HEAD' ? null : toCache.body, { status: toCache.status, headers: clientHeaders });
        }
        return toCache;
      }
      const langProjMatch = url.pathname.match(/^\/([a-z]{2})\/project\/([^/]+)\/$/i);
      if (assetRes.status === 404 && langProjMatch) {
        const [, reqLang, projSlug] = langProjMatch;
        const target = reqLang.toLowerCase() === 'uk'
          ? `/project/${projSlug}/${url.search}`
          : `/en/project/${projSlug}/${url.search}`;
        const redir = new Response(null, {
          status: 301,
          headers: { Location: target, 'Cache-Control': 'public, max-age=86400, s-maxage=604800' },
        });
        if (request.method === 'GET') {
          ctx.waitUntil(caches.default.put(cacheKey, redir.clone()));
        }
        return redir;
      }
      return assetRes;
    }

    return env.ASSETS.fetch(request);
  },
};
