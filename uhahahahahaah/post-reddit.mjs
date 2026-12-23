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

function loadLocale(slug, lang) {
  return (
    readJsonSafe(path.join('Meow', 'projects', slug, 'locales', `${lang}.json`)) ||
    readJsonSafe(path.join('meowlab-lang-web', 'projects', slug, `${lang}.json`)) ||
    null
  );
}

function detectNewProjectFiles() {
  const manualSlug = (process.env.MANUAL_SLUG || '').trim();
  if (manualSlug) {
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

async function main() {
  const dryRun = process.argv.includes('--dry-run') || process.env.DRY_RUN === '1';
  const subreddit = (process.env.REDDIT_SUBREDDIT || DEFAULT_SUBREDDIT).trim().replace(/^r\//i, '');
  const discordWebhook = (process.env.DISCORD_FEED_WEBHOOK_URL || '').trim();
  const discordBotToken = (process.env.DISCORD_BOT_TOKEN || '').trim();
  const discordChannelId = (process.env.DISCORD_FEED_CHANNEL_ID || DEFAULT_DISCORD_CHANNEL_ID).trim();
  const files = detectNewProjectFiles();

  if (files.length === 0) {
    console.log('No newly added projects detected. Nothing to post.');
    return;
  }

  const batch = files.slice(0, MAX_POSTS_PER_RUN);
  const posts = batch.map(buildPost).filter(Boolean);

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

  if (discordWebhook || discordBotToken) {
    for (let i = 0; i < posts.length; i++) {
      const post = posts[i];
      if (discordWebhook) {
        await sendToDiscordWebhook(discordWebhook, post);
      } else {
        await sendToDiscordChannel(discordBotToken, discordChannelId, post);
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
