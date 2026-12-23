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
  sections: GuideSection[];
  relatedLinks: string[];
}

export interface GuideLocaleBundle {
  ui: GuideUiStrings;
  guides: Record<string, LocalizedGuidePayload>;
}

const UK_UI: GuideUiStrings = {
  pageTitle: 'Гайди та статті про Minecraft — Безпека, FPS, Сервери, Краш-логи | MeowLab',
  pageDesc: 'Авторські гайди MeowLab для гравців і адміністраторів Minecraft: вибір безпечного лаунчера, оптимізація FPS (Sodium, Iris), JVM-прапори для серверів, аналіз краш-логів та кібербезпека модів.',
  brandTitle: 'MeowLab Guides',
  navCatalog: '← Каталог',
  navTools: 'Інструменти',
  navCompare: 'Порівняння',
  navApi: 'Open API',
  navAllGuides: '← Усі гайди',
  heroKicker: 'EDITORIAL GUIDES // MINECRAFT KNOWLEDGE BASE',
  heroTitle: 'Авторські гайди та розбори MeowLab',
  heroSub: 'Практичні посібники з безпеки лаунчерів і модів, підвищення FPS, налаштування серверів Paper/Purpur, діагностики краш-логів і вибору мультиплеєрних серверів.',
  minRead: 'хв читання',
  readGuide: 'Читати гайд →',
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
    return {
      ...base,
      category: loc.category || base.category,
      title: loc.title || base.title,
      summary: loc.summary || base.summary,
      sections: Array.isArray(loc.sections) && loc.sections.length > 0 ? loc.sections : base.sections,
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
