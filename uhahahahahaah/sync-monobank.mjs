import fs from 'node:fs';
import path from 'node:path';

const SUPPORTERS_FILE = path.join('Meow', 'data', 'supporters.json');
const MONO_API = 'https://api.monobank.ua';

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

async function main() {
  const token = (process.env.MONOBANK_TOKEN || '').trim();
  const explicitJarId = (process.env.MONOBANK_JAR_ID || '').trim();

  if (!token) {
    console.log('[monobank-sync] MONOBANK_TOKEN secret is not set. Skipping.');
    return;
  }

  const jarId = await resolveJarId(token, explicitJarId);
  const nowSec = Math.floor(Date.now() / 1000);
  const fromSec = nowSec - 30 * 24 * 60 * 60; // last 30 days

  const res = await fetch(`${MONO_API}/personal/statement/${encodeURIComponent(jarId)}/${fromSec}/${nowSec}`, {
    headers: { 'X-Token': token },
  });
  if (!res.ok) {
    console.warn(`[monobank-sync] statement HTTP ${res.status} — keeping existing supporters.`);
    return;
  }

  const txns = await res.json();
  if (!Array.isArray(txns)) return;

  const data = loadSupporters();
  const list = Array.isArray(data.supporters) ? data.supporters : [];
  const seenKeys = new Set(
    list
      .filter((s) => s.platform === 'monobank')
      .map((s) => String(s.txId || s.name).toLowerCase())
  );

  let added = 0;
  for (const tx of txns) {
    // Incoming positive transfers only
    if (!tx || typeof tx.amount !== 'number' || tx.amount <= 0) continue;
    const txId = String(tx.id || '').toLowerCase();
    if (!txId || seenKeys.has(txId)) continue;

    // Use ONLY donor comment/nickname (never log or store card/IBAN/raw bank data)
    const comment = String(tx.comment || '').replace(/[\r\n]+/g, ' ').trim();
    const displayName = comment ? comment.slice(0, 48) : 'Anonymous Supporter';
    const date = tx.time ? new Date(tx.time * 1000).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);

    list.push({
      txId,
      name: displayName,
      platform: 'monobank',
      tier: 'Monobank Supporter',
      note: `Supported on ${date}`,
    });
    seenKeys.add(txId);
    added++;
  }

  if (added === 0) {
    console.log('[monobank-sync] No new incoming jar donations found.');
    return;
  }

  data.supporters = list;
  fs.writeFileSync(SUPPORTERS_FILE, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`[monobank-sync] Added ${added} new Monobank supporter(s).`);
}

main().catch((err) => {
  console.warn('[monobank-sync] Non-fatal error:', err?.message || err);
});
