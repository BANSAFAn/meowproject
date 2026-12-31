import { GUIDES, type GuideArticle, type GuideSection } from '../guides';

export interface GuideUiStrings {
  pageTitle: string;
  pageDesc: string;
  brandTitle: string;
  navCatalog: string;
  navTools: string;
  navCompare: string;
  navApi: string;
  navAllGuides: string;
  heroKicker: string;
  heroTitle: string;
  heroSub: string;
  minRead: string;
  readGuide: string;
  moreGuides: string;
}

export interface LocalizedGuidePayload {
  category: string;
  title: string;
  summary: string;
  disclaimer?: string;
  sections: GuideSection[];
  relatedLinks: string[];
}

export interface GuideLocaleBundle {
  ui: GuideUiStrings;
  guides: Record<string, LocalizedGuidePayload>;
}

const UK_UI: GuideUiStrings = {
  pageTitle: 'Новини, розслідування та статті про Minecraft — Безпека, FPS, Сервери | MeowLab',
  pageDesc: 'Новини, технічні розслідування безпеки лаунчерів (TLauncher), оптимізація FPS (Sodium, Iris), JVM-прапори для серверів, аналіз краш-логів та кібербезпека модів від MeowLab.',
  brandTitle: 'MeowLab News & Articles',
  navCatalog: '← Каталог',
  navTools: 'Інструменти',
  navCompare: 'Порівняння',
  navApi: 'Open API',
  navAllGuides: '← Усі статті',
  heroKicker: 'MEOWLAB NEWS & INVESTIGATIONS // KNOWLEDGE BASE',
  heroTitle: 'Новини, розслідування та статті MeowLab',
  heroSub: 'Технічні аудити безпеки лаунчерів, розбори вихідного коду, гайди з FPS, налаштування серверів Paper/Purpur та новини екосистеми Minecraft.',
  minRead: 'хв читання',
  readGuide: 'Читати статтю →',
  moreGuides: 'Читайте також',
};

const rawBundles = import.meta.glob<GuideLocaleBundle>('./*.json', {
  eager: true,
  import: 'default',
});

const bundlesByLang: Record<string, GuideLocaleBundle> = {};
for (const [filePath, bundle] of Object.entries(rawBundles)) {
  const code = filePath.replace(/^\.\//, '').replace(/\.json$/, '').toLowerCase();
  if (bundle && bundle.ui && bundle.guides) {
    bundlesByLang[code] = bundle;
  }
}

export const GUIDE_LANGS = [
  { code: 'uk', label: 'UA — Українська', hreflang: 'uk' },
  { code: 'en', label: 'EN — English', hreflang: 'en' },
  { code: 'de', label: 'DE — Deutsch', hreflang: 'de' },
  { code: 'pl', label: 'PL — Polski', hreflang: 'pl' },
  { code: 'be', label: 'BE — Беларуская', hreflang: 'be' },
  { code: 'kk', label: 'KK — Қазақша', hreflang: 'kk' },
  { code: 'cs', label: 'CS — Čeština', hreflang: 'cs' },
  { code: 'ro', label: 'RO — Română', hreflang: 'ro' },
  { code: 'mo', label: 'MO — Moldovenească', hreflang: 'ro-MD' },
  { code: 'hu', label: 'HU — Magyar', hreflang: 'hu' },
  { code: 'fr', label: 'FR — Français', hreflang: 'fr' },
  { code: 'es', label: 'ES — Español', hreflang: 'es' },
  { code: 'tr', label: 'TR — Türkçe', hreflang: 'tr' },
  { code: 'zh', label: 'ZH — 简体中文', hreflang: 'zh-Hans' },
  { code: 'ja', label: 'JA — 日本語', hreflang: 'ja' },
  { code: 'en-ca', label: 'CA — English (Canada)', hreflang: 'en-CA' },
  { code: 'en-sg', label: 'SG — English (Singapore)', hreflang: 'en-SG' },
  { code: 'pt-br', label: 'BR — Português (Brasil)', hreflang: 'pt-BR' },
] as const;

export const NON_UK_GUIDE_LANGS = GUIDE_LANGS.filter((l) => l.code !== 'uk').map((l) => l.code);

export function getGuideUi(lang: string): GuideUiStrings {
  if (lang === 'uk') return UK_UI;
  return bundlesByLang[lang]?.ui || bundlesByLang.en?.ui || UK_UI;
}

export function getLocalizedGuides(lang: string): GuideArticle[] {
  if (lang === 'uk') return GUIDES;
  const bundle = bundlesByLang[lang] || bundlesByLang.en;
  if (!bundle) return GUIDES;
  return GUIDES.map((base) => {
    const loc = bundle.guides[base.slug];
    if (!loc) return base;
    const mergedSections =
      Array.isArray(loc.sections) && loc.sections.length > 0
        ? loc.sections.map((sec, idx) => {
            const baseSec = base.sections[idx];
            const images =
              Array.isArray(sec.images) && sec.images.length > 0
                ? sec.images
                : baseSec?.images;
            const table = sec.table || baseSec?.table;
            return {
              ...sec,
              ...(images ? { images } : {}),
              ...(table ? { table } : {}),
            };
          })
        : base.sections;
    return {
      ...base,
      category: loc.category || base.category,
      title: loc.title || base.title,
      summary: loc.summary || base.summary,
      disclaimer: loc.disclaimer || base.disclaimer,
      sections: mergedSections,
      relatedLinks: base.relatedLinks.map((rl, idx) => ({
        label: (Array.isArray(loc.relatedLinks) && loc.relatedLinks[idx]) || rl.label,
        href: rl.href.startsWith('/category/') ? (lang === 'uk' ? rl.href : `/${lang}${rl.href}`) : rl.href,
      })),
    };
  });
}

export function guideIndexHref(lang: string): string {
  return lang === 'uk' ? '/guides/' : `/${lang}/guides/`;
}

export function guideArticleHref(lang: string, slug: string): string {
  return lang === 'uk' ? `/guides/${slug}/` : `/${lang}/guides/${slug}/`;
}

export function catalogHomeHref(lang: string): string {
  return lang === 'uk' ? '/' : `/${lang}/`;
}
