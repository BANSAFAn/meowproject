import fs from 'node:fs';
import path from 'node:path';

const SUPPORTERS_FILE = path.join('Meow', 'data', 'supporters.json');
const MONO_API = 'https://api.monobank.ua';
const WINDOW_SEC = 30 * 24 * 60 * 60; // Monobank max per request is ~31 days
const MAX_MONTHS_BACK = 12;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function loadSupporters() {
  if (!fs.existsSync(SUPPORTERS_FILE)) {
    return { links: {}, supporters: [] };
  }
  return JSON.parse(fs.readFileSync(SUPPORTERS_FILE, 'utf8'));
}

async function resolveJarId(token, explicitJarId) {
  if (explicitJarId) return explicitJarId;
  const res = await fetch(`${MONO_API}/personal/client-info`, {
    headers: { 'X-Token': token },
  });
  if (!res.ok) {
    throw new Error(`Monobank client-info HTTP ${res.status}`);
  }
  const info = await res.json();
  const jars = Array.isArray(info?.jars) ? info.jars : [];
  if (jars.length === 0) {
    throw new Error('No Monobank jars found on this account.');
  }
  const match = jars.find((j) => /meow/i.test(String(j.title || ''))) || jars[0];
  return match.id;
}

function extractDonorName(tx) {
  const comment = String(tx.comment || '').replace(/[\r\n]+/g, ' ').trim();
  if (comment) return comment.slice(0, 56);
  const desc = String(tx.description || '').replace(/^(Від:\s*|From:\s*)/i, '').trim();
  if (desc && !/банка|jar|поповнення/i.test(desc)) return desc.slice(0, 56);
  return 'Anonymous Supporter';
}

async function fetchWindow(token, jarId, fromSec, toSec) {
  const res = await fetch(
    `${MONO_API}/personal/statement/${encodeURIComponent(jarId)}/${fromSec}/${toSec}`,
    { headers: { 'X-Token': token } }
  );
  if (res.status === 429) {
    console.warn('[monobank-sync] Rate limited (429) — will continue older history on next run.');
    return null;
  }
  if (!res.ok) {
    console.warn(`[monobank-sync] statement HTTP ${res.status} — keeping existing supporters.`);
    return null;
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

async function main() {
  const token = (process.env.MONOBANK_TOKEN || '').trim();
  const explicitJarId = (process.env.MONOBANK_JAR_ID || '').trim();

  if (!token) {
    console.log('[monobank-sync] MONOBANK_TOKEN secret is not set. Skipping.');
    return;
  }

  const jarId = await resolveJarId(token, explicitJarId);
  const data = loadSupporters();
  const list = Array.isArray(data.supporters) ? data.supporters : [];
  const seenKeys = new Set(
    list
      .filter((s) => s.platform === 'monobank')
      .map((s) => String(s.txId || s.name).toLowerCase())
  );

  const nowSec = Math.floor(Date.now() / 1000);
  const minSec = nowSec - MAX_MONTHS_BACK * WINDOW_SEC;
  let added = 0;
  let changed = false;

  const collect = (txns) => {
    for (const tx of txns) {
      if (!tx || typeof tx.amount !== 'number' || tx.amount <= 0) continue;
      const txId = String(tx.id || '').toLowerCase();
      if (!txId || seenKeys.has(txId)) continue;

      const displayName = extractDonorName(tx);
      const date = tx.time
        ? new Date(tx.time * 1000).toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);

      list.push({
        txId,
        name: displayName,
        platform: 'monobank',
        tier: 'Monobank Supporter',
        note: `Supported on ${date}`,
      });
      seenKeys.add(txId);
      added++;
      changed = true;
    }
  };

  // 1. Always fetch the latest 30-day window
  const recent = await fetchWindow(token, jarId, nowSec - WINDOW_SEC, nowSec);
  if (recent) {
    collect(recent);
    console.log(`[monobank-sync] Latest 30d checked: ${recent.length} tx(s).`);
  }

  // 2. Incrementally backfill older 30-day windows (up to 12 months) without hitting 429
  let cursor = Number(data.monobankBackfillCursor || (nowSec - WINDOW_SEC));
  if (cursor > minSec) {
    await sleep(62000); // Monobank enforces 1 request / 60s on statement endpoint
    const nextFrom = Math.max(minSec, cursor - WINDOW_SEC);
    const older = await fetchWindow(token, jarId, nextFrom, cursor);
    if (older) {
      collect(older);
      data.monobankBackfillCursor = nextFrom;
      changed = true;
      console.log(`[monobank-sync] Backfill window checked (${new Date(nextFrom * 1000).toISOString().slice(0, 10)}): ${older.length} tx(s).`);
    }
  }

  if (!changed) {
    console.log('[monobank-sync] No new incoming jar donations found.');
    return;
  }

  // Keep Monobank supporters ordered newest-first while preserving other platforms
  const others = list.filter((s) => s.platform !== 'monobank');
  const mono = list
    .filter((s) => s.platform === 'monobank')
    .sort((a, b) => String(b.note || '').localeCompare(String(a.note || '')));

  data.supporters = [...others, ...mono];
  fs.writeFileSync(SUPPORTERS_FILE, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`[monobank-sync] Saved supporters.json (+${added} new Monobank donor(s), ${mono.length} total Monobank).`);
}

main().catch((err) => {
  console.warn('[monobank-sync] Non-fatal error:', err?.message || err);
});
