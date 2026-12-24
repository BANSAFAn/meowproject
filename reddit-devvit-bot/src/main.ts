import { Devvit, SettingScope } from '@devvit/public-api';

Devvit.configure({
  redditAPI: true,
  http: { domains: ['discord.com'] },
  redis: true,
});

Devvit.addSettings([
  {
    type: 'string',
    name: 'discordChannelId',
    label: 'Discord Feed Channel ID',
    helpText: 'ID of the Discord channel where MeowLab publishes new project announcements.',
    defaultValue: '1584635779752271963',
    scope: SettingScope.Installation,
  },
  {
    type: 'string',
    name: 'discordBotToken',
    label: 'Discord Bot Token',
    helpText: 'Bot token with View Channel & Read Message History permission on the feed channel.',
    isSecret: true,
    scope: SettingScope.App,
  },
]);

const POSTED_HASH_KEY = 'meowlab:posted_discord_msgs';
const POSTED_SLUGS_KEY = 'meowlab:posted_project_slugs';
const JOB_ID_KEY = 'meowlab:scheduler_job_id';
const MAX_POSTS_PER_SYNC = 6;

interface DiscordEmbed {
  title?: string;
  description?: string;
  url?: string;
  fields?: Array<{ name?: string; value?: string }>;
}

interface DiscordMessage {
  id: string;
  content?: string;
  embeds?: DiscordEmbed[];
  timestamp?: string;
}

interface ParsedPost {
  id: string;
  key: string;
  title: string;
  text: string;
}

function extractProjectKey(title: string, text: string, url?: string): string {
  const combined = `${url || ''}\n${text}\n${title}`;
  const m = combined.match(/meowlab\.fun\/(?:[a-z]{2}\/)?(project|guides)\/([a-z0-9_-]+)/i);
  if (m && m[2]) return `${m[1].toLowerCase() === 'guides' ? 'guide' : 'slug'}:${m[2].toLowerCase()}`;
  return `title:${title.toLowerCase().replace(/\s+/g, ' ').trim()}`;
}

function parseDiscordMessage(msg: DiscordMessage): ParsedPost | null {
  const embed = Array.isArray(msg.embeds) && msg.embeds.length > 0 ? msg.embeds[0] : null;
  if (embed && embed.title) {
    const title = embed.title.trim().slice(0, 295);
    const parts: string[] = [];
    if (embed.description) parts.push(embed.description.trim());
    if (Array.isArray(embed.fields) && embed.fields.length > 0) {
      parts.push('---');
      for (const f of embed.fields) {
        if (f.name && f.value) parts.push(`- **${f.name}:** ${f.value}`);
      }
    }
    if (embed.url) parts.push('', `🔗 **View on MeowLab:** ${embed.url}`);
    const text = parts.join('\n').trim();
    return { id: msg.id, key: extractProjectKey(title, text, embed.url), title, text };
  }

  const raw = String(msg.content || '').trim();
  if (!raw) return null;

  const lines = raw.split(/\r?\n/);
  const firstLine = lines[0].replace(/^#+\s*/, '').replace(/^\*\*|\*\*$/g, '').trim();
  if (!firstLine) return null;

  const title = firstLine.length > 295 ? firstLine.slice(0, 292).trimEnd() + '...' : firstLine;
  const body = lines.slice(1).join('\n').trim() || firstLine;
  return { id: msg.id, key: extractProjectKey(title, body), title, text: body };
}

async function fetchDiscordMessages(channelId: string, botToken: string, limit = 10): Promise<DiscordMessage[]> {
  const cleanChannel = channelId.trim();
  const cleanToken = botToken.trim().replace(/^Bot\s+/i, '');
  if (!cleanChannel || !cleanToken) {
    throw new Error('Configure Discord Feed Channel ID and Discord Bot Token in App Settings first.');
  }

  const res = await fetch(`https://discord.com/api/v10/channels/${encodeURIComponent(cleanChannel)}/messages?limit=${limit}`, {
    method: 'GET',
    headers: {
      Authorization: `Bot ${cleanToken}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Discord API HTTP ${res.status}`);
  }

  const data = await res.json();
  return Array.isArray(data) ? (data as DiscordMessage[]) : [];
}

async function getDiscordConfig(settings: Devvit.Context['settings']): Promise<{ channelId: string; botToken: string }> {
  const channelId = String((await settings.get('discordChannelId')) || '1584635779752271963').trim();
  const botToken = String((await settings.get('discordBotToken')) || '').trim();
  return { channelId, botToken };
}

async function loadPostedProjectKeys(
  reddit: Devvit.Context['reddit'],
  redis: Devvit.Context['redis'],
  subredditName: string
): Promise<Set<string>> {
  const keys = new Set<string>();
  const stored = (await redis.hGetAll(POSTED_SLUGS_KEY)) || {};
  for (const k of Object.keys(stored)) keys.add(k);

  try {
    const recent = await reddit.getNewPosts({ subredditName, limit: 50 }).all();
    const toPersist: Record<string, string> = {};
    for (const p of recent) {
      const k = extractProjectKey(p.title || '', p.body || '', p.url || '');
      if (k && !keys.has(k)) {
        keys.add(k);
        toPersist[k] = 'existing';
      }
    }
    if (Object.keys(toPersist).length > 0) {
      await redis.hSet(POSTED_SLUGS_KEY, toPersist);
    }
  } catch (err) {
    console.warn('[MeowLab Discord->Reddit] Could not scan recent subreddit posts:', err);
  }

  return keys;
}

async function syncNewMessages(context: {
  reddit: Devvit.Context['reddit'];
  redis: Devvit.Context['redis'];
  settings: Devvit.Context['settings'];
}): Promise<number> {
  const { channelId, botToken } = await getDiscordConfig(context.settings);
  if (!channelId || !botToken) return 0;

  const subreddit = await context.reddit.getCurrentSubreddit();
  const messages = await fetchDiscordMessages(channelId, botToken, 100);
  if (messages.length === 0) return 0;

  const postedMap = (await context.redis.hGetAll(POSTED_HASH_KEY)) || {};
  const postedKeys = await loadPostedProjectKeys(context.reddit, context.redis, subreddit.name);

  const unseen = messages.filter((m) => m.id && !postedMap[m.id]).reverse();
  if (unseen.length === 0) return 0;

  let postedCount = 0;

  for (const msg of unseen) {
    if (postedCount >= MAX_POSTS_PER_SYNC) break;
    const parsed = parseDiscordMessage(msg);
    if (!parsed) {
      await context.redis.hSet(POSTED_HASH_KEY, { [msg.id]: 'skipped' });
      continue;
    }
    if (postedKeys.has(parsed.key)) {
      await context.redis.hSet(POSTED_HASH_KEY, { [msg.id]: 'duplicate-skipped' });
      continue;
    }
    const submitted = await context.reddit.submitPost({
      subredditName: subreddit.name,
      title: parsed.title,
      text: parsed.text,
    });
    try {
      await submitted.approve();
    } catch (approveErr) {
      console.warn('[MeowLab Discord->Reddit] Auto-approve note:', approveErr);
    }
    const nowIso = new Date().toISOString();
    await context.redis.hSet(POSTED_HASH_KEY, { [msg.id]: nowIso });
    await context.redis.hSet(POSTED_SLUGS_KEY, { [parsed.key]: nowIso });
    postedKeys.add(parsed.key);
    postedCount += 1;
  }

  return postedCount;
}

async function ensureScheduledJob(context: {
  scheduler: Devvit.Context['scheduler'];
  redis: Devvit.Context['redis'];
}): Promise<void> {
  const oldJobId = await context.redis.get(JOB_ID_KEY);
  if (oldJobId) {
    try {
      await context.scheduler.cancelJob(oldJobId);
    } catch {
    }
  }
  const jobId = await context.scheduler.runJob({
    name: 'sync_meowlab_discord',
    cron: '*/15 * * * *',
  });
  await context.redis.set(JOB_ID_KEY, jobId);
}

Devvit.addSchedulerJob({
  name: 'sync_meowlab_discord',
  onRun: async (_event, context) => {
    try {
      const count = await syncNewMessages(context);
      console.log(`[MeowLab Discord->Reddit] Synced: posted ${count} new project(s).`);
    } catch (err) {
      console.error('[MeowLab Discord->Reddit] Sync failed:', err);
    }
  },
});

Devvit.addTrigger({
  events: ['AppInstall', 'AppUpgrade'],
  onEvent: async (_event, context) => {
    await ensureScheduledJob(context);
    console.log('[MeowLab Discord->Reddit] Ready and scheduled every 15 minutes.');
  },
});

Devvit.addMenuItem({
  label: 'MeowLab: Sync New Projects Now',
  location: 'subreddit',
  forUserType: 'moderator',
  onPress: async (_event, context) => {
    try {
      const count = await syncNewMessages(context);
      context.ui.showToast(
        count > 0
          ? `Posted ${count} new MeowLab project(s) to r/${context.subredditName}!`
          : 'No new MeowLab messages found (or configure Discord settings).'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[MeowLab Discord->Reddit] Manual sync failed:', err);
      context.ui.showToast(`Sync failed: ${msg.slice(0, 120)}`);
    }
  },
});

Devvit.addMenuItem({
  label: 'MeowLab: Post Latest Project Now',
  location: 'subreddit',
  forUserType: 'moderator',
  onPress: async (_event, context) => {
    try {
      const { channelId, botToken } = await getDiscordConfig(context.settings);
      if (!channelId || !botToken) {
        context.ui.showToast('Set Discord Channel ID & Bot Token in Mod Tools -> Installed Apps -> meowlabsik.');
        return;
      }
      const subreddit = await context.reddit.getCurrentSubreddit();
      const messages = await fetchDiscordMessages(channelId, botToken, 50);
      const postedMap = (await context.redis.hGetAll(POSTED_HASH_KEY)) || {};
      const postedKeys = await loadPostedProjectKeys(context.reddit, context.redis, subreddit.name);

      let latest: ParsedPost | null = null;
      for (const m of messages) {
        if (!m.id || postedMap[m.id]) continue;
        const parsed = parseDiscordMessage(m);
        if (!parsed) {
          await context.redis.hSet(POSTED_HASH_KEY, { [m.id]: 'skipped' });
          continue;
        }
        if (postedKeys.has(parsed.key)) {
          await context.redis.hSet(POSTED_HASH_KEY, { [m.id]: 'duplicate-skipped' });
          continue;
        }
        latest = parsed;
        break;
      }

      if (!latest) {
        context.ui.showToast('All projects from the Discord feed are already posted!');
        return;
      }
      const submitted = await context.reddit.submitPost({
        subredditName: subreddit.name,
        title: latest.title,
        text: latest.text,
      });
      try {
        await submitted.approve();
      } catch (approveErr) {
        console.warn('[MeowLab Discord->Reddit] Auto-approve note:', approveErr);
      }
      const nowIso = new Date().toISOString();
      await context.redis.hSet(POSTED_HASH_KEY, { [latest.id]: nowIso });
      await context.redis.hSet(POSTED_SLUGS_KEY, { [latest.key]: nowIso });
      context.ui.showToast(`Posted & approved "${latest.title.slice(0, 55)}" to r/${subreddit.name}!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[MeowLab Discord->Reddit] Post latest failed:', err);
      context.ui.showToast(`Failed: ${msg.slice(0, 120)}`);
    }
  },
});

export default Devvit;
