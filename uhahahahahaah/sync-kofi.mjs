import fs from 'node:fs';
import path from 'node:path';

const HANDLE = (process.env.KOFI_HANDLE || 'meowlab').trim();
const PAGE_URL = `https://ko-fi.com/${HANDLE}/posts`;
const OUT_FILE = path.join('public', 'data', 'kofi-posts.json');

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function loadExisting() {
  try {
    if (!fs.existsSync(OUT_FILE)) return [];
    const data = JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'));
    return Array.isArray(data?.posts) ? data.posts : [];
  } catch {
    return [];
  }
}

async function main() {
  const existing = loadExisting();
  const byId = new Map(existing.map((p) => [String(p.id), p]));

  let html = '';
  try {
    const res = await fetch(PAGE_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MeowLab-Sync/1.0; +https://meowlab.fun)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!res.ok) {
      console.warn(`[kofi-sync] HTTP ${res.status} from ${PAGE_URL} — keeping ${existing.length} cached post(s).`);
      return;
    }
    html = await res.text();
  } catch (err) {
    console.warn(`[kofi-sync] Fetch skipped (${err?.message || err}) — keeping ${existing.length} cached post(s).`);
    return;
  }

  if (/cf-browser-verification|Just a moment/i.test(html)) {
    console.warn(`[kofi-sync] Cloudflare challenge detected on ${PAGE_URL} — keeping cached posts.`);
    return;
  }

  const re = /href=["'](?:https:\/\/ko-fi\.com)?(\/post\/[^"'>]+-([A-Z0-9]{8,12}))["'][^>]*>([\s\S]{1,180}?)<\/a>/gi;
  let added = 0;
  let m;
  while ((m = re.exec(html)) !== null) {
    const rel = m[1];
    const id = m[2];
    const rawTitle = decodeEntities(m[3].replace(/<[^>]+>/g, ''));
    if (!id || byId.has(id) || rawTitle.length < 4) continue;
    byId.set(id, {
      id,
      title: rawTitle.slice(0, 120),
      url: `https://ko-fi.com${rel}`,
      date: new Date().toISOString().slice(0, 10),
      summary: 'Published on Ko-fi (@meowlab).',
    });
    added++;
  }

  if (added === 0) {
    console.log(`[kofi-sync] No new posts found (${existing.length} total).`);
    return;
  }

  const posts = Array.from(byId.values()).slice(0, 30);
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(
    OUT_FILE,
    JSON.stringify(
      {
        source: PAGE_URL,
        updatedAt: new Date().toISOString(),
        posts,
      },
      null,
      2
    ) + '\n',
    'utf8'
  );
  console.log(`[kofi-sync] Added ${added} new post(s) -> ${OUT_FILE} (${posts.length} total).`);
}

main().catch((err) => {
  console.warn('[kofi-sync] Non-fatal error:', err?.message || err);
});
