import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  GITHUB_TOKEN,
  GITHUB_REPOSITORY,
  STEP_SUMMARY_PATH,
  MODERATOR_LOGIN,
  LABEL_DEFINITIONS,
} from './config.js';

function formatPrCredits(issue) {
  const issueAuthor = issue?.user?.login ? `@${issue.user.login}` : 'unknown';
  return [
    `#### 👥 Credits & Moderation:`,
    `- **Issue Author:** ${issueAuthor}`,
    `- **Moderator / Reviewer:** @${MODERATOR_LOGIN}`,
  ].join('\n');
}

async function assignPrModerator(prNumber) {
  if (!prNumber || !GITHUB_TOKEN || !GITHUB_REPOSITORY) return;
  try {
    await githubApi(`/repos/${GITHUB_REPOSITORY}/pulls/${prNumber}/requested_reviewers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewers: [MODERATOR_LOGIN] }),
    });
  } catch (_) {}
  try {
    await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${prNumber}/assignees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignees: [MODERATOR_LOGIN] }),
    });
  } catch (_) {}
}

function hasStagedGitChanges() {
  try {
    execSync('git diff --cached --quiet');
    return false;
  } catch (_) {
    return true;
  }
}

async function createOrUpdatePullRequest({ branchName, title, body, labels = [] }) {
  const [owner] = (GITHUB_REPOSITORY || '').split('/');
  const existingPrs = await githubApi(`/repos/${GITHUB_REPOSITORY}/pulls?state=open&head=${encodeURIComponent(`${owner}:${branchName}`)}`);
  let prData = Array.isArray(existingPrs.data) && existingPrs.data.length > 0 ? existingPrs.data[0] : null;
  let prRes = { ok: Boolean(prData), status: prData ? 200 : 0, data: prData };

  if (!prData) {
    prRes = await githubApi(`/repos/${GITHUB_REPOSITORY}/pulls`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, head: branchName, base: 'main', body }),
    });
    if (prRes.ok && prRes.data) prData = prRes.data;
  } else {
    await githubApi(`/repos/${GITHUB_REPOSITORY}/pulls/${prData.number}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body }),
    });
  }

  if (prData?.number) {
    await assignPrModerator(prData.number);
    if (labels.length > 0) {
      await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${prData.number}/labels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labels }),
      });
    }
  }
  return { ok: Boolean(prData), status: prRes.status, data: prData || prRes.data };
}

function configureBotGitAuthor() {
  execSync('git config user.name "meowblin"');
  execSync('git config user.email "meowblin@meowlab.fun"');
}

function readJsonFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').trim();
  return JSON.parse(raw);
}

function getCategoryLabelName(category) {
  return LABEL_DEFINITIONS[category]?.name || category;
}

async function ensureRepositoryLabels() {
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) return;
  appendSummary('### 🏷️ Ensuring colorful GitHub labels with emojis');
  try {
    const { ok, data: existingLabels } = await githubApi(`/repos/${GITHUB_REPOSITORY}/labels?per_page=100`);
    if (!ok || !Array.isArray(existingLabels)) return;

    for (const [key, def] of Object.entries(LABEL_DEFINITIONS)) {
      const exactMatch = existingLabels.find(l => l.name === def.name);
      const oldMatch = existingLabels.find(l => l.name.toLowerCase() === key.toLowerCase() || l.name.toLowerCase().endsWith(key.toLowerCase()));

      if (exactMatch) {
        if (exactMatch.color !== def.color || exactMatch.description !== def.description) {
          await githubApi(`/repos/${GITHUB_REPOSITORY}/labels/${encodeURIComponent(def.name)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ color: def.color, description: def.description })
          });
        }
      } else if (oldMatch) {
        appendSummary(`Renaming label "${oldMatch.name}" -> "${def.name}" (#${def.color})`);
        await githubApi(`/repos/${GITHUB_REPOSITORY}/labels/${encodeURIComponent(oldMatch.name)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ new_name: def.name, color: def.color, description: def.description })
        });
      } else {
        appendSummary(`Creating label "${def.name}" (#${def.color})`);
        await githubApi(`/repos/${GITHUB_REPOSITORY}/labels`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: def.name, color: def.color, description: def.description })
        });
      }
    }
  } catch (err) {
    console.error('Error ensuring repository labels:', err.message);
  }
}

function appendSummary(text) {
  console.log(text);
  if (STEP_SUMMARY_PATH && fs.existsSync(path.dirname(STEP_SUMMARY_PATH))) {
    try {
      fs.appendFileSync(STEP_SUMMARY_PATH, text + '\n', 'utf8');
    } catch (_) {}
  }
}

async function githubApi(endpoint, options = {}) {
  const url = `https://api.github.com${endpoint}`;
  const headers = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'MeowProject-Bot',
    ...(GITHUB_TOKEN ? { 'Authorization': `Bearer ${GITHUB_TOKEN}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

async function postOrUpdateBotComment(issueNumber, markdownBody) {
  try {
    const { data: comments } = await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${issueNumber}/comments?per_page=100`);
    const existingComments = Array.isArray(comments) ? comments : [];

    const botComment = existingComments.find(c => {
      const isBotUser = (c.user?.login || '').includes('github-actions') || (c.user?.type === 'Bot');
      const hasMarker = (c.body || '').includes('[MeowProject Bot]');
      return isBotUser || hasMarker;
    });

    if (botComment) {
      if (botComment.body.trim() === markdownBody.trim()) {
        console.log(`Bot comment on #${issueNumber} is identical, no update needed.`);
        return botComment;
      }
      console.log(`Updating existing bot comment #${botComment.id} on issue #${issueNumber}`);
      const updateRes = await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/comments/${botComment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: markdownBody })
      });
      return updateRes.data;
    } else {
      console.log(`Posting new bot comment on issue #${issueNumber}`);
      const createRes = await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${issueNumber}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: markdownBody })
      });
      return createRes.data;
    }
  } catch (err) {
    console.error(`Error in postOrUpdateBotComment for issue #${issueNumber}:`, err.message);
  }
}

export {
  formatPrCredits,
  assignPrModerator,
  hasStagedGitChanges,
  createOrUpdatePullRequest,
  configureBotGitAuthor,
  readJsonFile,
  getCategoryLabelName,
  ensureRepositoryLabels,
  appendSummary,
  githubApi,
  postOrUpdateBotComment,
};

