import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const addedDatesPath = path.resolve('Meow/data/added-dates.json');
const existing = JSON.parse(fs.readFileSync(addedDatesPath, 'utf8'));
const map = { ...existing };

const out = execSync(
  'git log --reverse --format="COMMIT:%ct" --diff-filter=A --name-only -- "Meow/projects/*/project.json"',
  { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
);

let ts = 0;
for (const raw of out.split(/\r?\n/)) {
  const line = raw.trim();
  if (!line) continue;
  if (line.startsWith('COMMIT:')) {
    ts = Number(line.slice(7)) || 0;
    continue;
  }
  const m = line.match(/^Meow\/projects\/([^/]+)\/project\.json$/);
  if (m && ts > 0) {
    const slug = m[1];
    if (!(slug in map) || ts > map[slug]) {
      map[slug] = ts;
    }
  }
}

const dirs = fs
  .readdirSync('Meow/projects')
  .filter((d) => fs.existsSync(path.join('Meow/projects', d, 'project.json')))
  .sort();

const sorted = {};
for (const slug of dirs) {
  if (map[slug]) {
    sorted[slug] = map[slug];
  }
}

fs.writeFileSync(addedDatesPath, JSON.stringify(sorted, null, 2) + '\n', 'utf8');

const top15 = Object.entries(sorted)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 15);
console.log(`Updated added-dates.json: ${Object.keys(sorted).length}/${dirs.length} projects`);
console.log('Top 15 newest:');
for (const [slug, t] of top15) {
  console.log(`  ${slug}: ${t} (${new Date(t * 1000).toISOString()})`);
}
