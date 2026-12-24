import fs from 'node:fs';
import { execSync } from 'node:child_process';

function extractSection(text, title) {
  const reg = new RegExp('(?:^|\\n)###\\s+' + title + '[^\\n]*\\n([\\s\\S]*?)(?=\\n###\\s+|$)', 'i');
  const m = text.match(reg);
  if (!m) return '';
  const val = m[1].trim();
  return /^_no response_$/i.test(val) ? '' : val;
}

function decodeHtmlEntities(s) {
  return (s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

async function fetchYoutubeLatestVideos(channelId) {
  if (!channelId || !channelId.startsWith('UC')) return [];
  const uulf = 'UULF' + channelId.slice(2);
  try {
    let res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${uulf}`);
    if (!res.ok) {
      res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
    }
    if (!res.ok) return [];
    const rss = await res.text();
    return [...rss.matchAll(/<entry>[\s\S]*?<yt:videoId>([^<]+)<\/yt:videoId>[\s\S]*?<title>([^<]+)<\/title>[\s\S]*?<published>([^<]+)<\/published>[\s\S]*?<\/entry>/g)]
      .slice(0, 3)
      .map(m => ({ id: m[1], title: decodeHtmlEntities(m[2]), published: m[3].slice(0, 10) }));
  } catch (_) {
    return [];
  }
}

async function fetchYoutubeChannelInfo(rawUrl) {
  if (!rawUrl) return null;
  let url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) {
    url = url.startsWith('@') ? `https://www.youtube.com/${url}` : `https://${url}`;
  }
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'uk-UA,uk;q=0.9,en-US;q=0.8,en;q=0.7',
        'Cookie': 'CONSENT=YES+cb.20210328-17-p0.en+FX+667'
      }
    });
    if (!res.ok) return null;
    const html = await res.text();

    const cidMatch =
      html.match(/"channelId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/) ||
      html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})"/);
    const channelId = cidMatch ? cidMatch[1] : null;

    const handleMatch =
      url.match(/\/(@[a-zA-Z0-9_.-]+)/) ||
      html.match(/"vanityChannelUrl"\s*:\s*"https?:\/\/(?:www\.)?youtube\.com\/(@[a-zA-Z0-9_.-]+)"/);
    const handle = handleMatch ? handleMatch[1] : null;

    const ogTitle = html.match(/<meta property="og:title" content="([^"]+)"/);
    const channelName = ogTitle ? decodeHtmlEntities(ogTitle[1]).trim() : (handle || null);

    let description = '';
    const metaDescMatch = html.match(/"channelMetadataRenderer"\s*:\s*\{[\s\S]*?"description"\s*:\s*"((?:\\.|[^"\\])*)"/);
    if (metaDescMatch) {
      try { description = JSON.parse(`"${metaDescMatch[1]}"`).trim(); } catch (_) {}
    }
    if (!description) {
      const ogDesc = html.match(/<meta property="og:description" content="([^"]*)"/);
      if (ogDesc) description = decodeHtmlEntities(ogDesc[1]).trim();
    }

    const ogImg = html.match(/<meta property="og:image" content="([^"]+)"/);
    let avatarUrl = ogImg ? ogImg[1] : null;
    if (avatarUrl) avatarUrl = avatarUrl.replace(/=s\d+-/, '=s400-');

    let bannerUrl = null;
    const bannerBlock =
      html.match(/"imageBannerViewModel"\s*:\s*\{[\s\S]*?"sources"\s*:\s*(\[[\s\S]*?\])/) ||
      html.match(/"tvBanner"\s*:\s*\{\s*"thumbnails"\s*:\s*(\[[\s\S]*?\])/) ||
      html.match(/"banner"\s*:\s*\{\s*"thumbnails"\s*:\s*(\[[\s\S]*?\])/);
    if (bannerBlock) {
      try {
        const list = JSON.parse(bannerBlock[1]);
        if (Array.isArray(list) && list.length > 0) {
          bannerUrl = list[list.length - 1].url || null;
        }
      } catch (_) {}
    }

    return { channelId, channelName, handle, description, avatarUrl, bannerUrl };
  } catch (_) {
    return null;
  }
}

async function downloadImage(url, destPath) {
  try {
    let rawUrl = url;
    if (rawUrl.includes('github.com')) {
      rawUrl = rawUrl
        .replace('github.com/', 'raw.githubusercontent.com/')
        .replace('/blob/', '/')
        .replace('/raw/', '/');
    }
    const res = await fetch(rawUrl);
    if (res.ok) {
      const buffer = Buffer.from(await res.arrayBuffer());
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, buffer);
      return true;
    }
  } catch (_) {}
  return false;
}

export {
  extractSection,
  decodeHtmlEntities,
  fetchYoutubeLatestVideos,
  fetchYoutubeChannelInfo,
  downloadImage,
};

