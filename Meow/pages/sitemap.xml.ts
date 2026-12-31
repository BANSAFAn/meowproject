import type { APIRoute } from 'astro';
import { LANGUAGES } from '../i18n/translations';
import { PROJECTS, PREFIXES } from '../data/projects';
import { COMPARE_PAIRS } from '../data/comparisons';
import { GUIDES } from '../data/guides';

export const GET: APIRoute = ({ site, url }) => {
  const origin = site?.origin || url.origin || 'https://meowlab.fun';
  const langs = Object.keys(LANGUAGES);
  const lastmod = new Date().toISOString().split('T')[0];

  const makeAlternates = (pathSuffix: string, allowedLangs: string[]) =>
    [
      `<xhtml:link rel="alternate" hreflang="x-default" href="${origin}/en${pathSuffix}" />`,
      ...allowedLangs.map((l) => {
        const href = l === 'uk' ? `${origin}${pathSuffix}` : `${origin}/${l}${pathSuffix}`;
        const hreflang = l === 'mo' ? 'ro-MD' : l === 'zh' ? 'zh-Hans' : l;
        return `<xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}" />`;
      }),
    ].join('\n    ');

  const urls: { loc: string; priority: string; pathSuffix: string; allowedLangs?: string[] }[] = [
    { loc: `${origin}/`, priority: '1.0', pathSuffix: '/', allowedLangs: langs },
    ...langs
      .filter((l) => l !== 'uk')
      .map((l) => ({ loc: `${origin}/${l}/`, priority: l === 'en' ? '1.0' : '0.95', pathSuffix: '/', allowedLangs: langs })),
  ];

  PREFIXES.forEach((cat) => {
    const suffix = `/category/${cat}/`;
    urls.push({ loc: `${origin}${suffix}`, priority: '0.85', pathSuffix: suffix, allowedLangs: langs });
    langs
      .filter((l) => l !== 'uk')
      .forEach((l) => {
        urls.push({ loc: `${origin}/${l}${suffix}`, priority: l === 'en' ? '0.9' : '0.8', pathSuffix: suffix, allowedLangs: langs });
      });
  });

  PROJECTS.forEach((p) => {
    const suffix = `/project/${p.slug}/`;
    const staticLangs = ['uk', 'en'];
    urls.push({ loc: `${origin}${suffix}`, priority: '0.85', pathSuffix: suffix, allowedLangs: staticLangs });
    urls.push({ loc: `${origin}/en${suffix}`, priority: '0.9', pathSuffix: suffix, allowedLangs: staticLangs });
  });

  urls.push({ loc: `${origin}/guides/`, priority: '0.9', pathSuffix: '/guides/', allowedLangs: langs });
  langs
    .filter((l) => l !== 'uk')
    .forEach((l) => {
      urls.push({ loc: `${origin}/${l}/guides/`, priority: l === 'en' ? '0.95' : '0.85', pathSuffix: '/guides/', allowedLangs: langs });
    });
  GUIDES.forEach((g) => {
    const suffix = `/guides/${g.slug}/`;
    urls.push({ loc: `${origin}${suffix}`, priority: '0.85', pathSuffix: suffix, allowedLangs: langs });
    langs
      .filter((l) => l !== 'uk')
      .forEach((l) => {
        urls.push({ loc: `${origin}/${l}${suffix}`, priority: l === 'en' ? '0.95' : '0.8', pathSuffix: suffix, allowedLangs: langs });
      });
  });

  urls.push({ loc: `${origin}/compare/`, priority: '0.85', pathSuffix: '/compare/' });
  COMPARE_PAIRS.forEach((cp) => {
    urls.push({ loc: `${origin}/compare/${cp.pair}/`, priority: '0.85', pathSuffix: `/compare/${cp.pair}/` });
  });

  urls.push({ loc: `${origin}/tierlist/`, priority: '0.85', pathSuffix: '/tierlist/' });
  urls.push({ loc: `${origin}/library/`, priority: '0.9', pathSuffix: '/library/' });
  urls.push({ loc: `${origin}/skins/`, priority: '0.9', pathSuffix: '/skins/' });
  urls.push({ loc: `${origin}/skin-editor/`, priority: '0.85', pathSuffix: '/skin-editor/' });
  urls.push({ loc: `${origin}/supporters/`, priority: '0.75', pathSuffix: '/supporters/' });
  urls.push({ loc: `${origin}/team/`, priority: '0.75', pathSuffix: '/team/' });
  urls.push({ loc: `${origin}/tools/`, priority: '0.85', pathSuffix: '/tools/' });
  urls.push({ loc: `${origin}/api/`, priority: '0.8', pathSuffix: '/api/' });
  urls.push({ loc: `${origin}/privacy/`, priority: '0.5', pathSuffix: '/privacy/' });
  urls.push({ loc: `${origin}/about/`, priority: '0.6', pathSuffix: '/about/' });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>${u.allowedLangs ? `\n    ${makeAlternates(u.pathSuffix, u.allowedLangs)}` : ''}
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
