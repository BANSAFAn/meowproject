import uk from '../../meowlab-lang-web/ui/uk.json';
import en from '../../meowlab-lang-web/ui/en.json';
import de from '../../meowlab-lang-web/ui/de.json';
import pl from '../../meowlab-lang-web/ui/pl.json';
import be from '../../meowlab-lang-web/ui/be.json';
import kk from '../../meowlab-lang-web/ui/kk.json';
import cs from '../../meowlab-lang-web/ui/cs.json';
import ro from '../../meowlab-lang-web/ui/ro.json';
import mo from '../../meowlab-lang-web/ui/mo.json';
import hu from '../../meowlab-lang-web/ui/hu.json';
import fr from '../../meowlab-lang-web/ui/fr.json';
import es from '../../meowlab-lang-web/ui/es.json';
import tr from '../../meowlab-lang-web/ui/tr.json';
import zh from '../../meowlab-lang-web/ui/zh.json';
import ja from '../../meowlab-lang-web/ui/ja.json';
import enCa from '../../meowlab-lang-web/ui/en-ca.json';
import enSg from '../../meowlab-lang-web/ui/en-sg.json';
import ptBr from '../../meowlab-lang-web/ui/pt-br.json';

export const LANGUAGES = {
  uk: { code: 'uk', label: 'Українська', short: 'UA', ogLocale: 'uk_UA' },
  en: { code: 'en', label: 'English', short: 'EN', ogLocale: 'en_US' },
  de: { code: 'de', label: 'Deutsch', short: 'DE', ogLocale: 'de_DE' },
  pl: { code: 'pl', label: 'Polski', short: 'PL', ogLocale: 'pl_PL' },
  be: { code: 'be', label: 'Беларуская', short: 'BY', ogLocale: 'be_BY' },
  kk: { code: 'kk', label: 'Қазақша', short: 'KZ', ogLocale: 'kk_KZ' },
  cs: { code: 'cs', label: 'Čeština', short: 'CS', ogLocale: 'cs_CZ' },
  ro: { code: 'ro', label: 'Română', short: 'RO', ogLocale: 'ro_RO' },
  mo: { code: 'mo', label: 'Moldovenească', short: 'MD', ogLocale: 'ro_MD' },
  hu: { code: 'hu', label: 'Magyar', short: 'HU', ogLocale: 'hu_HU' },
  fr: { code: 'fr', label: 'Français', short: 'FR', ogLocale: 'fr_FR' },
  es: { code: 'es', label: 'Español', short: 'ES', ogLocale: 'es_ES' },
  tr: { code: 'tr', label: 'Türkçe', short: 'TR', ogLocale: 'tr_TR' },
  zh: { code: 'zh', label: '简体中文', short: 'ZH', ogLocale: 'zh_CN' },
  ja: { code: 'ja', label: '日本語', short: 'JA', ogLocale: 'ja_JP' },
  'en-ca': { code: 'en-ca', label: 'English (Canada)', short: 'CA', ogLocale: 'en_CA' },
  'en-sg': { code: 'en-sg', label: 'English (Singapore)', short: 'SG', ogLocale: 'en_SG' },
  'pt-br': { code: 'pt-br', label: 'Português (Brasil)', short: 'BR', ogLocale: 'pt_BR' },
} as const;

export type LangCode = keyof typeof LANGUAGES;

export const LANG_CODES = Object.keys(LANGUAGES) as LangCode[];

export const DEFAULT_LANG: LangCode = 'uk';

export type UITranslations = typeof uk;

const RAW: Record<LangCode, Partial<UITranslations>> = {
  uk,
  en,
  de,
  pl,
  be,
  kk,
  cs,
  ro,
  mo,
  hu,
  fr,
  es,
  tr,
  zh,
  ja,
  'en-ca': enCa,
  'en-sg': enSg,
  'pt-br': ptBr,
};

export const UI_TRANSLATIONS = Object.fromEntries(
  LANG_CODES.map((code) => [code, { ...uk, ...RAW[code] } as UITranslations]),
) as Record<LangCode, UITranslations>;
