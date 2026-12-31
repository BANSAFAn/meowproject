export interface SkinsStrings {
  label: string;
  navCatalog: string;
  navTools: string;
  navLibrary: string;
  themeBtn: string;
  previewKicker: string;
  previewHint: string;
  viewFront: string;
  viewBack: string;
  walkOn: string;
  walkOff: string;
  capeOn: string;
  capeOff: string;
  modelLbl: string;
  heroKicker: string;
  heroTitle: string;
  heroSub: string;
  apiUrlLbl: string;
  copyBtn: string;
  copiedBtn: string;
  accKicker: string;
  accTitle: string;
  accLoading: string;
  discordLogin: string;
  discordHint: string;
  signOut: string;
  nickLbl: string;
  passLbl: string;
  passKeepPh: string;
  passNewPh: string;
  passNote: string;
  saveAcc: string;
  createAcc: string;
  skinKicker: string;
  capeKicker: string;
  chooseFile: string;
  noFile: string;
  saveSkin: string;
  saveCape: string;
  removeBtn: string;
  twofaKicker: string;
  twofaDesc: string;
  twofaOn: string;
  twofaOff: string;
  twofaEnable: string;
  twofaRegen: string;
  twofaDisable: string;
  twofaOnceNote: string;
  twofaOnceTitleOn: string;
  twofaOnceTitleNew: string;
  twofaOnceTitlePw: string;
  deleteAcc: string;
  deleteConfirm: string;
  lookupKicker: string;
  lookupTitle: string;
  lookupSub: string;
  lookupBtn: string;
  regKicker: string;
  regTitle: string;
  regEmpty: string;
  secKicker: string;
  secTitle: string;
  sec1: string;
  sec2: string;
  sec3: string;
  sec4: string;
  sec5: string;
  sec6: string;
}

const EN: SkinsStrings = {
  label: 'EN — English',
  navCatalog: 'Catalog',
  navTools: 'Tools',
  navLibrary: 'Library',
  themeBtn: 'Theme',
  previewKicker: 'LIVE 3D PREVIEW',
  previewHint: 'Drag to rotate 360° · Live cape & skin',
  viewFront: 'Front',
  viewBack: 'Back (Cape)',
  walkOn: 'Walk: ON',
  walkOff: 'Walk: OFF',
  capeOn: 'Cape: ON',
  capeOff: 'Cape: OFF',
  modelLbl: 'Model',
  heroKicker: 'MEOWSKINS // LAUNCHER API',
  heroTitle: 'MeowSkins Studio',
  heroSub: 'Manage your skin and cape with live 3D preview and connect MeowSkins to any authlib-compatible launcher. In-game skins from MeowSkins, Ely.by, LittleSkin, and Mojang load automatically.',
  apiUrlLbl: 'Custom Auth / Skin Service Base URL',
  copyBtn: 'Copy URL',
  copiedBtn: 'Copied!',
  accKicker: 'ACCOUNT & TEXTURES // OWNER PROTECTED',
  accTitle: 'My MeowSkins Account',
  accLoading: 'Loading session...',
  discordLogin: 'Sign in with Discord (owner verification)',
  discordHint: '1 Discord account = 1 protected nickname & launcher password',
  signOut: 'Sign out',
  nickLbl: 'Minecraft Nickname',
  passLbl: 'Launcher Password',
  passKeepPh: 'Leave blank to keep current',
  passNewPh: 'Minimum 6 characters',
  passNote: 'Stored only as a hash — current password cannot be viewed.',
  saveAcc: 'Update Account',
  createAcc: 'Create Account',
  skinKicker: 'SKIN PNG (64x64 / 64x32)',
  capeKicker: 'CAPE PNG (64x32 / 22x17)',
  chooseFile: 'Choose file',
  noFile: 'No file selected',
  saveSkin: 'Save skin',
  saveCape: 'Save cape',
  removeBtn: 'Remove',
  twofaKicker: 'TWO-FACTOR PROTECTION (2FA)',
  twofaDesc: 'Log in to your launcher using format nickname-CODE. The code is reusable until you change your password or delete your data.',
  twofaOn: '2FA: ON',
  twofaOff: '2FA: OFF',
  twofaEnable: 'Enable 2FA',
  twofaRegen: 'Generate new code',
  twofaDisable: 'Disable 2FA',
  twofaOnceNote: 'Save this login now — it is shown only once and stored strictly as a hash.',
  twofaOnceTitleOn: '2FA ENABLED — YOUR LAUNCHER LOGIN',
  twofaOnceTitleNew: 'NEW 2FA CODE — PREVIOUS INVALIDATED',
  twofaOnceTitlePw: 'PASSWORD CHANGED — NEW 2FA LOGIN',
  deleteAcc: 'Delete all account data',
  deleteConfirm: 'Delete your account, password, 2FA code, and all active sessions permanently?',
  lookupKicker: 'PLAYER LOOKUP',
  lookupTitle: 'Check Player Skin',
  lookupSub: 'Look up any player by nickname and preview their skin and cape right on the 3D model.',
  lookupBtn: 'Preview in 3D',
  regKicker: 'COMMUNITY REGISTRY',
  regTitle: 'Registered MeowSkins Players',
  regEmpty: 'No registered players yet.',
  secKicker: 'SECURITY & STORAGE',
  secTitle: 'Where data is stored & is the API safe?',
  sec1: 'Storage: isolated SQLite database inside Cloudflare Durable Objects (not in any public GitHub repo).',
  sec2: 'Passwords: never stored in plaintext and cannot be viewed — hashed with PBKDF2-SHA256 (100,000 iterations + random salt).',
  sec3: '2FA (nickname-CODE): optional reusable login code stored exclusively as a PBKDF2 hash and rotated on password change.',
  sec4: 'Owner protection: web management requires a signed HttpOnly; Secure cookie via Discord OAuth (token is revoked immediately).',
  sec5: 'Brute-force protection: /authserver/authenticate locks after 10 failed attempts / 5 min (HTTP 429).',
  sec6: 'Public data: only nickname, UUID, model, and skin/cape PNGs are public so Minecraft can render them.',
};

const UK: SkinsStrings = {
  label: 'UA — Українська',
  navCatalog: 'Каталог',
  navTools: 'Інструменти',
  navLibrary: 'Бібліотека',
  themeBtn: 'Тема',
  previewKicker: 'ЖИВИЙ 3D-ПЕРЕГЛЯД',
  previewHint: 'Тягни для обертання 360° · Живий плащ і скін',
  viewFront: 'Спереду',
  viewBack: 'Ззаду (плащ)',
  walkOn: 'Хода: ВКЛ',
  walkOff: 'Хода: ВИКЛ',
  capeOn: 'Плащ: ВКЛ',
  capeOff: 'Плащ: ВИКЛ',
  modelLbl: 'Модель',
  heroKicker: 'MEOWSKINS // API ДЛЯ ЛАУНЧЕРІВ',
  heroTitle: 'MeowSkins Studio',
  heroSub: 'Керуй своїм скіном і плащем із живим 3D-переглядом та підключай MeowSkins у будь-який authlib-сумісний лаунчер. У грі автоматично підтягуються скіни з MeowSkins, Ely.by, LittleSkin і Mojang.',
  apiUrlLbl: 'Базова адреса сервісу авторизації / скінів',
  copyBtn: 'Копіювати URL',
  copiedBtn: 'Скопійовано!',
  accKicker: 'АКАУНТ І ТЕКСТУРИ // ЗАХИСТ ВЛАСНИКА',
  accTitle: 'Мій акаунт MeowSkins',
  accLoading: 'Завантаження сесії...',
  discordLogin: 'Увійти через Discord (перевірка власника)',
  discordHint: '1 Discord акаунт = 1 захищений нікнейм та пароль для лаунчера',
  signOut: 'Вийти',
  nickLbl: 'Нікнейм Minecraft',
  passLbl: 'Пароль для лаунчера',
  passKeepPh: 'Залиш порожнім, щоб не змінювати',
  passNewPh: 'Мінімум 6 символів',
  passNote: 'Зберігається лише хеш — поточний пароль переглянути неможливо.',
  saveAcc: 'Оновити акаунт',
  createAcc: 'Створити акаунт',
  skinKicker: 'СКІН PNG (64x64 / 64x32)',
  capeKicker: 'ПЛАЩ PNG (64x32 / 22x17)',
  chooseFile: 'Вибрати файл',
  noFile: 'Файл не вибрано',
  saveSkin: 'Зберегти скін',
  saveCape: 'Зберегти плащ',
  removeBtn: 'Видалити',
  twofaKicker: 'ДВОФАКТОРНИЙ ЗАХИСТ (2FA)',
  twofaDesc: 'Для входу у лаунчер вводь логін як нік-КОД. Код багаторазовий, поки не зміниш пароль або не видалиш дані.',
  twofaOn: '2FA: УВІМКНЕНО',
  twofaOff: '2FA: ВИМКНЕНО',
  twofaEnable: 'Увімкнути 2FA',
  twofaRegen: 'Згенерувати новий код',
  twofaDisable: 'Вимкнути 2FA',
  twofaOnceNote: 'Збережи цей логін зараз — він показується лише один раз і зберігається виключно як хеш.',
  twofaOnceTitleOn: '2FA УВІМКНЕНО — ТВІЙ ЛОГІН ДЛЯ ЛАУНЧЕРА',
  twofaOnceTitleNew: 'НОВИЙ 2FA КОД — ПОПЕРЕДНІЙ НЕДІЙСНИЙ',
  twofaOnceTitlePw: 'ПАРОЛЬ ЗМІНЕНО — НОВИЙ 2FA ЛОГІН',
  deleteAcc: 'Видалити всі дані акаунта',
  deleteConfirm: 'Точно видалити акаунт, пароль, 2FA код та всі активні сесії?',
  lookupKicker: 'ПОШУК ГРАВЦЯ',
  lookupTitle: 'Перевірити скін гравця',
  lookupSub: 'Звичайний пошук гравця за нікнеймом із показом скіна й плаща прямо на 3D-моделі.',
  lookupBtn: 'Переглянути в 3D',
  regKicker: 'РЕЄСТР СПІЛЬНОТИ',
  regTitle: 'Зареєстровані гравці MeowSkins',
  regEmpty: 'Ще немає зареєстрованих гравців.',
  secKicker: 'БЕЗПЕКА Й ЗБЕРІГАННЯ',
  secTitle: 'Де зберігаються дані та чи безпечний API?',
  sec1: 'Де зберігаються: в ізольованій SQLite-базі Cloudflare Durable Object (не в публічному GitHub-репозиторії).',
  sec2: 'Паролі: не зберігаються у відкритому вигляді та неможливо переглянути після збереження — хеш PBKDF2-SHA256 (100 000 ітерацій + сіль).',
  sec3: '2FA (нік-КОД): опціональний багаторазовий код у вигляді PBKDF2-хешу, що скидається при зміні пароля або видаленні акаунта.',
  sec4: 'Захист власника: веб-керування працює тільки через підписану HttpOnly; Secure cookie після входу через Discord.',
  sec5: 'Захист від підбору: ліміт 10 помилок / 5 хв → HTTP 429 на /authserver/authenticate.',
  sec6: 'Публічні дані: видимі тільки нік, UUID, модель і PNG скіна/плаща для рендеру в Minecraft.',
};

const mk = (base: SkinsStrings, patch: Partial<SkinsStrings>): SkinsStrings => ({ ...base, ...patch });

export const SKINS_I18N: Record<string, SkinsStrings> = {
  uk: UK,
  en: EN,
  'en-ca': mk(EN, { label: 'CA — English (Canada)', navCatalog: 'Catalogue' }),
  'en-sg': mk(EN, { label: 'SG — English (Singapore)', navCatalog: 'Catalogue' }),
  'pt-br': mk(EN, {
    label: 'BR — Português (Brasil)',
    navCatalog: 'Catálogo', navTools: 'Ferramentas', navLibrary: 'Biblioteca', themeBtn: 'Tema',
    previewKicker: 'PRÉVIA 3D AO VIVO', previewHint: 'Arraste para girar 360° · Skin e capa ao vivo',
    viewFront: 'Frente', viewBack: 'Costas (Capa)', walkOn: 'Andar: ON', walkOff: 'Andar: OFF', capeOn: 'Capa: ON', capeOff: 'Capa: OFF',
    heroTitle: 'MeowSkins Studio',
    heroSub: 'Gerencie sua skin e capa com prévia 3D e conecte o MeowSkins a qualquer launcher compatível com authlib.',
    copyBtn: 'Copiar URL', copiedBtn: 'Copiado!', accTitle: 'Minha conta MeowSkins',
    discordLogin: 'Entrar com Discord (verificação do dono)', signOut: 'Sair',
    nickLbl: 'Nick do Minecraft', passLbl: 'Senha do launcher',
    passKeepPh: 'Deixe em branco para manter', passNewPh: 'Mínimo 6 caracteres',
    passNote: 'Armazenado apenas como hash — impossível ver a senha atual.',
    saveAcc: 'Atualizar conta', createAcc: 'Criar conta',
    chooseFile: 'Escolher arquivo', noFile: 'Nenhum arquivo selecionado',
    saveSkin: 'Salvar skin', saveCape: 'Salvar capa', removeBtn: 'Remover',
    twofaKicker: 'PROTEÇÃO 2FA', twofaOn: '2FA: ATIVO', twofaOff: '2FA: INATIVO',
    twofaEnable: 'Ativar 2FA', twofaRegen: 'Gerar novo código', twofaDisable: 'Desativar 2FA',
    deleteAcc: 'Excluir todos os dados',
    lookupTitle: 'Verificar skin do jogador', lookupBtn: 'Ver em 3D',
    regTitle: 'Jogadores registrados no MeowSkins', secTitle: 'Onde os dados ficam e a API é segura?',
  }),
  de: mk(EN, {
    label: 'DE — Deutsch', navCatalog: 'Katalog', navTools: 'Werkzeuge', navLibrary: 'Bibliothek', themeBtn: 'Thema',
    viewFront: 'Vorne', viewBack: 'Hinten (Umhang)', accTitle: 'Mein MeowSkins-Konto', discordLogin: 'Mit Discord anmelden',
    signOut: 'Abmelden', passLbl: 'Launcher-Passwort', saveAcc: 'Konto speichern', createAcc: 'Konto erstellen',
    chooseFile: 'Datei wählen', saveSkin: 'Skin speichern', saveCape: 'Umhang speichern', removeBtn: 'Entfernen',
    twofaOn: '2FA: AN', twofaOff: '2FA: AUS', twofaEnable: '2FA aktivieren', twofaRegen: 'Neuer Code', twofaDisable: '2FA aus',
    deleteAcc: 'Kontodaten löschen', lookupTitle: 'Spieler-Skin prüfen', lookupBtn: 'In 3D ansehen',
  }),
  pl: mk(EN, {
    label: 'PL — Polski', navCatalog: 'Katalog', navTools: 'Narzędzia', navLibrary: 'Biblioteka', themeBtn: 'Motyw',
    viewFront: 'Przód', viewBack: 'Tył (Peleryna)', accTitle: 'Moje konto MeowSkins', discordLogin: 'Zaloguj przez Discord',
    signOut: 'Wyloguj', passLbl: 'Hasło do launchera', saveAcc: 'Zaktualizuj konto', createAcc: 'Utwórz konto',
    chooseFile: 'Wybierz plik', saveSkin: 'Zapisz skina', saveCape: 'Zapisz pelerynę', removeBtn: 'Usuń',
    twofaOn: '2FA: WŁ.', twofaOff: '2FA: WYŁ.', twofaEnable: 'Włącz 2FA', twofaRegen: 'Nowy kod', twofaDisable: 'Wyłącz 2FA',
    deleteAcc: 'Usuń dane konta', lookupTitle: 'Sprawdź skina gracza', lookupBtn: 'Podgląd 3D',
  }),
  be: mk(UK, {
    label: 'BE — Беларуская', navCatalog: 'Каталог', navTools: 'Інструменты', navLibrary: 'Бібліятэка', themeBtn: 'Тэма',
    accTitle: 'Мой акаўнт MeowSkins', discordLogin: 'Увайсці праз Discord', signOut: 'Выйсці',
    passLbl: 'Пароль для лаўнчара', saveAcc: 'Абнавіць акаўнт', createAcc: 'Стварыць акаўнт',
    chooseFile: 'Выбраць файл', saveSkin: 'Захаваць скін', saveCape: 'Захаваць плашч', removeBtn: 'Выдаліць',
    twofaEnable: 'Уключыць 2FA', twofaDisable: 'Выключыць 2FA', deleteAcc: 'Выдаліць усе даныя',
    lookupTitle: 'Праверыць скін гульца', lookupBtn: 'Глядзець у 3D',
  }),
  kk: mk(EN, {
    label: 'KZ — Қазақша', navCatalog: 'Каталог', navTools: 'Құралдар', navLibrary: 'Кітапхана', themeBtn: 'Тақырып',
    accTitle: 'Менің MeowSkins тіркелгім', discordLogin: 'Discord арқылы кіру', signOut: 'Шығу',
    passLbl: 'Лаунчер құпиясөзі', saveAcc: 'Жаңарту', createAcc: 'Тіркелгі құру',
    lookupTitle: 'Ойыншы скинін тексеру', lookupBtn: '3D көру',
  }),
  cs: mk(EN, {
    label: 'CS — Čeština', navCatalog: 'Katalog', navTools: 'Nástroje', navLibrary: 'Knihovna', themeBtn: 'Vzhled',
    accTitle: 'Můj účet MeowSkins', discordLogin: 'Přihlásit přes Discord', signOut: 'Odhlásit',
    passLbl: 'Heslo pro launcher', saveAcc: 'Uložit účet', createAcc: 'Vytvořit účet',
    lookupTitle: 'Zkontrolovat skin hráče', lookupBtn: 'Zobrazit ve 3D',
  }),
  ro: mk(EN, {
    label: 'RO — Română', navCatalog: 'Catalog', navTools: 'Unelte', navLibrary: 'Bibliotecă', themeBtn: 'Temă',
    accTitle: 'Contul meu MeowSkins', discordLogin: 'Conectare prin Discord', signOut: 'Deconectare',
    passLbl: 'Parolă launcher', saveAcc: 'Actualizează contul', createAcc: 'Creează cont',
    lookupTitle: 'Verifică skin jucător', lookupBtn: 'Vezi în 3D',
  }),
  mo: mk(EN, {
    label: 'MD — Moldovenească', navCatalog: 'Catalog', navTools: 'Unelte', navLibrary: 'Bibliotecă', themeBtn: 'Temă',
    accTitle: 'Contul meu MeowSkins', discordLogin: 'Conectare prin Discord', signOut: 'Ieșire',
    passLbl: 'Parolă launcher', saveAcc: 'Actualizează contul', createAcc: 'Creează cont',
    lookupTitle: 'Verifică skin jucător', lookupBtn: 'Vezi în 3D',
  }),
  hu: mk(EN, {
    label: 'HU — Magyar', navCatalog: 'Katalógus', navTools: 'Eszközök', navLibrary: 'Könyvtár', themeBtn: 'Téma',
    accTitle: 'MeowSkins fiókom', discordLogin: 'Belépés Discorddal', signOut: 'Kijelentkezés',
    passLbl: 'Launcher jelszó', saveAcc: 'Fiók frissítése', createAcc: 'Fiók létrehozása',
    lookupTitle: 'Játékos skin ellenőrzése', lookupBtn: '3D előnézet',
  }),
  fr: mk(EN, {
    label: 'FR — Français', navCatalog: 'Catalogue', navTools: 'Outils', navLibrary: 'Bibliothèque', themeBtn: 'Thème',
    viewFront: 'Face', viewBack: 'Dos (Cape)', accTitle: 'Mon compte MeowSkins', discordLogin: 'Connexion via Discord',
    signOut: 'Déconnexion', passLbl: 'Mot de passe du lanceur', saveAcc: 'Mettre à jour', createAcc: 'Créer le compte',
    chooseFile: 'Choisir un fichier', saveSkin: 'Enregistrer le skin', saveCape: 'Enregistrer la cape', removeBtn: 'Supprimer',
    lookupTitle: 'Rechercher un skin', lookupBtn: 'Aperçu 3D',
  }),
  es: mk(EN, {
    label: 'ES — Español', navCatalog: 'Catálogo', navTools: 'Herramientas', navLibrary: 'Biblioteca', themeBtn: 'Tema',
    viewFront: 'Frente', viewBack: 'Espalda (Capa)', accTitle: 'Mi cuenta MeowSkins', discordLogin: 'Iniciar sesión con Discord',
    signOut: 'Salir', passLbl: 'Contraseña del launcher', saveAcc: 'Actualizar cuenta', createAcc: 'Crear cuenta',
    chooseFile: 'Elegir archivo', saveSkin: 'Guardar skin', saveCape: 'Guardar capa', removeBtn: 'Eliminar',
    lookupTitle: 'Buscar skin de jugador', lookupBtn: 'Ver en 3D',
  }),
  tr: mk(EN, {
    label: 'TR — Türkçe', navCatalog: 'Katalog', navTools: 'Araçlar', navLibrary: 'Kütüphane', themeBtn: 'Tema',
    accTitle: 'MeowSkins Hesabım', discordLogin: 'Discord ile giriş yap', signOut: 'Çıkış',
    passLbl: 'Başlatıcı şifresi', saveAcc: 'Hesabı güncelle', createAcc: 'Hesap oluştur',
    lookupTitle: 'Oyuncu skini ara', lookupBtn: '3D Önizle',
  }),
  zh: mk(EN, {
    label: 'ZH — 简体中文', navCatalog: '目录', navTools: '工具', navLibrary: '资源库', themeBtn: '主题',
    viewFront: '正面', viewBack: '背面（披风）', accTitle: '我的 MeowSkins 账户', discordLogin: '使用 Discord 登录',
    signOut: '退出', passLbl: '启动器密码', saveAcc: '更新账户', createAcc: '创建账户',
    chooseFile: '选择文件', saveSkin: '保存皮肤', saveCape: '保存披风', removeBtn: '删除',
    twofaOn: '2FA: 已开启', twofaOff: '2FA: 已关闭', twofaEnable: '开启 2FA', twofaDisable: '关闭 2FA',
    deleteAcc: '删除全部账户数据', lookupTitle: '查询玩家皮肤', lookupBtn: '3D 预览',
  }),
  ja: mk(EN, {
    label: 'JA — 日本語', navCatalog: 'カタログ', navTools: 'ツール', navLibrary: 'ライブラリ', themeBtn: 'テーマ',
    viewFront: '正面', viewBack: '背面 (マント)', accTitle: 'マイ MeowSkins アカウント', discordLogin: 'Discord でログイン',
    signOut: 'ログアウト', passLbl: 'ランチャーパスワード', saveAcc: '更新する', createAcc: 'アカウント作成',
    chooseFile: 'ファイル選択', saveSkin: 'スキン保存', saveCape: 'マント保存', removeBtn: '削除',
    twofaOn: '2FA: ON', twofaOff: '2FA: OFF', twofaEnable: '2FAを有効化', twofaDisable: '2FAを無効化',
    deleteAcc: '全データ削除', lookupTitle: 'プレイヤースキン検索', lookupBtn: '3Dプレビュー',
  }),
};
