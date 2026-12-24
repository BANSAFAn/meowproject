import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  GITHUB_REPOSITORY,
  MODERATOR_LOGIN,
  SUPPORTED_LANGS,
  LANG_METADATA,
  LABEL_DEFINITIONS,
} from './config.js';
import {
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
} from './github.js';
import { extractSection, fetchYoutubeChannelInfo, downloadImage } from './media.js';

async function handleProjectSubmission(issue, matchedPrefix) {
  const title = (issue.title || '').trim();
  const body = (issue.body || '').trim();

  const projectsDir = path.resolve('Meow/projects');
  const catalogIssues = [1, 2, 3, 4, 5];
  if (catalogIssues.includes(issue.number)) {
    console.log(`Issue #${issue.number} is an official catalog thread. Skipping proposal.`);
    return;
  }

  appendSummary(`### 🚀 Processing New Project Proposal from Issue #${issue.number}: "${title}"`);

  const category = matchedPrefix.replace(':', '').trim().toLowerCase();
  let rawName = title.replace(new RegExp('^' + matchedPrefix, 'i'), '').trim();
  if (!rawName) {
    const fromSection = extractSection(body, 'Type & Name');
    rawName = fromSection.replace(/^`?.*:\s*|`?$/g, '').trim();
  }
  const name = rawName || 'Untitled Project';
  const slug = name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');

  if (fs.existsSync(path.join(projectsDir, slug, 'project.json'))) {
    console.log(`Project with slug "${slug}" is already in the catalog (Meow/projects/${slug}). Skipping.`);
    return;
  }

  const country = extractSection(body, 'Country') || 'GLOBAL';
  const platformsRaw = extractSection(body, 'Platforms');
  const defaultPlatforms = category === 'website' ? ['Web'] : category === 'server' ? ['Java'] : category === 'youtuber' ? ['YouTube'] : ['Windows'];
  const platforms = platformsRaw
    ? platformsRaw.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
    : defaultPlatforms;

  const website = extractSection(body, 'Website');

  const sourcePlatformRaw = extractSection(body, 'Source Code Platform');
  const isProprietary = /proprietary|closed/i.test(sourcePlatformRaw);
  const sourceSection = extractSection(body, 'Source Code Repository') || extractSection(body, 'Source code');
  const sourceLinks = [];
  if (!isProprietary) {
    const inferredHost = (sourcePlatformRaw.split(/\s+/)[0] || '').toLowerCase();
    for (const line of sourceSection.split('\n')) {
      const clean = line.replace(/^[-*]\s*/, '').trim();
      const m = clean.match(/^([a-z0-9_-]+)\s*:\s*(https?:\/\/\S+)/i);
      if (m) {
        sourceLinks.push({
          host: m[1].toLowerCase(),
          label: m[1].charAt(0).toUpperCase() + m[1].slice(1),
          url: m[2]
        });
      } else if (/^https?:\/\//i.test(clean)) {
        const host = ['github', 'gitlab', 'gitea', 'sourceforge', 'gitee', 'cnb'].includes(inferredHost)
          ? inferredHost
          : clean.includes('github.com') ? 'github'
          : clean.includes('gitlab.com') ? 'gitlab'
          : 'github';
        sourceLinks.push({
          host,
          label: host.charAt(0).toUpperCase() + host.slice(1),
          url: clean
        });
      }
    }
  }

  const featureLines = extractSection(body, 'Key Features')
    .split('\n')
    .map(s => s.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);

  const captionLines = extractSection(body, 'Screenshot Captions')
    .split('\n')
    .map(s => s.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);

  const descSection = extractSection(body, 'Project Description') || extractSection(body, 'Description') || body;
  const langRegex = /(?:^|\n)####\s+([A-Za-z]{2})\s*\n([\s\S]*?)(?=\n####\s+[A-Za-z]{2}|$)/gi;
  
  const parsedDescriptions = {};
  let lMatch;
  while ((lMatch = langRegex.exec(descSection)) !== null) {
    let code = lMatch[1].toLowerCase();
    if (code === 'kz') code = 'kk';
    if (code === 'by') code = 'be';
    parsedDescriptions[code] = lMatch[2].trim();
  }

  if (Object.keys(parsedDescriptions).length === 0 && descSection.length >= 20) {
    parsedDescriptions['en'] = descSection;
  }

  const validLangs = [];
  const invalidLangs = [];
  const missingLangs = [];
  const langTableRows = [];

  for (const code of SUPPORTED_LANGS) {
    const text = parsedDescriptions[code];
    const meta = LANG_METADATA[code] || { flag: '🌐', name: code.toUpperCase() };
    const label = `${meta.flag} **${code.toUpperCase()}** (${meta.name})`;

    if (text && text.length >= 20 && text.length <= 5000) {
      validLangs.push(code);
      langTableRows.push(`| ${label} | ${text.length} chars | ✅ **Included in PR** |`);
    } else if (text) {
      invalidLangs.push(code);
      langTableRows.push(`| ${label} | ${text.length} chars | ⚠️ **Out of bounds** (20–5,000 chars required) |`);
    } else {
      missingLangs.push(code);
      langTableRows.push(`| ${label} | — | ⚪ **Not provided** (can be added later via issue) |`);
    }
  }

  let ytInfo = null;
  let ytVideos = [];
  if (category === 'youtuber') {
    const ytUrlMatch = (website || body || '').match(/https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\/[^\s)>"]+/i);
    const ytUrl = ytUrlMatch ? ytUrlMatch[0] : (name.startsWith('@') ? `https://www.youtube.com/${name}` : '');
    if (ytUrl) {
      ytInfo = await fetchYoutubeChannelInfo(ytUrl);
      if (ytInfo) {
        if (!website) website = ytUrl;
        if (ytInfo.channelId) {
          ytVideos = await fetchYoutubeLatestVideos(ytInfo.channelId);
        }
        if (validLangs.length === 0) {
          const autoDesc = (ytInfo.description && ytInfo.description.trim().length >= 5)
            ? ytInfo.description.trim()
            : `YouTube-канал ${ytInfo.channelName || name} (${ytUrl})`;
          parsedDescriptions.uk = autoDesc;
          validLangs.push('uk');
          langTableRows.push(`| 🇺🇦 **UK** (Auto from YouTube) | ${autoDesc.length} chars | ✅ **Included in PR** |`);
        }
      }
    }
  }

  if (validLangs.length === 0) {
    await postOrUpdateBotComment(issue.number, [
      `### [MeowProject Bot] Description Required ❌`,
      ``,
      `Could not find a valid description in any supported language. Each description must have between 20 and 5,000 characters.`,
      ``,
      `#### 🌐 Current Verification Status:`,
      `| Language | Length | Status |`,
      `|:---|:---|:---|`,
      ...langTableRows,
      ``,
      `Please edit your issue description and add language headers like:`,
      `\`\`\`markdown`,
      `### Description`,
      `#### UK`,
      `Ваш опис українською мовою...`,
      ``,
      `#### EN`,
      `Your description in English...`,
      `\`\`\``
    ].join('\n'));
    return;
  }

  const projectDir = path.resolve('Meow/projects', slug);
  const localesDir = path.join(projectDir, 'locales');
  const publicDir = path.resolve('public/projects', slug);

  if (!fs.existsSync(localesDir)) fs.mkdirSync(localesDir, { recursive: true });
  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

  let iconFinal = '/favicon.svg';
  const iconCandidates = [];
  const iconRaw = extractSection(body, 'Icon');
  if (iconRaw && /^https?:\/\//i.test(iconRaw)) {
    iconCandidates.push(iconRaw);
  }
  if (ytInfo && ytInfo.avatarUrl) {
    iconCandidates.push(ytInfo.avatarUrl);
  }

  const ghRepoLink = sourceLinks.find(s => (s.url || '').includes('github.com'));
  if (ghRepoLink) {
    const m = ghRepoLink.url.match(/github\.com\/([^\/]+)\/([^\/]+)/i);
    if (m) {
      const baseRaw = `https://raw.githubusercontent.com/${m[1]}/${m[2]}`;
      for (const branch of ['main', 'master']) {
        iconCandidates.push(
          `${baseRaw}/${branch}/Natsurainko.FluentLauncher/Assets/AppIcon.png`,
          `${baseRaw}/${branch}/Assets/AppIcon.png`,
          `${baseRaw}/${branch}/assets/icon.png`,
          `${baseRaw}/${branch}/assets/logo.png`,
          `${baseRaw}/${branch}/src/assets/icon.png`,
          `${baseRaw}/${branch}/icon.png`,
          `${baseRaw}/${branch}/logo.png`,
          `${baseRaw}/${branch}/icon.svg`,
          `${baseRaw}/${branch}/logo.svg`
        );
      }
    }
  }

  for (const cand of iconCandidates) {
    const ext = cand.includes('.svg') ? '.svg' : cand.includes('.webp') ? '.webp' : '.png';
    const localIconPath = path.join(publicDir, `icon${ext}`);
    const downloaded = await downloadImage(cand, localIconPath);
    if (downloaded) {
      iconFinal = `/projects/${slug}/icon${ext}`;
      break;
    }
  }

  const screenshotLines = extractSection(body, 'Screenshots')
    .split('\n')
    .map(s => s.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);

  const screenshotsFinal = [];
  let sIdx = 1;
  for (const sUrl of screenshotLines) {
    if (/^https?:\/\//i.test(sUrl)) {
      const ext = sUrl.endsWith('.webp') ? '.webp' : '.png';
      const localScreenPath = path.join(publicDir, `screen-${sIdx}${ext}`);

      let downloaded = await downloadImage(sUrl, localScreenPath);
      if (!downloaded && sUrl.includes('/raw/')) {
        downloaded = await downloadImage(sUrl.replace('/raw/', '/'), localScreenPath);
      }
      if (!downloaded && sUrl.includes('github.com')) {
        downloaded = await downloadImage(
          sUrl.replace('github.com/', 'raw.githubusercontent.com/').replace('/blob/', '/').replace('/raw/', '/'),
          localScreenPath
        );
      }

      if (downloaded) {
        screenshotsFinal.push(`/projects/${slug}/screen-${sIdx}${ext}`);
        sIdx++;
      }
    }
  }

  if (screenshotsFinal.length === 0 && ghRepoLink) {
    const m = ghRepoLink.url.match(/github\.com\/([^\/]+)\/([^\/]+)/i);
    if (m) {
      const baseRaw = `https://raw.githubusercontent.com/${m[1]}/${m[2]}`;
      for (const branch of ['main', 'master']) {
        const heroUrl = `${baseRaw}/${branch}/docs/images/Hero_Image.png`;
        const localScreenPath = path.join(publicDir, `screen-1.png`);
        const downloaded = await downloadImage(heroUrl, localScreenPath);
        if (downloaded) {
          screenshotsFinal.push(`/projects/${slug}/screen-1.png`);
          break;
        }
      }
    }
  }

  for (const lang of validLangs) {
    const localeFile = path.join(localesDir, `${lang}.json`);
    const localeContent = {
      tagline: featureLines[0] || name,
      description: parsedDescriptions[lang],
      features: featureLines,
      screenshotCaptions: captionLines
    };
    fs.writeFileSync(localeFile, JSON.stringify(localeContent, null, 2) + '\n', 'utf8');
  }

  let detectedLicense = (isProprietary || sourceLinks.length === 0) ? 'Proprietary' : 'Open Source';
  let detectedDeveloper = sourceLinks[0]?.label || name;

  if (ghRepoLink) {
    const m = ghRepoLink.url.match(/github\.com\/([^\/]+)\/([^\/]+)/i);
    if (m) {
      try {
        const ghRepoRes = await githubApi(`/repos/${m[1]}/${m[2]}`);
        if (ghRepoRes.ok && ghRepoRes.data) {
          if (ghRepoRes.data.license?.spdx_id && ghRepoRes.data.license.spdx_id !== 'NOASSERTION') {
            detectedLicense = ghRepoRes.data.license.spdx_id;
          } else if (ghRepoRes.data.license?.name) {
            detectedLicense = ghRepoRes.data.license.name;
          }
          if (ghRepoRes.data.owner?.login && (!detectedDeveloper || detectedDeveloper.toLowerCase() === 'github' || detectedDeveloper === 'Community')) {
            detectedDeveloper = ghRepoRes.data.owner.login;
          }
        }
      } catch (_) {}
    }
  }

  let ytBannerFinal = null;
  if (ytInfo && ytInfo.bannerUrl) {
    const localBannerPath = path.join(publicDir, 'banner.jpg');
    const ok = await downloadImage(ytInfo.bannerUrl, localBannerPath);
    if (ok) ytBannerFinal = `/projects/${slug}/banner.jpg`;
  }

  const projectJsonPath = path.join(projectDir, 'project.json');
  const displayName = (category === 'youtuber' && ytInfo?.channelName && name.startsWith('@')) ? ytInfo.channelName : name;
  const projectMeta = {
    slug,
    name: displayName,
    shortName: displayName,
    category,
    icon: iconFinal,
    country,
    developer: category === 'youtuber' ? displayName : detectedDeveloper,
    license: detectedLicense,
    platforms: category === 'youtuber' ? ['YouTube'] : platforms,
    website: website || sourceLinks[0]?.url || '',
    sourceLinks,
    issueThreadNumber: issue.number,
    issueSearchTerm: displayName,
    tags: [category, ...(category === 'youtuber' ? ['YouTube'] : platforms), country].filter(Boolean),
    screenshots: screenshotsFinal,
    ...(ytInfo?.channelId ? { youtubeChannelId: ytInfo.channelId } : {}),
    ...(ytInfo?.handle ? { youtubeHandle: ytInfo.handle } : {}),
    ...(ytBannerFinal ? { banner: ytBannerFinal } : {}),
    ...(ytVideos.length > 0 ? { latestVideos: ytVideos } : {})
  };
  fs.writeFileSync(projectJsonPath, JSON.stringify(projectMeta, null, 2) + '\n', 'utf8');

  if (category === 'youtuber' && ytInfo?.channelId && ytVideos.length > 0) {
    try {
      const ytFile = path.resolve(process.cwd(), 'public', 'data', 'youtubers.json');
      let ytData = { updatedAt: new Date().toISOString(), channels: {} };
      if (fs.existsSync(ytFile)) {
        try { ytData = readJsonFile(ytFile); } catch (_) {}
      }
      ytData.channels[slug] = {
        youtubeChannelId: ytInfo.channelId,
        banner: ytBannerFinal,
        latestVideos: ytVideos
      };
      ytData.updatedAt = new Date().toISOString();
      fs.writeFileSync(ytFile, JSON.stringify(ytData, null, 2) + '\n', 'utf8');
    } catch (_) {}
  }

  const branchName = `add-project-${slug}-issue-${issue.number}`;
  try {
    configureBotGitAuthor();
    execSync(`git checkout -B ${branchName}`);
    const stagePaths = [`Meow/projects/${slug}/`];
    if (fs.existsSync(publicDir) && fs.readdirSync(publicDir).length > 0) stagePaths.push(`public/projects/${slug}/`);
    if (fs.existsSync('public/data/youtubers.json')) stagePaths.push('public/data/youtubers.json');
    if (fs.existsSync('wrangler.jsonc')) stagePaths.push('wrangler.jsonc');
    execSync(`git add ${stagePaths.join(' ')}`);
    if (hasStagedGitChanges()) {
      execSync(`git commit -m "feat(catalog): propose ${category} ${name} from issue #${issue.number}"`);
      execSync(`git push origin ${branchName} --force`);
      appendSummary(`✅ Created & pushed branch: \`${branchName}\``);
    }

    const prRes = await createOrUpdatePullRequest({
      branchName,
      title: `feat(catalog): add ${category} ${name} (#${issue.number})`,
      labels: [getCategoryLabelName(category), LABEL_DEFINITIONS['verified-submission'].name, LABEL_DEFINITIONS['automated-pr'].name],
      body: [
        `### 🚀 New Project Proposal: ${name} (${category})`,
        ``,
        `Automated Pull Request generated by **MeowProject Bot** from issue #${issue.number}.`,
        ``,
        formatPrCredits(issue),
        ``,
        `#### 📋 Project Details:`,
        `- **Name:** **${name}**`,
        `- **Category:** \`${category}\``,
        `- **Country:** ${country}`,
        `- **Platforms:** ${platforms.join(', ')}`,
        `- **Website:** ${website || 'N/A'}`,
        ``,
        `#### 🌐 Localization Status:`,
        `| Language | Characters | Status |`,
        `|:---|:---|:---|`,
        ...langTableRows,
        ``,
        `#### 📁 Files Added:`,
        `- \`Meow/projects/${slug}/project.json\``,
        ...validLangs.map(l => `- \`Meow/projects/${slug}/locales/${l}.json\``),
        ...(fs.existsSync(publicDir) ? [`- Assets in \`public/projects/${slug}/\``] : []),
        ``,
        `---`,
        `Closes #${issue.number}`
      ].join('\n'),
    });

    if (!prRes.ok) {
      appendSummary(`❌ Failed to create Pull Request (HTTP ${prRes.status}): ${JSON.stringify(prRes.data)}`);
      
      let errorNote = `**Помилка GitHub API (HTTP ${prRes.status}):** \`${JSON.stringify(prRes.data?.message || prRes.data)}\``;
      if (prRes.status === 403) {
        errorNote += `\n\n> ⚠️ **Потрібен дозвіл у налаштуваннях репозиторію**:\n> GitHub за замовчуванням блокує створення Pull Request через автоматизацію GitHub Actions.\n> **Як увімкнути за 10 секунд**:\n> 1. Перейдіть у вкладку **Settings** репозиторію -> **Actions** -> **General**\n> 2. Прокрутіть до розділу **Workflow permissions**\n> 3. Оберіть **"Read and write permissions"**\n> 4. Поставте галочку: ☑ **"Allow GitHub Actions to create and approve pull requests"**\n> 5. Натисніть **Save**! Після цього бот зможе самостійно відкривати PR без будь-яких ручних дій!`;
      }

      await postOrUpdateBotComment(issue.number, [
        `### [MeowProject Bot] Гілку створено, але створення Pull Request заблоковано GitHub ⚠️`,
        ``,
        `- **Проєкт:** **${name}** (\`${category}\`)`,
        `- **Гілка:** \`${branchName}\` (вже створена та завантажена в репозиторій)`,
        ``,
        `#### 🌐 Статус перевірки мов:`,
        `| Мова | Символи | Статус |`,
        `|:---|:---|:---|`,
        ...langTableRows,
        ``,
        `---`,
        errorNote
      ].join('\n'));
      return;
    }

    if (prRes.data?.number) await assignPrModerator(prRes.data.number);
    const prUrl = prRes.data?.html_url || `branch \`${branchName}\``;
    const prNumber = prRes.data?.number ? `#${prRes.data.number}` : '';

    await postOrUpdateBotComment(issue.number, [
      `### [MeowProject Bot] Project Submission Analyzed & Pull Request Created! 🎉`,
      ``,
      `Thank you for contributing **${name}** to MeowProject!`,
      ``,
      `- **Project:** **${name}** (\`${category}\`)`,
      `- **Country:** ${country}`,
      `- **Platforms:** ${platforms.join(', ')}`,
      `- **Pull Request:** ${prNumber} ([View Pull Request](${prUrl}))`,
      ``,
      `#### 🌐 Language Verification Breakdown:`,
      `| Language | Length | Status |`,
      `|:---|:---|:---|`,
      ...langTableRows,
      ``,
      `---`,
      `> 💡 **Next steps:** The Pull Request **${prNumber}** is open in the [Pull Requests](https://github.com/${GITHUB_REPOSITORY}/pulls) tab. Click **"Merge pull request"** to approve and publish to the live site!`
    ].join('\n'));

    appendSummary(`🎉 Pull Request created successfully: ${prUrl}`);
  } catch (err) {
    appendSummary(`❌ Failed creating PR: ${err.message}`);
  } finally {
    try {
      execSync('git checkout main');
    } catch (_) {}
  }
}

async function handleIssues(eventPayload) {
  const issue = eventPayload.issue;
  if (!issue) return;

  const action = eventPayload.action;
  const title = (issue.title || '').trim();
  const body = issue.body || '';
  const lowerTitle = title.toLowerCase();

  appendSummary(`Processing issue #${issue.number} ("${title}") [action: ${action}]`);

  const projectsDir = path.resolve('Meow/projects');
  const catalogThreadNumbers = [1, 2, 3, 4, 5, 11, 12, 13, 14, 15];
  if (fs.existsSync(projectsDir)) {
    try {
      const dirs = fs.readdirSync(projectsDir);
      for (const d of dirs) {
        const pj = path.join(projectsDir, d, 'project.json');
        if (fs.existsSync(pj)) {
          const num = readJsonFile(pj).issueThreadNumber;
          if (num) catalogThreadNumbers.push(num);
        }
      }
    } catch (_) {}
  }
  if (catalogThreadNumbers.includes(issue.number)) {
    console.log(`Issue #${issue.number} is a catalog discussion thread. Skipping proposal processing.`);
    return;
  }

  const i18nMatch = lowerTitle.match(/^(?:\[i18n:\s*([a-z0-9_-]+)\]|translate:\s*([a-z0-9_-]+))/i);
  if (i18nMatch) {
    const slug = (i18nMatch[1] || i18nMatch[2]).toLowerCase().trim();
    const projectDir = path.resolve('Meow/projects', slug);

    if (!fs.existsSync(projectDir)) {
      await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] Project Not Found\n\nCould not find a project with slug \`${slug}\` in \`Meow/projects/\`. Please verify the project slug.`);
      return;
    }

    const langRegex = /####\s+([A-Z]{2})\s*\n([\s\S]*?)(?=(?:####\s+[A-Z]{2}|$))/gi;
    let match;
    const submittedTranslations = {};
    while ((match = langRegex.exec(issue.body || '')) !== null) {
      const langCode = match[1].toLowerCase();
      const descText = match[2].trim();
      if (descText.length >= 20) {
        submittedTranslations[langCode] = descText;
      }
    }

    const detectedCodes = Object.keys(submittedTranslations);
    if (detectedCodes.length === 0) {
      await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] Translation Template Needed\n\nPlease structure your description using language headers like:\n\n\`\`\`markdown\n#### EN\nYour English description here (at least 20 chars)...\n\n#### DE\nIhre deutsche Beschreibung hier...\n\`\`\``);
      return;
    }

    await ensureRepositoryLabels();
    await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${issue.number}/labels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ labels: [LABEL_DEFINITIONS['i18n'].name, LABEL_DEFINITIONS['automated-pr'].name] })
    });

    if (action === 'opened' || action === 'edited') {
      const localesDir = path.join(projectDir, 'locales');
      if (!fs.existsSync(localesDir)) fs.mkdirSync(localesDir, { recursive: true });

      for (const [code, desc] of Object.entries(submittedTranslations)) {
        const filePath = path.join(localesDir, `${code}.json`);
        let existing = {
          tagline: '',
          description: desc,
          features: [],
          screenshotCaptions: []
        };
        if (fs.existsSync(filePath)) {
          try {
            const parsed = readJsonFile(filePath);
            existing = { ...existing, ...parsed, description: desc };
          } catch (_) {}
        }
        fs.writeFileSync(filePath, JSON.stringify(existing, null, 2) + '\n', 'utf8');
      }

      const branchName = `i18n-${slug}-issue-${issue.number}`;
      configureBotGitAuthor();
      execSync(`git checkout -B ${branchName}`);
      execSync(`git add Meow/projects/${slug}/locales/`);
      if (!hasStagedGitChanges()) {
        await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] No Translation Changes Detected\n\nSubmitted translations for **${slug}** already match existing files.`);
        execSync('git checkout main');
        return;
      }
      execSync(`git commit -m "i18n: add/update ${detectedCodes.join(', ')} translation for ${slug} (#${issue.number})"`);
      execSync(`git push origin ${branchName} --force`);

      const prRes = await createOrUpdatePullRequest({
        branchName,
        title: `i18n: ${slug} translations (${detectedCodes.join(', ')})`,
        labels: [LABEL_DEFINITIONS['i18n'].name, LABEL_DEFINITIONS['automated-pr'].name],
        body: [
          `Automated PR generated from translation submission issue #${issue.number}.`,
          ``,
          formatPrCredits(issue),
          ``,
          `Languages updated: \`${detectedCodes.join(', ')}\``,
          `Closes #${issue.number}`,
        ].join('\n'),
      });

      const prUrl = prRes.data?.html_url || `branch \`${branchName}\``;
      await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] Automated PR Created!\n\nThank you for contributing translations for **${slug}**! 🎉\n\n- **Target Languages:** \`${detectedCodes.join(', ')}\`\n- **Pull Request:** ${prUrl}\n- **Moderator:** @${MODERATOR_LOGIN}\n\nOnce reviewed and merged, the site will automatically update!`);

      execSync('git checkout main');
    }
    return;
  }

  const updateMatch = lowerTitle.match(/^(?:\[(?:update|edit):\s*([a-z0-9_-]+)\]|(?:update|edit):\s*([a-z0-9_-]+))/i);
  if (updateMatch) {
    const slug = (updateMatch[1] || updateMatch[2]).toLowerCase().trim();
    const projectDir = path.resolve('Meow/projects', slug);

    if (!fs.existsSync(projectDir)) {
      await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] Project Not Found ❌\n\nCould not find project with slug \`${slug}\` in the catalog. Please verify the slug in the title.`);
      return;
    }

    await ensureRepositoryLabels();
    await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${issue.number}/labels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ labels: [LABEL_DEFINITIONS['edit-request'].name, LABEL_DEFINITIONS['automated-pr'].name] })
    });

    if (action === 'opened' || action === 'edited' || action === 'reopened') {
      const projectJsonPath = path.join(projectDir, 'project.json');
      const meta = readJsonFile(projectJsonPath);

      const newName = extractSection(body, 'Project Name');
      if (newName) meta.name = newName;

      const newDeveloper = extractSection(body, 'Developer');
      if (newDeveloper) meta.developer = newDeveloper;

      const newCat = extractSection(body, 'Category');
      if (newCat && ['launcher', 'modpack', 'mod', 'shader', 'resourcepack', 'client', 'server', 'website', 'youtuber', 'project'].includes(newCat.toLowerCase())) {
        meta.category = newCat.toLowerCase();
      }

      const newCountry = extractSection(body, 'Country');
      if (newCountry) meta.country = newCountry;

      const newLic = extractSection(body, 'License');
      if (newLic) meta.license = newLic;

      const newIsOpen = extractSection(body, 'Open Source');
      if (newIsOpen) {
        meta.isOpenSource = /yes|так|true|1/i.test(newIsOpen);
      }

      const newRepo = extractSection(body, 'Repository URL');
      if (newRepo && /^https?:\/\//i.test(newRepo)) {
        const host = newRepo.includes('gitlab.com') ? 'gitlab' :
                     newRepo.includes('gitee.com') ? 'gitee' :
                     newRepo.includes('gitcode.com') ? 'gitcode' :
                     newRepo.includes('cnb.cool') ? 'cnb' : 'github';
        meta.sourceLinks = [{ host, label: host.toUpperCase(), url: newRepo }];
        meta.isOpenSource = true;
      } else if (newRepo && /none|відсутній|немає|proprietary|closed/i.test(newRepo)) {
        meta.sourceLinks = [];
        meta.isOpenSource = false;
      }

      const newWebsite = extractSection(body, 'Website');
      if (newWebsite && /^https?:\/\//i.test(newWebsite)) meta.website = newWebsite;

      const newPlatforms = extractSection(body, 'Platforms');
      if (newPlatforms) {
        meta.platforms = newPlatforms.split(',').map(s => s.trim()).filter(Boolean);
      }

      const newTags = extractSection(body, 'Tags');
      if (newTags) {
        meta.tags = newTags.split(',').map(s => s.replace(/^#/, '').trim()).filter(Boolean);
      }

      const newIp = extractSection(body, 'Server IP');
      if (newIp) meta.serverIp = newIp;

      const newScreenshotsRaw = extractSection(body, 'Screenshots');
      const publicDir = path.resolve('public/projects', slug);
      if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

      if (newScreenshotsRaw) {
        const lines = newScreenshotsRaw.split('\n').map(s => s.replace(/^[-*]\s*/, '').trim()).filter(s => /^https?:\/\//i.test(s));
        let idx = (meta.screenshots || []).length + 1;
        for (const sUrl of lines) {
          const ext = sUrl.endsWith('.webp') ? '.webp' : '.png';
          const localPath = path.join(publicDir, `screen-${idx}${ext}`);
          const ok = await downloadImage(sUrl, localPath);
          if (ok) {
            if (!meta.screenshots) meta.screenshots = [];
            meta.screenshots.push(`/projects/${slug}/screen-${idx}${ext}`);
            idx++;
          }
        }
      }

      const descSection = extractSection(body, 'Description') || body;
      const langRegex = /(?:^|\n)####\s+([A-Za-z]{2})\s*\n([\s\S]*?)(?=\n####\s+[A-Za-z]{2}|$)/gi;
      let lMatch;
      const localesDir = path.join(projectDir, 'locales');
      while ((lMatch = langRegex.exec(descSection)) !== null) {
        let code = lMatch[1].toLowerCase();
        if (code === 'kz') code = 'kk';
        if (code === 'by') code = 'be';
        const text = lMatch[2].trim();
        if (text.length >= 20) {
          const locFile = path.join(localesDir, `${code}.json`);
          let loc = { tagline: meta.name, description: text, features: [], screenshotCaptions: [] };
          if (fs.existsSync(locFile)) {
            try { loc = { ...readJsonFile(locFile), description: text }; } catch (_) {}
          }
          fs.writeFileSync(locFile, JSON.stringify(loc, null, 2) + '\n', 'utf8');
        }
      }

      const newCaptionsRaw = extractSection(body, 'Screenshot Captions');
      if (newCaptionsRaw) {
        const captionsList = newCaptionsRaw.split('\n').map(s => s.trim()).filter(Boolean);
        if (captionsList.length > 0) {
          for (const locCode of ['uk', 'en']) {
            const locFile = path.join(localesDir, `${locCode}.json`);
            if (fs.existsSync(locFile)) {
              try {
                const loc = readJsonFile(locFile);
                loc.screenshotCaptions = captionsList;
                fs.writeFileSync(locFile, JSON.stringify(loc, null, 2) + '\n', 'utf8');
              } catch (_) {}
            }
          }
        }
      }

      fs.writeFileSync(projectJsonPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');

      const branchName = `update-${slug}-issue-${issue.number}`;
      configureBotGitAuthor();
      execSync(`git checkout -B ${branchName}`);
      const pathsToAdd = [`Meow/projects/${slug}/`];
      if (fs.existsSync(publicDir) && fs.readdirSync(publicDir).length > 0) {
        pathsToAdd.push(`public/projects/${slug}/`);
      }
      execSync(`git add ${pathsToAdd.join(' ')}`);

      let hasStagedChanges = true;
      try {
        execSync('git diff --cached --quiet');
        hasStagedChanges = false;
      } catch (_) {
        hasStagedChanges = true;
      }

      if (!hasStagedChanges) {
        await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] No File Changes Detected\n\nAll submitted fields for **${meta.name}** already match the current catalog data. Edit the issue body with new values to generate a Pull Request.`);
        execSync('git checkout main');
        return;
      }

      execSync(`git commit -m "feat(catalog): propose updates for ${slug} (#${issue.number})"`);
      execSync(`git push origin ${branchName} --force`);

      const [owner] = GITHUB_REPOSITORY.split('/');
      const existingPrs = await githubApi(`/repos/${GITHUB_REPOSITORY}/pulls?state=open&head=${encodeURIComponent(`${owner}:${branchName}`)}`);
      let prData = Array.isArray(existingPrs.data) && existingPrs.data.length > 0 ? existingPrs.data[0] : null;

      if (!prData) {
        const prRes = await githubApi(`/repos/${GITHUB_REPOSITORY}/pulls`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: `feat(catalog): update project ${slug} (#${issue.number})`,
            head: branchName,
            base: 'main',
            body: [
              `Automated PR generated from project update proposal issue #${issue.number} for **${meta.name}**.`,
              ``,
              formatPrCredits(issue),
              ``,
              `Closes #${issue.number}`,
            ].join('\n')
          })
        });
        if (prRes.ok && prRes.data) prData = prRes.data;
      }
      if (prData?.number) {
        await assignPrModerator(prData.number);
        await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${prData.number}/labels`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ labels: [LABEL_DEFINITIONS['edit-request'].name, LABEL_DEFINITIONS['automated-pr'].name] })
        });
      }

      const prUrl = prData ? prData.html_url : `branch \`${branchName}\``;
      await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] Automated Update PR Created!\n\nThank you for submitting updates for **${meta.name}**!\n\n- **Pull Request:** ${prUrl}\n- **Moderator:** @${MODERATOR_LOGIN}\n\nThe repository administrator will review the changes before merging!`);
      execSync('git checkout main');
    }
    return;
  }

  const reportMatch = lowerTitle.match(/^(?:\[report:\s*([a-z0-9_-]+)\]|report:\s*([a-z0-9_-]+))/i);
  if (reportMatch) {
    const slug = (reportMatch[1] || reportMatch[2]).toLowerCase().trim();
    const projectDir = path.resolve('Meow/projects', slug);

    if (!fs.existsSync(projectDir)) {
      await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] Project Not Found\n\nCould not find project with slug \`${slug}\` in the catalog. Please verify the project slug.`);
      return;
    }

    await ensureRepositoryLabels();
    await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${issue.number}/labels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ labels: [LABEL_DEFINITIONS['danger-report'].name, LABEL_DEFINITIONS['automated-pr'].name] })
    });

    if (action === 'opened' || action === 'edited') {
      const projectJsonPath = path.join(projectDir, 'project.json');
      const meta = readJsonFile(projectJsonPath);

      const summary = extractSection(body, 'Summary') || issue.title.replace(/^\[report:\s*[a-z0-9_-]+\]\s*/i, '').trim();
      const reasonType = extractSection(body, 'Reason Type') || 'Security / Reputation Warning';
      const evidenceMdRaw = extractSection(body, 'Evidence Markdown') || body;
      const evidenceMd = evidenceMdRaw.slice(0, 20000).trim();
      const evidenceLinksRaw = extractSection(body, 'Evidence Links') || '';
      const evidenceLinks = evidenceLinksRaw
        .split('\n')
        .map(s => s.replace(/^[-*]\s*/, '').trim())
        .filter(s => /^https?:\/\//i.test(s));

      meta.dangerReport = {
        summary,
        reasonType,
        reason: evidenceMd,
        evidenceLinks,
        reportedAt: new Date().toISOString().slice(0, 10),
        issueNumber: issue.number,
        reportedBy: issue.user?.login || 'community',
      };

      fs.writeFileSync(projectJsonPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');

      const branchName = `report-${slug}-issue-${issue.number}`;
      configureBotGitAuthor();
      execSync(`git checkout -B ${branchName}`);
      execSync(`git add Meow/projects/${slug}/project.json`);
      if (!hasStagedGitChanges()) {
        await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] No Report Changes Detected\n\nThe danger report for **${meta.name}** already matches the current file.`);
        execSync('git checkout main');
        return;
      }
      execSync(`git commit -m "security(catalog): add danger report for ${slug} (#${issue.number})"`);
      execSync(`git push origin ${branchName} --force`);

      const prRes = await createOrUpdatePullRequest({
        branchName,
        title: `security(catalog): mark ${slug} as DANGEROUS (#${issue.number})`,
        labels: [LABEL_DEFINITIONS['danger-report'].name, LABEL_DEFINITIONS['automated-pr'].name],
        body: [
          `Automated Security/Danger Report PR from Issue #${issue.number} for **${meta.name}**.`,
          ``,
          formatPrCredits(issue),
          ``,
          `**Reason Type:** ${reasonType}`,
          `**Summary:** ${summary}`,
          ``,
          `Admin review is required before merging and displaying the DANGEROUS badge on the live site.`,
          ``,
          `Closes #${issue.number}`,
        ].join('\n'),
      });

      const prUrl = prRes.data?.html_url || `branch \`${branchName}\``;
      await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] Security Report PR Created\n\nYour report for **${meta.name}** has been packaged into a Pull Request for administrator verification:\n\n- **Pull Request:** ${prUrl}\n- **Moderator:** @${MODERATOR_LOGIN}\n\nOnce verified and merged by the administrator, the **DANGEROUS / НЕБЕЗПЕЧНИЙ** badge and full explanation will appear on the catalog.`);
      execSync('git checkout main');
    }
    return;
  }

  const validPrefixes = ['launcher:', 'modpack:', 'mod:', 'shader:', 'resourcepack:', 'client:', 'server:', 'website:', 'youtuber:', 'project:'];
  const matchedPrefix = validPrefixes.find(p => lowerTitle.startsWith(p));

  if (!matchedPrefix) {
    await postOrUpdateBotComment(issue.number, `### [MeowProject Bot] Title Format Verification Required\n\nPlease start the issue title with a valid project type prefix:\n- \`launcher: Name\`\n- \`modpack: Name\`\n- \`mod: Name\`\n- \`shader: Name\`\n- \`resourcepack: Name\`\n- \`client: Name\`\n- \`server: Name\`\n- \`website: Name\`\n- \`youtuber: Name\`\n- \`project: Name\``);
    return;
  }

  const typeLabel = matchedPrefix.replace(':', '');
  await ensureRepositoryLabels();
  await githubApi(`/repos/${GITHUB_REPOSITORY}/issues/${issue.number}/labels`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ labels: [getCategoryLabelName(typeLabel), LABEL_DEFINITIONS['verified-submission'].name, LABEL_DEFINITIONS['automated-pr'].name] })
  });

  if (action === 'opened' || action === 'edited' || action === 'reopened') {
    await handleProjectSubmission(issue, matchedPrefix);
  }
}

export { handleProjectSubmission, handleIssues };

