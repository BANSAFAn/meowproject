import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = process.cwd();

// 1. Generate public/data/suggest-descs.json so HTML cards don't embed 6 duplicate descriptions per project
const projectsDir = path.join(root, 'Meow', 'projects');
const suggestDescs = {};
const LANGS = ['uk', 'en', 'de', 'pl', 'be', 'kk'];

for (const slug of fs.readdirSync(projectsDir)) {
  const locDir = path.join(projectsDir, slug, 'locales');
  if (!fs.existsSync(locDir)) continue;
  const entry = {};
  for (const l of LANGS) {
    const f = path.join(locDir, `${l}.json`);
    if (fs.existsSync(f)) {
      try {
        const j = JSON.parse(fs.readFileSync(f, 'utf8'));
        if (j.description) entry[l] = j.description;
      } catch { /* ignore */ }
    }
  }
  suggestDescs[slug] = entry;
}

const outDescs = path.join(root, 'public', 'data', 'suggest-descs.json');
fs.mkdirSync(path.dirname(outDescs), { recursive: true });
fs.writeFileSync(outDescs, JSON.stringify(suggestDescs), 'utf8');

// 2. Minify Meow/scripts/catalog-client.js -> public/scripts/catalog-client.js via esbuild
const srcJs = path.join(root, 'Meow', 'scripts', 'catalog-client.js');
const outJs = path.join(root, 'public', 'scripts', 'catalog-client.js');

if (fs.existsSync(srcJs)) {
  let esbuild = null;
  try {
    esbuild = require('esbuild');
  } catch {
    try {
      esbuild = require(path.join(root, 'node_modules', '.pnpm', 'esbuild@0.25.12', 'node_modules', 'esbuild'));
    } catch { /* fallback */ }
  }

  const raw = fs.readFileSync(srcJs, 'utf8');
  if (esbuild) {
    const res = esbuild.transformSync(raw, {
      loader: 'js',
      minify: true,
      target: 'es2020',
    });
    fs.writeFileSync(outJs, res.code, 'utf8');
    console.log(
      `[build-perf] catalog-client.js minified: ${(raw.length / 1024).toFixed(1)} KB -> ${(res.code.length / 1024).toFixed(1)} KB`
    );
  } else {
    fs.writeFileSync(outJs, raw, 'utf8');
    console.log('[build-perf] esbuild not found, copied catalog-client.js unminified');
  }
}

console.log(
  `[build-perf] suggest-descs.json written (${Object.keys(suggestDescs).length} projects, ${(fs.statSync(outDescs).size / 1024).toFixed(1)} KB)`
);
