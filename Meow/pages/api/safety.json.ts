import type { APIRoute } from 'astro';
import { PROJECTS } from '../../data/projects';

export const GET: APIRoute = ({ site, url }) => {
  const origin = site?.origin || url.origin || 'https://meowlab.fun';

  const entries = PROJECTS.map((p) => {
    const status = p.dangerReport ? 'dangerous' : p.verified ? 'verified' : 'unverified';
    const iconUrl = p.icon
      ? (p.icon.startsWith('http') ? p.icon : `${origin}${p.icon}`)
      : `${origin}/favicon.svg`;
    const ukTagline = (p.locales as any)?.uk?.tagline || '';
    const enTagline = (p.locales as any)?.en?.tagline || '';
    return {
      slug: p.slug,
      name: p.name,
      category: p.category,
      status,
      verified: Boolean(p.verified),
      dangerous: Boolean(p.dangerReport),
      openSource: Boolean(p.isOpenSource),
      license: p.license || 'Proprietary',
      country: p.country || 'GLOBAL',
      icon: iconUrl,
      tagline: ukTagline || enTagline,
      taglineEn: enTagline || ukTagline,
      website: p.website || '',
      url: `${origin}/project/${p.slug}/`,
      ...(p.dangerReport
        ? {
            dangerReport: {
              summary: p.dangerReport.summary || '',
              reasonType: p.dangerReport.reasonType || '',
              reason: p.dangerReport.reason || '',
              reportedAt: p.dangerReport.reportedAt || '',
              evidenceLinks: Array.isArray(p.dangerReport.evidenceLinks) ? p.dangerReport.evidenceLinks.slice(0, 4) : [],
            },
          }
        : {}),
    };
  });

  const payload = {
    schemaVersion: 1,
    source: 'MeowLab',
    docs: `${origin}/api/`,
    updatedAt: new Date().toISOString(),
    total: entries.length,
    summary: {
      verified: entries.filter((e) => e.status === 'verified').length,
      dangerous: entries.filter((e) => e.status === 'dangerous').length,
      unverified: entries.filter((e) => e.status === 'unverified').length,
    },
    projects: entries,
  };

  return new Response(JSON.stringify(payload, null, 2) + '\n', {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300, s-maxage=1800, stale-while-revalidate=86400',
    },
  });
};
