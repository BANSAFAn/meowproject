import { Devvit } from '@devvit/public-api';

Devvit.configure({
  redditAPI: true,
  http: { domains: ['meowlab.fun'] },
  redis: true,
});

const RSS_URL = 'https://meowlab.fun/rss.xml';
const POSTED_HASH_KEY = 'meowlab:posted_links';
const JOB_ID_KEY = 'meowlab:scheduler_job_id';
const MAX_POSTS_PER_SYNC = 3;

interface RssItem {
  title: string;
  link: string;
  description: string;
  category: string;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(re);
  return match ? decodeXmlEntities(match[1]) : '';
}

function parseRss(xml: string): RssItem[] {
  const items: RssItem[] = [];
  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(xml)) !== null) {
    const block = m[1];
    const title = extractTag(block, 'title');
    const link = extractTag(block, 'link') || extractTag(block, 'guid');
    const description = extractTag(block, 'description');
    const category = extractTag(block, 'category');
    if (title && link) {
      items.push({ title, link, description, category });
    }
  }
  return items;
}

async function fetchRssItems(): Promise<RssItem[]> {
  const res = await fetch(RSS_URL, {
    headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${RSS_URL}: HTTP ${res.status}`);
  }
  const xml = await res.text();
  return parseRss(xml);
}

function formatRedditPost(item: RssItem): { title: string; text: string } {
  const title = item.title.length > 295 ? item.title.slice(0, 292).trimEnd() + '...' : item.title;
  const ukLink = item.link.replace('https://meowlab.fun/en/project/', 'https://meowlab.fun/project/');
  const lines: string[] = [];
  if (item.description) {
    lines.push(item.description, '');
  }
  lines.push('---', '');
  if (item.category) {
    lines.push(`- **Category:** ${item.category}`);
  }
  lines.push(`- **View & Rate (0–100) on MeowLab:** ${item.link}`);
  if (ukLink !== item.link) {
    lines.push(`- **Українська версія:** ${ukLink}`);
  }
  lines.push('', '*Auto-posted from [MeowLab](https://meowlab.fun) — open Minecraft community directory.*');
  return { title, text: lines.join('\n').trim() };
}

async function seedExistingItems(redis: Devvit.Context['redis']): Promise<number> {
  const items = await fetchRssItems();
  if (items.length === 0) return 0;
  const existing = await redis.hGetAll(POSTED_HASH_KEY);
  const toSeed: Record<string, string> = {};
  const now = new Date().toISOString();
  for (const item of items) {
    if (!existing || !existing[item.link]) {
      toSeed[item.link] = `seeded:${now}`;
    }
  }
  const count = Object.keys(toSeed).length;
  if (count > 0) {
    await redis.hSet(POSTED_HASH_KEY, toSeed);
  }
  return count;
}

async function syncNewProjects(context: {
  reddit: Devvit.Context['reddit'];
  redis: Devvit.Context['redis'];
}): Promise<number> {
  const subreddit = await context.reddit.getCurrentSubreddit();
  const items = await fetchRssItems();
  if (items.length === 0) return 0;

  const postedMap = (await context.redis.hGetAll(POSTED_HASH_KEY)) || {};
  const isInitialized = Object.keys(postedMap).length > 0;
  if (!isInitialized) {
    await seedExistingItems(context.redis);
    return 0;
  }

  const unseen = items.filter((item) => !postedMap[item.link]);
  if (unseen.length === 0) return 0;

  const batch = unseen.slice(0, MAX_POSTS_PER_SYNC).reverse();
  let postedCount = 0;

  for (const item of batch) {
    const { title, text } = formatRedditPost(item);
    await context.reddit.submitPost({
      subredditName: subreddit.name,
      title,
      text,
    });
    await context.redis.hSet(POSTED_HASH_KEY, { [item.link]: new Date().toISOString() });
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
    name: 'sync_meowlab_rss',
    cron: '*/30 * * * *',
  });
  await context.redis.set(JOB_ID_KEY, jobId);
}

Devvit.addSchedulerJob({
  name: 'sync_meowlab_rss',
  onRun: async (_event, context) => {
    try {
      const count = await syncNewProjects(context);
      console.log(`[MeowLab RSS] Synced: posted ${count} new project(s).`);
    } catch (err) {
      console.error('[MeowLab RSS] Sync failed:', err);
    }
  },
});

Devvit.addTrigger({
  events: ['AppInstall', 'AppUpgrade'],
  onEvent: async (_event, context) => {
    const seeded = await seedExistingItems(context.redis);
    await ensureScheduledJob(context);
    console.log(`[MeowLab RSS] Ready. Seeded ${seeded} existing item(s) and scheduled 30-min sync.`);
  },
});

Devvit.addMenuItem({
  label: 'MeowLab: Sync New Projects Now',
  location: 'subreddit',
  forUserType: 'moderator',
  onPress: async (_event, context) => {
    try {
      const count = await syncNewProjects(context);
      context.ui.showToast(
        count > 0
          ? `Posted ${count} new MeowLab project(s) to r/${context.subredditName}!`
          : 'No new MeowLab projects since last sync.'
      );
    } catch (err) {
      console.error('[MeowLab RSS] Manual sync failed:', err);
      context.ui.showToast('MeowLab sync failed. Check devvit logs.');
    }
  },
});

Devvit.addMenuItem({
  label: 'MeowLab: Post Latest Project Now',
  location: 'subreddit',
  forUserType: 'moderator',
  onPress: async (_event, context) => {
    try {
      const subreddit = await context.reddit.getCurrentSubreddit();
      const items = await fetchRssItems();
      if (items.length === 0) {
        context.ui.showToast('MeowLab RSS feed is empty.');
        return;
      }
      const latest = items[0];
      const { title, text } = formatRedditPost(latest);
      await context.reddit.submitPost({
        subredditName: subreddit.name,
        title,
        text,
      });
      await context.redis.hSet(POSTED_HASH_KEY, { [latest.link]: new Date().toISOString() });
      context.ui.showToast(`Posted "${latest.title}" to r/${subreddit.name}!`);
    } catch (err) {
      console.error('[MeowLab RSS] Post latest failed:', err);
      context.ui.showToast('Failed to post latest project. Check devvit logs.');
    }
  },
});

export default Devvit;
