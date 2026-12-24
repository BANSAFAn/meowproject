import { BOT_I18N, getLang } from './i18n.js';
import {
  safeRasterIcon,
  verifyDiscordSignature,
  jsonResp,
  embedReply,
  sanitizeQuery,
  getOpt,
  checkAntiSpam,
  fetchMcStatusFast,
} from './helpers.js';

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

  if (interaction.type === 1) {
    return jsonResp({ type: 1 });
  }

  if (interaction.type === 2) {
    const lang = getLang(interaction);
    const t = BOT_I18N[lang] || BOT_I18N.en;
    const cmdName = String(interaction.data?.name || '').toLowerCase();
    const opts = interaction.data?.options || [];
    const userId = interaction.member?.user?.id || interaction.user?.id || '';

    const spamError = checkAntiSpam(userId, t);
    if (spamError) {
      return embedReply({
        author: { name: t.antiSpamAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png' },
        description: spamError,
        color: 0xf59e0b,
      });
    }

    if (cmdName === 'server') {
      const q = sanitizeQuery(getOpt(opts, 'query')).toLowerCase();
      if (!q) {
        return embedReply({ title: t.enterServer, color: 0xf59e0b });
      }
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/servers.json', url.origin).toString()));
      if (!assetRes.ok) {
        return embedReply({ title: t.apiDown, color: 0xef4444 });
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
        return embedReply(
          {
            author: { name: t.srvCatalog, icon_url: 'https://meowlab.fun/apple-touch-icon.png' },
            title: t.srvNotFound(q),
            description: t.srvNotFoundDesc(servers.length),
            color: 0xf59e0b,
          },
          [
            { label: t.btnCatalog, url: 'https://meowlab.fun/category/server/' },
            { label: t.btnTools, url: 'https://meowlab.fun/tools/' },
          ],
        );
      }

      const mc = await fetchMcStatusFast(match.ip, 2000);
      const isOnline = Boolean(mc?.online);
      const liveText = mc
        ? (isOnline ? `${t.online} · **${mc.players.toLocaleString()} / ${mc.max.toLocaleString()}**` : t.offline)
        : t.checking;
      const modeLabel = match.accessMode === 'offline' ? t.modeOffline : t.modeLicense;
      const desc = (
        match.locales?.[lang]?.tagline ||
        match.locales?.en?.tagline ||
        match.locales?.uk?.tagline ||
        match.tagline ||
        match.description ||
        ''
      ).slice(0, 280);
      const projectUrl = match.url || `https://meowlab.fun/project/${match.slug}/`;
      const thumbUrl = safeRasterIcon(match.icon, `https://api.mcstatus.io/v2/icon/${encodeURIComponent(match.ip)}`);

      return embedReply(
        {
          author: { name: t.srvAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png', url: 'https://meowlab.fun/category/server/' },
          title: match.name,
          url: projectUrl,
          description: desc,
          color: isOnline ? 0x22c55e : 0xf59e0b,
          thumbnail: { url: thumbUrl },
          fields: [
            { name: t.fIp, value: `\`${match.ip}\``, inline: true },
            { name: t.fOnline, value: liveText, inline: true },
            { name: t.fMode, value: modeLabel, inline: true },
            { name: t.fVersions, value: (match.platforms || ['Java Edition']).join(', '), inline: true },
            { name: t.fTags, value: (match.tags || []).slice(0, 5).join(' · ') || '—', inline: true },
          ],
          footer: { text: t.footerPrivateApi },
          timestamp: new Date().toISOString(),
        },
        [
          { label: t.btnOpenMeowlab, url: projectUrl },
          ...(match.website ? [{ label: t.btnWebsite, url: match.website }] : []),
        ],
      );
    }

    if (cmdName === 'safe') {
      const q = sanitizeQuery(getOpt(opts, 'project')).toLowerCase();
      if (!q) {
        return embedReply({ title: t.enterProject, color: 0xf59e0b });
      }
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/safety.json', url.origin).toString()));
      if (!assetRes.ok) {
        return embedReply({ title: t.safetyDown, color: 0xef4444 });
      }
      const data = await assetRes.json();
      const list = Array.isArray(data.projects) ? data.projects : [];
      const match = list.find((p) => String(p.slug || '').toLowerCase() === q || String(p.name || '').toLowerCase() === q)
        || list.find((p) => `${p.name} ${p.slug}`.toLowerCase().includes(q));

      if (!match) {
        return embedReply(
          {
            author: { name: t.safetyAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png' },
            title: t.projNotFound(q),
            description: t.projNotFoundDesc(list.length),
            color: 0xf59e0b,
          },
          [{ label: t.btnOpenSite, url: 'https://meowlab.fun/' }],
        );
      }

      const isDanger = match.status === 'dangerous';
      const isVerified = match.status === 'verified';
      const statusMeta = isDanger
        ? { badge: t.badgeDanger, color: 0xef4444 }
        : isVerified
          ? { badge: t.badgeVerified, color: 0x22c55e }
          : { badge: t.badgeUnverified, color: 0xf59e0b };

      const reasonParts = [];
      if (match.dangerReport?.summary) reasonParts.push(`**${t.summaryPrefix}:** ${match.dangerReport.summary}`);
      if (match.dangerReport?.reason && match.dangerReport.reason !== match.dangerReport.summary) {
        reasonParts.push(String(match.dangerReport.reason).slice(0, 420));
      }
      if (isVerified) {
        reasonParts.push(t.verifiedReason);
      } else if (!isDanger) {
        reasonParts.push(t.unverifiedReason);
      }

      const fields = [
        { name: t.fVerdict, value: `**${statusMeta.badge}**`, inline: true },
        { name: t.fCategory, value: String(match.category || 'project').toUpperCase(), inline: true },
        { name: t.fCode, value: `${match.openSource ? t.openSource : t.closedSource} · ${match.license || '—'}`, inline: true },
        { name: isDanger ? t.fDangerReason : t.fCheckDetails, value: reasonParts.join('\n').slice(0, 900), inline: false },
      ];

      if (isDanger && Array.isArray(match.dangerReport?.evidenceLinks) && match.dangerReport.evidenceLinks.length > 0) {
        const linksText = match.dangerReport.evidenceLinks
          .slice(0, 3)
          .map((lnk, idx) => `${idx + 1}. [${t.evidenceItem(idx + 1)}](${lnk})`)
          .join('\n');
        fields.push({ name: t.fEvidence, value: linksText, inline: false });
      }

      if (isDanger && match.category === 'launcher') {
        fields.push({
          name: t.fAlternatives,
          value: '[Prism Launcher](https://meowlab.fun/project/prismlauncher/) · [XMCL](https://meowlab.fun/project/xmcl/) · [SKlauncher](https://meowlab.fun/project/sklauncher/)',
          inline: false,
        });
      }

      const projectUrl = match.url || `https://meowlab.fun/project/${match.slug}/`;
      const buttons = [{ label: t.btnDetails, url: projectUrl }];
      if (isDanger && match.category === 'launcher') {
        buttons.push({ label: t.btnComparePrism, url: `https://meowlab.fun/compare/${match.slug}-vs-prismlauncher/` });
      } else if (match.website) {
        buttons.push({ label: t.btnWebsite, url: match.website });
      }

      const descText = lang === 'uk' ? (match.tagline || match.taglineEn) : (match.taglineEn || match.tagline);
      const thumbUrl = safeRasterIcon(match.icon, 'https://meowlab.fun/apple-touch-icon.png');

      return embedReply(
        {
          author: { name: t.safetyAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png', url: 'https://meowlab.fun/api/' },
          title: t.safeTitle(match.name),
          url: projectUrl,
          description: descText ? String(descText).slice(0, 220) : undefined,
          color: statusMeta.color,
          thumbnail: { url: thumbUrl },
          fields,
          footer: { text: t.footerPrivateSafety },
          timestamp: new Date().toISOString(),
        },
        buttons,
      );
    }

    if (cmdName === 'top-servers') {
      const mode = sanitizeQuery(getOpt(opts, 'mode')).toLowerCase();
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/servers.json', url.origin).toString()));
      if (!assetRes.ok) {
        return embedReply({ title: t.apiDown, color: 0xef4444 });
      }
      const data = await assetRes.json();
      let list = Array.isArray(data.servers) ? data.servers : [];
      if (mode === 'license' || mode === 'offline') {
        list = list.filter((s) => s.accessMode === mode);
      }

      const prioritySlugs = new Set([
        'hypixel', 'anarchia-gg', 'rapy-pl', 'donutsmp', 'pika-network', 'jartex-network',
        'universocraft', 'minelegacy', 'kokscraft', 'mchub', 'insanitycraft', 'mcprison',
        'craftplay', 'blocksmc', 'fadecloud', 'mcpvp-club', 'cubecraft', 'wynncraft',
        'craftmc-pl', 'wildprison', 'wildwoodsmp', 'minecadia', 'akumamc', 'griefergames',
        'coralmc', 'rinaorc', '2b2t', 'manacube', 'gommehd', 'hoplite',
      ]);
      const prioritized = [
        ...list.filter((s) => prioritySlugs.has(s.slug)),
        ...list.filter((s) => !prioritySlugs.has(s.slug)),
      ].slice(0, 18);

      const liveResults = await Promise.all(
        prioritized.map(async (s) => {
          const st = await fetchMcStatusFast(s.ip, 1650);
          return { server: s, online: Boolean(st?.online), players: st?.online ? st.players : -1 };
        }),
      );

      const sorted = liveResults
        .sort((a, b) => b.players - a.players || a.server.name.localeCompare(b.server.name))
        .slice(0, 10);

      const lines = sorted.map((item, idx) => {
        const s = item.server;
        const badge = item.online && item.players >= 0
          ? `**${item.players.toLocaleString()}** ${t.onlineWord}`
          : t.offlineWord;
        const modeTag = s.accessMode === 'offline' ? t.modeOfflineShort : t.modeLicenseShort;
        return `**${idx + 1}. [${s.name}](${s.url})** — \`${s.ip}\` · ${badge} (${modeTag})`;
      });

      const titleMode = mode === 'offline' ? t.modeOffTitle : mode === 'license' ? t.modeLicTitle : t.modeAll;
      return embedReply(
        {
          author: { name: t.topAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png', url: 'https://meowlab.fun/category/server/' },
          title: t.topTitle(titleMode),
          url: 'https://meowlab.fun/category/server/',
          description: `${lines.join('\n')}\n\n${t.totalInCatalog(list.length)}`,
          color: 0x22c55e,
          footer: { text: t.footerTop },
          timestamp: new Date().toISOString(),
        },
        [
          { label: t.btnAllServers, url: 'https://meowlab.fun/category/server/' },
          { label: t.btnOpenApi, url: 'https://meowlab.fun/api/' },
        ],
      );
    }

    return embedReply(
      {
        author: { name: t.aboutAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png', url: 'https://meowlab.fun/' },
        title: t.aboutTitle,
        url: 'https://meowlab.fun/',
        description: t.aboutDesc,
        color: 0xf59e0b,
        image: { url: 'https://meowlab.fun/banner-api-launchers.jpg' },
        fields: [
          { name: t.fCommands, value: '`/server` · `/safe` · `/top-servers` · `/meowlab`', inline: false },
        ],
        footer: { text: t.footerAbout },
      },
      [
        { label: t.btnMainCatalog, url: 'https://meowlab.fun/' },
        { label: t.btnToolsShort, url: 'https://meowlab.fun/tools/' },
        { label: t.btnOpenApi, url: 'https://meowlab.fun/api/' },
      ],
    );
  }

  return jsonResp({ ok: false, error: 'unsupported_interaction_type' }, 400);
}

