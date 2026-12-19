# MeowLab

[![EN](https://img.shields.io/badge/EN-English-0ea5e9?style=flat-square)](../README.md)
[![UK](https://img.shields.io/badge/UK-Українська-2ea44f?style=flat-square)](./README.uk.md)
[![DE](https://img.shields.io/badge/DE-Deutsch-0ea5e9?style=flat-square)](./README.de.md)
[![PL](https://img.shields.io/badge/PL-Polski-0ea5e9?style=flat-square)](./README.pl.md)
[![BE](https://img.shields.io/badge/BE-Беларуская-0ea5e9?style=flat-square)](./README.be.md)
[![KK](https://img.shields.io/badge/KK-Қазақша-0ea5e9?style=flat-square)](./README.kk.md)
[![CS](https://img.shields.io/badge/CS-Čeština-0ea5e9?style=flat-square)](./README.cs.md)
[![RO](https://img.shields.io/badge/RO-Română-0ea5e9?style=flat-square)](./README.ro.md)
[![MO](https://img.shields.io/badge/MO-Moldovenească-0ea5e9?style=flat-square)](./README.mo.md)
[![HU](https://img.shields.io/badge/HU-Magyar-0ea5e9?style=flat-square)](./README.hu.md)
[![FR](https://img.shields.io/badge/FR-Français-0ea5e9?style=flat-square)](./README.fr.md)
[![ES](https://img.shields.io/badge/ES-Español-0ea5e9?style=flat-square)](./README.es.md)
[![TR](https://img.shields.io/badge/TR-Türkçe-0ea5e9?style=flat-square)](./README.tr.md)
[![ZH](https://img.shields.io/badge/ZH-简体中文-0ea5e9?style=flat-square)](./README.zh.md)
[![JA](https://img.shields.io/badge/JA-日本語-0ea5e9?style=flat-square)](./README.ja.md)

[![Website](https://img.shields.io/badge/Website-meowlab.fun-f59e0b?style=for-the-badge&logo=googlechrome&logoColor=white)](https://meowlab.fun)
[![MeowLab Tech](https://img.shields.io/badge/Catalog-tech.meowlab.fun-3b82f6?style=for-the-badge)](https://tech.meowlab.fun)
[![Open API](https://img.shields.io/badge/Open_API-meowlab.fun%2Fapi-22c55e?style=for-the-badge)](https://meowlab.fun/api/)
[![Discord](https://img.shields.io/badge/Community-Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.com/invite/FEyMjn3mtA)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-181717?style=for-the-badge)](../LICENSE)

```text
  ╱|、
(˚ˎ 。7  
 |、˜〵          
 じしˍ,)ノ
```

![MeowLab Global Alpha](../public/banner-alpha.jpg)

## Огляд

**MeowLab** ([meowlab.fun](https://meowlab.fun)) — це каталог із відкритим вихідним кодом, керований спільнотою, і реєстр безпеки для екосистеми **Minecraft**. Він відстежує **270+ проектів** у **10 категоріях** — включаючи програми запуску, модифікації, пакети модифікацій, шейдери, пакети ресурсів, клієнти PvP/QoL, **128+ серверів, що відстежуються в реальному часі**, веб-сайти та творців — із прозорою перевіркою, посиланнями на вихідний код і нульовим примусовим входом.

Усі веб-переклади знаходяться в спеціальному сховищі підмодулів: **[BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikiAI/meowlab-lang-web)** (15 мов).

---

## Ключові характеристики

- **Реєстр безпеки та прозорість:** кожен проект чітко позначається як **Перевірений**, **Неперевірений** або **Небезпечний**, із статусом відкритого коду, ліцензією, країною походження та документально підтвердженими посиланнями на небезпечне програмне забезпечення.
- **128+ живих серверів Minecraft:** перевірка кількості гравців і MOTD у реальному часі, ліцензовані (Microsoft) проти офлайн/зламаних фільтрів і **Сортування онлайн в реальному часі**.
- **Вбудовані утиліти браузера (`/tools/`):** 100% клієнтська панель інструментів Minecraft — перевірка стану сервера, аналізатор журналу збоїв (`latest.log` / `crash-report`), генератор прапорів Aikar G1GC & Java 21+ ZGC JVM (`.bat` / `.sh`), калькулятор Nether Portal і Shulker та Skin/UUID Viewer — перекладено всіма 15 мовами.
- **Порівняння пліч-о-пліч (`/compare/`):** Порівнюйте програми запуску, модифікації або клієнти за безпекою, ліцензією на відкритий вихідний код, платформами та оцінками спільноти.
- **Децентралізовані огляди спільноти:** залишайте оцінки (`0–100`) і коментарі через **Проблеми GitHub**, **Проблеми GitLab** або **Discord OAuth** одним клацанням миші (насамперед конфіденційність, облікові записи не зберігаються в MeowLab).
- **15 мов:** українська (`uk`), англійська (`en`), німецька (`de`), польська (`pl`), білоруська (`be`), казахська (`kk`), чеська (`cs`), румунська (`ro`), молдавська (`mo`), угорська (`hu`), французька (`fr`), іспанська (`es`), турецька (`tr`), спрощена китайська (`zh`), і японська (`ja`).
- **Безсерверний бот Discord:** миттєві команди похилої риски (`/server`, `/safe`, `/top-servers`, `/meowlab`), що працюють на Cloudflare Workers із приватними/ефемерними відповідями та автоматично визначеною 15-мовною локалізацією.
- **MeowLab Tech:** каталог дочірнього програмного забезпечення на [tech.meowlab.fun](https://tech.meowlab.fun), що охоплює веб-переглядачі, інструменти розробника та настільні програми з відкритим кодом.

---

## Загальнодоступний відкритий API

MeowLab надає безкоштовний REST API без автентифікації з підтримкою CORS для програм запуску Minecraft (таких як XMCL), ботів і інструментів спільноти. Інтерактивна документація та ігровий майданчик: **[meowlab.fun/api/](https://meowlab.fun/api/)**

| Кінцева точка | Опис | Приклад параметрів |
| :--- | :--- | :--- |
| `GET /api/servers` | Перевірені сервери Minecraft з IP-адресою, режимом доступу, версіями, тегами, іконками та локалізованими описами | `?mode=license`, `?mode=offline`, `?lang=en`, `?compact=1`, `?q=skyblock` |
| `GET /api/safety` | Статус безпеки (`перевірено`, `неперевірено`, `небезпечно`), ліцензії та звіти про небезпеку для всіх проектів | `?status=dangerous`, `?category=launcher`, `?slug=tlauncher` |
| `GET /badge/:slug.svg` | Вбудований рейтинг SVG і значок списку для GitHub README | `https://meowlab.fun/badge/xmcl.svg` |

```bash
curl "https://meowlab.fun/api/servers?mode=license&lang=en&compact=1"
```

---

## Discord Bot

Бот MeowLab Discord працює безпосередньо на Cloudflare Workers (`POST /api/discord/interactions`) з ефемерними відповідями (видимими лише для абонента) і автоматичним виявленням 15 мов:

- `/server <query>` — підрахунок онлайн, режим доступу, версії, теги та піктограма сервера.
- `/safe <project>` — вердикт щодо безпеки, причини попередження, посилання на докази та безпечні альтернативи з відкритим кодом.
- `/top-servers [mode]` — Топ-10 серверів, відсортованих за кількістю гравців у реальному часі.
- `/meowlab` — швидкий огляд екосистеми та посилання.

Додатковий анімований демон присутності кота (потрібен Node.js 22+):

```bash
DISCORD_BOT_TOKEN="your_token" node KFQrncrqoiwqumrcqwoinrqwrcqwoiqwrqwoicuqwcmqwoemqwmcqw/presence.mjs
```

---

## Architecture & Tech Stack

- **Frontend:** [Astro](https://astro.build) генерація статичного сайту з швидкою фільтрацією на стороні клієнта, розбивкою на сторінки та гідратацією поточного стану.
- **Edge Runtime:** [Cloudflare Workers](https://workers.cloudflare.com/), що обслуговує статичні ресурси з Edge Caching, канонічними перенаправленнями 301, Public REST API, Discord OAuth Review Proxy і Discord Interactions.
- **Аналітика в реальному часі:** Cloudflare Durable Objects (SQLite) для переглядів проектів у реальному часі та лічильників переглядів у реальному часі.
- **Підмодуль перекладів:** [`meowlab-lang-web`](https://github.com/BanikikikikiAI/meowlab-lang-web) змонтовано на `./meowlab-lang-web/`:
  - `ui/<lang>.json` — Повний переклад інтерфейсу (15 мов)
  - `projects/<lang>.json` — Переклад слоганів, описів і функцій проекту (15 мовами)
  - `readme/README.<lang>.md` — Локалізована документація
- **Автоматизація:** GitHub Actions автоматично синхронізує огляди GitHub/GitLab, журнали змін випуску та статус творця YouTube.

---

## Місцевий розвиток

Клонуйте репозиторій **включаючи субмодуль перекладів**:

```bash
git clone --recurse-submodules https://github.com/BANSAFAn/meowproject.git
cd meowproject
npm install
npm run dev
```

Якщо ви вже клонували без `--recurse-submodules`:

```bash
git submodule update --init --recursive
```

Виробнича конструкція:

```bash
npm run build
```

---

## Сприяння

- **Надіслати проект:** Відкрийте [проблему GitHub](https://github.com/BANSAFAn/meowproject/issues/new/choose) або запит на отримання, додавши папку в `Meow/projects/<slug>/`.
- **Повідомте про небезпечне програмне забезпечення:** надішліть підтверджений фактами звіт через GitHub Issues, щоб ми могли попередити спільноту.
- **Покращте переклади:** надсилайте PR безпосередньо на [BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikiAI/meowlab-lang-web).

---

## Дзеркала та ліцензія

- **Основний репозиторій:** [GitHub (BANSAFAn/meowproject)](https://github.com/BANSAFAn/meowproject)
- **Дзеркало GitLab:** [GitLab (banernotfake/meowproject)](https://gitlab.com/banernotfake/meowproject)
- **Дзеркало Codeberg:** [Codeberg (Baneronetwo/meowlab)](https://codeberg.org/Baneronetwo/meowlab)
- **Repo Translations:** [GitHub (BanikikikikiAI/meowlab-lang-web)](https://github.com/BanikikikikiAI/meowlab-lang-web)
- **Ліцензія:** Розповсюджується згідно з **GNU General Public License v3.0 (GPL-3.0)**.