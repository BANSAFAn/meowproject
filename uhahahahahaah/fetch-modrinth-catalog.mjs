import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.join('public', 'data', 'modrinth');
const API_BASE = 'https://api.modrinth.com/v2/search';
const PAGE_SIZE = 100;
const USER_AGENT = 'MeowLab-Catalog/2.0 (https://meowlab.fun; github.com/BANSAFAn/meowproject)';

const TARGETS = [
  { type: 'mod', file: 'mods.json', target: 1100 },
  { type: 'shader', file: 'shaders.json', target: 1000 },
  { type: 'resourcepack', file: 'resourcepacks.json', target: 1000 },
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function compactItem(h, type) {
  return {
    slug: h.slug,
    name: h.title,
    desc: String(h.description || '').slice(0, 180),
    author: h.author || '',
    icon: h.icon_url || '',
    downloads: Number(h.downloads || 0),
    follows: Number(h.follows || 0),
    license: h.license || '',
    categories: Array.isArray(h.categories) ? h.categories.slice(0, 4) : [],
    versions: Array.isArray(h.versions) ? h.versions.slice(-3) : [],
    clientSide: h.client_side || '',
    serverSide: h.server_side || '',
    url: `https://modrinth.com/${type}/${h.slug}`,
    updated: h.date_modified ? String(h.date_modified).slice(0, 10) : '',
  };
}

async function fetchCategory({ type, file, target }) {
  const items = [];
  const seen = new Set();
  const maxOffset = target;

  for (let offset = 0; offset < maxOffset; offset += PAGE_SIZE) {
    const facets = JSON.stringify([[`project_type:${type}`]]);
    const url = `${API_BASE}?facets=${encodeURIComponent(facets)}&index=downloads&limit=${PAGE_SIZE}&offset=${offset}`;
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) {
      console.warn(`[modrinth] ${type} offset=${offset} HTTP ${res.status}`);
      break;
    }
    const data = await res.json();
    const hits = Array.isArray(data?.hits) ? data.hits : [];
    if (hits.length === 0) break;

    for (const h of hits) {
      if (!h.slug || seen.has(h.slug)) continue;
      seen.add(h.slug);
      items.push(compactItem(h, type));
    }

    if (hits.length < PAGE_SIZE) break;
    if (offset + PAGE_SIZE >= Number(data?.total_hits || 0)) break;
    await sleep(140);
  }

  const outPath = path.join(OUT_DIR, file);
  fs.writeFileSync(outPath, JSON.stringify(items), 'utf8');
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`[modrinth] ${type}: ${items.length} items -> ${outPath} (${kb} KB)`);
  return items.length;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const counts = {};
  for (const t of TARGETS) {
    counts[t.type] = await fetchCategory(t);
  }
  const meta = {
    source: 'Modrinth Public API v2',
    updatedAt: new Date().toISOString(),
    counts,
    total: Object.values(counts).reduce((a, b) => a + b, 0),
  };
  fs.writeFileSync(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
  console.log('[modrinth] meta.json written:', meta);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
