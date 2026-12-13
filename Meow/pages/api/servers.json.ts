import type { APIRoute } from 'astro';
import { PROJECTS } from '../../data/projects';
import reviewsData from '../../../public/data/reviews.json';

function parseHostPort(rawIp?: string) {
  const cleaned = String(rawIp || '').trim();
  if (!cleaned) return { ip: '', host: '', port: 25565 };
  const idx = cleaned.lastIndexOf(':');
  if (idx > 0) {
    const portNum = Number(cleaned.slice(idx + 1));
    if (Number.isInteger(portNum) && portNum > 0 && portNum <= 65535) {
      return { ip: cleaned, host: cleaned.slice(0, idx), port: portNum };
    }
  }
  return { ip: cleaned, host: cleaned, port: 25565 };
}

const OFFLINE_TAG_RE = /(без\s*ліцензії|no-?license|cracked|offline|піратк|non-?premium)/i;

function detectAccessMode(tags: string[], license?: string): 'license' | 'offline' {
  if (OFFLINE_TAG_RE.test(`${(tags || []).join(' ')} ${license || ''}`)) return 'offline';
  return 'license';
}

export const GET: APIRoute = ({ site, url }) => {
  const origin = site?.origin || url.origin || 'https://meowlab.fun';
  const revProjects = (reviewsData as any)?.projects || {};

  const servers = PROJECTS.filter((p) => p.category === 'server' && p.serverIp)
    .map((p) => {
      const { ip, host, port } = parseHostPort(p.serverIp);
      const rev = revProjects[p.slug];
      const iconUrl = p.icon
        ? (p.icon.startsWith('http') ? p.icon : `${origin}${p.icon}`)
        : `${origin}/favicon.svg`;

      const locales: Record<string, { tagline: string; description: string }> = {};
      for (const code of p.availableLangs || ['uk']) {
        const loc = (p.locales as any)?.[code];
        if (loc) {
          locales[code] = {
            tagline: loc.tagline || '',
            description: loc.description || '',
          };
        }
      }

      const defaultLoc = locales.en || locales.uk || Object.values(locales)[0] || { tagline: '', description: '' };

      return {
        slug: p.slug,
        name: p.name,
        shortName: p.shortName || p.name,
        ip,
        host,
        port,
        icon: iconUrl,
        website: p.website || '',
        url: `${origin}/project/${p.slug}/`,
        country: p.country || 'INT',
        accessMode: detectAccessMode(p.tags || [], p.license),
        verified: Boolean(p.verified),
        danger: Boolean(p.dangerReport),
        platforms: p.platforms || [],
        tags: p.tags || [],
        rating: rev && typeof rev.averageRating === 'number'
          ? { average: rev.averageRating, count: Number(rev.totalRatings || 0) }
          : null,
        tagline: defaultLoc.tagline,
        description: defaultLoc.description,
        locales,
      };
    });

  const payload = {
    schemaVersion: 1,
    source: 'MeowLab',
    docs: `${origin}/api/servers`,
    updatedAt: new Date().toISOString(),
    total: servers.length,
    servers,
  };

  return new Response(JSON.stringify(payload, null, 2) + '\n', {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400',
    },
  });
};
