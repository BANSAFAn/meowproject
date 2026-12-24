export const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
export const GITHUB_REPOSITORY = process.env.GITHUB_REPOSITORY;
export const GITHUB_EVENT_NAME = process.env.GITHUB_EVENT_NAME || 'push';
export const GITHUB_EVENT_PATH = process.env.GITHUB_EVENT_PATH;
export const STEP_SUMMARY_PATH = process.env.GITHUB_STEP_SUMMARY;
export const MODERATOR_LOGIN = 'BANSAFAn';
export const GITLAB_PROJECT = process.env.GITLAB_PROJECT || 'banernotfake/meowproject';
export const CODEBERG_REPO = process.env.CODEBERG_REPO || 'Baneronetwo/meowlab';

export const RATING_REGEX = /(?:\[rating\]\(\s*(100|[1-9]?\d)\s*\)|\[rating:\s*(100|[1-9]?\d)(?:\s*\/\s*100)?\s*\]|rating:\s*(100|[1-9]?\d))/i;

export const SUPPORTED_LANGS = ['uk', 'en', 'de', 'pl', 'be', 'kk'];
export const LANG_METADATA = {
  uk: { flag: '🇺🇦', name: 'Українська' },
  en: { flag: '🇬🇧', name: 'English' },
  pl: { flag: '🇵🇱', name: 'Polski' },
  de: { flag: '🇩🇪', name: 'Deutsch' },
  be: { flag: '🇧🇾', name: 'Беларуская' },
  kk: { flag: '🇰🇿', name: 'Қазақша' }
};

export const LABEL_DEFINITIONS = {
  'launcher': { name: '🚀 launcher', color: 'd93f0b', description: 'Minecraft Game Launchers' },
  'modpack': { name: '📦 modpack', color: 'b60205', description: 'Modpacks and bundle distributions' },
  'mod': { name: '🧩 mod', color: '8250df', description: 'Mods and optimizations' },
  'shader': { name: '✨ shader', color: 'a371f7', description: 'Minecraft Shaders' },
  'resourcepack': { name: '🎨 resourcepack', color: 'f778ba', description: 'Minecraft Resource Packs' },
  'client': { name: '⚡ client', color: 'bf8700', description: 'Custom game clients' },
  'server': { name: '🌐 server', color: '0969da', description: 'Minecraft Multiplayer Servers' },
  'website': { name: '🔗 website', color: '1f883d', description: 'Web tools and directories' },
  'youtuber': { name: '📺 youtuber', color: 'e11d48', description: 'Minecraft YouTube creators' },
  'project': { name: '⭐ project', color: 'e3b341', description: 'General Minecraft community projects' },
  'discussion': { name: '💬 discussion', color: '7057ff', description: 'Official community review thread' },
  'verified-submission': { name: '🛡️ verified-submission', color: '238636', description: 'Verified submission by MeowProject bot' },
  'automated-pr': { name: '🤖 automated-pr', color: '6e7781', description: 'Automated workflow processing' },
  'edit-request': { name: '✏️ edit-request', color: 'f59e0b', description: 'Project edit or update proposal' },
  'danger-report': { name: '🚨 danger-report', color: 'd93f0b', description: 'Security or danger warning report' },
  'i18n': { name: '🌍 i18n', color: '0075ca', description: 'Localization and translations' },
};

