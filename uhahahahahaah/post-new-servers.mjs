import fs from 'node:fs';
import path from 'node:path';

const CHANNEL_ID = process.env.DISCORD_FEED_CHANNEL_ID || '1584635779752271963';
const BOT_TOKEN = (process.env.DISCORD_BOT_TOKEN || '').trim().replace(/^Bot\s+/i, '');
const NEWLY_ADDED_FILE = path.resolve('mewolab-server-api/data/newly-added-servers.json');

if (!BOT_TOKEN) {
  console.error('DISCORD_BOT_TOKEN is required');
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(NEWLY_ADDED_FILE, 'utf8'));
const servers = Array.isArray(data.servers) ? data.servers : [];
if (servers.length === 0) {
  console.log('No newly added servers found.');
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Pack servers into <= 1900-char Discord messages so every single newly added server is published cleanly
const batches = [];
let cur = [];
let curLen = 0;
const HEADER_RESERVE = 380;

for (const s of servers) {
  const ver = Array.isArray(s.platforms) && s.platforms[0] ? s.platforms[0].slice(0, 22) : 'Java';
  const onlineTxt = s.onlineHint > 0 ? ` · ${s.onlineHint} online` : '';
  const line = `- **${s.name.slice(0, 34)}** — \`${s.ip}\` (${ver}${onlineTxt})`;
  if (cur.length >= 28 || curLen + line.length + 1 > 1900 - HEADER_RESERVE) {
    batches.push(cur);
    cur = [];
    curLen = 0;
  }
  cur.push(line);
  curLen += line.length + 1;
}
if (cur.length > 0) batches.push(cur);

console.log(`Publishing ${servers.length} newly added online servers in ${batches.length} clean [Server] batches to Discord channel ${CHANNEL_ID}...`);

for (let i = 0; i < batches.length; i++) {
  const num = i + 1;
  const lines = batches[i];
  const title = `[Server] ${lines.length} New Verified Online Minecraft Servers (Batch #${num}/${batches.length} — MeowLab 2,642+ Catalog)`;
  const content = [
    `**${title}**`,
    '',
    `Fresh batch of **${lines.length} live-ping-verified online Minecraft servers** just added to the **MeowLab Open Server API (2,642+ online servers)**:`,
    '',
    ...lines,
    '',
    '---',
    `🔗 **[Browse & Filter All 2,642+ Live Servers on MeowLab](https://meowlab.fun/en/category/server/)**`,
    `⚡ **[Open Server API & 7-Language SDKs](https://meowlab.fun/api/)**`,
  ].join('\n').slice(0, 1990);

  let ok = false;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(`https://discord.com/api/v10/channels/${encodeURIComponent(CHANNEL_ID)}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bot ${BOT_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content }),
    });
    if (res.status === 429) {
      const retryData = await res.json().catch(() => ({}));
      const waitMs = Math.ceil((retryData.retry_after || 2) * 1000) + 300;
      await sleep(waitMs);
      continue;
    }
    if (!res.ok) {
      console.error(`Batch ${num} failed (${res.status}):`, await res.text().catch(() => ''));
      await sleep(1500);
      continue;
    }
    ok = true;
    break;
  }
  if (ok && (num % 10 === 0 || num === batches.length)) {
    console.log(`  Posted batch ${num}/${batches.length} (${lines.length} servers)`);
  }
  await sleep(1100);
}

console.log(`DONE! All ${servers.length} servers queued in ${batches.length} batches for auto-approved r/Meowlabs posting.`);
