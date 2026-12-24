const enc = new TextEncoder();

const USER_COOLDOWN_MS = 5000;
const USER_WINDOW_MS = 60000;
const USER_MAX_PER_MIN = 6;
const MAX_QUERY_LEN = 64;

const userLastCmd = new Map();
const userHistory = new Map();

function safeRasterIcon(iconUrl, fallbackUrl) {
  const u = String(iconUrl || '').trim();
  if (!u) return fallbackUrl;
  if (/\.svg(\?.*)?$/i.test(u)) return fallbackUrl;
  return u;
}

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

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function makeLinkButtons(buttons) {
  const valid = (buttons || []).filter((b) => b && b.label && b.url).slice(0, 5);
  if (!valid.length) return [];
  return [
    {
      type: 1,
      components: valid.map((b) => ({
        type: 2,
        style: 5,
        label: b.label,
        url: b.url,
      })),
    },
  ];
}

function embedReply(embed, buttons = []) {
  const components = makeLinkButtons(buttons);
  return jsonResp({
    type: 4,
    data: {
      flags: 64,
      embeds: [embed],
      allowed_mentions: { parse: [] },
      ...(components.length ? { components } : {}),
    },
  });
}

function sanitizeQuery(raw) {
  return String(raw || '')
    .replace(/@(everyone|here)/gi, '')
    .replace(/<@[!&]?\d+>/g, '')
    .trim()
    .slice(0, MAX_QUERY_LEN);
}

function getOpt(options, name) {
  if (!Array.isArray(options)) return undefined;
  const found = options.find((o) => o && o.name === name);
  return found ? found.value : undefined;
}

function checkAntiSpam(userId, t) {
  const now = Date.now();
  if (userLastCmd.size > 500) userLastCmd.clear();
  if (userHistory.size > 500) userHistory.clear();
  if (!userId) return null;

  const last = userLastCmd.get(userId) || 0;
  const waitMs = USER_COOLDOWN_MS - (now - last);
  if (waitMs > 0) {
    return t.cooldown(Math.ceil(waitMs / 1000));
  }
  const hist = (userHistory.get(userId) || []).filter((ts) => now - ts < USER_WINDOW_MS);
  if (hist.length >= USER_MAX_PER_MIN) {
    return t.rateLimit(USER_MAX_PER_MIN);
  }
  hist.push(now);
  userHistory.set(userId, hist);
  userLastCmd.set(userId, now);
  return null;
}

async function fetchMcStatusFast(ip, timeoutMs = 1700) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.mcstatus.io/v2/status/java/${encodeURIComponent(ip)}`, {
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const d = await res.json();
    return {
      online: Boolean(d?.online),
      players: Number(d?.players?.online ?? 0),
      max: Number(d?.players?.max ?? 0),
      version: d?.version?.name_clean || d?.version?.name_raw || '',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export {
  safeRasterIcon,
  hexToBytes,
  verifyDiscordSignature,
  jsonResp,
  makeLinkButtons,
  embedReply,
  sanitizeQuery,
  getOpt,
  checkAntiSpam,
  fetchMcStatusFast,
};

