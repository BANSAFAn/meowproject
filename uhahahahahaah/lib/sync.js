import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  GITHUB_TOKEN,
  GITHUB_REPOSITORY,
  LABEL_DEFINITIONS,
} from './config.js';
import {
  readJsonFile,
  getCategoryLabelName,
  ensureRepositoryLabels,
  appendSummary,
  githubApi,
  configureBotGitAuthor,
} from './github.js';
import { fetchYoutubeLatestVideos, downloadImage } from './media.js';
import { compileReviews } from './reviews.js';

async function handlePushOrDispatch() {
  appendSummary('## 🐾 MeowProject Bot: Syncing Discussion Issues');
  
  const projectsDir = path.resolve('Meow/projects');
  if (!fs.existsSync(projectsDir)) {
    appendSummary('❌ `Meow/projects` directory not found.');
    return;
  }

  const issues = [];
  for (let page = 1; page <= 20; page++) {
    const { status, ok, data: pageData } = await githubApi(`/repos/${GITHUB_REPOSITORY}/issues?state=all&per_page=100&page=${page}`);
    if (!ok) {
      appendSummary(`❌ Failed to fetch issues page ${page} (HTTP ${status}): ${JSON.stringify(pageData)}`);
      if (page === 1) return;
      break;
    }
    if (!Array.isArray(pageData) || pageData.length === 0) break;
    issues.push(...pageData);
    if (pageData.length < 100) break;
  }

  appendSummary(`Found ${issues.length} total existing issues/PRs across all pages in repository.`);

  await ensureRepositoryLabels();

  try {
    const issue6 = issues.find(i => i.number === 6 && i.state === 'open');
    if (issue6) {
      appendSummary('Closing legacy proposal issue #6 in favor of official discussion #19...');
      await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/6`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: 'closed' })
      });
    }
  } catch (_) {}

  const preferredOrder = ['xmcl', 'hmcl', 'atm9', 'sodium', 'lunarclient'];
  const allFolders = fs.readdirSync(projectsDir).filter(f => {
    return fs.statSync(path.join(projectsDir, f)).isDirectory() && fs.existsSync(path.join(projectsDir, f, 'project.json'));
  });

  const slugs = [
    ...preferredOrder.filter(s => allFolders.includes(s)),
    ...allFolders.filter(s => !preferredOrder.includes(s))
  ];

  appendSummary(`Catalog projects to check: \`${slugs.join(', ')}\``);

  let modifiedMeta = false;
  let updatedThreadBodies = 0;
  const canonicalIssueNumbers = new Set();

  for (const slug of slugs) {
    const metaPath = path.join(projectsDir, slug, 'project.json');
    const meta = readJsonFile(metaPath);
    const expectedTitle = `${meta.category}: ${meta.name}`;

    const matches = issues.filter(iss => {
      if (iss.pull_request) return false;
      const isBotAuthor = (iss.user?.login || '').includes('github-actions') || iss.user?.type === 'Bot';
      const t = (iss.title || '').trim().toLowerCase();
      const titleMatches = t === expectedTitle.toLowerCase() || t === meta.name.toLowerCase();
      return isBotAuthor && (titleMatches || (meta.issueThreadNumber && iss.number === meta.issueThreadNumber));
    });

    matches.sort((a, b) => ((b.comments || 0) - (a.comments || 0)) || (a.number - b.number));

    const existing = matches[0] || null;
    const duplicates = matches.slice(1);

    let targetIssueNumber = existing ? existing.number : null;

    let ukDesc = '';
    let enDesc = '';
    const ukPath = path.join(projectsDir, slug, 'locales', 'uk.json');
    const enPath = path.join(projectsDir, slug, 'locales', 'en.json');
    if (fs.existsSync(ukPath)) {
      try { ukDesc = readJsonFile(ukPath).description || ''; } catch (_) {}
    }
    if (fs.existsSync(enPath)) {
      try { enDesc = readJsonFile(enPath).description || ''; } catch (_) {}
    }

    const expectedIssueBody = [
      `### ${meta.category.toUpperCase()}: ${meta.name}`,
      ``,
      `Official discussion and community review thread for **${meta.name}**.`,
      ``,
      `- **Website:** ${meta.website || 'N/A'}`,
      `- **Developer:** ${meta.developer || 'Community'}`,
      `- **Country:** ${meta.country}`,
      `- **License:** ${meta.license}`,
      `- **Platforms:** ${(meta.platforms || []).join(', ')}`,
      ``,
      `---`,
      `#### Description (UK)`,
      ukDesc || 'N/A',
      ``,
      `#### Description (EN)`,
      enDesc || 'N/A',
      ``,
      `---`,
      `### How to leave a review / rating`,
      `Write your feedback in a comment below! Adding \`[rating](0-100)\` at the end (e.g. \`[rating](95)\`) is completely optional and will be automatically displayed on the MeowProject directory card.`,
    ].join('\n');

    if (existing) {
      canonicalIssueNumbers.add(existing.number);
      appendSummary(`ℹ️ Official discussion issue already exists: #${existing.number} ([${existing.title}](${existing.html_url}))`);
      const isBotThread = (existing.body || '').includes('Official discussion and community review thread for');
      const bodyNeedsSync = isBotThread && (existing.body || '').trim() !== expectedIssueBody.trim() && updatedThreadBodies < 15;
      if (existing.state === 'closed' || bodyNeedsSync) {
        const patchPayload = {};
        if (existing.state === 'closed') {
          appendSummary(`Reopening catalog discussion issue #${existing.number} for **${meta.name}**...`);
          patchPayload.state = 'open';
        }
        if (bodyNeedsSync) {
          appendSummary(`🔄 Syncing metadata & description on review thread #${existing.number} for **${meta.name}**...`);
          patchPayload.body = expectedIssueBody;
          updatedThreadBodies++;
        }
        await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${existing.number}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patchPayload)
        });
        if (patchPayload.state) existing.state = 'open';
        if (patchPayload.body) existing.body = expectedIssueBody;
      }
      for (const dup of duplicates) {
        if (dup.state === 'open') {
          appendSummary(`🧹 Closing duplicate bot issue #${dup.number} (keeping canonical #${existing.number}) for **${meta.name}**...`);
          try {
            await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${dup.number}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ state: 'closed', state_reason: 'not_planned' })
            });
            dup.state = 'closed';
          } catch (_) {}
        }
      }
    } else {
      appendSummary(`Creating official discussion issue for **${meta.name}**...`);
      const issueBody = expectedIssueBody;

      let createRes = await githubApi(`/repos/${GITHUB_REPOSITORY}/issues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: expectedTitle,
          body: issueBody,
          labels: [
            getCategoryLabelName(meta.category),
            LABEL_DEFINITIONS['verified-submission'].name,
            LABEL_DEFINITIONS['discussion'].name
          ]
        })
      });

      if (!createRes.ok && createRes.status === 422) {
        createRes = await githubApi(`/repos/${GITHUB_REPOSITORY}/issues`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: expectedTitle,
            body: issueBody
          })
        });
      }

      if (createRes.ok) {
        targetIssueNumber = createRes.data.number;
        canonicalIssueNumbers.add(targetIssueNumber);
        issues.push(createRes.data);
        appendSummary(`✅ Created Issue #${targetIssueNumber}: [${expectedTitle}](${createRes.data.html_url})`);

        try {
          const userProposal = issues.find(i => !i.pull_request && (i.title || '').toLowerCase().includes(meta.name.toLowerCase()) && i.number !== targetIssueNumber);
          if (userProposal) {
            await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${userProposal.number}/comments`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                body: `### [MeowProject Bot] Project Accepted & Published to Catalog! 🎉\n\n**${meta.name}** has been accepted and merged into the live MeowProject catalog!\n\nThe official community discussion and reviews thread has been established here: #${targetIssueNumber}.\n\n*Closing this proposal issue as completed.*`
              })
            });
            await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${userProposal.number}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ state: 'closed' })
            });
          }
        } catch (_) {}
      } else {
        appendSummary(`❌ Failed to create issue for ${meta.name} (HTTP ${createRes.status}): ${JSON.stringify(createRes.data)}`);
      }
    }

    if (targetIssueNumber && meta.issueThreadNumber !== targetIssueNumber) {
      meta.issueThreadNumber = targetIssueNumber;
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
      modifiedMeta = true;
    }
  }

  const catalogPrefixRe = /^(launcher|modpack|mod|client|server|website|youtuber|project):\s/i;
  for (const iss of issues) {
    if (iss.pull_request || iss.state !== 'open') continue;
    if (canonicalIssueNumbers.has(iss.number)) continue;
    const isBotAuthor = (iss.user?.login || '').includes('github-actions') || iss.user?.type === 'Bot';
    if (!isBotAuthor) continue;
    if (!catalogPrefixRe.test((iss.title || '').trim())) continue;
    if ((iss.comments || 0) > 0) continue;
    appendSummary(`🧹 Closing orphaned/duplicate bot catalog issue #${iss.number} ("${iss.title}")...`);
    try {
      await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${iss.number}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: 'closed', state_reason: 'not_planned' })
      });
      iss.state = 'closed';
    } catch (_) {}
  }

  await compileReviews(issues, slugs, projectsDir);

  try {
    const ytFile = path.resolve(process.cwd(), 'public', 'data', 'youtubers.json');
    let ytData = { updatedAt: new Date().toISOString(), channels: {} };
    if (fs.existsSync(ytFile)) {
      try { ytData = readJsonFile(ytFile); } catch (_) {}
    }

    let ytChanged = false;
    for (const slug of slugs) {
      const metaPath = path.join(projectsDir, slug, 'project.json');
      const meta = readJsonFile(metaPath);
      if (meta.category !== 'youtuber') continue;

      const publicDir = path.resolve(process.cwd(), 'public', 'projects', slug);
      const iconFileExists = Boolean(meta.icon && meta.icon !== '/favicon.svg' && fs.existsSync(path.resolve(process.cwd(), 'public', meta.icon.replace(/^\/+/, ''))));
      const bannerFileExists = Boolean(meta.banner && fs.existsSync(path.resolve(process.cwd(), 'public', meta.banner.replace(/^\/+/, ''))));
      const needsEnrich = !meta.youtubeChannelId || !meta.youtubeChannelId.startsWith('UC') || !iconFileExists || !bannerFileExists;

      if (needsEnrich && (meta.website || meta.youtubeHandle)) {
        const ytUrl = meta.website || `https://www.youtube.com/${meta.youtubeHandle}`;
        const info = await fetchYoutubeChannelInfo(ytUrl);
        if (info) {
          if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
          if (info.channelId && !meta.youtubeChannelId) {
            meta.youtubeChannelId = info.channelId;
            modifiedMeta = true;
            ytChanged = true;
          }
          if (info.handle && !meta.youtubeHandle) {
            meta.youtubeHandle = info.handle;
            modifiedMeta = true;
          }
          if (info.channelName && (!meta.name || meta.name.startsWith('@'))) {
            meta.name = info.channelName;
            meta.shortName = info.channelName;
            modifiedMeta = true;
          }
          if (info.avatarUrl && !iconFileExists) {
            const ok = await downloadImage(info.avatarUrl, path.join(publicDir, 'icon.jpg'));
            if (ok) {
              meta.icon = `/projects/${slug}/icon.jpg`;
              modifiedMeta = true;
              ytChanged = true;
            }
          }
          if (info.bannerUrl && !bannerFileExists) {
            const ok = await downloadImage(info.bannerUrl, path.join(publicDir, 'banner.jpg'));
            if (ok) {
              meta.banner = `/projects/${slug}/banner.jpg`;
              modifiedMeta = true;
              ytChanged = true;
            }
          }
          if (info.description) {
            const ukLocPath = path.join(projectsDir, slug, 'locales', 'uk.json');
            if (!fs.existsSync(ukLocPath)) {
              fs.mkdirSync(path.dirname(ukLocPath), { recursive: true });
              fs.writeFileSync(ukLocPath, JSON.stringify({
                tagline: info.channelName || meta.name,
                description: info.description,
                features: [],
                screenshotCaptions: []
              }, null, 2) + '\n', 'utf8');
              modifiedMeta = true;
            }
          }
          if (modifiedMeta) {
            fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
          }
        }
      }

      if (!meta.youtubeChannelId || !meta.youtubeChannelId.startsWith('UC')) continue;
      try {
        const vids = await fetchYoutubeLatestVideos(meta.youtubeChannelId);
        if (vids.length > 0) {
          const prevIds = (meta.latestVideos || []).map(v => v.id).join(',');
          const nextIds = vids.map(v => v.id).join(',');
          if (prevIds !== nextIds) {
            meta.latestVideos = vids;
            fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
            modifiedMeta = true;
            ytChanged = true;
          }
          ytData.channels[slug] = {
            youtubeChannelId: meta.youtubeChannelId,
            banner: meta.banner || null,
            latestVideos: vids
          };
          ytChanged = true;
        }
      } catch (_) {}
    }
    if (ytChanged) {
      ytData.updatedAt = new Date().toISOString();
      fs.mkdirSync(path.dirname(ytFile), { recursive: true });
      fs.writeFileSync(ytFile, JSON.stringify(ytData, null, 2) + '\n', 'utf8');
      appendSummary('📺 Refreshed YouTubers metadata (avatar/banner/channelId) & latest regular videos (no Shorts/Live).');
    }
  } catch (e) {
    appendSummary(`⚠️ YouTubers refresh skipped: ${e.message}`);
  }

  for (const issNum of [1, 2, 3, 4, 5]) {
    try {
      const { data: comments } = await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${issNum}/comments?per_page=100`);
      if (Array.isArray(comments)) {
        for (const c of comments) {
          const isBot = (c.user?.login || '').includes('github-actions') || (c.user?.type === 'Bot');
          const isSpam = (c.body || '').includes('[MeowProject Bot]') && (
            c.body.includes('Description Required') ||
            c.body.includes('Title Format Verification') ||
            c.body.includes('Submission Verified') ||
            c.body.includes('Translation Template') ||
            c.body.includes('Closed duplicate PR')
          );
          if (isBot && isSpam) {
            console.log(`Deleting spam bot comment #${c.id} from catalog issue #${issNum}`);
            await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/comments/${c.id}`, { method: 'DELETE' });
          }
        }
      }
    } catch (e) {
      console.error(`Note: clean comments on #${issNum}: ${e.message}`);
    }
  }

  await syncDiscussionsAndStats();

  try {
    const status = execSync('git status --porcelain').toString().trim();
    if (status.length > 0) {
      configureBotGitAuthor();
      execSync('git add public/data/reviews.json public/data/discussions.json public/data/repo-stats.json public/data/youtubers.json public/projects/ Meow/projects/*/project.json');
      execSync('git commit -m "chore(bot): sync issues, discussions and community reviews"');
      execSync('git push origin main');
      appendSummary('✅ Successfully committed changes to main branch.');
    } else {
      appendSummary('ℹ️ No repository changes needed.');
    }
  } catch (e) {
    appendSummary(`⚠️ Note: Git sync status: ${e.message}`);
  }
}

async function syncDiscussionsAndStats() {
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) return;
  const [owner, name] = GITHUB_REPOSITORY.split('/');
  if (!owner || !name) return;

  const query = `
    query($owner: String!, $name: String!) {
      repository(owner: $owner, name: $name) {
        stargazerCount
        discussions(first: 20, orderBy: { field: UPDATED_AT, direction: DESC }) {
          nodes {
            number
            title
            url
            createdAt
            upvoteCount
            answerChosenAt
            bodyText
            author { login }
            category { name emojiHTML }
            comments { totalCount }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GITHUB_TOKEN}`,
        'Content-Type': 'application/json',
        'User-Agent': 'MeowProject-Bot/1.0'
      },
      body: JSON.stringify({ query, variables: { owner, name } })
    });
    const json = await res.json();
    const repoNode = json?.data?.repository;
    if (!repoNode) return;

    const nowIso = new Date().toISOString();
    if (typeof repoNode.stargazerCount === 'number') {
      const statsPath = path.join(process.cwd(), 'public/data/repo-stats.json');
      let prevStats = null;
      try { prevStats = JSON.parse(fs.readFileSync(statsPath, 'utf8')); } catch (_) {}
      if (!prevStats || prevStats.stars !== repoNode.stargazerCount || prevStats.repo !== GITHUB_REPOSITORY) {
        fs.writeFileSync(
          statsPath,
          JSON.stringify({ updatedAt: nowIso, repo: GITHUB_REPOSITORY, stars: repoNode.stargazerCount }, null, 2) + '\n',
          'utf8'
        );
      }
    }

    const nodes = repoNode.discussions?.nodes || [];
    const discussions = nodes.map((d) => ({
      number: d.number,
      title: d.title,
      url: d.url,
      category: d.category?.name || 'General',
      author: d.author?.login || 'ghost',
      createdAt: d.createdAt,
      commentsCount: d.comments?.totalCount || 0,
      upvotes: d.upvoteCount || 0,
      answered: Boolean(d.answerChosenAt),
      excerpt: (d.bodyText || '').replace(/\s+/g, ' ').trim().slice(0, 180)
    }));

    const discPath = path.join(process.cwd(), 'public/data/discussions.json');
    let prevDisc = null;
    try { prevDisc = JSON.parse(fs.readFileSync(discPath, 'utf8')); } catch (_) {}
    if (!prevDisc || JSON.stringify(prevDisc.discussions) !== JSON.stringify(discussions) || prevDisc.repo !== GITHUB_REPOSITORY) {
      fs.writeFileSync(
        discPath,
        JSON.stringify({ updatedAt: nowIso, repo: GITHUB_REPOSITORY, discussions }, null, 2) + '\n',
        'utf8'
      );
    }
  } catch (e) {
    console.error('syncDiscussionsAndStats error:', e.message);
  }
}

async function handleComment() {
  appendSummary('## 💬 MeowProject Bot: New Comment Detected');
  await handlePushOrDispatch();
}

export { handlePushOrDispatch, syncDiscussionsAndStats, handleComment };

