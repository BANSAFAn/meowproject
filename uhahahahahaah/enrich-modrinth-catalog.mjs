import fs from 'node:fs';
import path from 'node:path';

const DIR = path.join('public', 'data', 'modrinth');
const API = 'https://api.modrinth.com/v2/projects';
const UA = 'MeowLab-Enricher/2.0 (https://meowlab.fun; github.com/BANSAFAn/meowproject)';
const BATCH = 100;

const FILES = [
  { type: 'mod', file: 'mods.json' },
  { type: 'shader', file: 'shaders.json' },
  { type: 'resourcepack', file: 'resourcepacks.json' },
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function versionRange(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return [];
  const mc = arr.filter((v) => /^\d+\.\d+/.test(v));
  if (mc.length <= 2) return mc;
  return [mc[0], mc[mc.length - 1]];
}

async function enrichFile({ type, file }) {
  const fullPath = path.join(DIR, file);
  const items = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  const bySlug = new Map(items.map((x) => [x.slug, x]));
  const slugs = items.map((x) => x.slug).filter(Boolean);

  let enriched = 0;
  let withSource = 0;
  let withWiki = 0;
  let withDiscord = 0;

  for (let i = 0; i < slugs.length; i += BATCH) {
    const chunk = slugs.slice(i, i + BATCH);
    const url = `${API}?ids=${encodeURIComponent(JSON.stringify(chunk))}`;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!res.ok) {
        console.warn(`[enrich] ${type} batch ${i} HTTP ${res.status}`);
        await sleep(800);
        continue;
      }
      const projects = await res.json();
      if (!Array.isArray(projects)) continue;
      for (const p of projects) {
        const cur = bySlug.get(p.slug);
        if (!cur) continue;
        cur.desc = String(p.description || cur.desc || '').trim();
        if (p.icon_url) cur.icon = p.icon_url;
        if (p.license?.id) cur.license = p.license.id;
        if (Array.isArray(p.loaders) && p.loaders.length) cur.loaders = p.loaders.slice(0, 5);
        if (Array.isArray(p.game_versions) && p.game_versions.length) {
          cur.versions = versionRange(p.game_versions);
        }
        if (p.source_url) { cur.sourceUrl = p.source_url; withSource++; }
        if (p.wiki_url) { cur.wikiUrl = p.wiki_url; withWiki++; }
        if (p.issues_url) cur.issuesUrl = p.issues_url;
        if (p.discord_url) { cur.discordUrl = p.discord_url; withDiscord++; }
        if (typeof p.downloads === 'number') cur.downloads = p.downloads;
        if (typeof p.followers === 'number') cur.follows = p.followers;
        if (p.updated) cur.updated = String(p.updated).slice(0, 10);
        if (p.published) cur.published = String(p.published).slice(0, 10);
        cur.url = `https://modrinth.com/${type}/${p.slug}`;
        enriched++;
      }
    } catch (err) {
      console.warn(`[enrich] ${type} batch ${i} error:`, err?.message || err);
    }
    await sleep(160);
  }

  fs.writeFileSync(fullPath, JSON.stringify(items), 'utf8');
  const kb = (fs.statSync(fullPath).size / 1024).toFixed(1);
  console.log(`[enrich] ${type}: ${enriched}/${items.length} enriched | source=${withSource} wiki=${withWiki} discord=${withDiscord} | ${kb} KB`);
}

async function main() {
  for (const f of FILES) {
    await enrichFile(f);
  }
  console.log('[enrich] Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
