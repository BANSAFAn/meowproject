import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_SUBREDDIT = 'Meowlabs';
const MAX_POSTS_PER_RUN = 5;
const DELAY_MS = 3000;

const CATEGORY_LABELS = {
  launcher: 'Launcher',
  client: 'Client',
  modpack: 'Modpack',
  mod: 'Mod',
  shader: 'Shader',
  resourcepack: 'Resource Pack',
  server: 'Server',
  website: 'Website',
  youtuber: 'YouTuber',
  project: 'Project',
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

let externalEnCache = null;
function loadLocale(slug, lang) {
  const local = readJsonSafe(path.join('Meow', 'projects', slug, 'locales', `${lang}.json`));
  if (local && (local.tagline || local.description)) return local;
  if (lang === 'en') {
    if (externalEnCache === null) {
      externalEnCache = readJsonSafe(path.join('meowlab-lang-web', 'projects', 'en.json')) || {};
    }
    if (externalEnCache[slug]) return externalEnCache[slug];
  }
  return readJsonSafe(path.join('meowlab-lang-web', 'projects', slug, `${lang}.json`)) || null;
}

function detectNewProjectFiles() {
  const manualSlug = (process.env.MANUAL_SLUG || '').trim();
  if (manualSlug) {
    if (manualSlug.toLowerCase() === 'next' || manualSlug.toLowerCase() === 'auto') {
      return ['__AUTO_NEXT__'];
    }
    const slugs = manualSlug.split(',').map((s) => s.trim()).filter(Boolean);
    const found = [];
    for (const s of slugs) {
      const file = path.posix.join('Meow/projects', s, 'project.json');
      if (!fs.existsSync(file)) {
        throw new Error(`Project file not found for slug "${s}": ${file}`);
      }
      found.push(file);
    }
    return found;
  }

  const before = (process.env.GITHUB_BEFORE || '').trim();
  const sha = (process.env.GITHUB_SHA || 'HEAD').trim();
  const range =
    before && !/^0+$/.test(before) ? `${before} ${sha}` : 'HEAD~1 HEAD';

  let diff = '';
  try {
    diff = execSync(
      `git diff --diff-filter=A --name-only ${range} -- "Meow/projects/*/project.json"`,
      { encoding: 'utf8' }
    ).trim();
  } catch {
    diff = execSync(
      'git diff --diff-filter=A --name-only HEAD~1 HEAD -- "Meow/projects/*/project.json"',
      { encoding: 'utf8' }
    ).trim();
  }

  return diff
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((f) => f && fs.existsSync(f));
}

function buildPost(file) {
  const meta = readJsonSafe(file);
  if (!meta) return null;

  const slug = String(meta.slug || file.split('/')[2] || '').trim();
  if (!slug) return null;

  const en = loadLocale(slug, 'en') || {};
  const uk = loadLocale(slug, 'uk') || {};
  const primary = en.tagline || en.description ? en : uk;

  const catKey = String(meta.category || 'project').toLowerCase();
  const catLabel = CATEGORY_LABELS[catKey] || 'Project';
  const name = String(meta.name || slug).trim();
  const shortTagline = String(primary.tagline || '').trim();

  let title = `[${catLabel}] ${name}`;
  if (shortTagline) {
    title += ` — ${shortTagline}`;
  }
  if (title.length > 295) {
    title = title.slice(0, 292).trimEnd() + '...';
  }

  const isOpenSource = Array.isArray(meta.sourceLinks) && meta.sourceLinks.length > 0;
  const officialUrl = meta.website || (isOpenSource ? meta.sourceLinks[0].url : '') || meta.youtubeUrl || '';
  const enUrl = `https://meowlab.fun/en/project/${slug}/`;

  const lines = [];
  if (primary.tagline) lines.push(`**${primary.tagline}**`, '');
  if (primary.description) lines.push(primary.description, '');

  lines.push('---', '');
  lines.push(`- **Category:** ${catLabel}`);
  if (meta.developer) lines.push(`- **Developer:** ${meta.developer}`);
  if (meta.country) lines.push(`- **Country:** ${meta.country}`);
  if (meta.serverIp) lines.push(`- **Server IP:** \`${meta.serverIp}\``);
  if (meta.license) lines.push(`- **License:** ${meta.license}${isOpenSource ? ' (Open Source)' : ''}`);
  if (Array.isArray(meta.platforms) && meta.platforms.length > 0) {
    lines.push(`- **Platforms:** ${meta.platforms.join(', ')}`);
  }
  if (meta.verified) lines.push('- **Safety:** Verified on MeowLab');
  if (meta.dangerReport) {
    lines.push(`- **Safety Warning:** ⚠️ Flagged as **DANGEROUS** on MeowLab${meta.dangerReport.reason ? ` (${meta.dangerReport.reason})` : ''}`);
  }

  if (Array.isArray(primary.features) && primary.features.length > 0) {
    lines.push('', '**Highlights:**');
    for (const feat of primary.features.slice(0, 5)) {
      lines.push(`- ${feat}`);
    }
  }

  const officialLabel = officialUrl.includes('github.com')
    ? 'GitHub Repository'
    : officialUrl.includes('modrinth.com')
    ? 'Modrinth Page'
    : officialUrl.includes('curseforge.com')
    ? 'CurseForge Page'
    : 'Official Website';

  lines.push('', '---', '');
  lines.push(`🔗 **[Open ${name} on MeowLab (Rate 0–100)](${enUrl})**`);
  if (officialUrl) lines.push(`🌐 **[${officialLabel}](${officialUrl})**`);

  if (Array.isArray(meta.tags) && meta.tags.length > 0) {
    lines.push('', `*Tags: ${meta.tags.slice(0, 8).map((t) => `#${String(t).replace(/\s+/g, '')}`).join(' ')}*`);
  }

  return {
    slug,
    title,
    text: lines.join('\n').trim(),
  };
}

async function getRedditToken(clientId, clientSecret, username, password) {
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'User-Agent': `web:meowlab-autopost:v1.1 (by /u/${username})`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'password',
      username,
      password,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`Reddit OAuth failed (${res.status}): ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

async function submitPost(token, username, subreddit, post) {
  const res = await fetch('https://oauth.reddit.com/api/submit', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'User-Agent': `web:meowlab-autopost:v1.1 (by /u/${username})`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      api_type: 'json',
      kind: 'self',
      sr: subreddit,
      title: post.title,
      text: post.text,
      resubmit: 'true',
      sendreplies: 'true',
    }),
  });
  const data = await res.json();
  const errors = data?.json?.errors;
  if (!res.ok || (Array.isArray(errors) && errors.length > 0)) {
    throw new Error(`Reddit submit failed for ${post.slug}: ${JSON.stringify(data)}`);
  }
  return data?.json?.data?.url || '';
}

const DEFAULT_DISCORD_CHANNEL_ID = '1584635779752271963';

function extractSlugFromContent(text) {
  const raw = String(text || '');
  const m = raw.match(/meowlab\.fun\/(?:[a-z]{2}\/)?(project|guides)\/([a-z0-9_-]+)/i);
  if (m && m[2]) return (m[1].toLowerCase() === 'guides' ? `guide:${m[2]}` : m[2]).toLowerCase();
  return null;
}

function normalizeTitleKey(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/^#+\s*/, '')
    .replace(/^\*\*|\*\*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchAlreadyPostedFromDiscord(botToken, channelId) {
  const postedSlugs = new Set();
  const postedTitles = new Set();
  if (!botToken || !channelId) return { postedSlugs, postedTitles };

  try {
    const cleanToken = botToken.trim().replace(/^Bot\s+/i, '');
    let before = '';
    for (let page = 0; page < 3; page++) {
      const qs = before ? `limit=100&before=${encodeURIComponent(before)}` : 'limit=100';
      const res = await fetch(`https://discord.com/api/v10/channels/${encodeURIComponent(channelId)}/messages?${qs}`, {
        headers: { Authorization: `Bot ${cleanToken}`, Accept: 'application/json' },
      });
      if (!res.ok) break;
      const msgs = await res.json();
      if (!Array.isArray(msgs) || msgs.length === 0) break;

      for (const m of msgs) {
        const content = String(m.content || '');
        const embedText = Array.isArray(m.embeds)
          ? m.embeds.map((e) => `${e.title || ''}\n${e.url || ''}\n${e.description || ''}`).join('\n')
          : '';
        const combined = `${content}\n${embedText}`;
        const slug = extractSlugFromContent(combined);
        if (slug) postedSlugs.add(slug);

        const firstLine = (content.split(/\r?\n/)[0] || (m.embeds?.[0]?.title || '')).trim();
        const tk = normalizeTitleKey(firstLine);
        if (tk) postedTitles.add(tk);
      }

      if (msgs.length < 100) break;
      before = msgs[msgs.length - 1].id;
    }
  } catch (err) {
    console.warn('Could not fetch Discord history for deduplication:', err?.message || err);
  }

  return { postedSlugs, postedTitles };
}

function getAllCatalogProjectFilesOrdered() {
  const addedDates = readJsonSafe(path.join('Meow', 'data', 'added-dates.json')) || {};
  const projectsDir = path.join('Meow', 'projects');
  if (!fs.existsSync(projectsDir)) return [];

  const entries = fs
    .readdirSync(projectsDir)
    .map((slug) => {
      const file = path.posix.join('Meow/projects', slug, 'project.json');
      if (!fs.existsSync(file)) return null;
      return {
        slug: slug.toLowerCase(),
        file,
        addedAt: Number(addedDates[slug] || 0),
      };
    })
    .filter(Boolean);

  entries.sort((a, b) => b.addedAt - a.addedAt || a.slug.localeCompare(b.slug));
  return entries;
}

function pickNextUnpostedProjectFile(postedSlugs, postedTitles, usedSlugs) {
  const all = getAllCatalogProjectFilesOrdered();
  for (const item of all) {
    if (postedSlugs.has(item.slug) || usedSlugs.has(item.slug)) continue;
    const candidate = buildPost(item.file);
    if (!candidate) continue;
    if (postedTitles.has(normalizeTitleKey(candidate.title))) continue;
    usedSlugs.add(item.slug);
    return candidate;
  }
  return null;
}

async function sendToDiscordWebhook(webhookUrl, post) {
  const content = `**${post.title}**\n${post.text}`.slice(0, 1990);
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'MeowLab Catalog',
      content,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Discord webhook failed (${res.status}): ${body}`);
  }
}

async function sendToDiscordChannel(botToken, channelId, post) {
  const content = `**${post.title}**\n${post.text}`.slice(0, 1990);
  const cleanToken = botToken.trim().replace(/^Bot\s+/i, '');
  const res = await fetch(`https://discord.com/api/v10/channels/${encodeURIComponent(channelId)}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bot ${cleanToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Discord bot message failed (${res.status}): ${body}`);
  }
}

function getDiffRange() {
  const before = (process.env.GITHUB_BEFORE || '').trim();
  const sha = (process.env.GITHUB_SHA || 'HEAD').trim();
  return before && !/^0+$/.test(before) ? `${before} ${sha}` : 'HEAD~1 HEAD';
}

function detectNewGuideSlugs() {
  const manualSlug = (process.env.MANUAL_SLUG || '').trim();
  if (manualSlug) {
    if (manualSlug.toLowerCase().startsWith('guide:')) {
      return manualSlug
        .slice(6)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  }

  const range = getDiffRange();
  let patch = '';
  try {
    patch = execSync(`git diff -U0 ${range} -- "Meow/data/guides.ts"`, { encoding: 'utf8' });
  } catch {
    try {
      patch = execSync('git diff -U0 HEAD~1 HEAD -- "Meow/data/guides.ts"', { encoding: 'utf8' });
    } catch {
      return [];
    }
  }

  const added = [];
  const re = /^\+\s*slug:\s*['"]([a-z0-9_-]+)['"]/gim;
  let m;
  while ((m = re.exec(patch)) !== null) {
    if (!added.includes(m[1])) added.push(m[1]);
  }
  return added;
}

function buildGuidePost(slug) {
  const enBundle = readJsonSafe(path.join('Meow', 'data', 'guides-i18n', 'en.json'));
  const g = enBundle?.guides?.[slug];
  if (!g || !g.title) return null;

  const isSecurity = /security|danger|unsafe|audit|investigation|tlauncher|legacy/i.test(`${g.category || ''} ${g.title || ''} ${slug}`);
  const prefix = isSecurity ? '[News]' : '[News]';
  let title = `${prefix} ${g.title}`.trim();
  if (title.length > 295) title = title.slice(0, 292).trimEnd() + '...';

  const articleUrl = `https://meowlab.fun/en/guides/${slug}/`;
  const lines = [];
  if (g.summary) lines.push(`**${g.summary}**`, '');
  if (isSecurity) {
    lines.push('⚠️ **Security Note:** Read the full investigation and safety alternatives on MeowLab.', '');
  }

  const guidesTs = fs.existsSync('Meow/data/guides.ts') ? fs.readFileSync('Meow/data/guides.ts', 'utf8') : '';
  const blockRe = new RegExp(`slug:\\s*['"]${slug}['"][\\s\\S]{0,600}?youtubeId:\\s*['"]([A-Za-z0-9_-]{6,})['"]`);
  const ytMatch = guidesTs.match(blockRe);
  if (ytMatch && ytMatch[1]) {
    lines.push(`▶️ **Video Breakdown:** https://www.youtube.com/watch?v=${ytMatch[1]}`, '');
  }

  if (Array.isArray(g.sections) && g.sections.length > 0) {
    lines.push('**What is inside:**');
    for (const sec of g.sections.slice(0, 5)) {
      if (sec.heading) lines.push(`- ${sec.heading}`);
    }
    lines.push('');
  }

  lines.push('---', '');
  lines.push(`📰 **[Read Full Article in 15 Languages on MeowLab](${articleUrl})**`);
  lines.push(`🛡️ **[Browse Verified Open-Source Launchers](https://meowlab.fun/en/category/launcher/)**`);

  return {
    slug: `guide:${slug}`,
    title,
    text: lines.join('\n').trim(),
  };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run') || process.env.DRY_RUN === '1';
  const subreddit = (process.env.REDDIT_SUBREDDIT || DEFAULT_SUBREDDIT).trim().replace(/^r\//i, '');
  const discordWebhook = (process.env.DISCORD_FEED_WEBHOOK_URL || '').trim();
  const discordBotToken = (process.env.DISCORD_BOT_TOKEN || '').trim();
  const discordChannelId = (process.env.DISCORD_FEED_CHANNEL_ID || DEFAULT_DISCORD_CHANNEL_ID).trim();
  const manualRaw = (process.env.MANUAL_SLUG || '').trim();
  const guideSlugs = detectNewGuideSlugs();
  const files = manualRaw.toLowerCase().startsWith('guide:') ? [] : detectNewProjectFiles();

  if (files.length === 0 && guideSlugs.length === 0) {
    console.log('No newly added projects or news articles detected. Nothing to post.');
    return;
  }

  const batch = files.slice(0, MAX_POSTS_PER_RUN);
  const { postedSlugs, postedTitles } = await fetchAlreadyPostedFromDiscord(discordBotToken, discordChannelId);
  const usedSlugs = new Set();
  const posts = [];

  for (const gSlug of guideSlugs) {
    const gPost = buildGuidePost(gSlug);
    if (!gPost) continue;
    const gKey = gPost.slug.toLowerCase();
    const gTitleKey = normalizeTitleKey(gPost.title);
    if (postedSlugs.has(gKey) || postedTitles.has(gTitleKey) || usedSlugs.has(gKey)) {
      console.log(`Skipping guide "${gSlug}" (already published).`);
      continue;
    }
    usedSlugs.add(gKey);
    posts.push(gPost);
  }

  for (const file of batch) {
    if (file === '__AUTO_NEXT__') {
      const nextPost = pickNextUnpostedProjectFile(postedSlugs, postedTitles, usedSlugs);
      if (nextPost) {
        console.log(`Auto-selected next unposted project: "${nextPost.slug}"`);
        posts.push(nextPost);
      }
      continue;
    }

    const post = buildPost(file);
    if (!post) continue;

    const slugKey = post.slug.toLowerCase();
    const titleKey = normalizeTitleKey(post.title);
    if (postedSlugs.has(slugKey) || postedTitles.has(titleKey) || usedSlugs.has(slugKey)) {
      console.log(`Skipping "${post.slug}" (already published) -> picking another unposted project from MeowLab...`);
      const fallback = pickNextUnpostedProjectFile(postedSlugs, postedTitles, usedSlugs);
      if (fallback) {
        console.log(`Selected replacement project: "${fallback.slug}"`);
        posts.push(fallback);
      } else {
        console.log('No unposted replacement projects left in catalog.');
      }
      continue;
    }

    usedSlugs.add(slugKey);
    posts.push(post);
  }

  if (posts.length === 0) {
    console.log('All candidate projects are already published and no unposted replacements remain.');
    return;
  }

  if (dryRun) {
    console.log(`[DRY RUN] Target subreddit: r/${subreddit} (${posts.length} post(s))`);
    for (const post of posts) {
      console.log('\n==============================');
      console.log('TITLE:', post.title);
      console.log('------------------------------');
      console.log(post.text);
    }
    return;
  }

  if (discordBotToken || discordWebhook) {
    for (let i = 0; i < posts.length; i++) {
      const post = posts[i];
      if (discordBotToken) {
        await sendToDiscordChannel(discordBotToken, discordChannelId, post);
      } else {
        await sendToDiscordWebhook(discordWebhook, post);
      }
      console.log(`Posted "${post.slug}" to Discord channel ${discordChannelId} (for r/${subreddit} Devvit sync).`);
      if (i < posts.length - 1) await sleep(1500);
    }
  }

  const { REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USERNAME, REDDIT_PASSWORD } = process.env;
  if (!REDDIT_CLIENT_ID || !REDDIT_CLIENT_SECRET || !REDDIT_USERNAME || !REDDIT_PASSWORD) {
    if (!discordWebhook && !discordBotToken) {
      console.log(`Neither Discord feed credentials nor Reddit OAuth secrets are configured yet (target: r/${subreddit}). Skipping.`);
    }
    return;
  }

  const token = await getRedditToken(
    REDDIT_CLIENT_ID.trim(),
    REDDIT_CLIENT_SECRET.trim(),
    REDDIT_USERNAME.trim(),
    REDDIT_PASSWORD.trim()
  );

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const url = await submitPost(token, REDDIT_USERNAME.trim(), subreddit, post);
    console.log(`Posted "${post.slug}" to r/${subreddit}: ${url}`);
    if (i < posts.length - 1) await sleep(DELAY_MS);
  }

  if (files.length > MAX_POSTS_PER_RUN) {
    console.log(`Capped at ${MAX_POSTS_PER_RUN} posts per push (${files.length - MAX_POSTS_PER_RUN} skipped to respect Reddit rate limits).`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
