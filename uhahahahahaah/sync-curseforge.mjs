import fs from 'node:fs';
import path from 'node:path';

const API = 'https://api.curseforge.com/v1/mods/search';
const GAME_ID = 432; // Minecraft
const OUT_DIR = path.join('public', 'data', 'modrinth');
const PAGE_SIZE = 50;

const CLASSES = [
  { classId: 6, type: 'mod', file: 'mods.json', pages: 6 },            // up to 300 top CF mods
  { classId: 6552, type: 'shader', file: 'shaders.json', pages: 4 },   // up to 200 top CF shaders
  { classId: 12, type: 'resourcepack', file: 'resourcepacks.json', pages: 6 }, // up to 300 top CF resource packs
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function normKey(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

async function fetchClass(apiKey, { classId, type, file, pages }) {
  const fullPath = path.join(OUT_DIR, file);
  const existing = fs.existsSync(fullPath) ? JSON.parse(fs.readFileSync(fullPath, 'utf8')) : [];
  const bySlug = new Map(existing.map((x) => [normKey(x.slug), x]));
  const byName = new Map(existing.map((x) => [normKey(x.name), x]));

  let enriched = 0;
  let added = 0;

  for (let p = 0; p < pages; p++) {
    const index = p * PAGE_SIZE;
    const url = `${API}?gameId=${GAME_ID}&classId=${classId}&sortField=2&sortOrder=desc&pageSize=${PAGE_SIZE}&index=${index}`;
    const res = await fetch(url, {
      headers: {
        'x-api-key': apiKey,
        Accept: 'application/json',
      },
    });
    if (res.status === 401 || res.status === 403) {
      console.error(`[curseforge] HTTP ${res.status} — check CURSEPOPKA_API secret in GitHub Secrets.`);
      return { enriched, added, count: existing.length, authError: true };
    }
    if (!res.ok) {
      console.warn(`[curseforge] ${type} page=${p} HTTP ${res.status}`);
      break;
    }
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    if (!list.length) break;

    for (const m of list) {
      const slug = String(m.slug || '').trim();
      const name = String(m.name || '').trim();
      if (!slug || !name) continue;
      const cfUrl = m.links?.websiteUrl || `https://www.curseforge.com/minecraft/${type === 'mod' ? 'mc-mods' : type === 'shader' ? 'shaders' : 'texture-packs'}/${slug}`;
      const match = bySlug.get(normKey(slug)) || byName.get(normKey(name));

      if (match) {
        if (!match.curseforgeUrl) match.curseforgeUrl = cfUrl;
        if (!match.icon && m.logo?.url) match.icon = m.logo.url;
        if ((!match.desc || match.desc.length < 20) && m.summary) match.desc = String(m.summary).trim();
        if (!match.sourceUrl && m.links?.sourceUrl) match.sourceUrl = m.links.sourceUrl;
        if (!match.wikiUrl && m.links?.wikiUrl) match.wikiUrl = m.links.wikiUrl;
        if (!match.issuesUrl && m.links?.issuesUrl) match.issuesUrl = m.links.issuesUrl;
        if (typeof m.downloadCount === 'number' && m.downloadCount > 0) {
          match.cfDownloads = Math.round(m.downloadCount);
        }
        enriched++;
      } else {
        const entry = {
          slug: `cf-${slug}`,
          name,
          desc: String(m.summary || `${name} on CurseForge.`).trim().slice(0, 220),
          author: m.authors?.[0]?.name || 'community',
          icon: m.logo?.url || '',
          downloads: Math.round(Number(m.downloadCount || 0)),
          cfDownloads: Math.round(Number(m.downloadCount || 0)),
          follows: 0,
          license: 'CurseForge',
          categories: Array.isArray(m.categories) ? m.categories.slice(0, 4).map((c) => c.name).filter(Boolean) : [],
          loaders: [],
          versions: Array.isArray(m.latestFilesIndexes)
            ? [...new Set(m.latestFilesIndexes.map((f) => f.gameVersion).filter(Boolean))].slice(0, 2)
            : [],
          url: cfUrl,
          curseforgeUrl: cfUrl,
          sourceUrl: m.links?.sourceUrl || undefined,
          wikiUrl: m.links?.wikiUrl || undefined,
          issuesUrl: m.links?.issuesUrl || undefined,
          updated: m.dateModified ? String(m.dateModified).slice(0, 10) : '',
          published: m.dateCreated ? String(m.dateCreated).slice(0, 10) : '',
          source: 'curseforge',
        };
        existing.push(entry);
        bySlug.set(normKey(slug), entry);
        byName.set(normKey(name), entry);
        added++;
      }
    }
    await sleep(180);
  }

  fs.writeFileSync(fullPath, JSON.stringify(existing), 'utf8');
  console.log(`[curseforge] ${type}: enriched=${enriched}, added=${added}, total=${existing.length}`);
  return { enriched, added, count: existing.length };
}

async function main() {
  const apiKey = (process.env.CURSEPOPKA_API || '').trim();
  if (!apiKey) {
    console.log('[curseforge] CURSEPOPKA_API secret is not set. Skipping.');
    return;
  }

  const counts = {};
  for (const c of CLASSES) {
    const res = await fetchClass(apiKey, c);
    counts[c.type] = res.count;
    if (res.authError) process.exit(1);
  }

  const metaPath = path.join(OUT_DIR, 'meta.json');
  const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : {};
  meta.source = 'Modrinth Public API v2 + CurseForge Core API v1';
  meta.updatedAt = new Date().toISOString();
  meta.counts = counts;
  meta.total = Object.values(counts).reduce((a, b) => a + Number(b || 0), 0);
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
  console.log('[curseforge] meta.json updated:', meta);
}

main().catch((err) => {
  console.error('[curseforge] Failed:', err?.message || err);
  process.exit(1);
});
