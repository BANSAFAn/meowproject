const enc = new TextEncoder();
const dec = new TextDecoder();

const SKIN_SESSION_COOKIE = 'ml_skin_session';
const SKIN_SESSION_TTL_SEC = 60 * 60 * 24 * 7;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 14;
const SESSION_JOIN_TTL_MS = 1000 * 60 * 2;
const MAX_PNG_BYTES = 256 * 1024;
const PBKDF2_ITERATIONS = 100000;
const PNG_SIG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;
const UUID_CLEAN_RE = /^[0-9a-f]{32}$/i;
const GITHUB_SKINS_CDN = 'https://cdn.jsdelivr.net/gh/BANSAFAn/meow-skins@main';
const ALLOWED_TEX_HOSTS = new Set([
  'textures.minecraft.net',
  'skinsystem.ely.by',
  'ely.by',
  'littleskin.cn',
  'cdn.jsdelivr.net',
  'raw.githubusercontent.com',
]);
const AUTH_ATTEMPTS = new Map();
const AUTH_WINDOW_MS = 5 * 60 * 1000;
const AUTH_MAX_FAILS = 10;

function isAuthRateLimited(key, now) {
  const rec = AUTH_ATTEMPTS.get(key);
  if (!rec || now > rec.resetAt) return false;
  return rec.fails >= AUTH_MAX_FAILS;
}

function recordAuthFail(key, now) {
  const rec = AUTH_ATTEMPTS.get(key);
  if (!rec || now > rec.resetAt) {
    AUTH_ATTEMPTS.set(key, { fails: 1, resetAt: now + AUTH_WINDOW_MS });
  } else {
    rec.fails += 1;
  }
}

function clearAuthFails(key) {
  AUTH_ATTEMPTS.delete(key);
}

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

function bufToB64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin);
}

function b64ToBuf(b64) {
  const bin = atob(String(b64 || ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToHex(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let out = '';
  for (let i = 0; i < arr.length; i++) out += arr[i].toString(16).padStart(2, '0');
  return out;
}

function hexToBytes(hex) {
  const clean = String(hex || '').replace(/[^0-9a-f]/gi, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function cleanUuid(u) {
  return String(u || '').replace(/-/g, '').toLowerCase();
}

function formatUuid(u) {
  const c = cleanUuid(u);
  if (c.length !== 32) return c;
  return `${c.slice(0, 8)}-${c.slice(8, 12)}-${c.slice(12, 16)}-${c.slice(16, 20)}-${c.slice(20)}`;
}

async function sha256Hex(input) {
  const bytes = typeof input === 'string' ? enc.encode(input) : new Uint8Array(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return bytesToHex(digest);
}

async function deterministicUuid(name) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(`MeowSkins:${name}`))).slice(0, 16);
  hash[6] = (hash[6] & 0x0f) | 0x40;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  return bytesToHex(hash);
}

async function hmacSign(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return b64urlEncode(sig);
}

async function hmacVerify(secret, data, signature) {
  const expected = await hmacSign(secret, data);
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

export async function createSkinSessionCookie(secret, user) {
  const payload = b64urlEncode(
    JSON.stringify({
      id: String(user.id),
      name: String(user.name || 'user').slice(0, 40),
      avatar: String(user.avatar || ''),
      e: Date.now() + SKIN_SESSION_TTL_SEC * 1000,
    })
  );
  const sig = await hmacSign(secret, payload);
  return `${SKIN_SESSION_COOKIE}=${payload}.${sig}; Path=/api/skins; HttpOnly; Secure; SameSite=Lax; Max-Age=${SKIN_SESSION_TTL_SEC}`;
}

export async function readSkinSession(request, secret) {
  const header = request.headers.get('Cookie') || '';
  let raw = '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === SKIN_SESSION_COOKIE) {
      raw = v.join('=');
      break;
    }
  }
  if (!raw || !raw.includes('.') || !secret) return null;
  const [payload, sig] = raw.split('.');
  if (!(await hmacVerify(secret, payload, sig))) return null;
  try {
    const parsed = JSON.parse(b64urlDecodeToString(payload));
    if (!parsed || !parsed.id || !parsed.e || Date.now() > parsed.e) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSkinSessionCookie() {
  return `${SKIN_SESSION_COOKIE}=; Path=/api/skins; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

async function hashPassword(password, saltHex) {
  const salt = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const keyMat = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMat,
    256
  );
  return {
    saltHex: bytesToHex(salt),
    hashHex: bytesToHex(bits),
  };
}

function timingSafeEq(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function randomHex(bytes = 16) {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

function generateTwoFaCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function parseAuthUsername(raw) {
  const trimmed = String(raw || '').trim();
  const idx = trimmed.lastIndexOf('-');
  if (idx <= 0) return { nick: trimmed.toLowerCase(), code: '' };
  return {
    nick: trimmed.slice(0, idx).trim().toLowerCase(),
    code: trimmed.slice(idx + 1).trim().toUpperCase(),
  };
}

function parsePngDimensions(bytes) {
  if (!bytes || bytes.length < 24) return null;
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== PNG_SIG[i]) return null;
  }
  if (bytes[12] !== 73 || bytes[13] !== 72 || bytes[14] !== 68 || bytes[15] !== 82) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
  };
}

function toPem(derBytes, label) {
  const b64 = bufToB64(derBytes);
  const lines = b64.match(/.{1,64}/g) || [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----\n`;
}

function corsJson(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Expose-Headers': 'X-Authlib-Injector-API-Location',
      ...extraHeaders,
    },
  });
}

function yggError(error, errorMessage, status = 403) {
  return corsJson({ error, errorMessage }, status);
}

export function ensureSkinsSchema(sql) {
  sql.exec(`
    CREATE TABLE IF NOT EXISTS skin_accounts (
      uuid TEXT PRIMARY KEY,
      nickname TEXT NOT NULL,
      nick_lower TEXT NOT NULL UNIQUE,
      discord_id TEXT NOT NULL UNIQUE,
      discord_name TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      model TEXT NOT NULL DEFAULT 'classic',
      skin_hash TEXT NOT NULL DEFAULT '',
      cape_hash TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);
  sql.exec(`
    CREATE TABLE IF NOT EXISTS skin_textures (
      hash TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      data_b64 TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )
  `);
  sql.exec(`
    CREATE TABLE IF NOT EXISTS skin_tokens (
      access_token TEXT PRIMARY KEY,
      client_token TEXT NOT NULL,
      uuid TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    )
  `);
  sql.exec(`
    CREATE TABLE IF NOT EXISTS skin_sessions (
      server_id TEXT NOT NULL,
      uuid TEXT NOT NULL,
      ip TEXT NOT NULL DEFAULT '',
      expires_at INTEGER NOT NULL,
      PRIMARY KEY (server_id, uuid)
    )
  `);
  sql.exec(`
    CREATE TABLE IF NOT EXISTS skin_keys (
      id TEXT PRIMARY KEY,
      public_pem TEXT NOT NULL,
      private_jwk TEXT NOT NULL
    )
  `);
  sql.exec(`
    CREATE TABLE IF NOT EXISTS skin_ext_cache (
      uuid TEXT PRIMARY KEY,
      nickname TEXT NOT NULL,
      nick_lower TEXT NOT NULL,
      skin_url TEXT NOT NULL DEFAULT '',
      cape_url TEXT NOT NULL DEFAULT '',
      model TEXT NOT NULL DEFAULT 'classic',
      service TEXT NOT NULL DEFAULT '',
      expires_at INTEGER NOT NULL
    )
  `);
  try { sql.exec('ALTER TABLE skin_accounts ADD COLUMN twofa_enabled INTEGER NOT NULL DEFAULT 0'); } catch {}
  try { sql.exec("ALTER TABLE skin_accounts ADD COLUMN twofa_salt TEXT NOT NULL DEFAULT ''"); } catch {}
  try { sql.exec("ALTER TABLE skin_accounts ADD COLUMN twofa_hash TEXT NOT NULL DEFAULT ''"); } catch {}
  try { sql.exec('ALTER TABLE skin_accounts ADD COLUMN twofa_updated_at INTEGER NOT NULL DEFAULT 0'); } catch {}
}

async function getOrCreateSigningKeys(sql) {
  const rows = sql.exec("SELECT public_pem, private_jwk FROM skin_keys WHERE id = 'main' LIMIT 1").toArray();
  if (rows.length > 0) {
    const privateKey = await crypto.subtle.importKey(
      'jwk',
      JSON.parse(String(rows[0].private_jwk)),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-1' },
      false,
      ['sign']
    );
    return {
      publicPem: String(rows[0].public_pem),
      privateKey,
    };
  }
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-1',
    },
    true,
    ['sign', 'verify']
  );
  const spki = await crypto.subtle.exportKey('spki', pair.publicKey);
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const publicPem = toPem(spki, 'PUBLIC KEY');
  sql.exec(
    "INSERT OR REPLACE INTO skin_keys (id, public_pem, private_jwk) VALUES ('main', ?, ?)",
    publicPem,
    JSON.stringify(jwk)
  );
  return { publicPem, privateKey: pair.privateKey };
}

async function signTextureValue(sql, valueB64) {
  const { privateKey } = await getOrCreateSigningKeys(sql);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, enc.encode(valueB64));
  return bufToB64(sig);
}

async function buildSignedProfile(sql, row, origin, includeUnsigned = false) {
  const textures = {};
  if (row.skin_hash) {
    textures.SKIN = {
      url: `${origin}/api/skins/textures/${row.skin_hash}.png`,
      metadata: { model: row.model === 'slim' ? 'slim' : 'default' },
    };
  }
  if (row.cape_hash) {
    textures.CAPE = {
      url: `${origin}/api/skins/textures/${row.cape_hash}.png`,
    };
  }
  const value = bufToB64(
    enc.encode(
      JSON.stringify({
        timestamp: Date.now(),
        profileId: String(row.uuid),
        profileName: String(row.nickname),
        textures,
      })
    )
  );
  const prop = { name: 'textures', value };
  if (!includeUnsigned) {
    prop.signature = await signTextureValue(sql, value);
  }
  return {
    id: String(row.uuid),
    name: String(row.nickname),
    properties: [prop],
  };
}

function publicAccountView(row, origin) {
  return {
    uuid: String(row.uuid),
    formattedUuid: formatUuid(row.uuid),
    nickname: String(row.nickname),
    model: String(row.model || 'classic'),
    hasSkin: Boolean(row.skin_hash),
    hasCape: Boolean(row.cape_hash),
    skinUrl: row.skin_hash ? `${origin}/api/skins/textures/${row.skin_hash}.png` : '',
    capeUrl: row.cape_hash ? `${origin}/api/skins/textures/${row.cape_hash}.png` : '',
    twofaEnabled: Boolean(Number(row.twofa_enabled || 0)),
    twofaUpdatedAt: row.twofa_updated_at ? new Date(Number(row.twofa_updated_at)).toISOString() : '',
    updatedAt: new Date(Number(row.updated_at || Date.now())).toISOString(),
  };
}

export async function handleSkinsDO(request, sql) {
  const url = new URL(request.url);
  const now = Date.now();
  const origin = url.searchParams.get('origin') || 'https://meowlab.fun';

  if (url.pathname === '/skins/meta' && request.method === 'GET') {
    const { publicPem } = await getOrCreateSigningKeys(sql);
    const domain = (() => {
      try { return new URL(origin).hostname; } catch { return 'meowlab.fun'; }
    })();
    return corsJson({
      meta: {
        serverName: 'MeowSkins (MeowLab)',
        implementationName: 'meow-skins-api',
        implementationVersion: '1.1.0',
        links: {
          homepage: `${origin}/skins/`,
          register: `${origin}/skins/`,
        },
        'feature.non_email_login': true,
      },
      skinDomains: [
        domain,
        `*.${domain}`,
        'cdn.jsdelivr.net',
        'raw.githubusercontent.com',
        'textures.minecraft.net',
        'ely.by',
        'skinsystem.ely.by',
        'littleskin.cn',
      ],
      signaturePublickey: publicPem,
    });
  }

  if (url.pathname === '/skins/accounts' && request.method === 'GET') {
    const rows = sql.exec(
      'SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts ORDER BY updated_at DESC LIMIT 100'
    ).toArray();
    return corsJson({
      ok: true,
      total: rows.length,
      accounts: rows.map((r) => publicAccountView(r, origin)),
    });
  }

  if (url.pathname === '/skins/by-discord' && request.method === 'GET') {
    const discordId = url.searchParams.get('discordId') || '';
    const rows = sql.exec(
      'SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts WHERE discord_id = ? LIMIT 1',
      discordId
    ).toArray();
    return corsJson({
      ok: true,
      account: rows.length ? publicAccountView(rows[0], origin) : null,
    });
  }

  if (url.pathname === '/skins/account-upsert' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const discordId = String(body.discordId || '').trim();
    const discordName = String(body.discordName || '').trim().slice(0, 40);
    const nickname = String(body.nickname || '').trim();
    const nickLower = nickname.toLowerCase();
    const password = String(body.password || '');
    const model = body.model === 'slim' ? 'slim' : 'classic';

    if (!/^\d{15,22}$/.test(discordId)) return corsJson({ ok: false, error: 'unauthorized' }, 401);
    if (!NICK_RE.test(nickname)) return corsJson({ ok: false, error: 'bad_nickname' }, 400);

    const existingNick = sql.exec(
      'SELECT uuid, discord_id FROM skin_accounts WHERE nick_lower = ? LIMIT 1',
      nickLower
    ).toArray();
    if (existingNick.length && String(existingNick[0].discord_id) !== discordId) {
      return corsJson({ ok: false, error: 'nickname_taken' }, 409);
    }

    const mine = sql.exec(
      'SELECT uuid, password_salt, password_hash, skin_hash, cape_hash, twofa_enabled, twofa_salt, twofa_hash, twofa_updated_at, created_at FROM skin_accounts WHERE discord_id = ? LIMIT 1',
      discordId
    ).toArray();

    if (!mine.length) {
      if (password.length < 6 || password.length > 128) {
        return corsJson({ ok: false, error: 'password_short' }, 400);
      }
      const { saltHex, hashHex } = await hashPassword(password);
      const uuid = await deterministicUuid(nickname);
      sql.exec(
        `INSERT INTO skin_accounts
         (uuid, nickname, nick_lower, discord_id, discord_name, password_salt, password_hash, model, skin_hash, cape_hash, twofa_enabled, twofa_salt, twofa_hash, twofa_updated_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', 0, '', '', 0, ?, ?)`,
        uuid,
        nickname,
        nickLower,
        discordId,
        discordName,
        saltHex,
        hashHex,
        model,
        now,
        now
      );
      const row = sql.exec('SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts WHERE uuid = ? LIMIT 1', uuid).toArray()[0];
      return corsJson({ ok: true, created: true, account: publicAccountView(row, origin) });
    }

    const cur = mine[0];
    let saltHex = String(cur.password_salt);
    let hashHex = String(cur.password_hash);
    let twofaSalt = String(cur.twofa_salt || '');
    let twofaHash = String(cur.twofa_hash || '');
    let twofaUpdatedAt = Number(cur.twofa_updated_at || 0);
    let rotatedTwofaCode = '';
    if (password.length > 0) {
      if (password.length < 6 || password.length > 128) {
        return corsJson({ ok: false, error: 'password_short' }, 400);
      }
      const next = await hashPassword(password);
      saltHex = next.saltHex;
      hashHex = next.hashHex;
      if (Number(cur.twofa_enabled || 0) === 1) {
        rotatedTwofaCode = generateTwoFaCode();
        const tf = await hashPassword(rotatedTwofaCode);
        twofaSalt = tf.saltHex;
        twofaHash = tf.hashHex;
        twofaUpdatedAt = now;
      }
      sql.exec('DELETE FROM skin_tokens WHERE uuid = ?', String(cur.uuid));
    }

    sql.exec(
      `UPDATE skin_accounts
       SET nickname = ?, nick_lower = ?, discord_name = ?, password_salt = ?, password_hash = ?, model = ?, twofa_salt = ?, twofa_hash = ?, twofa_updated_at = ?, updated_at = ?
       WHERE discord_id = ?`,
      nickname,
      nickLower,
      discordName,
      saltHex,
      hashHex,
      model,
      twofaSalt,
      twofaHash,
      twofaUpdatedAt,
      now,
      discordId
    );
    const row = sql.exec('SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts WHERE discord_id = ? LIMIT 1', discordId).toArray()[0];
    const out = { ok: true, updated: true, account: publicAccountView(row, origin) };
    if (rotatedTwofaCode) {
      out.rotatedTwofaCode = rotatedTwofaCode;
      out.loginFormat = `${String(row.nickname)}-${rotatedTwofaCode}`;
    }
    return corsJson(out);
  }

  if (url.pathname === '/skins/twofa' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const discordId = String(body.discordId || '').trim();
    const action = String(body.action || '').trim().toLowerCase();
    if (!/^\d{15,22}$/.test(discordId)) return corsJson({ ok: false, error: 'unauthorized' }, 401);
    const mine = sql.exec(
      'SELECT uuid, nickname FROM skin_accounts WHERE discord_id = ? LIMIT 1',
      discordId
    ).toArray();
    if (!mine.length) return corsJson({ ok: false, error: 'no_account' }, 404);
    const acc = mine[0];

    if (action === 'disable') {
      sql.exec(
        "UPDATE skin_accounts SET twofa_enabled = 0, twofa_salt = '', twofa_hash = '', twofa_updated_at = 0, updated_at = ? WHERE discord_id = ?",
        now,
        discordId
      );
      sql.exec('DELETE FROM skin_tokens WHERE uuid = ?', String(acc.uuid));
      const row = sql.exec('SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts WHERE discord_id = ? LIMIT 1', discordId).toArray()[0];
      return corsJson({ ok: true, disabled: true, account: publicAccountView(row, origin) });
    }

    if (action === 'enable' || action === 'regenerate') {
      const code = generateTwoFaCode();
      const tf = await hashPassword(code);
      sql.exec(
        'UPDATE skin_accounts SET twofa_enabled = 1, twofa_salt = ?, twofa_hash = ?, twofa_updated_at = ?, updated_at = ? WHERE discord_id = ?',
        tf.saltHex,
        tf.hashHex,
        now,
        now,
        discordId
      );
      sql.exec('DELETE FROM skin_tokens WHERE uuid = ?', String(acc.uuid));
      const row = sql.exec('SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts WHERE discord_id = ? LIMIT 1', discordId).toArray()[0];
      return corsJson({
        ok: true,
        twofaCode: code,
        loginFormat: `${String(row.nickname)}-${code}`,
        account: publicAccountView(row, origin),
      });
    }

    return corsJson({ ok: false, error: 'bad_action' }, 400);
  }

  if (url.pathname === '/skins/account-delete' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const discordId = String(body.discordId || '').trim();
    if (!/^\d{15,22}$/.test(discordId)) return corsJson({ ok: false, error: 'unauthorized' }, 401);
    const mine = sql.exec('SELECT uuid FROM skin_accounts WHERE discord_id = ? LIMIT 1', discordId).toArray();
    if (mine.length) {
      const uuid = String(mine[0].uuid);
      sql.exec('DELETE FROM skin_tokens WHERE uuid = ?', uuid);
      sql.exec('DELETE FROM skin_sessions WHERE uuid = ?', uuid);
      sql.exec('DELETE FROM skin_accounts WHERE discord_id = ?', discordId);
    }
    return corsJson({ ok: true, deleted: true });
  }

  if (url.pathname === '/skins/texture-upload' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const discordId = String(body.discordId || '').trim();
    const kind = body.kind === 'cape' ? 'cape' : 'skin';
    const dataB64 = String(body.dataB64 || '').replace(/^data:image\/png;base64,/i, '').trim();
    if (!/^\d{15,22}$/.test(discordId)) return corsJson({ ok: false, error: 'unauthorized' }, 401);

    const mine = sql.exec('SELECT uuid FROM skin_accounts WHERE discord_id = ? LIMIT 1', discordId).toArray();
    if (!mine.length) return corsJson({ ok: false, error: 'no_account' }, 404);

    let bytes;
    try { bytes = b64ToBuf(dataB64); } catch { return corsJson({ ok: false, error: 'bad_png' }, 400); }
    if (!bytes.length || bytes.length > MAX_PNG_BYTES) return corsJson({ ok: false, error: 'bad_size' }, 400);
    const dims = parsePngDimensions(bytes);
    if (!dims) return corsJson({ ok: false, error: 'bad_png' }, 400);
    const valid =
      kind === 'skin'
        ? (dims.width === 64 && (dims.height === 64 || dims.height === 32))
        : ((dims.width === 64 && dims.height === 32) || (dims.width === 22 && dims.height === 17));
    if (!valid) return corsJson({ ok: false, error: 'bad_dimensions', width: dims.width, height: dims.height }, 400);

    const hash = await sha256Hex(bytes);
    sql.exec(
      'INSERT OR IGNORE INTO skin_textures (hash, kind, data_b64, created_at) VALUES (?, ?, ?, ?)',
      hash,
      kind,
      dataB64,
      now
    );
    const col = kind === 'cape' ? 'cape_hash' : 'skin_hash';
    sql.exec(`UPDATE skin_accounts SET ${col} = ?, updated_at = ? WHERE discord_id = ?`, hash, now, discordId);
    const row = sql.exec('SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts WHERE discord_id = ? LIMIT 1', discordId).toArray()[0];
    return corsJson({ ok: true, kind, hash, account: publicAccountView(row, origin) });
  }

  if (url.pathname === '/skins/texture-delete' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const discordId = String(body.discordId || '').trim();
    const kind = body.kind === 'cape' ? 'cape' : 'skin';
    const col = kind === 'cape' ? 'cape_hash' : 'skin_hash';
    sql.exec(`UPDATE skin_accounts SET ${col} = '', updated_at = ? WHERE discord_id = ?`, now, discordId);
    const rows = sql.exec('SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts WHERE discord_id = ? LIMIT 1', discordId).toArray();
    return corsJson({ ok: true, account: rows.length ? publicAccountView(rows[0], origin) : null });
  }

  if (url.pathname === '/skins/texture-get' && request.method === 'GET') {
    const hash = String(url.searchParams.get('hash') || '').toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(hash)) return new Response('Not found', { status: 404 });
    const rows = sql.exec('SELECT data_b64 FROM skin_textures WHERE hash = ? LIMIT 1', hash).toArray();
    if (!rows.length) return new Response('Not found', { status: 404 });
    const bytes = b64ToBuf(String(rows[0].data_b64));
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (url.pathname === '/skins/lookup' && request.method === 'GET') {
    const nick = String(url.searchParams.get('nick') || '').trim().toLowerCase();
    const uuid = cleanUuid(url.searchParams.get('uuid') || '');
    const rows = uuid
      ? sql.exec('SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts WHERE uuid = ? LIMIT 1', uuid).toArray()
      : sql.exec('SELECT uuid, nickname, model, skin_hash, cape_hash, twofa_enabled, twofa_updated_at, updated_at FROM skin_accounts WHERE nick_lower = ? LIMIT 1', nick).toArray();
    if (!rows.length) return corsJson({ ok: false, found: false }, 404);
    const unsigned = url.searchParams.get('unsigned') === 'true';
    const profile = await buildSignedProfile(sql, rows[0], origin, unsigned);
    return corsJson({ ok: true, found: true, account: publicAccountView(rows[0], origin), profile });
  }

  if (url.pathname === '/skins/authenticate' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const { nick, code } = parseAuthUsername(body.username);
    const password = String(body.password || '');
    const clientToken = String(body.clientToken || randomHex(16));
    const rateKey = `nick:${nick}`;
    if (isAuthRateLimited(rateKey, now)) {
      return yggError('ForbiddenOperationException', 'Too many failed login attempts. Try again in 5 minutes.', 429);
    }
    const rows = sql.exec(
      'SELECT uuid, nickname, password_salt, password_hash, model, skin_hash, cape_hash, twofa_enabled, twofa_salt, twofa_hash, updated_at FROM skin_accounts WHERE nick_lower = ? LIMIT 1',
      nick
    ).toArray();
    if (!rows.length) {
      recordAuthFail(rateKey, now);
      return yggError('ForbiddenOperationException', 'Invalid credentials. Invalid username or password.', 403);
    }
    const row = rows[0];
    const check = await hashPassword(password, String(row.password_salt));
    if (!timingSafeEq(check.hashHex, String(row.password_hash))) {
      recordAuthFail(rateKey, now);
      return yggError('ForbiddenOperationException', 'Invalid credentials. Invalid username or password.', 403);
    }
    if (Number(row.twofa_enabled || 0) === 1) {
      if (!code) {
        recordAuthFail(rateKey, now);
        return yggError('ForbiddenOperationException', 'Two-factor authentication is enabled. Use username format: nickname-CODE.', 403);
      }
      const tfCheck = await hashPassword(code, String(row.twofa_salt || ''));
      if (!timingSafeEq(tfCheck.hashHex, String(row.twofa_hash || ''))) {
        recordAuthFail(rateKey, now);
        return yggError('ForbiddenOperationException', 'Invalid credentials or 2FA code.', 403);
      }
    }
    clearAuthFails(rateKey);
    const accessToken = randomHex(24);
    sql.exec('DELETE FROM skin_tokens WHERE expires_at < ?', now);
    sql.exec(
      'INSERT INTO skin_tokens (access_token, client_token, uuid, expires_at) VALUES (?, ?, ?, ?)',
      accessToken,
      clientToken,
      String(row.uuid),
      now + TOKEN_TTL_MS
    );
    const profile = { id: String(row.uuid), name: String(row.nickname) };
    const out = {
      accessToken,
      clientToken,
      availableProfiles: [profile],
      selectedProfile: profile,
    };
    if (body.requestUser) out.user = { id: String(row.uuid), username: String(row.nickname), properties: [] };
    return corsJson(out);
  }

  if (url.pathname === '/skins/refresh' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const oldToken = String(body.accessToken || '');
    const clientToken = String(body.clientToken || '');
    const tRows = sql.exec('SELECT uuid, client_token, expires_at FROM skin_tokens WHERE access_token = ? LIMIT 1', oldToken).toArray();
    if (!tRows.length || Number(tRows[0].expires_at) < now) {
      return yggError('ForbiddenOperationException', 'Invalid token.', 403);
    }
    if (clientToken && String(tRows[0].client_token) !== clientToken) {
      return yggError('ForbiddenOperationException', 'Invalid client token.', 403);
    }
    const uuid = String(tRows[0].uuid);
    const aRows = sql.exec('SELECT uuid, nickname FROM skin_accounts WHERE uuid = ? LIMIT 1', uuid).toArray();
    if (!aRows.length) return yggError('ForbiddenOperationException', 'Account not found.', 403);
    const newAccess = randomHex(24);
    const keepClient = clientToken || String(tRows[0].client_token);
    sql.exec('DELETE FROM skin_tokens WHERE access_token = ?', oldToken);
    sql.exec(
      'INSERT INTO skin_tokens (access_token, client_token, uuid, expires_at) VALUES (?, ?, ?, ?)',
      newAccess,
      keepClient,
      uuid,
      now + TOKEN_TTL_MS
    );
    const profile = { id: uuid, name: String(aRows[0].nickname) };
    const out = { accessToken: newAccess, clientToken: keepClient, selectedProfile: profile };
    if (body.requestUser) out.user = { id: uuid, username: String(aRows[0].nickname), properties: [] };
    return corsJson(out);
  }

  if (url.pathname === '/skins/validate' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const accessToken = String(body.accessToken || '');
    const clientToken = String(body.clientToken || '');
    const tRows = sql.exec('SELECT client_token, expires_at FROM skin_tokens WHERE access_token = ? LIMIT 1', accessToken).toArray();
    if (!tRows.length || Number(tRows[0].expires_at) < now) {
      return yggError('ForbiddenOperationException', 'Invalid token.', 403);
    }
    if (clientToken && String(tRows[0].client_token) !== clientToken) {
      return yggError('ForbiddenOperationException', 'Invalid token.', 403);
    }
    return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
  }

  if (url.pathname === '/skins/invalidate' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    if (body.accessToken) sql.exec('DELETE FROM skin_tokens WHERE access_token = ?', String(body.accessToken));
    return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
  }

  if (url.pathname === '/skins/signout' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const { nick } = parseAuthUsername(body.username);
    const password = String(body.password || '');
    const rows = sql.exec('SELECT uuid, password_salt, password_hash FROM skin_accounts WHERE nick_lower = ? LIMIT 1', nick).toArray();
    if (!rows.length) return yggError('ForbiddenOperationException', 'Invalid credentials.', 403);
    const check = await hashPassword(password, String(rows[0].password_salt));
    if (!timingSafeEq(check.hashHex, String(rows[0].password_hash))) {
      return yggError('ForbiddenOperationException', 'Invalid credentials.', 403);
    }
    sql.exec('DELETE FROM skin_tokens WHERE uuid = ?', String(rows[0].uuid));
    return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
  }

  if (url.pathname === '/skins/join' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const accessToken = String(body.accessToken || '');
    const selectedProfile = cleanUuid(body.selectedProfile || '');
    const serverId = String(body.serverId || '');
    const tRows = sql.exec('SELECT uuid, expires_at FROM skin_tokens WHERE access_token = ? LIMIT 1', accessToken).toArray();
    if (!tRows.length || Number(tRows[0].expires_at) < now || String(tRows[0].uuid) !== selectedProfile || !serverId) {
      return yggError('ForbiddenOperationException', 'Invalid token.', 403);
    }
    sql.exec('DELETE FROM skin_sessions WHERE expires_at < ?', now);
    sql.exec(
      'INSERT OR REPLACE INTO skin_sessions (server_id, uuid, ip, expires_at) VALUES (?, ?, ?, ?)',
      serverId,
      selectedProfile,
      String(body.ip || ''),
      now + SESSION_JOIN_TTL_MS
    );
    return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
  }

  if (url.pathname === '/skins/hasJoined' && request.method === 'GET') {
    const username = String(url.searchParams.get('username') || '').trim().toLowerCase();
    const serverId = String(url.searchParams.get('serverId') || '');
    const rows = sql.exec('SELECT uuid, nickname, model, skin_hash, cape_hash, updated_at FROM skin_accounts WHERE nick_lower = ? LIMIT 1', username).toArray();
    if (!rows.length) return new Response(null, { status: 204 });
    const row = rows[0];
    const sRows = sql.exec('SELECT expires_at FROM skin_sessions WHERE server_id = ? AND uuid = ? LIMIT 1', serverId, String(row.uuid)).toArray();
    if (!sRows.length || Number(sRows[0].expires_at) < now) return new Response(null, { status: 204 });
    sql.exec('DELETE FROM skin_sessions WHERE server_id = ? AND uuid = ?', serverId, String(row.uuid));
    return corsJson(await buildSignedProfile(sql, row, origin, false));
  }

  if (url.pathname === '/skins/cache-put' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const uuid = cleanUuid(body.uuid || '');
    const nickname = String(body.nickname || '').trim();
    if (!UUID_CLEAN_RE.test(uuid) || !nickname) return corsJson({ ok: false }, 400);
    sql.exec(
      `INSERT OR REPLACE INTO skin_ext_cache
       (uuid, nickname, nick_lower, skin_url, cape_url, model, service, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      uuid,
      nickname,
      nickname.toLowerCase(),
      String(body.skinUrl || ''),
      String(body.capeUrl || ''),
      body.model === 'slim' ? 'slim' : 'classic',
      String(body.service || ''),
      now + 1000 * 60 * 30
    );
    return corsJson({ ok: true });
  }

  if (url.pathname === '/skins/cache-get' && request.method === 'GET') {
    const uuid = cleanUuid(url.searchParams.get('uuid') || '');
    const nick = String(url.searchParams.get('nick') || '').trim().toLowerCase();
    const rows = uuid
      ? sql.exec('SELECT uuid, nickname, skin_url, cape_url, model, service, expires_at FROM skin_ext_cache WHERE uuid = ? LIMIT 1', uuid).toArray()
      : sql.exec('SELECT uuid, nickname, skin_url, cape_url, model, service, expires_at FROM skin_ext_cache WHERE nick_lower = ? LIMIT 1', nick).toArray();
    if (!rows.length || Number(rows[0].expires_at) < now) return corsJson({ ok: false }, 404);
    const r = rows[0];
    const unsigned = url.searchParams.get('unsigned') === 'true';
    const textures = {};
    if (r.skin_url) {
      textures.SKIN = { url: String(r.skin_url), metadata: { model: r.model === 'slim' ? 'slim' : 'default' } };
    }
    if (r.cape_url) {
      textures.CAPE = { url: String(r.cape_url) };
    }
    const value = bufToB64(
      enc.encode(
        JSON.stringify({
          timestamp: now,
          profileId: String(r.uuid),
          profileName: String(r.nickname),
          textures,
        })
      )
    );
    const prop = { name: 'textures', value };
    if (!unsigned) prop.signature = await signTextureValue(sql, value);
    return corsJson({
      ok: true,
      id: String(r.uuid),
      name: String(r.nickname),
      service: String(r.service || ''),
      profile: { id: String(r.uuid), name: String(r.nickname), properties: [prop] },
    });
  }

  if (url.pathname === '/skins/sign-external' && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch {}
    const uuid = cleanUuid(body.uuid || '');
    const nickname = String(body.nickname || '').trim();
    if (!UUID_CLEAN_RE.test(uuid) || !nickname) return corsJson({ ok: false }, 400);
    const unsigned = Boolean(body.unsigned);
    const textures = {};
    if (body.skinUrl) {
      textures.SKIN = { url: String(body.skinUrl), metadata: { model: body.model === 'slim' ? 'slim' : 'default' } };
    }
    if (body.capeUrl) {
      textures.CAPE = { url: String(body.capeUrl) };
    }
    const value = bufToB64(
      enc.encode(
        JSON.stringify({
          timestamp: now,
          profileId: uuid,
          profileName: nickname,
          textures,
        })
      )
    );
    const prop = { name: 'textures', value };
    if (!unsigned) prop.signature = await signTextureValue(sql, value);
    return corsJson({ ok: true, profile: { id: uuid, name: nickname, properties: [prop] } });
  }

  if (url.pathname === '/skins/bulk-profiles' && request.method === 'POST') {
    let list = [];
    try { list = await request.json(); } catch {}
    if (!Array.isArray(list)) return corsJson([]);
    const found = [];
    for (const rawName of list.slice(0, 20)) {
      const n = String(rawName || '').trim().toLowerCase();
      if (!n) continue;
      const rows = sql.exec('SELECT uuid, nickname FROM skin_accounts WHERE nick_lower = ? LIMIT 1', n).toArray();
      if (rows.length) found.push({ id: String(rows[0].uuid), name: String(rows[0].nickname) });
    }
    return corsJson(found);
  }

  return corsJson({ ok: false, error: 'not_found' }, 404);
}

async function fetchJsonSafe(url, init, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...(init || {}), signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function decodeTexturesProp(profile) {
  const props = Array.isArray(profile?.properties) ? profile.properties : [];
  const texProp = props.find((p) => p && p.name === 'textures' && p.value);
  if (!texProp) return null;
  try {
    const parsed = JSON.parse(b64urlDecodeToString(String(texProp.value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')));
    const skin = parsed?.textures?.SKIN || null;
    const cape = parsed?.textures?.CAPE || null;
    if (!skin && !cape) return null;
    return {
      skinUrl: skin?.url || '',
      capeUrl: cape?.url || '',
      model: skin?.metadata?.model === 'slim' ? 'slim' : 'classic',
    };
  } catch {
    return null;
  }
}

async function resolveFromExternal(nick, customRoot, origin) {
  const encoded = encodeURIComponent(nick);
  const sources = [];
  const wrapProxy = (u) => (u ? `${origin}/api/skins/proxy-tex?url=${encodeURIComponent(u)}` : '');

  const ghData = await fetchJsonSafe(`${GITHUB_SKINS_CDN}/api/customskinloader/${encodeURIComponent(nick.toLowerCase())}.json`);
  if (ghData && (ghData.skins?.default || ghData.skins?.slim || ghData.cape)) {
    const skinUrl = ghData.skins?.slim || ghData.skins?.default || '';
    const capeUrl = ghData.cape || '';
    sources.push({
      service: 'MeowSkins (GitHub)',
      uuid: '',
      nickname: ghData.username || nick,
      model: ghData.skins?.slim ? 'slim' : 'classic',
      skinUrl,
      capeUrl,
      proxySkinUrl: wrapProxy(skinUrl),
      proxyCapeUrl: wrapProxy(capeUrl),
    });
  }

  const mojangId = await fetchJsonSafe(`https://api.mojang.com/users/profiles/minecraft/${encoded}`);
  if (mojangId?.id) {
    const prof = await fetchJsonSafe(`https://sessionserver.mojang.com/session/minecraft/profile/${encodeURIComponent(mojangId.id)}`);
    const tex = decodeTexturesProp(prof);
    if (tex) {
      sources.push({
        service: 'Mojang',
        uuid: cleanUuid(mojangId.id),
        formattedUuid: formatUuid(mojangId.id),
        nickname: mojangId.name || nick,
        ...tex,
        proxySkinUrl: wrapProxy(tex.skinUrl),
        proxyCapeUrl: wrapProxy(tex.capeUrl),
      });
    }
  }

  const elyProf = await fetchJsonSafe(`https://skinsystem.ely.by/profile/${encoded}`);
  const elyTex = decodeTexturesProp(elyProf);
  if (elyTex) {
    sources.push({
      service: 'Ely.by',
      uuid: cleanUuid(elyProf.id || ''),
      formattedUuid: elyProf.id ? formatUuid(elyProf.id) : '',
      nickname: elyProf.name || nick,
      ...elyTex,
      proxySkinUrl: wrapProxy(elyTex.skinUrl),
      proxyCapeUrl: wrapProxy(elyTex.capeUrl),
    });
  } else {
    const elyCsl = await fetchJsonSafe(`https://skinsystem.ely.by/textures/${encoded}`);
    if (elyCsl && (elyCsl.SKIN?.url || elyCsl.CAPE?.url)) {
      const sUrl = elyCsl.SKIN?.url || '';
      const cUrl = elyCsl.CAPE?.url || '';
      sources.push({
        service: 'Ely.by',
        uuid: '',
        formattedUuid: '',
        nickname: nick,
        model: elyCsl.SKIN?.metadata?.model === 'slim' ? 'slim' : 'classic',
        skinUrl: sUrl,
        capeUrl: cUrl,
        proxySkinUrl: wrapProxy(sUrl),
        proxyCapeUrl: wrapProxy(cUrl),
      });
    }
  }

  const lsCsl = await fetchJsonSafe(`https://littleskin.cn/csl/${encoded}.json`);
  if (lsCsl && (lsCsl.skins?.default || lsCsl.skins?.slim || lsCsl.cape)) {
    const skinHash = lsCsl.skins?.slim || lsCsl.skins?.default || '';
    const skinUrl = skinHash ? (skinHash.startsWith('http') ? skinHash : `https://littleskin.cn/textures/${skinHash}`) : '';
    const capeUrl = lsCsl.cape ? (lsCsl.cape.startsWith('http') ? lsCsl.cape : `https://littleskin.cn/textures/${lsCsl.cape}`) : '';
    sources.push({
      service: 'LittleSkin',
      uuid: '',
      formattedUuid: '',
      nickname: lsCsl.username || nick,
      model: lsCsl.skins?.slim ? 'slim' : 'classic',
      skinUrl,
      capeUrl,
      proxySkinUrl: wrapProxy(skinUrl),
      proxyCapeUrl: wrapProxy(capeUrl),
    });
  } else {
    const lsIds = await fetchJsonSafe('https://littleskin.cn/api/yggdrasil/api/profiles/minecraft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([nick]),
    });
    if (Array.isArray(lsIds) && lsIds[0]?.id) {
      const lsProf = await fetchJsonSafe(`https://littleskin.cn/api/yggdrasil/sessionserver/session/minecraft/profile/${encodeURIComponent(lsIds[0].id)}`);
      const lsTex = decodeTexturesProp(lsProf);
      if (lsTex) {
        sources.push({
          service: 'LittleSkin',
          uuid: cleanUuid(lsIds[0].id),
          formattedUuid: formatUuid(lsIds[0].id),
          nickname: lsIds[0].name || nick,
          ...lsTex,
          proxySkinUrl: wrapProxy(lsTex.skinUrl),
          proxyCapeUrl: wrapProxy(lsTex.capeUrl),
        });
      }
    }
  }

  if (customRoot && /^https:\/\/[a-z0-9.-]+/i.test(customRoot)) {
    const root = customRoot.replace(/\/+$/, '');
    const customIds = await fetchJsonSafe(`${root}/api/profiles/minecraft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([nick]),
    });
    if (Array.isArray(customIds) && customIds[0]?.id) {
      const cProf = await fetchJsonSafe(`${root}/sessionserver/session/minecraft/profile/${encodeURIComponent(customIds[0].id)}`);
      const cTex = decodeTexturesProp(cProf);
      if (cTex) {
        sources.push({
          service: 'Custom',
          uuid: cleanUuid(customIds[0].id),
          formattedUuid: formatUuid(customIds[0].id),
          nickname: customIds[0].name || nick,
          ...cTex,
          proxySkinUrl: wrapProxy(cTex.skinUrl),
          proxyCapeUrl: wrapProxy(cTex.capeUrl),
        });
      }
    }
  }

  return sources;
}

export async function handleSkinsHttp(request, env, url, stub) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  const p = (url.pathname.replace(/^\/api\/skins/, '') || '/').replace(/\/+/g, '/');
  const originParam = `origin=${encodeURIComponent(url.origin)}`;
  const aliHeader = `${url.origin}/api/skins/`;

  if (!stub) return corsJson({ ok: false, error: 'storage_unavailable' }, 503);

  if (p === '/' || p === '') {
    const metaRes = await stub.fetch(`https://stats.internal/skins/meta?${originParam}`, { method: 'GET' });
    const headers = new Headers(metaRes.headers);
    headers.set('X-Authlib-Injector-API-Location', aliHeader);
    headers.set('Access-Control-Expose-Headers', 'X-Authlib-Injector-API-Location');
    headers.set('Cache-Control', 'public, max-age=300');
    return new Response(request.method === 'HEAD' ? null : metaRes.body, {
      status: metaRes.status,
      headers,
    });
  }

  if (p === '/auth/discord' && request.method === 'GET') {
    const clientId = String(env.DISCORD_CLIENT_ID || '').trim();
    const secret = String(env.SESSION_SECRET || '').trim();
    if (!clientId || !secret) return corsJson({ ok: false, error: 'not_configured' }, 503);
    const nonce = randomHex(18);
    const payload = b64urlEncode(
      JSON.stringify({
        m: 'skin',
        n: nonce,
        b: '/skins/',
        e: Date.now() + 600000,
      })
    );
    const sig = await hmacSign(secret, payload);
    const authUrl = new URL('https://discord.com/oauth2/authorize');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'identify');
    authUrl.searchParams.set('redirect_uri', `${url.origin}/api/auth/discord/callback`);
    authUrl.searchParams.set('state', nonce);
    authUrl.searchParams.set('prompt', 'none');
    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl.toString(),
        'Cache-Control': 'no-store',
        'Set-Cookie': `ml_review_draft=${payload}.${sig}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      },
    });
  }

  if (p === '/auth/logout' && request.method === 'POST') {
    return corsJson({ ok: true }, 200, { 'Set-Cookie': clearSkinSessionCookie() });
  }

  if (p === '/me' && request.method === 'GET') {
    const session = await readSkinSession(request, String(env.SESSION_SECRET || '').trim());
    if (!session) return corsJson({ ok: true, authenticated: false, user: null, account: null });
    const res = await stub.fetch(`https://stats.internal/skins/by-discord?discordId=${encodeURIComponent(session.id)}&${originParam}`);
    const data = await res.json();
    return corsJson({ ok: true, authenticated: true, user: session, account: data.account || null });
  }

  if (p === '/me/account' && request.method === 'POST') {
    const session = await readSkinSession(request, String(env.SESSION_SECRET || '').trim());
    if (!session) return corsJson({ ok: false, error: 'unauthorized' }, 401);
    let body = {};
    try { body = await request.json(); } catch {}
    return stub.fetch(`https://stats.internal/skins/account-upsert?${originParam}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        discordId: session.id,
        discordName: session.name,
        nickname: body.nickname,
        password: body.password,
        model: body.model,
      }),
    });
  }

  if (p === '/me/account' && request.method === 'DELETE') {
    const session = await readSkinSession(request, String(env.SESSION_SECRET || '').trim());
    if (!session) return corsJson({ ok: false, error: 'unauthorized' }, 401);
    return stub.fetch(`https://stats.internal/skins/account-delete?${originParam}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ discordId: session.id }),
    });
  }

  if (p === '/me/2fa' && request.method === 'POST') {
    const session = await readSkinSession(request, String(env.SESSION_SECRET || '').trim());
    if (!session) return corsJson({ ok: false, error: 'unauthorized' }, 401);
    let body = {};
    try { body = await request.json(); } catch {}
    return stub.fetch(`https://stats.internal/skins/twofa?${originParam}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        discordId: session.id,
        action: body.action,
      }),
    });
  }

  if (p === '/me/texture' && request.method === 'POST') {
    const session = await readSkinSession(request, String(env.SESSION_SECRET || '').trim());
    if (!session) return corsJson({ ok: false, error: 'unauthorized' }, 401);
    let body = {};
    try { body = await request.json(); } catch {}
    return stub.fetch(`https://stats.internal/skins/texture-upload?${originParam}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        discordId: session.id,
        kind: body.kind,
        dataB64: body.dataB64,
      }),
    });
  }

  if (p === '/me/texture' && request.method === 'DELETE') {
    const session = await readSkinSession(request, String(env.SESSION_SECRET || '').trim());
    if (!session) return corsJson({ ok: false, error: 'unauthorized' }, 401);
    const kind = url.searchParams.get('type') === 'cape' ? 'cape' : 'skin';
    return stub.fetch(`https://stats.internal/skins/texture-delete?${originParam}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ discordId: session.id, kind }),
    });
  }

  if (p === '/accounts' && request.method === 'GET') {
    return stub.fetch(`https://stats.internal/skins/accounts?${originParam}`);
  }

  const texMatch = p.match(/^\/textures\/([0-9a-f]{64})\.png$/i);
  if (texMatch && request.method === 'GET') {
    return stub.fetch(`https://stats.internal/skins/texture-get?hash=${encodeURIComponent(texMatch[1].toLowerCase())}`);
  }

  if (p === '/proxy-tex' && request.method === 'GET') {
    const targetRaw = url.searchParams.get('url') || '';
    let target;
    try { target = new URL(targetRaw); } catch { return new Response('Bad url', { status: 400 }); }
    if (target.protocol !== 'https:' && target.protocol !== 'http:') return new Response('Bad protocol', { status: 400 });
    if (!ALLOWED_TEX_HOSTS.has(target.hostname.toLowerCase())) return new Response('Forbidden host', { status: 403 });
    target.protocol = 'https:';
    const upstream = await fetch(target.toString(), { redirect: 'follow' });
    if (!upstream.ok) return new Response('Not found', { status: 404 });
    const buf = new Uint8Array(await upstream.arrayBuffer());
    if (!buf.length || buf.length > MAX_PNG_BYTES * 2) return new Response('Invalid image', { status: 400 });
    return new Response(buf, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  const resolveMatch = p.match(/^\/resolve\/([A-Za-z0-9_]{3,16})$/);
  if (resolveMatch && request.method === 'GET') {
    const nick = resolveMatch[1];
    const customRoot = url.searchParams.get('custom') || '';
    const sources = [];
    const localRes = await stub.fetch(`https://stats.internal/skins/lookup?nick=${encodeURIComponent(nick)}&${originParam}`);
    if (localRes.ok) {
      const localData = await localRes.json();
      if (localData?.account) {
        sources.push({
          service: 'MeowSkins',
          uuid: localData.account.uuid,
          formattedUuid: localData.account.formattedUuid,
          nickname: localData.account.nickname,
          model: localData.account.model,
          skinUrl: localData.account.skinUrl,
          capeUrl: localData.account.capeUrl,
          proxySkinUrl: localData.account.skinUrl,
          proxyCapeUrl: localData.account.capeUrl,
        });
      }
    }
    const ext = await resolveFromExternal(nick, customRoot, url.origin);
    sources.push(...ext);
    return corsJson({
      ok: true,
      nickname: nick,
      primary: sources.find((s) => s.skinUrl || s.capeUrl) || sources[0] || null,
      sources,
    });
  }

  if (p === '/authserver/authenticate' && request.method === 'POST') {
    return stub.fetch(`https://stats.internal/skins/authenticate?${originParam}`, { method: 'POST', body: request.body, headers: request.headers });
  }
  if (p === '/authserver/refresh' && request.method === 'POST') {
    return stub.fetch(`https://stats.internal/skins/refresh?${originParam}`, { method: 'POST', body: request.body, headers: request.headers });
  }
  if (p === '/authserver/validate' && request.method === 'POST') {
    return stub.fetch(`https://stats.internal/skins/validate?${originParam}`, { method: 'POST', body: request.body, headers: request.headers });
  }
  if (p === '/authserver/invalidate' && request.method === 'POST') {
    return stub.fetch(`https://stats.internal/skins/invalidate?${originParam}`, { method: 'POST', body: request.body, headers: request.headers });
  }
  if (p === '/authserver/signout' && request.method === 'POST') {
    return stub.fetch(`https://stats.internal/skins/signout?${originParam}`, { method: 'POST', body: request.body, headers: request.headers });
  }
  if (p === '/sessionserver/session/minecraft/join' && request.method === 'POST') {
    return stub.fetch(`https://stats.internal/skins/join?${originParam}`, { method: 'POST', body: request.body, headers: request.headers });
  }
  if (p === '/sessionserver/session/minecraft/hasJoined' && request.method === 'GET') {
    const qs = url.searchParams.toString();
    return stub.fetch(`https://stats.internal/skins/hasJoined?${qs}&${originParam}`, { method: 'GET' });
  }
  if (p === '/api/profiles/minecraft' && request.method === 'POST') {
    let list = [];
    try { list = await request.json(); } catch {}
    if (!Array.isArray(list)) return corsJson([]);
    const localRes = await stub.fetch(`https://stats.internal/skins/bulk-profiles?${originParam}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(list),
    });
    const found = localRes.ok ? await localRes.json() : [];
    const seen = new Set(found.map((f) => String(f.name || '').toLowerCase()));
    for (const rawName of list.slice(0, 12)) {
      const n = String(rawName || '').trim();
      if (!NICK_RE.test(n) || seen.has(n.toLowerCase())) continue;
      const cached = await stub.fetch(`https://stats.internal/skins/cache-get?nick=${encodeURIComponent(n)}`);
      if (cached.ok) {
        const cData = await cached.json();
        found.push({ id: cData.id, name: cData.name });
        seen.add(n.toLowerCase());
        continue;
      }
      const ext = await resolveFromExternal(n, '', url.origin);
      const best = ext.find((s) => s.skinUrl || s.capeUrl);
      if (best) {
        const extUuid = best.uuid && UUID_CLEAN_RE.test(best.uuid) ? best.uuid : await deterministicUuid(best.nickname || n);
        await stub.fetch('https://stats.internal/skins/cache-put', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uuid: extUuid,
            nickname: best.nickname || n,
            skinUrl: best.skinUrl,
            capeUrl: best.capeUrl,
            model: best.model,
            service: best.service,
          }),
        });
        found.push({ id: extUuid, name: best.nickname || n });
        seen.add(n.toLowerCase());
      }
    }
    return corsJson(found);
  }
  const singleProfileMatch = p.match(/^\/api\/users\/profiles\/minecraft\/([A-Za-z0-9_]{3,16})$/);
  if (singleProfileMatch && request.method === 'GET') {
    const nick = singleProfileMatch[1];
    const res = await stub.fetch(`https://stats.internal/skins/lookup?nick=${encodeURIComponent(nick)}&${originParam}`);
    if (res.ok) {
      const data = await res.json();
      return corsJson({ id: data.account.uuid, name: data.account.nickname });
    }
    const cached = await stub.fetch(`https://stats.internal/skins/cache-get?nick=${encodeURIComponent(nick)}`);
    if (cached.ok) {
      const cData = await cached.json();
      return corsJson({ id: cData.id, name: cData.name });
    }
    const ext = await resolveFromExternal(nick, '', url.origin);
    const best = ext.find((s) => s.skinUrl || s.capeUrl);
    if (!best) return new Response(null, { status: 204 });
    const extUuid = best.uuid && UUID_CLEAN_RE.test(best.uuid) ? best.uuid : await deterministicUuid(best.nickname || nick);
    await stub.fetch('https://stats.internal/skins/cache-put', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uuid: extUuid,
        nickname: best.nickname || nick,
        skinUrl: best.skinUrl,
        capeUrl: best.capeUrl,
        model: best.model,
        service: best.service,
      }),
    });
    return corsJson({ id: extUuid, name: best.nickname || nick });
  }
  const sessProfMatch = p.match(/^\/sessionserver\/session\/minecraft\/profile\/([0-9a-f-]{32,36})$/i);
  if (sessProfMatch && request.method === 'GET') {
    const unsigned = url.searchParams.get('unsigned') === 'true';
    const uuid = sessProfMatch[1];
    const res = await stub.fetch(`https://stats.internal/skins/lookup?uuid=${encodeURIComponent(uuid)}&unsigned=${unsigned}&${originParam}`);
    if (res.ok) {
      const data = await res.json();
      return corsJson(data.profile);
    }
    const cached = await stub.fetch(`https://stats.internal/skins/cache-get?uuid=${encodeURIComponent(uuid)}&unsigned=${unsigned}`);
    if (cached.ok) {
      const cData = await cached.json();
      return corsJson(cData.profile);
    }
    const mojangProf = await fetchJsonSafe(`https://sessionserver.mojang.com/session/minecraft/profile/${encodeURIComponent(cleanUuid(uuid))}`);
    const mojangTex = decodeTexturesProp(mojangProf);
    if (mojangProf?.name && mojangTex) {
      const signRes = await stub.fetch('https://stats.internal/skins/sign-external', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uuid: cleanUuid(uuid),
          nickname: mojangProf.name,
          skinUrl: mojangTex.skinUrl,
          capeUrl: mojangTex.capeUrl,
          model: mojangTex.model,
          unsigned,
        }),
      });
      if (signRes.ok) {
        const sd = await signRes.json();
        return corsJson(sd.profile);
      }
    }
    return new Response(null, { status: 204 });
  }

  return corsJson({ ok: false, error: 'not_found' }, 404);
}
