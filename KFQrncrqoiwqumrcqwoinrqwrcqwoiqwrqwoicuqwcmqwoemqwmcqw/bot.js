/**
 * MeowLab Serverless Discord Bot (Cloudflare Workers HTTP Interactions)
 * ---------------------------------------------------------------------
 * Folder: KFQrncrqoiwqumrcqwoinrqwrcqwoiqwrqwoicuqwcmqwoemqwmcqw/
 * Endpoint: https://meowlab.fun/api/discord/interactions
 * Secret (Cloudflare Dashboard -> Secrets): DISCORD_PUBLIC_KEY
 *
 * Built-in Anti-Spam Protection:
 *  - Per-user cooldown: 5s between commands
 *  - Per-user sliding window: max 6 commands / 60s
 *  - Per-channel cooldown: 2s between public responses
 *  - Zero mention abuse: allowed_mentions = { parse: [] }
 *  - Ephemeral replies for errors, cooldown warnings, and optional private=true
 */

const enc = new TextEncoder();

const USER_COOLDOWN_MS = 5000;
const CHANNEL_COOLDOWN_MS = 2000;
const USER_WINDOW_MS = 60000;
const USER_MAX_PER_MIN = 6;
const MAX_QUERY_LEN = 64;

const userLastCmd = new Map();
const userHistory = new Map();
const channelLastCmd = new Map();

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

function embedReply(embed, ephemeral = false) {
  return jsonResp({
    type: 4,
    data: {
      embeds: [embed],
      allowed_mentions: { parse: [] },
      ...(ephemeral ? { flags: 64 } : {}),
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

function checkAntiSpam(userId, channelId, isPrivate) {
  const now = Date.now();
  if (userLastCmd.size > 500) userLastCmd.clear();
  if (channelLastCmd.size > 500) channelLastCmd.clear();
  if (userHistory.size > 500) userHistory.clear();

  if (userId) {
    const last = userLastCmd.get(userId) || 0;
    const waitMs = USER_COOLDOWN_MS - (now - last);
    if (waitMs > 0) {
      return `⏳ Зачекай **${Math.ceil(waitMs / 1000)} сек** перед наступною командою (захист від спаму).`;
    }

    const hist = (userHistory.get(userId) || []).filter((ts) => now - ts < USER_WINDOW_MS);
    if (hist.length >= USER_MAX_PER_MIN) {
      return `🛡️ Ліміт: максимум **${USER_MAX_PER_MIN} команд на хвилину**. Спробуй трохи пізніше.`;
    }
    hist.push(now);
    userHistory.set(userId, hist);
    userLastCmd.set(userId, now);
  }

  if (channelId && !isPrivate) {
    const chLast = channelLastCmd.get(channelId) || 0;
    if (now - chLast < CHANNEL_COOLDOWN_MS) {
      return '⏳ У цьому каналі щойно викликали бота. Зачекай пару секунд або використай `private: True`.';
    }
    channelLastCmd.set(channelId, now);
  }

  return null;
}

export async function handleDiscordInteraction(request, env, url) {
  if (request.method !== 'POST') {
    return jsonResp({ ok: false, error: 'method_not_allowed' }, 405);
  }

  const publicKey = (env.DISCORD_PUBLIC_KEY || '').trim();
  if (!publicKey) {
    return jsonResp({ ok: false, error: 'discord_public_key_not_configured' }, 503);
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

  // Type 1: Discord PING handshake
  if (interaction.type === 1) {
    return jsonResp({ type: 1 });
  }

  // Type 2: Slash Commands
  if (interaction.type === 2) {
    const cmdName = String(interaction.data?.name || '').toLowerCase();
    const opts = interaction.data?.options || [];
    const isPrivate = Boolean(getOpt(opts, 'private'));
    const userId = interaction.member?.user?.id || interaction.user?.id || '';
    const channelId = interaction.channel_id || '';

    const spamError = checkAntiSpam(userId, channelId, isPrivate);
    if (spamError) {
      return embedReply({
        title: 'Анти-спам MeowLab',
        description: spamError,
        color: 0xf59e0b,
      }, true);
    }

    if (cmdName === 'server') {
      const q = sanitizeQuery(getOpt(opts, 'query')).toLowerCase();
      if (!q) {
        return embedReply({ title: 'Вкажи назву або IP сервера', color: 0xf59e0b }, true);
      }
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/servers.json', url.origin).toString()));
      if (!assetRes.ok) {
        return embedReply({ title: 'MeowLab API тимчасово недоступний', color: 0xef4444 }, true);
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
        return embedReply({
          title: `🔍 Сервер «${q}» не знайдено`,
          description: `У каталозі MeowLab зараз **${servers.length}** серверів. Переглянь усі: [meowlab.fun/category/server/](https://meowlab.fun/category/server/) або перевір будь-який IP на [meowlab.fun/tools/](https://meowlab.fun/tools/).`,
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
      return embedReply({
        title: match.name,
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
      }, isPrivate);
    }

    if (cmdName === 'safe') {
      const q = sanitizeQuery(getOpt(opts, 'project')).toLowerCase();
      if (!q) {
        return embedReply({ title: 'Вкажи назву проєкту', color: 0xf59e0b }, true);
      }
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/safety.json', url.origin).toString()));
      if (!assetRes.ok) {
        return embedReply({ title: 'MeowLab Safety API недоступний', color: 0xef4444 }, true);
      }
      const data = await assetRes.json();
      const list = Array.isArray(data.projects) ? data.projects : [];
      const match = list.find((p) => String(p.slug || '').toLowerCase() === q || String(p.name || '').toLowerCase() === q)
        || list.find((p) => `${p.name} ${p.slug}`.toLowerCase().includes(q));

      if (!match) {
        return embedReply({
          title: `🔍 Проєкт «${q}» не знайдено`,
          description: `У базі безпеки MeowLab зараз **${list.length}** проєктів: [meowlab.fun](https://meowlab.fun).`,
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
      return embedReply({
        title: `Перевірка безпеки: ${match.name}`,
        url: match.url || `https://meowlab.fun/project/${match.slug}/`,
        color: statusMeta.color,
        fields,
        footer: { text: 'MeowLab Safety Registry · meowlab.fun/api/safety' },
      }, isPrivate);
    }

    if (cmdName === 'top-servers') {
      const mode = sanitizeQuery(getOpt(opts, 'mode')).toLowerCase();
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/servers.json', url.origin).toString()));
      if (!assetRes.ok) {
        return embedReply({ title: 'MeowLab API недоступний', color: 0xef4444 }, true);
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
      return embedReply({
        title: `🎮 Топ серверів MeowLab (${titleMode})`,
        url: 'https://meowlab.fun/category/server/',
        description: `${lines.join('\n')}\n\nУсього: **${list.length}** серверів · [Відкрити весь каталог →](https://meowlab.fun/category/server/)`,
        color: 0x22c55e,
        footer: { text: 'MeowLab Servers API · meowlab.fun/api/servers' },
      }, isPrivate);
    }

    return embedReply({
      title: '🐱 MeowLab — Відкритий каталог Minecraft',
      url: 'https://meowlab.fun/',
      description: 'Відкритий каталог лаунчерів, модів, шейдерів, ресурспаків, клієнтів і 128+ живих серверів.',
      color: 0xf59e0b,
      fields: [
        { name: '🌐 Сайт', value: '[meowlab.fun](https://meowlab.fun)', inline: true },
        { name: '🛠️ Інструменти', value: '[meowlab.fun/tools/](https://meowlab.fun/tools/)', inline: true },
        { name: '🔌 Open API', value: '[meowlab.fun/api/](https://meowlab.fun/api/)', inline: true },
      ],
      footer: { text: 'Команди: /server · /safe · /top-servers · /meowlab' },
    }, isPrivate);
  }

  return jsonResp({ ok: false, error: 'unsupported_interaction_type' }, 400);
}
