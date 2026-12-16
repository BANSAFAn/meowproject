const enc = new TextEncoder();

const USER_COOLDOWN_MS = 5000;
const USER_WINDOW_MS = 60000;
const USER_MAX_PER_MIN = 6;
const MAX_QUERY_LEN = 64;

const userLastCmd = new Map();
const userHistory = new Map();

const BOT_I18N = {
  uk: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Зачекай **${s} сек** перед наступною командою (анти-спам).`,
    rateLimit: (n) => `Ліміт: максимум **${n} команд на хвилину**. Спробуй трохи пізніше.`,
    enterServer: 'Вкажи назву або IP сервера',
    apiDown: 'MeowLab API тимчасово недоступний',
    srvCatalog: 'MeowLab · Каталог серверів',
    srvNotFound: (q) => `Сервер «${q}» не знайдено`,
    srvNotFoundDesc: (n) => `У базі MeowLab зараз **${n}** перевірених серверів. Перевір будь-який IP через інструменти сайту або переглянь каталог.`,
    btnCatalog: 'Каталог серверів',
    btnTools: 'Перевірити IP у /tools/',
    srvAuthor: 'MeowLab · Статус сервера',
    online: 'Онлайн',
    offline: 'Офлайн',
    checking: 'Перевіряється...',
    modeOffline: 'Без ліцензії (Піратка)',
    modeLicense: 'Ліцензія (Microsoft)',
    modeOfflineShort: 'Піратка',
    modeLicenseShort: 'Ліцензія',
    fIp: 'IP-адреса',
    fOnline: 'Живий онлайн',
    fMode: 'Режим входу',
    fVersions: 'Версії',
    fTags: 'Теги',
    footerPrivateApi: 'Видиме лише тобі · MeowLab Open API',
    btnOpenMeowlab: 'Відкрити на MeowLab',
    btnWebsite: 'Офіційний сайт',
    enterProject: 'Вкажи назву проєкту',
    safetyDown: 'MeowLab Safety API недоступний',
    safetyAuthor: 'MeowLab Safety Registry',
    projNotFound: (q) => `Проєкт «${q}» не знайдено`,
    projNotFoundDesc: (n) => `У реєстрі безпеки MeowLab зараз **${n}** проєктів. Якщо проєкту ще немає — його можна додати або подати скаргу на сайті.`,
    btnOpenSite: 'Відкрити MeowLab',
    badgeDanger: 'НЕБЕЗПЕЧНИЙ (DANGEROUS)',
    badgeVerified: 'ВЕРИФІКОВАНИЙ (VERIFIED)',
    badgeUnverified: 'НЕВЕРИФІКОВАНИЙ (UNVERIFIED)',
    summaryPrefix: 'Підсумок',
    verifiedReason: 'Відкритий вихідний код перевірено спільнотою. Не виявлено шкідливих модулів чи прихованого збору токенів.',
    unverifiedReason: 'Проєкт ще не проходив ручний аудит безпеки MeowLab або має закритий код. Завантажуй лише з офіційного сайту.',
    fVerdict: 'Вердикт',
    fCategory: 'Категорія',
    fCode: 'Код / Ліцензія',
    openSource: 'Open Source',
    closedSource: 'Закритий код',
    fDangerReason: 'Причина попередження та ризики',
    fCheckDetails: 'Деталі перевірки',
    fEvidence: 'Докази та джерела',
    evidenceItem: (i) => `Доказ / розбір #${i}`,
    fAlternatives: 'Безпечні Open-Source альтернативи',
    safeTitle: (name) => `Перевірка безпеки: ${name}`,
    btnDetails: 'Деталі на MeowLab',
    btnComparePrism: 'Порівняти з Prism',
    footerPrivateSafety: 'Видиме лише тобі · MeowLab Safety API',
    topAuthor: 'MeowLab · Живий рейтинг',
    topTitle: (m) => `Топ-10 серверів за живим онлайном (${m})`,
    modeAll: 'усі режими',
    modeLicTitle: 'ліцензійні',
    modeOffTitle: 'без ліцензії',
    onlineWord: 'онлайн',
    offlineWord: 'офлайн',
    totalInCatalog: (n) => `Усього в каталозі: **${n}** серверів.`,
    footerTop: 'Сортування за реальним онлайном · Видиме лише тобі',
    btnAllServers: 'Усі 128+ серверів',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Відкритий каталог Minecraft',
    aboutDesc: 'Некомерційний open-source каталог лаунчерів, модів, шейдерів, ресурспаків, клієнтів і 128+ живих серверів.',
    fCommands: 'Команди бота',
    footerAbout: 'Видиме лише тобі · meowlab.fun',
    btnMainCatalog: 'Каталог',
    btnToolsShort: 'Інструменти /tools/',
    btnOpenApi: 'Open API',
  },
  en: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Please wait **${s}s** before running the next command (anti-spam).`,
    rateLimit: (n) => `Rate limit: max **${n} commands per minute**. Try again shortly.`,
    enterServer: 'Specify a server name or IP',
    apiDown: 'MeowLab API is temporarily unavailable',
    srvCatalog: 'MeowLab · Server Catalog',
    srvNotFound: (q) => `Server "${q}" not found`,
    srvNotFoundDesc: (n) => `MeowLab currently tracks **${n}** verified servers. Check any IP in our tools or browse the full catalog.`,
    btnCatalog: 'Server Catalog',
    btnTools: 'Check IP in /tools/',
    srvAuthor: 'MeowLab · Server Status',
    online: 'Online',
    offline: 'Offline',
    checking: 'Checking...',
    modeOffline: 'Offline / Cracked',
    modeLicense: 'Licensed (Microsoft)',
    modeOfflineShort: 'Cracked',
    modeLicenseShort: 'Licensed',
    fIp: 'IP Address',
    fOnline: 'Live Online',
    fMode: 'Access Mode',
    fVersions: 'Versions',
    fTags: 'Tags',
    footerPrivateApi: 'Only visible to you · MeowLab Open API',
    btnOpenMeowlab: 'Open on MeowLab',
    btnWebsite: 'Official Website',
    enterProject: 'Specify a project name',
    safetyDown: 'MeowLab Safety API is unavailable',
    safetyAuthor: 'MeowLab Safety Registry',
    projNotFound: (q) => `Project "${q}" not found`,
    projNotFoundDesc: (n) => `MeowLab Safety Registry tracks **${n}** projects. You can submit a project or report an issue on our website.`,
    btnOpenSite: 'Open MeowLab',
    badgeDanger: 'DANGEROUS',
    badgeVerified: 'VERIFIED',
    badgeUnverified: 'UNVERIFIED',
    summaryPrefix: 'Summary',
    verifiedReason: 'Open-source code reviewed by the community. No malicious modules or hidden token stealers detected.',
    unverifiedReason: 'Not manually audited by MeowLab yet or closed-source. Download only from the official website.',
    fVerdict: 'Verdict',
    fCategory: 'Category',
    fCode: 'Code / License',
    openSource: 'Open Source',
    closedSource: 'Closed Source',
    fDangerReason: 'Warning Reason & Risks',
    fCheckDetails: 'Audit Details',
    fEvidence: 'Evidence & Sources',
    evidenceItem: (i) => `Evidence / Report #${i}`,
    fAlternatives: 'Safe Open-Source Alternatives',
    safeTitle: (name) => `Safety Check: ${name}`,
    btnDetails: 'Details on MeowLab',
    btnComparePrism: 'Compare with Prism',
    footerPrivateSafety: 'Only visible to you · MeowLab Safety API',
    topAuthor: 'MeowLab · Live Ranking',
    topTitle: (m) => `Top 10 Servers by Live Players (${m})`,
    modeAll: 'all modes',
    modeLicTitle: 'licensed',
    modeOffTitle: 'cracked / offline',
    onlineWord: 'online',
    offlineWord: 'offline',
    totalInCatalog: (n) => `Total in catalog: **${n}** servers.`,
    footerTop: 'Sorted by real-time players · Only visible to you',
    btnAllServers: 'All 128+ Servers',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Open Minecraft Catalog',
    aboutDesc: 'Non-commercial open-source catalog of launchers, mods, shaders, resource packs, clients, and 128+ live servers.',
    fCommands: 'Bot Commands',
    footerAbout: 'Only visible to you · meowlab.fun',
    btnMainCatalog: 'Catalog',
    btnToolsShort: 'Tools /tools/',
    btnOpenApi: 'Open API',
  },
  de: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Bitte warte **${s} Sek.** vor dem nächsten Befehl (Anti-Spam).`,
    rateLimit: (n) => `Limit: max. **${n} Befehle pro Minute**. Versuche es gleich erneut.`,
    enterServer: 'Gib einen Servernamen oder eine IP an',
    apiDown: 'MeowLab API ist vorübergehend nicht erreichbar',
    srvCatalog: 'MeowLab · Server-Katalog',
    srvNotFound: (q) => `Server „${q}“ nicht gefunden`,
    srvNotFoundDesc: (n) => `MeowLab listet derzeit **${n}** geprüfte Server. Prüfe jede IP in unseren Tools oder durchsuche den Katalog.`,
    btnCatalog: 'Server-Katalog',
    btnTools: 'IP prüfen in /tools/',
    srvAuthor: 'MeowLab · Server-Status',
    online: 'Online',
    offline: 'Offline',
    checking: 'Wird geprüft...',
    modeOffline: 'Ohne Lizenz (Cracked)',
    modeLicense: 'Lizenz (Microsoft)',
    modeOfflineShort: 'Cracked',
    modeLicenseShort: 'Lizenz',
    fIp: 'IP-Adresse',
    fOnline: 'Live-Spieler',
    fMode: 'Zugang',
    fVersions: 'Versionen',
    fTags: 'Tags',
    footerPrivateApi: 'Nur für dich sichtbar · MeowLab Open API',
    btnOpenMeowlab: 'Auf MeowLab öffnen',
    btnWebsite: 'Offizielle Website',
    enterProject: 'Gib einen Projektnamen an',
    safetyDown: 'MeowLab Safety API nicht erreichbar',
    safetyAuthor: 'MeowLab Sicherheitsregister',
    projNotFound: (q) => `Projekt „${q}“ nicht gefunden`,
    projNotFoundDesc: (n) => `Das MeowLab-Sicherheitsregister umfasst **${n}** Projekte. Du kannst Projekte oder Warnungen auf der Website melden.`,
    btnOpenSite: 'MeowLab öffnen',
    badgeDanger: 'GEFÄHRLICH (DANGEROUS)',
    badgeVerified: 'VERIFIZIERT (VERIFIED)',
    badgeUnverified: 'UNVERIFIZIERT (UNVERIFIED)',
    summaryPrefix: 'Zusammenfassung',
    verifiedReason: 'Open-Source-Code von der Community geprüft. Keine schädlichen Module erkannt.',
    unverifiedReason: 'Noch nicht manuell von MeowLab geprüft oder Closed Source. Nur von der offiziellen Seite laden.',
    fVerdict: 'Urteil',
    fCategory: 'Kategorie',
    fCode: 'Code / Lizenz',
    openSource: 'Open Source',
    closedSource: 'Closed Source',
    fDangerReason: 'Warnung & Risiken',
    fCheckDetails: 'Prüfdetails',
    fEvidence: 'Beweise & Quellen',
    evidenceItem: (i) => `Nachweis / Bericht #${i}`,
    fAlternatives: 'Sichere Open-Source-Alternativen',
    safeTitle: (name) => `Sicherheitsprüfung: ${name}`,
    btnDetails: 'Details auf MeowLab',
    btnComparePrism: 'Mit Prism vergleichen',
    footerPrivateSafety: 'Nur für dich sichtbar · MeowLab Safety API',
    topAuthor: 'MeowLab · Live-Ranking',
    topTitle: (m) => `Top 10 Server nach Live-Spielern (${m})`,
    modeAll: 'alle Modi',
    modeLicTitle: 'lizenziert',
    modeOffTitle: 'cracked',
    onlineWord: 'online',
    offlineWord: 'offline',
    totalInCatalog: (n) => `Gesamt im Katalog: **${n}** Server.`,
    footerTop: 'Nach Live-Spielern sortiert · Nur für dich sichtbar',
    btnAllServers: 'Alle 128+ Server',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Offener Minecraft-Katalog',
    aboutDesc: 'Nicht-kommerzieller Open-Source-Katalog für Launcher, Mods, Shader, Resource Packs, Clients und 128+ Live-Server.',
    fCommands: 'Bot-Befehle',
    footerAbout: 'Nur für dich sichtbar · meowlab.fun',
    btnMainCatalog: 'Katalog',
    btnToolsShort: 'Tools /tools/',
    btnOpenApi: 'Open API',
  },
  pl: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Poczekaj **${s} sek.** przed kolejną komendą (anty-spam).`,
    rateLimit: (n) => `Limit: maks. **${n} komend na minutę**. Spróbuj ponownie za chwilę.`,
    enterServer: 'Podaj nazwę lub IP serwera',
    apiDown: 'MeowLab API jest chwilowo niedostępne',
    srvCatalog: 'MeowLab · Katalog serwerów',
    srvNotFound: (q) => `Nie znaleziono serwera „${q}”`,
    srvNotFoundDesc: (n) => `MeowLab zawiera **${n}** sprawdzonych serwerów. Sprawdź dowolne IP w narzędziach lub przeglądaj katalog.`,
    btnCatalog: 'Katalog serwerów',
    btnTools: 'Sprawdź IP w /tools/',
    srvAuthor: 'MeowLab · Status serwera',
    online: 'Online',
    offline: 'Offline',
    checking: 'Sprawdzanie...',
    modeOffline: 'Non-Premium (Cracked)',
    modeLicense: 'Premium (Microsoft)',
    modeOfflineShort: 'Non-Premium',
    modeLicenseShort: 'Premium',
    fIp: 'Adres IP',
    fOnline: 'Gracze online',
    fMode: 'Tryb dostępu',
    fVersions: 'Wersje',
    fTags: 'Tagi',
    footerPrivateApi: 'Widoczne tylko dla Ciebie · MeowLab Open API',
    btnOpenMeowlab: 'Otwórz na MeowLab',
    btnWebsite: 'Oficjalna strona',
    enterProject: 'Podaj nazwę projektu',
    safetyDown: 'MeowLab Safety API jest niedostępne',
    safetyAuthor: 'MeowLab Rejestr Bezpieczeństwa',
    projNotFound: (q) => `Nie znaleziono projektu „${q}”`,
    projNotFoundDesc: (n) => `Rejestr bezpieczeństwa MeowLab zawiera **${n}** projektów. Możesz dodać projekt lub zgłosić zagrożenie na stronie.`,
    btnOpenSite: 'Otwórz MeowLab',
    badgeDanger: 'NIEBEZPIECZNY (DANGEROUS)',
    badgeVerified: 'ZWERYFIKOWANY (VERIFIED)',
    badgeUnverified: 'NIEZWERYFIKOWANY (UNVERIFIED)',
    summaryPrefix: 'Podsumowanie',
    verifiedReason: 'Kod open-source zweryfikowany przez społeczność. Brak wykrytych zagrożeń.',
    unverifiedReason: 'Projekt nie przeszedł jeszcze audytu MeowLab lub ma zamknięty kod. Pobieraj tylko z oficjalnej strony.',
    fVerdict: 'Werdykt',
    fCategory: 'Kategoria',
    fCode: 'Kod / Licencja',
    openSource: 'Open Source',
    closedSource: 'Zamknięty kod',
    fDangerReason: 'Powód ostrzeżenia i ryzyka',
    fCheckDetails: 'Szczegóły weryfikacji',
    fEvidence: 'Dowody i źródła',
    evidenceItem: (i) => `Dowód / analiza #${i}`,
    fAlternatives: 'Bezpieczne alternatywy Open Source',
    safeTitle: (name) => `Sprawdzenie bezpieczeństwa: ${name}`,
    btnDetails: 'Szczegóły na MeowLab',
    btnComparePrism: 'Porównaj z Prism',
    footerPrivateSafety: 'Widoczne tylko dla Ciebie · MeowLab Safety API',
    topAuthor: 'MeowLab · Ranking na żywo',
    topTitle: (m) => `Top 10 serwerów według graczy online (${m})`,
    modeAll: 'wszystkie tryby',
    modeLicTitle: 'premium',
    modeOffTitle: 'non-premium',
    onlineWord: 'online',
    offlineWord: 'offline',
    totalInCatalog: (n) => `Łącznie w katalogu: **${n}** serwerów.`,
    footerTop: 'Sortowanie według graczy online · Widoczne tylko dla Ciebie',
    btnAllServers: 'Wszystkie 128+ serwerów',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Otwarty katalog Minecraft',
    aboutDesc: 'Niekomercyjny katalog open-source launcherów, modów, shaderów, paczek zasobów, klientów i 128+ serwerów.',
    fCommands: 'Komendy bota',
    footerAbout: 'Widoczne tylko dla Ciebie · meowlab.fun',
    btnMainCatalog: 'Katalog',
    btnToolsShort: 'Narzędzia /tools/',
    btnOpenApi: 'Open API',
  },
  be: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Пачакай **${s} сек** перад наступнай камандай (анты-спам).`,
    rateLimit: (n) => `Ліміт: максімум **${n} каманд у хвіліну**. Паспрабуй пазней.`,
    enterServer: 'Пазнач назву або IP сервера',
    apiDown: 'MeowLab API часова недаступны',
    srvCatalog: 'MeowLab · Каталог сервераў',
    srvNotFound: (q) => `Сервер «${q}» не знойдзены`,
    srvNotFoundDesc: (n) => `У базе MeowLab зараз **${n}** правераных сервераў. Правер любы IP у інструментах або праглядзі каталог.`,
    btnCatalog: 'Каталог сервераў',
    btnTools: 'Праверыць IP у /tools/',
    srvAuthor: 'MeowLab · Статус сервера',
    online: 'Анлайн',
    offline: 'Афлайн',
    checking: 'Правяраецца...',
    modeOffline: 'Без ліцэнзіі (Піратка)',
    modeLicense: 'Ліцэнзія (Microsoft)',
    modeOfflineShort: 'Піратка',
    modeLicenseShort: 'Ліцэнзія',
    fIp: 'IP-адрас',
    fOnline: 'Жывы анлайн',
    fMode: 'Рэжым уваходу',
    fVersions: 'Версіі',
    fTags: 'Тэгі',
    footerPrivateApi: 'Бачна толькі табе · MeowLab Open API',
    btnOpenMeowlab: 'Адкрыць на MeowLab',
    btnWebsite: 'Афіцыйны сайт',
    enterProject: 'Пазнач назву праекта',
    safetyDown: 'MeowLab Safety API недаступны',
    safetyAuthor: 'MeowLab Safety Registry',
    projNotFound: (q) => `Праект «${q}» не знойдзены`,
    projNotFoundDesc: (n) => `У рэестры бяспекі MeowLab зараз **${n}** праектаў.`,
    btnOpenSite: 'Адкрыць MeowLab',
    badgeDanger: 'НЕБЯСПЕЧНЫ (DANGEROUS)',
    badgeVerified: 'ВЕРЫФІКАВАНЫ (VERIFIED)',
    badgeUnverified: 'НЕВЕРЫФІКАВАНЫ (UNVERIFIED)',
    summaryPrefix: 'Вынік',
    verifiedReason: 'Адкрыты зыходны код правераны супольнасцю. Шкодных модуляў не выяўлена.',
    unverifiedReason: 'Праект яшчэ не праходзіў ручны аўдыт бяспекі MeowLab або мае закрыты код.',
    fVerdict: 'Вердыкт',
    fCategory: 'Катэгорыя',
    fCode: 'Код / Ліцэнзія',
    openSource: 'Open Source',
    closedSource: 'Закрыты код',
    fDangerReason: 'Прычына папярэджання і рызыкі',
    fCheckDetails: 'Дэталі праверкі',
    fEvidence: 'Доказы і крыніцы',
    evidenceItem: (i) => `Доказ / разбор #${i}`,
    fAlternatives: 'Бяспечныя Open-Source альтэрнатывы',
    safeTitle: (name) => `Праверка бяспекі: ${name}`,
    btnDetails: 'Дэталі на MeowLab',
    btnComparePrism: 'Параўнаць з Prism',
    footerPrivateSafety: 'Бачна толькі табе · MeowLab Safety API',
    topAuthor: 'MeowLab · Жывы рэйтынг',
    topTitle: (m) => `Топ-10 сервераў па жывым анлайне (${m})`,
    modeAll: 'усе рэжымы',
    modeLicTitle: 'ліцэнзійныя',
    modeOffTitle: 'без ліцэнзіі',
    onlineWord: 'анлайн',
    offlineWord: 'афлайн',
    totalInCatalog: (n) => `Усяго ў каталогу: **${n}** сервераў.`,
    footerTop: 'Сартаванне па рэальным анлайне · Бачна толькі табе',
    btnAllServers: 'Усе 128+ сервераў',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Адкрыты каталог Minecraft',
    aboutDesc: 'Некамерцыйны open-source каталог лаўнчараў, модаў, шэйдараў, рэсурспакаў, кліентаў і 128+ жывых сервераў.',
    fCommands: 'Каманды бота',
    footerAbout: 'Бачна толькі табе · meowlab.fun',
    btnMainCatalog: 'Каталог',
    btnToolsShort: 'Інструменты /tools/',
    btnOpenApi: 'Open API',
  },
  kk: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Келесі команда алдында **${s} сек** күтіңіз (анти-спам).`,
    rateLimit: (n) => `Шек: минутына ең көбі **${n} команда**. Сәл кейінірек көріңіз.`,
    enterServer: 'Сервер атауын немесе IP енгізіңіз',
    apiDown: 'MeowLab API уақытша қолжетімсіз',
    srvCatalog: 'MeowLab · Серверлер каталогы',
    srvNotFound: (q) => `«${q}» сервері табылмады`,
    srvNotFoundDesc: (n) => `MeowLab базасында **${n}** тексерілген сервер бар.`,
    btnCatalog: 'Серверлер каталогы',
    btnTools: 'IP тексеру /tools/',
    srvAuthor: 'MeowLab · Сервер күйі',
    online: 'Онлайн',
    offline: 'Офлайн',
    checking: 'Тексерілуде...',
    modeOffline: 'Лицензиясыз (Cracked)',
    modeLicense: 'Лицензия (Microsoft)',
    modeOfflineShort: 'Cracked',
    modeLicenseShort: 'Лицензия',
    fIp: 'IP мекенжайы',
    fOnline: 'Тікелей онлайн',
    fMode: 'Кіру режимі',
    fVersions: 'Нұсқалар',
    fTags: 'Тегтер',
    footerPrivateApi: 'Тек сізге көрінеді · MeowLab Open API',
    btnOpenMeowlab: 'MeowLab-та ашу',
    btnWebsite: 'Ресми сайт',
    enterProject: 'Жоба атауын енгізіңіз',
    safetyDown: 'MeowLab Safety API қолжетімсіз',
    safetyAuthor: 'MeowLab Safety Registry',
    projNotFound: (q) => `«${q}» жобасы табылмады`,
    projNotFoundDesc: (n) => `MeowLab қауіпсіздік тізілімінде **${n}** жоба бар.`,
    btnOpenSite: 'MeowLab ашу',
    badgeDanger: 'ҚАУІПТІ (DANGEROUS)',
    badgeVerified: 'ТЕКСЕРІЛГЕН (VERIFIED)',
    badgeUnverified: 'ТЕКСЕРІЛМЕГЕН (UNVERIFIED)',
    summaryPrefix: 'Қорытынды',
    verifiedReason: 'Ашық бастапқы код қауымдастықпен тексерілген. Зиянды модульдер табылған жоқ.',
    unverifiedReason: 'Жоба әлі MeowLab аудитінен өтпеген немесе жабық коды бар.',
    fVerdict: 'Шешім',
    fCategory: 'Санат',
    fCode: 'Код / Лицензия',
    openSource: 'Open Source',
    closedSource: 'Жабық код',
    fDangerReason: 'Ескерту себебі және тәуекелдер',
    fCheckDetails: 'Тексеру мәліметтері',
    fEvidence: 'Дәлелдер мен дереккөздер',
    evidenceItem: (i) => `Дәлел #${i}`,
    fAlternatives: 'Қауіпсіз Open-Source баламалар',
    safeTitle: (name) => `Қауіпсіздік тексеруі: ${name}`,
    btnDetails: 'MeowLab-та толығырақ',
    btnComparePrism: 'Prism-мен салыстыру',
    footerPrivateSafety: 'Тек сізге көрінеді · MeowLab Safety API',
    topAuthor: 'MeowLab · Тікелей рейтинг',
    topTitle: (m) => `Онлайн бойынша Топ-10 сервер (${m})`,
    modeAll: 'барлық режимдер',
    modeLicTitle: 'лицензиялы',
    modeOffTitle: 'лицензиясыз',
    onlineWord: 'онлайн',
    offlineWord: 'офлайн',
    totalInCatalog: (n) => `Каталогта барлығы: **${n}** сервер.`,
    footerTop: 'Нақты онлайн бойынша сұрыпталған · Тек сізге көрінеді',
    btnAllServers: 'Барлық 128+ сервер',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Ашық Minecraft каталогы',
    aboutDesc: 'Лаунчерлер, модтар, шейдерлер, ресурспактар, клиенттер және 128+ сервердің ашық каталогы.',
    fCommands: 'Бот командалары',
    footerAbout: 'Тек сізге көрінеді · meowlab.fun',
    btnMainCatalog: 'Каталог',
    btnToolsShort: 'Құралдар /tools/',
    btnOpenApi: 'Open API',
  },
  cs: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Počkej **${s} s** před dalším příkazem (anti-spam).`,
    rateLimit: (n) => `Limit: max. **${n} příkazů za minutu**. Zkus to za chvíli.`,
    enterServer: 'Zadej název nebo IP serveru',
    apiDown: 'MeowLab API je dočasně nedostupné',
    srvCatalog: 'MeowLab · Katalog serverů',
    srvNotFound: (q) => `Server „${q}“ nebyl nalezen`,
    srvNotFoundDesc: (n) => `MeowLab sleduje **${n}** ověřených serverů. Zkontroluj IP v nástrojích nebo projdi katalog.`,
    btnCatalog: 'Katalog serverů',
    btnTools: 'Ověřit IP v /tools/',
    srvAuthor: 'MeowLab · Stav serveru',
    online: 'Online',
    offline: 'Offline',
    checking: 'Kontroluji...',
    modeOffline: 'Warez / Offline',
    modeLicense: 'Originál (Microsoft)',
    modeOfflineShort: 'Warez',
    modeLicenseShort: 'Originál',
    fIp: 'IP adresa',
    fOnline: 'Živý online',
    fMode: 'Režim přístupu',
    fVersions: 'Verze',
    fTags: 'Tagy',
    footerPrivateApi: 'Viditelné jen pro tebe · MeowLab Open API',
    btnOpenMeowlab: 'Otevřít na MeowLab',
    btnWebsite: 'Oficiální web',
    enterProject: 'Zadej název projektu',
    safetyDown: 'MeowLab Safety API nedostupné',
    safetyAuthor: 'MeowLab Registr bezpečnosti',
    projNotFound: (q) => `Projekt „${q}“ nebyl nalezen`,
    projNotFoundDesc: (n) => `Registr bezpečnosti MeowLab obsahuje **${n}** projektů.`,
    btnOpenSite: 'Otevřít MeowLab',
    badgeDanger: 'NEBEZPEČNÝ (DANGEROUS)',
    badgeVerified: 'OVĚŘENÝ (VERIFIED)',
    badgeUnverified: 'NEOVĚŘENÝ (UNVERIFIED)',
    summaryPrefix: 'Shrnutí',
    verifiedReason: 'Open-source kód zkontrolovaný komunitou. Nebyly nalezeny škodlivé moduly.',
    unverifiedReason: 'Projekt ještě neprošel ručním auditem MeowLab nebo má uzavřený kód.',
    fVerdict: 'Verdikt',
    fCategory: 'Kategorie',
    fCode: 'Kód / Licence',
    openSource: 'Open Source',
    closedSource: 'Uzavřený kód',
    fDangerReason: 'Důvod varování a rizika',
    fCheckDetails: 'Detaily kontroly',
    fEvidence: 'Důkazy a zdroje',
    evidenceItem: (i) => `Důkaz / rozbor #${i}`,
    fAlternatives: 'Bezpečné Open-Source alternativy',
    safeTitle: (name) => `Kontrola bezpečnosti: ${name}`,
    btnDetails: 'Detaily na MeowLab',
    btnComparePrism: 'Porovnat s Prism',
    footerPrivateSafety: 'Viditelné jen pro tebe · MeowLab Safety API',
    topAuthor: 'MeowLab · Živý žebříček',
    topTitle: (m) => `Top 10 serverů podle online hráčů (${m})`,
    modeAll: 'všechny režimy',
    modeLicTitle: 'originální',
    modeOffTitle: 'warez',
    onlineWord: 'online',
    offlineWord: 'offline',
    totalInCatalog: (n) => `Celkem v katalogu: **${n}** serverů.`,
    footerTop: 'Řazeno podle živých hráčů · Viditelné jen pro tebe',
    btnAllServers: 'Všech 128+ serverů',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Otevřený katalog Minecraftu',
    aboutDesc: 'Nekomerční open-source katalog launcherů, modů, shaderů, resource packů, klientů a 128+ serverů.',
    fCommands: 'Příkazy bota',
    footerAbout: 'Viditelné jen pro tebe · meowlab.fun',
    btnMainCatalog: 'Katalog',
    btnToolsShort: 'Nástroje /tools/',
    btnOpenApi: 'Open API',
  },
  ro: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Așteaptă **${s} sec.** înainte de următoarea comandă (anti-spam).`,
    rateLimit: (n) => `Limită: max. **${n} comenzi pe minut**. Încearcă mai târziu.`,
    enterServer: 'Specifică numele sau IP-ul serverului',
    apiDown: 'MeowLab API este temporar indisponibil',
    srvCatalog: 'MeowLab · Catalog servere',
    srvNotFound: (q) => `Serverul „${q}” nu a fost găsit`,
    srvNotFoundDesc: (n) => `MeowLab include **${n}** servere verificate.`,
    btnCatalog: 'Catalog servere',
    btnTools: 'Verifică IP în /tools/',
    srvAuthor: 'MeowLab · Stare server',
    online: 'Online',
    offline: 'Offline',
    checking: 'Se verifică...',
    modeOffline: 'Fără licență (Cracked)',
    modeLicense: 'Licență (Microsoft)',
    modeOfflineShort: 'Cracked',
    modeLicenseShort: 'Licență',
    fIp: 'Adresă IP',
    fOnline: 'Jucători live',
    fMode: 'Mod acces',
    fVersions: 'Versiuni',
    fTags: 'Etichete',
    footerPrivateApi: 'Vizibil doar pentru tine · MeowLab Open API',
    btnOpenMeowlab: 'Deschide pe MeowLab',
    btnWebsite: 'Site oficial',
    enterProject: 'Specifică numele proiectului',
    safetyDown: 'MeowLab Safety API indisponibil',
    safetyAuthor: 'MeowLab Registru Siguranță',
    projNotFound: (q) => `Proiectul „${q}” nu a fost găsit`,
    projNotFoundDesc: (n) => `Registrul MeowLab conține **${n}** proiecte.`,
    btnOpenSite: 'Deschide MeowLab',
    badgeDanger: 'PERICULOS (DANGEROUS)',
    badgeVerified: 'VERIFICAT (VERIFIED)',
    badgeUnverified: 'NEVERIFICAT (UNVERIFIED)',
    summaryPrefix: 'Rezumat',
    verifiedReason: 'Cod open-source verificat de comunitate. Nu s-au detectat module malițioase.',
    unverifiedReason: 'Proiectul nu a fost auditat manual încă sau are cod închis.',
    fVerdict: 'Verdict',
    fCategory: 'Categorie',
    fCode: 'Cod / Licență',
    openSource: 'Open Source',
    closedSource: 'Cod închis',
    fDangerReason: 'Motiv avertisment și riscuri',
    fCheckDetails: 'Detalii verificare',
    fEvidence: 'Dovezi și surse',
    evidenceItem: (i) => `Dovadă / raport #${i}`,
    fAlternatives: 'Alternative Open-Source sigure',
    safeTitle: (name) => `Verificare siguranță: ${name}`,
    btnDetails: 'Detalii pe MeowLab',
    btnComparePrism: 'Compară cu Prism',
    footerPrivateSafety: 'Vizibil doar pentru tine · MeowLab Safety API',
    topAuthor: 'MeowLab · Clasament Live',
    topTitle: (m) => `Top 10 servere după jucători live (${m})`,
    modeAll: 'toate modurile',
    modeLicTitle: 'licență',
    modeOffTitle: 'cracked',
    onlineWord: 'online',
    offlineWord: 'offline',
    totalInCatalog: (n) => `Total în catalog: **${n}** servere.`,
    footerTop: 'Sortat după jucători live · Vizibil doar pentru tine',
    btnAllServers: 'Toate 128+ serverele',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Catalog deschis Minecraft',
    aboutDesc: 'Catalog open-source necomercial de launchere, moduri, shadere, resource pack-uri, clienți și 128+ servere.',
    fCommands: 'Comenzi bot',
    footerAbout: 'Vizibil doar pentru tine · meowlab.fun',
    btnMainCatalog: 'Catalog',
    btnToolsShort: 'Unelte /tools/',
    btnOpenApi: 'Open API',
  },
  mo: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Așteaptă **${s} sec.** înainte de următoarea comandă (anti-spam).`,
    rateLimit: (n) => `Limită: max. **${n} comenzi pe minut**. Încearcă mai târziu.`,
    enterServer: 'Indică numele sau IP-ul serverului',
    apiDown: 'MeowLab API este temporar indisponibil',
    srvCatalog: 'MeowLab · Catalog servere',
    srvNotFound: (q) => `Serverul „${q}” nu a fost găsit`,
    srvNotFoundDesc: (n) => `MeowLab include **${n}** servere verificate.`,
    btnCatalog: 'Catalog servere',
    btnTools: 'Verifică IP în /tools/',
    srvAuthor: 'MeowLab · Stare server',
    online: 'Online',
    offline: 'Offline',
    checking: 'Se verifică...',
    modeOffline: 'Fără licență (Cracked)',
    modeLicense: 'Licență (Microsoft)',
    modeOfflineShort: 'Cracked',
    modeLicenseShort: 'Licență',
    fIp: 'Adresă IP',
    fOnline: 'Jucători live',
    fMode: 'Mod acces',
    fVersions: 'Versiuni',
    fTags: 'Etichete',
    footerPrivateApi: 'Vizibil doar pentru tine · MeowLab Open API',
    btnOpenMeowlab: 'Deschide pe MeowLab',
    btnWebsite: 'Site oficial',
    enterProject: 'Indică numele proiectului',
    safetyDown: 'MeowLab Safety API indisponibil',
    safetyAuthor: 'MeowLab Registru Siguranță',
    projNotFound: (q) => `Proiectul „${q}” nu a fost găsit`,
    projNotFoundDesc: (n) => `Registrul MeowLab conține **${n}** proiecte.`,
    btnOpenSite: 'Deschide MeowLab',
    badgeDanger: 'PERICULOS (DANGEROUS)',
    badgeVerified: 'VERIFICAT (VERIFIED)',
    badgeUnverified: 'NEVERIFICAT (UNVERIFIED)',
    summaryPrefix: 'Rezumat',
    verifiedReason: 'Cod open-source verificat de comunitate. Fără module malițioase.',
    unverifiedReason: 'Proiectul nu a trecut încă auditul MeowLab sau are cod închis.',
    fVerdict: 'Verdict',
    fCategory: 'Categorie',
    fCode: 'Cod / Licență',
    openSource: 'Open Source',
    closedSource: 'Cod închis',
    fDangerReason: 'Motiv avertisment și riscuri',
    fCheckDetails: 'Detalii verificare',
    fEvidence: 'Dovezi și surse',
    evidenceItem: (i) => `Dovadă / raport #${i}`,
    fAlternatives: 'Alternative Open-Source sigure',
    safeTitle: (name) => `Verificare siguranță: ${name}`,
    btnDetails: 'Detalii pe MeowLab',
    btnComparePrism: 'Compară cu Prism',
    footerPrivateSafety: 'Vizibil doar pentru tine · MeowLab Safety API',
    topAuthor: 'MeowLab · Clasament Live',
    topTitle: (m) => `Top 10 servere după jucători live (${m})`,
    modeAll: 'toate modurile',
    modeLicTitle: 'licență',
    modeOffTitle: 'cracked',
    onlineWord: 'online',
    offlineWord: 'offline',
    totalInCatalog: (n) => `Total în catalog: **${n}** servere.`,
    footerTop: 'Sortat după jucători live · Vizibil doar pentru tine',
    btnAllServers: 'Toate 128+ serverele',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Catalog deschis Minecraft',
    aboutDesc: 'Catalog open-source necomercial de launchere, moduri, shadere, resource pack-uri, clienți și 128+ servere.',
    fCommands: 'Comenzi bot',
    footerAbout: 'Vizibil doar pentru tine · meowlab.fun',
    btnMainCatalog: 'Catalog',
    btnToolsShort: 'Unelte /tools/',
    btnOpenApi: 'Open API',
  },
  hu: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Várj **${s} mp**-et a következő parancs előtt (anti-spam).`,
    rateLimit: (n) => `Korlát: max. **${n} parancs percenként**. Próbáld később.`,
    enterServer: 'Adj meg egy szervernevet vagy IP-t',
    apiDown: 'A MeowLab API átmenetileg nem elérhető',
    srvCatalog: 'MeowLab · Szerverkatalógus',
    srvNotFound: (q) => `A(z) „${q}” szerver nem található`,
    srvNotFoundDesc: (n) => `A MeowLab **${n}** ellenőrzött szervert tartalmaz.`,
    btnCatalog: 'Szerverkatalógus',
    btnTools: 'IP ellenőrzés /tools/',
    srvAuthor: 'MeowLab · Szerverállapot',
    online: 'Online',
    offline: 'Offline',
    checking: 'Ellenőrzés...',
    modeOffline: 'Cracked / Offline',
    modeLicense: 'Eredeti (Microsoft)',
    modeOfflineShort: 'Cracked',
    modeLicenseShort: 'Eredeti',
    fIp: 'IP-cím',
    fOnline: 'Élő játékosok',
    fMode: 'Hozzáférés',
    fVersions: 'Verziók',
    fTags: 'Címkék',
    footerPrivateApi: 'Csak te látod · MeowLab Open API',
    btnOpenMeowlab: 'Megnyitás MeowLab-on',
    btnWebsite: 'Hivatalos oldal',
    enterProject: 'Adj meg egy projektnevet',
    safetyDown: 'MeowLab Safety API nem elérhető',
    safetyAuthor: 'MeowLab Biztonsági Nyilvántartás',
    projNotFound: (q) => `A(z) „${q}” projekt nem található`,
    projNotFoundDesc: (n) => `A MeowLab biztonsági adatbázisa **${n}** projektet tartalmaz.`,
    btnOpenSite: 'MeowLab megnyitása',
    badgeDanger: 'VESZÉLYES (DANGEROUS)',
    badgeVerified: 'ELLENŐRZÖTT (VERIFIED)',
    badgeUnverified: 'NEM ELLENŐRZÖTT (UNVERIFIED)',
    summaryPrefix: 'Összefoglaló',
    verifiedReason: 'A nyílt forráskódot a közösség ellenőrizte. Nem található benne kártékony modul.',
    unverifiedReason: 'Még nem esett át MeowLab auditon vagy zárt forráskódú.',
    fVerdict: 'Ítélet',
    fCategory: 'Kategória',
    fCode: 'Kód / Licenc',
    openSource: 'Open Source',
    closedSource: 'Zárt kód',
    fDangerReason: 'Figyelmeztetés oka és kockázatok',
    fCheckDetails: 'Ellenőrzés részletei',
    fEvidence: 'Bizonyítékok és források',
    evidenceItem: (i) => `Bizonyíték #${i}`,
    fAlternatives: 'Biztonságos Open-Source alternatívák',
    safeTitle: (name) => `Biztonsági ellenőrzés: ${name}`,
    btnDetails: 'Részletek a MeowLab-on',
    btnComparePrism: 'Összehasonlítás Prism-mel',
    footerPrivateSafety: 'Csak te látod · MeowLab Safety API',
    topAuthor: 'MeowLab · Élő rangsor',
    topTitle: (m) => `Top 10 szerver élő játékosok alapján (${m})`,
    modeAll: 'minden mód',
    modeLicTitle: 'eredeti',
    modeOffTitle: 'cracked',
    onlineWord: 'online',
    offlineWord: 'offline',
    totalInCatalog: (n) => `Összesen a katalógusban: **${n}** szerver.`,
    footerTop: 'Élő játékosszám szerint · Csak te látod',
    btnAllServers: 'Mind a 128+ szerver',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Nyílt Minecraft katalógus',
    aboutDesc: 'Non-profit open-source katalógus launcherekhez, modokhoz, shaderekhez, resource packekhez, kliensekhez és 128+ szerverhez.',
    fCommands: 'Bot parancsok',
    footerAbout: 'Csak te látod · meowlab.fun',
    btnMainCatalog: 'Katalógus',
    btnToolsShort: 'Eszközök /tools/',
    btnOpenApi: 'Open API',
  },
  fr: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Attends **${s} s** avant la prochaine commande (anti-spam).`,
    rateLimit: (n) => `Limite : max **${n} commandes par minute**. Réessaie bientôt.`,
    enterServer: 'Indique un nom ou une IP de serveur',
    apiDown: 'L’API MeowLab est temporairement indisponible',
    srvCatalog: 'MeowLab · Catalogue des serveurs',
    srvNotFound: (q) => `Serveur « ${q} » introuvable`,
    srvNotFoundDesc: (n) => `MeowLab recense **${n}** serveurs vérifiés. Vérifie une IP dans nos outils ou parcours le catalogue.`,
    btnCatalog: 'Catalogue serveurs',
    btnTools: 'Vérifier IP dans /tools/',
    srvAuthor: 'MeowLab · Statut du serveur',
    online: 'En ligne',
    offline: 'Hors ligne',
    checking: 'Vérification...',
    modeOffline: 'Cracké / Offline',
    modeLicense: 'Premium (Microsoft)',
    modeOfflineShort: 'Cracké',
    modeLicenseShort: 'Premium',
    fIp: 'Adresse IP',
    fOnline: 'Joueurs en ligne',
    fMode: 'Accès',
    fVersions: 'Versions',
    fTags: 'Tags',
    footerPrivateApi: 'Visible uniquement par toi · MeowLab Open API',
    btnOpenMeowlab: 'Ouvrir sur MeowLab',
    btnWebsite: 'Site officiel',
    enterProject: 'Indique un nom de projet',
    safetyDown: 'MeowLab Safety API indisponible',
    safetyAuthor: 'MeowLab Registre de Sécurité',
    projNotFound: (q) => `Projet « ${q} » introuvable`,
    projNotFoundDesc: (n) => `Le registre MeowLab contient **${n}** projets.`,
    btnOpenSite: 'Ouvrir MeowLab',
    badgeDanger: 'DANGEREUX (DANGEROUS)',
    badgeVerified: 'VÉRIFIÉ (VERIFIED)',
    badgeUnverified: 'NON VÉRIFIÉ (UNVERIFIED)',
    summaryPrefix: 'Résumé',
    verifiedReason: 'Code open-source examiné par la communauté. Aucun module malveillant détecté.',
    unverifiedReason: 'Pas encore audité manuellement par MeowLab ou code fermé.',
    fVerdict: 'Verdict',
    fCategory: 'Catégorie',
    fCode: 'Code / Licence',
    openSource: 'Open Source',
    closedSource: 'Code fermé',
    fDangerReason: 'Raison de l’alerte et risques',
    fCheckDetails: 'Détails de l’audit',
    fEvidence: 'Preuves et sources',
    evidenceItem: (i) => `Preuve / rapport #${i}`,
    fAlternatives: 'Alternatives Open-Source sûres',
    safeTitle: (name) => `Vérification sécurité : ${name}`,
    btnDetails: 'Détails sur MeowLab',
    btnComparePrism: 'Comparer avec Prism',
    footerPrivateSafety: 'Visible uniquement par toi · MeowLab Safety API',
    topAuthor: 'MeowLab · Classement Live',
    topTitle: (m) => `Top 10 serveurs par joueurs en ligne (${m})`,
    modeAll: 'tous les modes',
    modeLicTitle: 'premium',
    modeOffTitle: 'crackés',
    onlineWord: 'en ligne',
    offlineWord: 'hors ligne',
    totalInCatalog: (n) => `Total dans le catalogue : **${n}** serveurs.`,
    footerTop: 'Trié par joueurs en direct · Visible uniquement par toi',
    btnAllServers: 'Tous les 128+ serveurs',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Catalogue ouvert Minecraft',
    aboutDesc: 'Catalogue open-source non commercial de launchers, mods, shaders, resource packs, clients et 128+ serveurs.',
    fCommands: 'Commandes du bot',
    footerAbout: 'Visible uniquement par toi · meowlab.fun',
    btnMainCatalog: 'Catalogue',
    btnToolsShort: 'Outils /tools/',
    btnOpenApi: 'Open API',
  },
  es: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Espera **${s} s** antes del siguiente comando (anti-spam).`,
    rateLimit: (n) => `Límite: máx. **${n} comandos por minuto**. Inténtalo luego.`,
    enterServer: 'Indica el nombre o la IP del servidor',
    apiDown: 'La API de MeowLab no está disponible temporalmente',
    srvCatalog: 'MeowLab · Catálogo de servidores',
    srvNotFound: (q) => `Servidor «${q}» no encontrado`,
    srvNotFoundDesc: (n) => `MeowLab registra **${n}** servidores verificados. Comprueba cualquier IP en nuestras herramientas.`,
    btnCatalog: 'Catálogo de servidores',
    btnTools: 'Probar IP en /tools/',
    srvAuthor: 'MeowLab · Estado del servidor',
    online: 'En línea',
    offline: 'Desconectado',
    checking: 'Comprobando...',
    modeOffline: 'No-Premium (Offline)',
    modeLicense: 'Premium (Microsoft)',
    modeOfflineShort: 'No-Premium',
    modeLicenseShort: 'Premium',
    fIp: 'Dirección IP',
    fOnline: 'Jugadores en vivo',
    fMode: 'Modo de acceso',
    fVersions: 'Versiones',
    fTags: 'Etiquetas',
    footerPrivateApi: 'Solo visible para ti · MeowLab Open API',
    btnOpenMeowlab: 'Abrir en MeowLab',
    btnWebsite: 'Sitio oficial',
    enterProject: 'Indica el nombre del proyecto',
    safetyDown: 'MeowLab Safety API no disponible',
    safetyAuthor: 'MeowLab Registro de Seguridad',
    projNotFound: (q) => `Proyecto «${q}» no encontrado`,
    projNotFoundDesc: (n) => `El registro de seguridad de MeowLab tiene **${n}** proyectos.`,
    btnOpenSite: 'Abrir MeowLab',
    badgeDanger: 'PELIGROSO (DANGEROUS)',
    badgeVerified: 'VERIFICADO (VERIFIED)',
    badgeUnverified: 'NO VERIFICADO (UNVERIFIED)',
    summaryPrefix: 'Resumen',
    verifiedReason: 'Código abierto revisado por la comunidad. No se detectaron módulos maliciosos.',
    unverifiedReason: 'Aún no auditado manualmente por MeowLab o código cerrado.',
    fVerdict: 'Veredicto',
    fCategory: 'Categoría',
    fCode: 'Código / Licencia',
    openSource: 'Open Source',
    closedSource: 'Código cerrado',
    fDangerReason: 'Motivo de alerta y riesgos',
    fCheckDetails: 'Detalles de verificación',
    fEvidence: 'Pruebas y fuentes',
    evidenceItem: (i) => `Evidencia / informe #${i}`,
    fAlternatives: 'Alternativas Open-Source seguras',
    safeTitle: (name) => `Verificación de seguridad: ${name}`,
    btnDetails: 'Detalles en MeowLab',
    btnComparePrism: 'Comparar con Prism',
    footerPrivateSafety: 'Solo visible para ti · MeowLab Safety API',
    topAuthor: 'MeowLab · Ranking en vivo',
    topTitle: (m) => `Top 10 servidores por jugadores en vivo (${m})`,
    modeAll: 'todos los modos',
    modeLicTitle: 'premium',
    modeOffTitle: 'no-premium',
    onlineWord: 'en línea',
    offlineWord: 'offline',
    totalInCatalog: (n) => `Total en el catálogo: **${n}** servidores.`,
    footerTop: 'Ordenado por jugadores en vivo · Solo visible para ti',
    btnAllServers: 'Todos los 128+ servidores',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Catálogo abierto de Minecraft',
    aboutDesc: 'Catálogo open-source sin fines de lucro de launchers, mods, shaders, resource packs, clientes y 128+ servidores.',
    fCommands: 'Comandos del bot',
    footerAbout: 'Solo visible para ti · meowlab.fun',
    btnMainCatalog: 'Catálogo',
    btnToolsShort: 'Herramientas /tools/',
    btnOpenApi: 'Open API',
  },
  tr: {
    antiSpamAuthor: 'MeowLab Anti-Spam',
    cooldown: (s) => `Sonraki komut için **${s} sn** bekle (anti-spam).`,
    rateLimit: (n) => `Limit: dakikada en fazla **${n} komut**. Biraz sonra tekrar dene.`,
    enterServer: 'Bir sunucu adı veya IP gir',
    apiDown: 'MeowLab API geçici olarak kullanılamıyor',
    srvCatalog: 'MeowLab · Sunucu Kataloğu',
    srvNotFound: (q) => `«${q}» sunucusu bulunamadı`,
    srvNotFoundDesc: (n) => `MeowLab şu anda **${n}** doğrulanmış sunucuyu takip ediyor.`,
    btnCatalog: 'Sunucu Kataloğu',
    btnTools: '/tools/ ile IP kontrol et',
    srvAuthor: 'MeowLab · Sunucu Durumu',
    online: 'Çevrimiçi',
    offline: 'Çevrimdışı',
    checking: 'Kontrol ediliyor...',
    modeOffline: 'Korsan / Offline',
    modeLicense: 'Orijinal (Microsoft)',
    modeOfflineShort: 'Offline',
    modeLicenseShort: 'Orijinal',
    fIp: 'IP Adresi',
    fOnline: 'Canlı Oyuncu',
    fMode: 'Giriş Modu',
    fVersions: 'Sürümler',
    fTags: 'Etiketler',
    footerPrivateApi: 'Yalnızca sen görebilirsin · MeowLab Open API',
    btnOpenMeowlab: 'MeowLab’da Aç',
    btnWebsite: 'Resmi Site',
    enterProject: 'Bir proje adı gir',
    safetyDown: 'MeowLab Safety API kullanılamıyor',
    safetyAuthor: 'MeowLab Güvenlik Kaydı',
    projNotFound: (q) => `«${q}» projesi bulunamadı`,
    projNotFoundDesc: (n) => `MeowLab güvenlik kaydında **${n}** proje bulunuyor.`,
    btnOpenSite: 'MeowLab’ı Aç',
    badgeDanger: 'TEHLİKELİ (DANGEROUS)',
    badgeVerified: 'DOĞRULANDI (VERIFIED)',
    badgeUnverified: 'DOĞRULANMADI (UNVERIFIED)',
    summaryPrefix: 'Özet',
    verifiedReason: 'Açık kaynak kodu topluluk tarafından incelendi. Zararlı modül tespit edilmedi.',
    unverifiedReason: 'Henüz MeowLab manuel denetiminden geçmedi veya kapalı kaynaklı.',
    fVerdict: 'Karar',
    fCategory: 'Kategori',
    fCode: 'Kod / Lisans',
    openSource: 'Açık Kaynak',
    closedSource: 'Kapalı Kaynak',
    fDangerReason: 'Uyarı Nedeni ve Riskler',
    fCheckDetails: 'İnceleme Detayları',
    fEvidence: 'Kanıtlar ve Kaynaklar',
    evidenceItem: (i) => `Kanıt / rapor #${i}`,
    fAlternatives: 'Güvenli Açık Kaynak Alternatifler',
    safeTitle: (name) => `Güvenlik Kontrolü: ${name}`,
    btnDetails: 'MeowLab Detayları',
    btnComparePrism: 'Prism ile Karşılaştır',
    footerPrivateSafety: 'Yalnızca sen görebilirsin · MeowLab Safety API',
    topAuthor: 'MeowLab · Canlı Sıralama',
    topTitle: (m) => `Canlı Oyuncuya Göre En İyi 10 Sunucu (${m})`,
    modeAll: 'tüm modlar',
    modeLicTitle: 'orijinal',
    modeOffTitle: 'offline',
    onlineWord: 'çevrimiçi',
    offlineWord: 'çevrimdışı',
    totalInCatalog: (n) => `Katalogda toplam: **${n}** sunucu.`,
    footerTop: 'Gerçek zamanlı oyuncuya göre · Yalnızca sen görebilirsin',
    btnAllServers: 'Tüm 128+ Sunucu',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — Açık Minecraft Kataloğu',
    aboutDesc: 'Başlatıcılar, modlar, shaderlar, kaynak paketleri, istemciler ve 128+ canlı sunucunun açık kaynak kataloğu.',
    fCommands: 'Bot Komutları',
    footerAbout: 'Yalnızca sen görebilirsin · meowlab.fun',
    btnMainCatalog: 'Katalog',
    btnToolsShort: 'Araçlar /tools/',
    btnOpenApi: 'Open API',
  },
  zh: {
    antiSpamAuthor: 'MeowLab 防刷屏',
    cooldown: (s) => `请等待 **${s} 秒** 后再使用下一个命令。`,
    rateLimit: (n) => `频率限制：每分钟最多 **${n} 次命令**，请稍后再试。`,
    enterServer: '请输入服务器名称或 IP',
    apiDown: 'MeowLab API 暂时不可用',
    srvCatalog: 'MeowLab · 服务器目录',
    srvNotFound: (q) => `未找到服务器「${q}」`,
    srvNotFoundDesc: (n) => `MeowLab 当前收录了 **${n}** 个已验证服务器。你可以在工具页查询任意 IP。`,
    btnCatalog: '服务器目录',
    btnTools: '在 /tools/ 查询 IP',
    srvAuthor: 'MeowLab · 服务器状态',
    online: '在线',
    offline: '离线',
    checking: '查询中...',
    modeOffline: '离线 / 非正版',
    modeLicense: '正版验证 (Microsoft)',
    modeOfflineShort: '离线',
    modeLicenseShort: '正版',
    fIp: 'IP 地址',
    fOnline: '实时在线',
    fMode: '验证模式',
    fVersions: '支持版本',
    fTags: '标签',
    footerPrivateApi: '仅你可见 · MeowLab Open API',
    btnOpenMeowlab: '在 MeowLab 查看',
    btnWebsite: '官方网站',
    enterProject: '请输入项目名称',
    safetyDown: 'MeowLab 安全 API 暂不可用',
    safetyAuthor: 'MeowLab 安全档案库',
    projNotFound: (q) => `未找到项目「${q}」`,
    projNotFoundDesc: (n) => `MeowLab 安全库目前收录 **${n}** 个项目。`,
    btnOpenSite: '打开 MeowLab',
    badgeDanger: '危险 (DANGEROUS)',
    badgeVerified: '已验证 (VERIFIED)',
    badgeUnverified: '未验证 (UNVERIFIED)',
    summaryPrefix: '摘要',
    verifiedReason: '开源代码已由社区审查，未发现恶意模块或隐藏令牌窃取行为。',
    unverifiedReason: '该项目尚未通过 MeowLab 人工安全审计或为闭源软件，请仅从官网下载。',
    fVerdict: '安全结论',
    fCategory: '分类',
    fCode: '代码 / 协议',
    openSource: '开源',
    closedSource: '闭源',
    fDangerReason: '警告原因与风险',
    fCheckDetails: '审查详情',
    fEvidence: '证据与来源',
    evidenceItem: (i) => `证据 / 分析 #${i}`,
    fAlternatives: '安全的开源替代品',
    safeTitle: (name) => `安全检查：${name}`,
    btnDetails: '在 MeowLab 查看详情',
    btnComparePrism: '与 Prism 对比',
    footerPrivateSafety: '仅你可见 · MeowLab Safety API',
    topAuthor: 'MeowLab · 实时排行',
    topTitle: (m) => `实时在线 Top 10 服务器（${m}）`,
    modeAll: '全部模式',
    modeLicTitle: '正版',
    modeOffTitle: '离线',
    onlineWord: '在线',
    offlineWord: '离线',
    totalInCatalog: (n) => `目录总数：**${n}** 个服务器。`,
    footerTop: '按实时在线人数排序 · 仅你可见',
    btnAllServers: '全部 128+ 服务器',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — 开放 Minecraft 目录',
    aboutDesc: '非商业开源目录：启动器、模组、光影、资源包、客户端与 128+ 实时服务器。',
    fCommands: '机器人命令',
    footerAbout: '仅你可见 · meowlab.fun',
    btnMainCatalog: '浏览目录',
    btnToolsShort: '工具 /tools/',
    btnOpenApi: 'Open API',
  },
  ja: {
    antiSpamAuthor: 'MeowLab アンチスパム',
    cooldown: (s) => `次のコマンドまで **${s}秒** 待ってください。`,
    rateLimit: (n) => `制限：1分間に最大 **${n}回** までです。しばらくしてからお試しください。`,
    enterServer: 'サーバー名またはIPを入力してください',
    apiDown: 'MeowLab APIは一時的に利用できません',
    srvCatalog: 'MeowLab · サーバーカタログ',
    srvNotFound: (q) => `サーバー「${q}」が見つかりません`,
    srvNotFoundDesc: (n) => `MeowLabには現在 **${n}** 件の検証済みサーバーが登録されています。`,
    btnCatalog: 'サーバーカタログ',
    btnTools: '/tools/ でIP確認',
    srvAuthor: 'MeowLab · サーバーステータス',
    online: 'オンライン',
    offline: 'オフライン',
    checking: '確認中...',
    modeOffline: 'オフラインモード',
    modeLicense: '正規版 (Microsoft)',
    modeOfflineShort: 'オフライン',
    modeLicenseShort: '正規版',
    fIp: 'IPアドレス',
    fOnline: 'リアルタイム人数',
    fMode: '参加方式',
    fVersions: '対応バージョン',
    fTags: 'タグ',
    footerPrivateApi: 'あなたにのみ表示 · MeowLab Open API',
    btnOpenMeowlab: 'MeowLabで開く',
    btnWebsite: '公式サイト',
    enterProject: 'プロジェクト名を入力してください',
    safetyDown: 'MeowLab Safety APIが利用できません',
    safetyAuthor: 'MeowLab セーフティ登録簿',
    projNotFound: (q) => `プロジェクト「${q}」が見つかりません`,
    projNotFoundDesc: (n) => `MeowLabセーフティ登録簿には **${n}** 件のプロジェクトがあります。`,
    btnOpenSite: 'MeowLabを開く',
    badgeDanger: '危険 (DANGEROUS)',
    badgeVerified: '検証済み (VERIFIED)',
    badgeUnverified: '未検証 (UNVERIFIED)',
    summaryPrefix: '概要',
    verifiedReason: 'オープンソースコードはコミュニティにより確認済みです。悪意のあるモジュールは検出されていません。',
    unverifiedReason: 'まだMeowLabの手動監査を受けていないか、クローズドソースです。公式サイトからのみ入手してください。',
    fVerdict: '判定',
    fCategory: 'カテゴリ',
    fCode: 'コード / ライセンス',
    openSource: 'オープンソース',
    closedSource: 'クローズドソース',
    fDangerReason: '警告理由とリスク',
    fCheckDetails: '監査の詳細',
    fEvidence: '根拠と情報源',
    evidenceItem: (i) => `根拠 / レポート #${i}`,
    fAlternatives: '安全なオープンソース代替案',
    safeTitle: (name) => `安全性チェック: ${name}`,
    btnDetails: 'MeowLabで詳細を見る',
    btnComparePrism: 'Prismと比較',
    footerPrivateSafety: 'あなたにのみ表示 · MeowLab Safety API',
    topAuthor: 'MeowLab · ライブランキング',
    topTitle: (m) => `リアルタイム接続数 Top 10 サーバー（${m}）`,
    modeAll: '全モード',
    modeLicTitle: '正規版',
    modeOffTitle: 'オフライン',
    onlineWord: 'オンライン',
    offlineWord: 'オフライン',
    totalInCatalog: (n) => `カタログ総数: **${n}** サーバー`,
    footerTop: 'リアルタイム人数順 · あなたにのみ表示',
    btnAllServers: '全128+サーバー',
    aboutAuthor: 'MeowLab Ecosystem',
    aboutTitle: 'MeowLab — オープンMinecraftカタログ',
    aboutDesc: 'ランチャー、MOD、シェーダー、リソースパック、クライアント、128+サーバーの非営利オープンソースカタログ。',
    fCommands: 'ボットコマンド',
    footerAbout: 'あなたにのみ表示 · meowlab.fun',
    btnMainCatalog: 'カタログ',
    btnToolsShort: 'ツール /tools/',
    btnOpenApi: 'Open API',
  },
};

function mapDiscordLocale(rawLocale) {
  const raw = String(rawLocale || '').toLowerCase();
  if (!raw) return 'en';
  if (raw.startsWith('uk')) return 'uk';
  if (raw.startsWith('en')) return 'en';
  if (raw.startsWith('de')) return 'de';
  if (raw.startsWith('pl')) return 'pl';
  if (raw.startsWith('be')) return 'be';
  if (raw.startsWith('kk')) return 'kk';
  if (raw.startsWith('cs')) return 'cs';
  if (raw.startsWith('ro')) return 'ro';
  if (raw.startsWith('mo')) return 'mo';
  if (raw.startsWith('hu')) return 'hu';
  if (raw.startsWith('fr')) return 'fr';
  if (raw.startsWith('es')) return 'es';
  if (raw.startsWith('tr')) return 'tr';
  if (raw.startsWith('zh')) return 'zh';
  if (raw.startsWith('ja')) return 'ja';
  return 'en';
}

function getLang(interaction) {
  return mapDiscordLocale(interaction.locale || interaction.guild_locale);
}

function safeRasterIcon(iconUrl, fallbackUrl) {
  const u = String(iconUrl || '').trim();
  if (!u) return fallbackUrl;
  if (/\.svg(\?.*)?$/i.test(u)) return fallbackUrl;
  return u;
}

function hexToBytes(hex) {
  const clean = String(hex || '').trim();
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function verifyDiscordSignature(publicKeyHex, signatureHex, timestamp, rawBody) {
  try {
    const pubBytes = hexToBytes(publicKeyHex);
    const sigBytes = hexToBytes(signatureHex);
    if (!pubBytes || !sigBytes || pubBytes.length !== 32 || sigBytes.length !== 64) return false;
    const key = await crypto.subtle.importKey('raw', pubBytes, { name: 'Ed25519' }, false, ['verify']);
    const msg = enc.encode(String(timestamp || '') + rawBody);
    return await crypto.subtle.verify('Ed25519', key, sigBytes, msg);
  } catch {
    return false;
  }
}

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function makeLinkButtons(buttons) {
  const valid = (buttons || []).filter((b) => b && b.label && b.url).slice(0, 5);
  if (!valid.length) return [];
  return [
    {
      type: 1,
      components: valid.map((b) => ({
        type: 2,
        style: 5,
        label: b.label,
        url: b.url,
      })),
    },
  ];
}

function embedReply(embed, buttons = []) {
  const components = makeLinkButtons(buttons);
  return jsonResp({
    type: 4,
    data: {
      flags: 64,
      embeds: [embed],
      allowed_mentions: { parse: [] },
      ...(components.length ? { components } : {}),
    },
  });
}

function sanitizeQuery(raw) {
  return String(raw || '')
    .replace(/@(everyone|here)/gi, '')
    .replace(/<@[!&]?\d+>/g, '')
    .trim()
    .slice(0, MAX_QUERY_LEN);
}

function getOpt(options, name) {
  if (!Array.isArray(options)) return undefined;
  const found = options.find((o) => o && o.name === name);
  return found ? found.value : undefined;
}

function checkAntiSpam(userId, t) {
  const now = Date.now();
  if (userLastCmd.size > 500) userLastCmd.clear();
  if (userHistory.size > 500) userHistory.clear();
  if (!userId) return null;

  const last = userLastCmd.get(userId) || 0;
  const waitMs = USER_COOLDOWN_MS - (now - last);
  if (waitMs > 0) {
    return t.cooldown(Math.ceil(waitMs / 1000));
  }
  const hist = (userHistory.get(userId) || []).filter((ts) => now - ts < USER_WINDOW_MS);
  if (hist.length >= USER_MAX_PER_MIN) {
    return t.rateLimit(USER_MAX_PER_MIN);
  }
  hist.push(now);
  userHistory.set(userId, hist);
  userLastCmd.set(userId, now);
  return null;
}

async function fetchMcStatusFast(ip, timeoutMs = 1700) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://api.mcstatus.io/v2/status/java/${encodeURIComponent(ip)}`, {
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const d = await res.json();
    return {
      online: Boolean(d?.online),
      players: Number(d?.players?.online ?? 0),
      max: Number(d?.players?.max ?? 0),
      version: d?.version?.name_clean || d?.version?.name_raw || '',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function handleDiscordInteraction(request, env, url) {
  if (request.method !== 'POST') {
    return jsonResp({ ok: false, error: 'method_not_allowed' }, 405);
  }

  const publicKey = (env.DISCORD_PUBLIC_KEY || '').trim();
  if (!publicKey) {
    return jsonResp({ ok: false, error: 'discord_public_key_not_configured' }, 503);
  }

  const signature = request.headers.get('X-Signature-Ed25519') || '';
  const timestamp = request.headers.get('X-Signature-Timestamp') || '';
  const rawBody = await request.text();

  const valid = await verifyDiscordSignature(publicKey, signature, timestamp, rawBody);
  if (!valid) {
    return new Response('Invalid request signature', { status: 401 });
  }

  let interaction;
  try {
    interaction = JSON.parse(rawBody);
  } catch {
    return new Response('Bad JSON', { status: 400 });
  }

  if (interaction.type === 1) {
    return jsonResp({ type: 1 });
  }

  if (interaction.type === 2) {
    const lang = getLang(interaction);
    const t = BOT_I18N[lang] || BOT_I18N.en;
    const cmdName = String(interaction.data?.name || '').toLowerCase();
    const opts = interaction.data?.options || [];
    const userId = interaction.member?.user?.id || interaction.user?.id || '';

    const spamError = checkAntiSpam(userId, t);
    if (spamError) {
      return embedReply({
        author: { name: t.antiSpamAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png' },
        description: spamError,
        color: 0xf59e0b,
      });
    }

    if (cmdName === 'server') {
      const q = sanitizeQuery(getOpt(opts, 'query')).toLowerCase();
      if (!q) {
        return embedReply({ title: t.enterServer, color: 0xf59e0b });
      }
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/servers.json', url.origin).toString()));
      if (!assetRes.ok) {
        return embedReply({ title: t.apiDown, color: 0xef4444 });
      }
      const data = await assetRes.json();
      const servers = Array.isArray(data.servers) ? data.servers : [];
      const match = servers.find((s) =>
        String(s.slug || '').toLowerCase() === q ||
        String(s.name || '').toLowerCase() === q ||
        String(s.ip || '').toLowerCase() === q
      ) || servers.find((s) =>
        `${s.name} ${s.ip} ${(s.tags || []).join(' ')}`.toLowerCase().includes(q)
      );

      if (!match) {
        return embedReply(
          {
            author: { name: t.srvCatalog, icon_url: 'https://meowlab.fun/apple-touch-icon.png' },
            title: t.srvNotFound(q),
            description: t.srvNotFoundDesc(servers.length),
            color: 0xf59e0b,
          },
          [
            { label: t.btnCatalog, url: 'https://meowlab.fun/category/server/' },
            { label: t.btnTools, url: 'https://meowlab.fun/tools/' },
          ],
        );
      }

      const mc = await fetchMcStatusFast(match.ip, 2000);
      const isOnline = Boolean(mc?.online);
      const liveText = mc
        ? (isOnline ? `${t.online} · **${mc.players.toLocaleString()} / ${mc.max.toLocaleString()}**` : t.offline)
        : t.checking;
      const modeLabel = match.accessMode === 'offline' ? t.modeOffline : t.modeLicense;
      const desc = (
        match.locales?.[lang]?.tagline ||
        match.locales?.en?.tagline ||
        match.locales?.uk?.tagline ||
        match.tagline ||
        match.description ||
        ''
      ).slice(0, 280);
      const projectUrl = match.url || `https://meowlab.fun/project/${match.slug}/`;
      const thumbUrl = safeRasterIcon(match.icon, `https://api.mcstatus.io/v2/icon/${encodeURIComponent(match.ip)}`);

      return embedReply(
        {
          author: { name: t.srvAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png', url: 'https://meowlab.fun/category/server/' },
          title: match.name,
          url: projectUrl,
          description: desc,
          color: isOnline ? 0x22c55e : 0xf59e0b,
          thumbnail: { url: thumbUrl },
          fields: [
            { name: t.fIp, value: `\`${match.ip}\``, inline: true },
            { name: t.fOnline, value: liveText, inline: true },
            { name: t.fMode, value: modeLabel, inline: true },
            { name: t.fVersions, value: (match.platforms || ['Java Edition']).join(', '), inline: true },
            { name: t.fTags, value: (match.tags || []).slice(0, 5).join(' · ') || '—', inline: true },
          ],
          footer: { text: t.footerPrivateApi },
          timestamp: new Date().toISOString(),
        },
        [
          { label: t.btnOpenMeowlab, url: projectUrl },
          ...(match.website ? [{ label: t.btnWebsite, url: match.website }] : []),
        ],
      );
    }

    if (cmdName === 'safe') {
      const q = sanitizeQuery(getOpt(opts, 'project')).toLowerCase();
      if (!q) {
        return embedReply({ title: t.enterProject, color: 0xf59e0b });
      }
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/safety.json', url.origin).toString()));
      if (!assetRes.ok) {
        return embedReply({ title: t.safetyDown, color: 0xef4444 });
      }
      const data = await assetRes.json();
      const list = Array.isArray(data.projects) ? data.projects : [];
      const match = list.find((p) => String(p.slug || '').toLowerCase() === q || String(p.name || '').toLowerCase() === q)
        || list.find((p) => `${p.name} ${p.slug}`.toLowerCase().includes(q));

      if (!match) {
        return embedReply(
          {
            author: { name: t.safetyAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png' },
            title: t.projNotFound(q),
            description: t.projNotFoundDesc(list.length),
            color: 0xf59e0b,
          },
          [{ label: t.btnOpenSite, url: 'https://meowlab.fun/' }],
        );
      }

      const isDanger = match.status === 'dangerous';
      const isVerified = match.status === 'verified';
      const statusMeta = isDanger
        ? { badge: t.badgeDanger, color: 0xef4444 }
        : isVerified
          ? { badge: t.badgeVerified, color: 0x22c55e }
          : { badge: t.badgeUnverified, color: 0xf59e0b };

      const reasonParts = [];
      if (match.dangerReport?.summary) reasonParts.push(`**${t.summaryPrefix}:** ${match.dangerReport.summary}`);
      if (match.dangerReport?.reason && match.dangerReport.reason !== match.dangerReport.summary) {
        reasonParts.push(String(match.dangerReport.reason).slice(0, 420));
      }
      if (isVerified) {
        reasonParts.push(t.verifiedReason);
      } else if (!isDanger) {
        reasonParts.push(t.unverifiedReason);
      }

      const fields = [
        { name: t.fVerdict, value: `**${statusMeta.badge}**`, inline: true },
        { name: t.fCategory, value: String(match.category || 'project').toUpperCase(), inline: true },
        { name: t.fCode, value: `${match.openSource ? t.openSource : t.closedSource} · ${match.license || '—'}`, inline: true },
        { name: isDanger ? t.fDangerReason : t.fCheckDetails, value: reasonParts.join('\n').slice(0, 900), inline: false },
      ];

      if (isDanger && Array.isArray(match.dangerReport?.evidenceLinks) && match.dangerReport.evidenceLinks.length > 0) {
        const linksText = match.dangerReport.evidenceLinks
          .slice(0, 3)
          .map((lnk, idx) => `${idx + 1}. [${t.evidenceItem(idx + 1)}](${lnk})`)
          .join('\n');
        fields.push({ name: t.fEvidence, value: linksText, inline: false });
      }

      if (isDanger && match.category === 'launcher') {
        fields.push({
          name: t.fAlternatives,
          value: '[Prism Launcher](https://meowlab.fun/project/prismlauncher/) · [XMCL](https://meowlab.fun/project/xmcl/) · [SKlauncher](https://meowlab.fun/project/sklauncher/)',
          inline: false,
        });
      }

      const projectUrl = match.url || `https://meowlab.fun/project/${match.slug}/`;
      const buttons = [{ label: t.btnDetails, url: projectUrl }];
      if (isDanger && match.category === 'launcher') {
        buttons.push({ label: t.btnComparePrism, url: `https://meowlab.fun/compare/${match.slug}-vs-prismlauncher/` });
      } else if (match.website) {
        buttons.push({ label: t.btnWebsite, url: match.website });
      }

      const descText = lang === 'uk' ? (match.tagline || match.taglineEn) : (match.taglineEn || match.tagline);
      const thumbUrl = safeRasterIcon(match.icon, 'https://meowlab.fun/apple-touch-icon.png');

      return embedReply(
        {
          author: { name: t.safetyAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png', url: 'https://meowlab.fun/api/' },
          title: t.safeTitle(match.name),
          url: projectUrl,
          description: descText ? String(descText).slice(0, 220) : undefined,
          color: statusMeta.color,
          thumbnail: { url: thumbUrl },
          fields,
          footer: { text: t.footerPrivateSafety },
          timestamp: new Date().toISOString(),
        },
        buttons,
      );
    }

    if (cmdName === 'top-servers') {
      const mode = sanitizeQuery(getOpt(opts, 'mode')).toLowerCase();
      const assetRes = await env.ASSETS.fetch(new Request(new URL('/api/servers.json', url.origin).toString()));
      if (!assetRes.ok) {
        return embedReply({ title: t.apiDown, color: 0xef4444 });
      }
      const data = await assetRes.json();
      let list = Array.isArray(data.servers) ? data.servers : [];
      if (mode === 'license' || mode === 'offline') {
        list = list.filter((s) => s.accessMode === mode);
      }

      const prioritySlugs = new Set([
        'hypixel', 'anarchia-gg', 'rapy-pl', 'donutsmp', 'pika-network', 'jartex-network',
        'universocraft', 'minelegacy', 'kokscraft', 'mchub', 'insanitycraft', 'mcprison',
        'craftplay', 'blocksmc', 'fadecloud', 'mcpvp-club', 'cubecraft', 'wynncraft',
        'craftmc-pl', 'wildprison', 'wildwoodsmp', 'minecadia', 'akumamc', 'griefergames',
        'coralmc', 'rinaorc', '2b2t', 'manacube', 'gommehd', 'hoplite',
      ]);
      const prioritized = [
        ...list.filter((s) => prioritySlugs.has(s.slug)),
        ...list.filter((s) => !prioritySlugs.has(s.slug)),
      ].slice(0, 18);

      const liveResults = await Promise.all(
        prioritized.map(async (s) => {
          const st = await fetchMcStatusFast(s.ip, 1650);
          return { server: s, online: Boolean(st?.online), players: st?.online ? st.players : -1 };
        }),
      );

      const sorted = liveResults
        .sort((a, b) => b.players - a.players || a.server.name.localeCompare(b.server.name))
        .slice(0, 10);

      const lines = sorted.map((item, idx) => {
        const s = item.server;
        const badge = item.online && item.players >= 0
          ? `**${item.players.toLocaleString()}** ${t.onlineWord}`
          : t.offlineWord;
        const modeTag = s.accessMode === 'offline' ? t.modeOfflineShort : t.modeLicenseShort;
        return `**${idx + 1}. [${s.name}](${s.url})** — \`${s.ip}\` · ${badge} (${modeTag})`;
      });

      const titleMode = mode === 'offline' ? t.modeOffTitle : mode === 'license' ? t.modeLicTitle : t.modeAll;
      return embedReply(
        {
          author: { name: t.topAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png', url: 'https://meowlab.fun/category/server/' },
          title: t.topTitle(titleMode),
          url: 'https://meowlab.fun/category/server/',
          description: `${lines.join('\n')}\n\n${t.totalInCatalog(list.length)}`,
          color: 0x22c55e,
          footer: { text: t.footerTop },
          timestamp: new Date().toISOString(),
        },
        [
          { label: t.btnAllServers, url: 'https://meowlab.fun/category/server/' },
          { label: t.btnOpenApi, url: 'https://meowlab.fun/api/' },
        ],
      );
    }

    return embedReply(
      {
        author: { name: t.aboutAuthor, icon_url: 'https://meowlab.fun/apple-touch-icon.png', url: 'https://meowlab.fun/' },
        title: t.aboutTitle,
        url: 'https://meowlab.fun/',
        description: t.aboutDesc,
        color: 0xf59e0b,
        image: { url: 'https://meowlab.fun/banner-api-launchers.jpg' },
        fields: [
          { name: t.fCommands, value: '`/server` · `/safe` · `/top-servers` · `/meowlab`', inline: false },
        ],
        footer: { text: t.footerAbout },
      },
      [
        { label: t.btnMainCatalog, url: 'https://meowlab.fun/' },
        { label: t.btnToolsShort, url: 'https://meowlab.fun/tools/' },
        { label: t.btnOpenApi, url: 'https://meowlab.fun/api/' },
      ],
    );
  }

  return jsonResp({ ok: false, error: 'unsupported_interaction_type' }, 400);
}
