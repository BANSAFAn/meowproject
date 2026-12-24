import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import dns from 'node:dns/promises';

const TARGET_TOTAL = 2642;
const API_DIR = path.resolve('mewolab-server-api/data');
const SERVERS_FILE = path.join(API_DIR, 'servers.json');
const LICENSE_FILE = path.join(API_DIR, 'servers-license.json');
const OFFLINE_FILE = path.join(API_DIR, 'servers-offline.json');
const META_FILE = path.join(API_DIR, 'meta.json');
const NEWLY_ADDED_FILE = path.join(API_DIR, 'newly-added-servers.json');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function writeVarInt(val) {
  const bytes = [];
  let v = val >>> 0;
  do {
    let temp = v & 0x7f;
    v >>>= 7;
    if (v !== 0) temp |= 0x80;
    bytes.push(temp);
  } while (v !== 0);
  return Buffer.from(bytes);
}

function readVarInt(buf, offset = 0) {
  let numRead = 0;
  let result = 0;
  while (true) {
    if (offset + numRead >= buf.length) return null;
    const read = buf[offset + numRead];
    result |= (read & 0x7f) << (7 * numRead);
    numRead++;
    if (numRead > 5) return null;
    if ((read & 0x80) === 0) break;
  }
  return { value: result, length: numRead };
}

async function resolveSrv(host, port) {
  if (port !== 25565) return { host, port };
  try {
    const records = await Promise.race([
      dns.resolveSrv(`_minecraft._tcp.${host}`),
      new Promise((_, rej) => setTimeout(() => rej(new Error('dns timeout')), 1200)),
    ]);
    if (Array.isArray(records) && records.length > 0) {
      records.sort((a, b) => a.priority - b.priority || b.weight - a.weight);
      return { host: records[0].name.replace(/\.$/, ''), port: records[0].port || 25565 };
    }
  } catch {}
  return { host, port };
}

async function pingMinecraftServer(rawHost, rawPort = 25565, timeoutMs = 2800) {
  const { host, port } = await resolveSrv(rawHost, rawPort);
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch {}
      resolve(val);
    };

    const socket = net.connect({ host, port });
    socket.setTimeout(timeoutMs);

    let recv = Buffer.alloc(0);

    socket.on('connect', () => {
      const hostBuf = Buffer.from(rawHost, 'utf8');
      const portBuf = Buffer.alloc(2);
      portBuf.writeUInt16BE(port, 0);
      const handshakeData = Buffer.concat([
        writeVarInt(0x00),
        writeVarInt(767),
        writeVarInt(hostBuf.length),
        hostBuf,
        portBuf,
        writeVarInt(1),
      ]);
      const handshakePacket = Buffer.concat([writeVarInt(handshakeData.length), handshakeData]);
      const statusRequest = Buffer.from([0x01, 0x00]);
      socket.write(Buffer.concat([handshakePacket, statusRequest]));
    });

    socket.on('data', (chunk) => {
      recv = Buffer.concat([recv, chunk]);
      try {
        const pktLen = readVarInt(recv, 0);
        if (!pktLen) return;
        if (recv.length < pktLen.length + pktLen.value) return;
        const pktId = readVarInt(recv, pktLen.length);
        if (!pktId || pktId.value !== 0x00) return done(null);
        const strLen = readVarInt(recv, pktLen.length + pktId.length);
        if (!strLen) return;
        const start = pktLen.length + pktId.length + strLen.length;
        const jsonStr = recv.slice(start, start + strLen.value).toString('utf8');
        const status = JSON.parse(jsonStr);
        const online = Number(status?.players?.online ?? 0);
        const max = Number(status?.players?.max ?? 0);
        const version = String(status?.version?.name || '').replace(/§[0-9a-fk-or]/gi, '').trim();
        let motd = '';
        if (typeof status?.description === 'string') {
          motd = status.description;
        } else if (status?.description) {
          motd = [
            status.description.text || '',
            ...(Array.isArray(status.description.extra) ? status.description.extra.map((e) => (typeof e === 'string' ? e : e.text || '')) : []),
          ].join('');
        }
        motd = motd.replace(/§[0-9a-fk-or]/gi, '').replace(/\s+/g, ' ').trim();
        done({ online: Number.isFinite(online) ? online : 0, max, version, motd });
      } catch {}
    });

    socket.on('timeout', () => done(null));
    socket.on('error', () => done(null));
    socket.on('end', () => done(null));
  });
}

function cleanSlug(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);
}

const BLOCKED_HOST_RE = /^(localhost|127\.|0\.|10\.|192\.168\.|example\.|discord\.|youtube\.|google\.|play\.google\.|cloudflare\.|minecraft\.net|mojang\.|modrinth\.|curseforge\.|best-minecraft-servers\.|play-minecraft-servers\.|craftlist\.|minecraft-mp\.|topg\.|minecraft-servers\.gg|minecraft\.menu|w3\.org|schema\.org|fonts\.|cdn\.|static\.|assets\.|images\.|facebook\.|twitter\.|x\.com|tiktok\.|instagram\.|twitch\.|reddit\.|github\.|apple\.|microsoft\.|amazon\.|jsdelivr\.|unpkg\.|gravatar\.|mcsrvstat\.|mcstatus\.)/;

function parseAddress(raw) {
  const clean = String(raw || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!clean || !clean.includes('.') || /\s/.test(clean) || clean.length > 85) return null;
  const parts = clean.split(':');
  const host = parts[0];
  const port = parts[1] ? Number(parts[1]) : 25565;
  if (!/^[a-z0-9.-]+$/.test(host) || host.startsWith('.') || host.endsWith('.') || host.includes('..')) return null;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  if (BLOCKED_HOST_RE.test(host)) return null;
  if (/\.(png|jpg|jpeg|webp|svg|gif|css|js|ico|woff2?|ttf|json|xml|html|php|txt|pdf|zip|jar|exe)$/.test(host)) return null;
  return { host, port, ip: port === 25565 ? host : `${host}:${port}` };
}

function derivePrettyName(host) {
  const parts = host.split('.');
  const main = parts.length >= 3 && /^(play|mc|hub|join|eu|us|na|sv|s\d+|smp|pvp|go|connect)$/i.test(parts[0]) ? parts[1] : parts[0];
  return main
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .slice(0, 50) || host;
}

async function fetchTextSafe(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml' },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  }
}

function addCandidate(candidates, rawIp, meta = {}) {
  const addr = parseAddress(rawIp);
  if (!addr || candidates.has(addr.ip)) return false;
  candidates.set(addr.ip, {
    ...addr,
    name: meta.name || derivePrettyName(addr.host),
    country: String(meta.country || 'GLOBAL').toUpperCase().slice(0, 6),
    tags: Array.from(new Set(['server', 'Minecraft Server', ...(meta.tags || [])])).slice(0, 8),
    accessMode: /cracked|offline|non-premium/i.test(`${meta.name || ''} ${addr.host}`) ? 'offline' : 'license',
  });
  return true;
}

function extractIpsFromHtml(html, candidates, defaultCountry = 'GLOBAL') {
  let count = 0;
  const attrRe = /(?:data-clipboard-text|data-ip|data-copy|data-address|data-server-ip)="([^"]+)"/gi;
  let m;
  while ((m = attrRe.exec(html)) !== null) {
    if (addCandidate(candidates, m[1], { country: defaultCountry })) count++;
  }
  const domRe = /\b((?:play|mc|hub|join|eu|us|na|sv|smp|pvp|go|connect|server)\.[a-z0-9-]{2,40}\.[a-z]{2,10}(?::\d{2,5})?)\b/gi;
  while ((m = domRe.exec(html)) !== null) {
    if (addCandidate(candidates, m[1], { country: defaultCountry })) count++;
  }
  const portRe = /\b([a-z0-9.-]+\.[a-z]{2,10}:(?:255\d{2}|19132))\b/gi;
  while ((m = portRe.exec(html)) !== null) {
    if (addCandidate(candidates, m[1], { country: defaultCountry })) count++;
  }
  return count;
}

async function runPool(items, concurrency, fn) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const cur = idx++;
      results[cur] = await fn(items[cur], cur);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

async function main() {
  const existingData = JSON.parse(fs.readFileSync(SERVERS_FILE, 'utf8'));
  const existingServers = Array.isArray(existingData.servers) ? existingData.servers : [];
  let prevNewlyAdded = [];
  if (fs.existsSync(NEWLY_ADDED_FILE)) {
    try {
      prevNewlyAdded = JSON.parse(fs.readFileSync(NEWLY_ADDED_FILE, 'utf8')).servers || [];
    } catch {}
  }

  console.log(`Existing servers: ${existingServers.length}. Target: ${TARGET_TOTAL}`);

  const existingIps = new Set(existingServers.map((s) => String(s.ip || s.host || '').toLowerCase()));
  const existingHosts = new Set(existingServers.map((s) => String(s.host || '').toLowerCase()));
  const existingSlugs = new Set(existingServers.map((s) => String(s.slug || '').toLowerCase()));

  const needed = Math.max(0, TARGET_TOTAL - existingServers.length);
  if (needed === 0) {
    console.log('Already at target!');
    process.exit(0);
  }

  const candidates = new Map();

  const batches = [
    { name: 'topg.org', country: 'GLOBAL', urls: Array.from({ length: 110 }, (_, i) => `https://topg.org/minecraft-servers/page/${i + 1}`) },
    { name: 'best-minecraft-servers.co', country: 'GLOBAL', urls: Array.from({ length: 160 }, (_, i) => `https://best-minecraft-servers.co/pg.${86 + i}`) },
    { name: 'craftlist.org', country: 'CZ', urls: Array.from({ length: 75 }, (_, i) => `https://craftlist.org/?page=${i + 1}`) },
    { name: 'play-minecraft-servers.com', country: 'GLOBAL', urls: Array.from({ length: 70 }, (_, i) => `https://play-minecraft-servers.com/?page=${i + 1}`) },
    { name: 'minecraft-servers.gg', country: 'GLOBAL', urls: Array.from({ length: 70 }, (_, i) => `https://minecraft-servers.gg/?page=${i + 1}`) },
    { name: 'minecraft.menu', country: 'GLOBAL', urls: Array.from({ length: 50 }, (_, i) => `https://minecraft.menu/page/${i + 1}`) },
  ];

  for (const b of batches) {
    let added = 0;
    await runPool(b.urls, 14, async (url) => {
      const html = await fetchTextSafe(url);
      if (html) added += extractIpsFromHtml(html, candidates, b.country);
    });
    console.log(`  -> ${b.name}: +${added} candidates (total: ${candidates.size})`);
  }

  const filtered = [];
  for (const c of candidates.values()) {
    if (existingIps.has(c.ip) || existingHosts.has(c.host)) continue;
    filtered.push(c);
  }
  console.log(`Total unique new candidates to ping-verify online: ${filtered.length} (need ${needed})`);

  const verifiedOnline = [];
  let checked = 0;

  await runPool(filtered, 35, async (c) => {
    if (verifiedOnline.length >= needed) return;
    const ping = await pingMinecraftServer(c.host, c.port, 3500);
    checked++;
    if (checked % 300 === 0) {
      console.log(`  Pinged ${checked}/${filtered.length} -> ${verifiedOnline.length}/${needed} verified ONLINE`);
    }
    if (!ping) return;
    if (verifiedOnline.length >= needed) return;

    let slug = cleanSlug(c.name) || cleanSlug(c.host);
    if (!slug || existingSlugs.has(slug)) {
      slug = cleanSlug(`${slug || 'mc'}-${c.host.replace(/\./g, '-')}`);
    }
    let suffix = 2;
    const baseSlug = slug;
    while (existingSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    existingSlugs.add(slug);

    const verLabel = ping.version && ping.version.length <= 36 ? ping.version : 'Java Edition';
    const desc =
      ping.motd && ping.motd.length >= 14
        ? `${c.name} — ${ping.motd}`
        : `${c.name} is an active online Minecraft server (${c.ip}).`;

    const serverObj = {
      slug,
      name: c.name,
      shortName: c.name.slice(0, 28),
      ip: c.ip,
      host: c.host,
      port: c.port,
      accessMode: c.accessMode || 'license',
      verified: false,
      featured: false,
      country: c.country || 'GLOBAL',
      platforms: [verLabel],
      tags: Array.from(new Set(c.tags || ['server', 'Minecraft Server'])).slice(0, 8),
      icon: `https://api.mcsrvstat.us/icon/${encodeURIComponent(c.ip)}`,
      website: '',
      url: `https://meowlab.fun/en/category/server/?q=${encodeURIComponent(c.ip)}`,
      onlineHint: ping.online || 0,
      tagline: desc.slice(0, 120),
      description: desc.slice(0, 360),
      locales: {
        uk: { tagline: desc.slice(0, 120), description: desc.slice(0, 360) },
        en: { tagline: desc.slice(0, 120), description: desc.slice(0, 360) },
      },
    };
    verifiedOnline.push(serverObj);
  });

  console.log(`Verified ONLINE new servers this pass: ${verifiedOnline.length}`);

  verifiedOnline.sort((a, b) => (b.onlineHint || 0) - (a.onlineHint || 0));
  const combined = [...existingServers, ...verifiedOnline];
  const allNewlyAdded = [...prevNewlyAdded, ...verifiedOnline];
  const licenseList = combined.filter((s) => s.accessMode !== 'offline');
  const offlineList = combined.filter((s) => s.accessMode === 'offline');
  const featuredCount = combined.filter((s) => s.featured).length;
  const nowIso = new Date().toISOString();

  const payload = {
    schemaVersion: 2,
    source: 'MeowLab',
    repo: 'https://github.com/BANSAFAn/mewolab-server-api',
    docs: 'https://meowlab.fun/api/',
    updatedAt: nowIso,
    total: combined.length,
    counts: {
      all: combined.length,
      license: licenseList.length,
      offline: offlineList.length,
      featured: featuredCount,
    },
    servers: combined,
  };

  fs.writeFileSync(SERVERS_FILE, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  fs.writeFileSync(LICENSE_FILE, JSON.stringify({ ...payload, total: licenseList.length, servers: licenseList }, null, 2) + '\n', 'utf8');
  fs.writeFileSync(OFFLINE_FILE, JSON.stringify({ ...payload, total: offlineList.length, servers: offlineList }, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    META_FILE,
    JSON.stringify(
      {
        schemaVersion: 2,
        updatedAt: nowIso,
        total: combined.length,
        license: licenseList.length,
        offline: offlineList.length,
        featured: featuredCount,
      },
      null,
      2
    ) + '\n',
    'utf8'
  );
  fs.writeFileSync(NEWLY_ADDED_FILE, JSON.stringify({ addedAt: nowIso, count: allNewlyAdded.length, servers: allNewlyAdded }, null, 2) + '\n', 'utf8');

  console.log(`DONE! Total servers saved: ${combined.length} (license: ${licenseList.length}, offline: ${offlineList.length}, total newly added today: ${allNewlyAdded.length})`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
