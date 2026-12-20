import type { APIRoute } from 'astro';
import serverApiData from '../../../mewolab-server-api/data/servers.json';
import reviewsData from '../../../public/data/reviews.json';

export const GET: APIRoute = ({ site, url }) => {
  const origin = site?.origin || url.origin || 'https://meowlab.fun';
  const revProjects = (reviewsData as any)?.projects || {};
  const rawServers = Array.isArray((serverApiData as any)?.servers) ? (serverApiData as any).servers : [];

  const servers = rawServers.map((s: any) => {
    const rev = revProjects[s.slug];
    return {
      ...s,
      rating: rev && typeof rev.averageRating === 'number' ? rev.averageRating : null,
      ratingsCount: rev && typeof rev.totalRatings === 'number' ? rev.totalRatings : 0,
    };
  });

  const payload = {
    schemaVersion: 2,
    source: 'MeowLab',
    repo: 'https://github.com/BANSAFAn/mewolab-server-api',
    docs: `${origin}/api/`,
    updatedAt: (serverApiData as any)?.updatedAt || new Date().toISOString(),
    total: servers.length,
    counts: {
      all: servers.length,
      license: servers.filter((s: any) => s.accessMode === 'license').length,
      offline: servers.filter((s: any) => s.accessMode === 'offline').length,
      featured: servers.filter((s: any) => s.featured).length,
    },
    servers,
  };

  return new Response(JSON.stringify(payload) + '\n', {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400',
    },
  });
};
