import fs from 'node:fs';
import path from 'node:path';
import {
  GITHUB_REPOSITORY,
  GITLAB_PROJECT,
  CODEBERG_REPO,
  RATING_REGEX,
} from './config.js';
import { readJsonFile, appendSummary, githubApi } from './github.js';

async function fetchCodebergIssues() {
  const out = [];
  try {
    for (let page = 1; page <= 35; page++) {
      const res = await fetch(`https://codeberg.org/api/v1/repos/${CODEBERG_REPO}/issues?state=open&limit=50&page=${page}`);
      if (!res.ok) break;
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) break;
      out.push(...data);
      if (data.length < 50) break;
    }
  } catch {}
  return out;
}

async function fetchCodebergComments(num) {
  try {
    const res = await fetch(`https://codeberg.org/api/v1/repos/${CODEBERG_REPO}/issues/${num}/comments?limit=50`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function fetchGitLabIssuesWithNotes() {
  const out = [];
  let after = null;
  try {
    for (let page = 0; page < 10; page++) {
      const afterArg = after ? `, after: "${after}"` : '';
      const res = await fetch('https://gitlab.com/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `{ project(fullPath: "${GITLAB_PROJECT}") { issues(state: opened, first: 100${afterArg}) { pageInfo { hasNextPage endCursor } nodes { iid title webUrl notes(first: 100) { nodes { id body system createdAt url author { username name avatarUrl } } } } } } }`
        })
      });
      if (!res.ok) break;
      const data = await res.json();
      const conn = data?.data?.project?.issues;
      const nodes = conn?.nodes;
      if (!Array.isArray(nodes) || nodes.length === 0) break;
      out.push(...nodes);
      if (!conn?.pageInfo?.hasNextPage || !conn?.pageInfo?.endCursor) break;
      after = conn.pageInfo.endCursor;
    }
  } catch {}
  return out;
}

async function compileReviews(issues, slugs, projectsDir) {
  appendSummary('### 💬 Compiling Community Reviews & Ratings into static reviews.json');
  const gitlabIssues = await fetchGitLabIssuesWithNotes();
  const codebergIssues = await fetchCodebergIssues();
  
  const reviewsData = {
    updatedAt: new Date().toISOString(),
    projects: {}
  };

  for (const slug of slugs) {
    const metaPath = path.join(projectsDir, slug, 'project.json');
    const meta = readJsonFile(metaPath);

    const issue = (meta.issueThreadNumber && issues.find(iss => !iss.pull_request && iss.number === meta.issueThreadNumber)) ||
      issues.find(iss => {
        if (iss.pull_request) return false;
        const t = (iss.title || '').toLowerCase();
        return t.includes(meta.name.toLowerCase()) || t.includes(slug.toLowerCase());
      });

    if (!issue) {
      reviewsData.projects[slug] = {
        issueNumber: meta.issueThreadNumber || null,
        issueUrl: null,
        averageRating: null,
        totalRatings: 0,
        commentsCount: 0,
        reviews: []
      };
      continue;
    }

    let comments = [];
    if (issue.comments > 0) {
      const cRes = await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${issue.number}/comments?per_page=100`);
      if (cRes.ok && Array.isArray(cRes.data)) {
        comments = cRes.data;
      }
    }

    const ratings = [];
    const reviewsList = [];

    for (const c of comments) {
      const isBot = (c.user?.type === 'Bot') ||
        (c.user?.login || '').includes('github-actions') ||
        (c.user?.login || '').includes('[bot]') ||
        (c.body || '').includes('[MeowProject Bot]');
      if (isBot) continue;

      const rawBody = (c.body || '').trim();
      const trustedDiscordPosters = new Set([
        'banikikikikiai',
        String(process.env.DISCORD_REVIEW_AUTHOR || '').toLowerCase(),
        String((GITHUB_REPOSITORY || 'BANSAFAn/meowproject').split('/')[0]).toLowerCase(),
      ].filter(Boolean));
      let discordMeta = null;
      const discordMatch = rawBody.match(/<!--\s*meowlab-discord:([A-Za-z0-9_-]+)\s*-->/);
      if (discordMatch && trustedDiscordPosters.has(String(c.user?.login || '').toLowerCase())) {
        try {
          const parsed = JSON.parse(Buffer.from(discordMatch[1], 'base64url').toString('utf8'));
          if (parsed && /^\d{15,22}$/.test(String(parsed.id || ''))) {
            discordMeta = parsed;
          }
        } catch {  }
      }

      const match = rawBody.match(RATING_REGEX);
      let score = null;
      if (match) {
        const val = Number(match[1] || match[2] || match[3]);
        if (!isNaN(val) && val >= 0 && val <= 100) {
          score = val;
          ratings.push(score);
        }
      }
      const cleanedBody = rawBody
        .replace(/<!--\s*meowlab-discord:[A-Za-z0-9_-]+\s*-->/g, '')
        .replace(RATING_REGEX, '')
        .replace(/\n*— via MeowLab · Discord: [^\n]+\s*$/i, '')
        .trim();

      const rawReactions = c.reactions || {};
      const reactions = {};
      for (const key of ['+1', '-1', 'laugh', 'confused', 'heart', 'hooray', 'rocket', 'eyes']) {
        if (typeof rawReactions[key] === 'number' && rawReactions[key] > 0) {
          reactions[key] = rawReactions[key];
        }
      }

      const discordAvatar = discordMeta
        ? (discordMeta.avatar && /^(a_)?[0-9a-f]{32}$/.test(String(discordMeta.avatar))
            ? `https://cdn.discordapp.com/avatars/${discordMeta.id}/${discordMeta.avatar}.png?size=64`
            : `https://cdn.discordapp.com/embed/avatars/${Number(String(discordMeta.id).slice(-2)) % 5}.png`)
        : '';

      reviewsList.push({
        id: c.id,
        source: discordMeta ? 'discord' : 'github',
        author: discordMeta ? (String(discordMeta.name || 'discord-user').slice(0, 40)) : (c.user?.login || 'community-user'),
        avatar: discordMeta ? discordAvatar : (c.user?.avatar_url || ''),
        date: (c.created_at || '').slice(0, 10),
        body: cleanedBody,
        score,
        reactions,
        url: c.html_url || issue.html_url,
        issueNum: issue.number
      });
    }

    const glIssue = (meta.gitlabIssueId && gitlabIssues.find(gi => Number(gi.iid) === Number(meta.gitlabIssueId))) ||
      gitlabIssues.find(gi => {
        const t = (gi.title || '').toLowerCase();
        return t.includes(meta.name.toLowerCase()) || t.includes(slug.toLowerCase());
      });
    const glNotes = glIssue?.notes?.nodes || [];
    for (const n of glNotes) {
      if (n.system) continue;
      const rawBody = (n.body || '').trim();
      const match = rawBody.match(RATING_REGEX);
      let score = null;
      if (match) {
        const val = Number(match[1] || match[2] || match[3]);
        if (!isNaN(val) && val >= 0 && val <= 100) {
          score = val;
          ratings.push(score);
        }
      }
      const cleanedBody = rawBody.replace(RATING_REGEX, '').trim();
      const rawAvatar = n.author?.avatarUrl || '';
      const avatar = rawAvatar.startsWith('/') ? `https://gitlab.com${rawAvatar}` : rawAvatar;
      const noteId = String(n.id || '').split('/').pop();
      reviewsList.push({
        id: `gl-${noteId}`,
        source: 'gitlab',
        author: n.author?.username || n.author?.name || 'gitlab-user',
        avatar,
        date: (n.createdAt || '').slice(0, 10),
        body: cleanedBody,
        score,
        reactions: {},
        url: n.url || glIssue.webUrl,
        issueNum: Number(glIssue.iid) || glIssue.iid
      });
    }

    const cbMatches = codebergIssues.filter(ci => {
      const t = (ci.title || '').toLowerCase();
      return t.includes(meta.name.toLowerCase()) || t.includes(slug.toLowerCase());
    });
    const cbPrimaryIssue = cbMatches.find(ci => ci.comments > 0) || cbMatches[0] || null;
    const seenCbCommentIds = new Set();
    for (const cbIssue of cbMatches) {
      if (!cbIssue || cbIssue.comments <= 0) continue;
      const cbComments = await fetchCodebergComments(cbIssue.number);
      for (const c of cbComments) {
        if (seenCbCommentIds.has(c.id)) continue;
        seenCbCommentIds.add(c.id);
        const rawBody = (c.body || '').trim();
        const match = rawBody.match(RATING_REGEX);
        let score = null;
        if (match) {
          const val = Number(match[1] || match[2] || match[3]);
          if (!isNaN(val) && val >= 0 && val <= 100) {
            score = val;
            ratings.push(score);
          }
        }
        const cleanedBody = rawBody.replace(RATING_REGEX, '').trim();
        reviewsList.push({
          id: `cb-${c.id}`,
          source: 'codeberg',
          author: c.user?.login || c.user?.username || 'codeberg-user',
          avatar: c.user?.avatar_url || '',
          date: (c.created_at || '').slice(0, 10),
          body: cleanedBody,
          score,
          reactions: {},
          url: c.html_url || cbIssue.html_url,
          issueNum: cbIssue.number
        });
      }
    }

    const avg = ratings.length > 0 ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length) : null;

    reviewsData.projects[slug] = {
      issueNumber: issue.number,
      issueUrl: issue.html_url,
      codebergIssueUrl: cbPrimaryIssue?.html_url || null,
      gitlabIssueUrl: glIssue?.webUrl || null,
      averageRating: avg,
      totalRatings: ratings.length,
      commentsCount: reviewsList.length,
      reviews: reviewsList
    };

    appendSummary(`- **${meta.name}** (#${issue.number}): ${reviewsList.length} comments, avg rating: ${avg !== null ? `${avg}/100` : 'none'}`);
  }

  const outDir = path.resolve('public/data');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'reviews.json');
  fs.writeFileSync(outPath, JSON.stringify(reviewsData, null, 2) + '\n', 'utf8');
  appendSummary('✅ Successfully updated `public/data/reviews.json`');
  return true;
}

export {
  fetchCodebergIssues,
  fetchCodebergComments,
  fetchGitLabIssuesWithNotes,
  compileReviews,
};

