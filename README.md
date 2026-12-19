# MeowLab

[![EN](https://img.shields.io/badge/EN-English-2ea44f?style=flat-square)](./README.md)
[![UK](https://img.shields.io/badge/UK-Українська-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.uk.md)
[![DE](https://img.shields.io/badge/DE-Deutsch-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.de.md)
[![PL](https://img.shields.io/badge/PL-Polski-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.pl.md)
[![BE](https://img.shields.io/badge/BE-Беларуская-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.be.md)
[![KK](https://img.shields.io/badge/KK-Қазақша-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.kk.md)
[![CS](https://img.shields.io/badge/CS-Čeština-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.cs.md)
[![RO](https://img.shields.io/badge/RO-Română-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.ro.md)
[![MO](https://img.shields.io/badge/MO-Moldovenească-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.mo.md)
[![HU](https://img.shields.io/badge/HU-Magyar-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.hu.md)
[![FR](https://img.shields.io/badge/FR-Français-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.fr.md)
[![ES](https://img.shields.io/badge/ES-Español-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.es.md)
[![TR](https://img.shields.io/badge/TR-Türkçe-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.tr.md)
[![ZH](https://img.shields.io/badge/ZH-简体中文-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.zh.md)
[![JA](https://img.shields.io/badge/JA-日本語-0ea5e9?style=flat-square)](./RIDMI-MEOW-I18N/README.ja.md)

[![Website](https://img.shields.io/badge/Website-meowlab.fun-f59e0b?style=for-the-badge&logo=googlechrome&logoColor=white)](https://meowlab.fun)
[![MeowLab Tech](https://img.shields.io/badge/Catalog-tech.meowlab.fun-3b82f6?style=for-the-badge)](https://tech.meowlab.fun)
[![Open API](https://img.shields.io/badge/Open_API-meowlab.fun%2Fapi-22c55e?style=for-the-badge)](https://meowlab.fun/api/)
[![Discord](https://img.shields.io/badge/Community-Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.com/invite/FEyMjn3mtA)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-181717?style=for-the-badge)](./LICENSE)

```text
  ╱|、
(˚ˎ 。7  
 |、˜〵          
 じしˍ,)ノ
```

![MeowLab Global Alpha](./public/banner-alpha.jpg)

## Overview

**MeowLab** ([meowlab.fun](https://meowlab.fun)) is an open-source, community-driven catalog and safety registry for the **Minecraft** ecosystem. It tracks **270+ projects** across **10 categories** — including launchers, mods, modpacks, shaders, resource packs, PvP/QoL clients, **128+ live-monitored servers**, websites, and creators — with transparent verification, source-code links, and zero forced logins.

All web translations live in a dedicated submodule repository: **[BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web)** (15 languages).

---

## Key Features

- **Safety Registry & Transparency:** Every project is clearly labeled as **Verified**, **Unverified**, or **Dangerous**, with open-source status, license, country of origin, and documented evidence links for unsafe software.
- **128+ Live Minecraft Servers:** Real-time player count & MOTD checks, licensed (Microsoft) vs. offline/cracked filters, and **Live Online sorting**.
- **Built-in Browser Utilities (`/tools/`):** 100% client-side Minecraft toolbox — Server Status Checker, Crash Log Analyzer (`latest.log` / `crash-report`), Aikar's G1GC & Java 21+ ZGC JVM Flags Generator (`.bat` / `.sh`), Nether Portal & Shulker Calculator, and Skin/UUID Viewer — translated into all 15 languages.
- **Side-by-Side Comparison (`/compare/`):** Compare launchers, mods, or clients by safety, open-source license, platforms, and community ratings.
- **Decentralized Community Reviews:** Leave ratings (`0–100`) and comments via **GitHub Issues**, **GitLab Issues**, or 1-click **Discord OAuth** (privacy-first, no accounts stored on MeowLab).
- **15 Languages:** Ukrainian (`uk`), English (`en`), German (`de`), Polish (`pl`), Belarusian (`be`), Kazakh (`kk`), Czech (`cs`), Romanian (`ro`), Moldovan (`mo`), Hungarian (`hu`), French (`fr`), Spanish (`es`), Turkish (`tr`), Simplified Chinese (`zh`), and Japanese (`ja`).
- **Serverless Discord Bot:** Instant slash commands (`/server`, `/safe`, `/top-servers`, `/meowlab`) running on Cloudflare Workers with private/ephemeral replies and auto-detected 15-language localization.
- **MeowLab Tech:** Sister software catalog at [tech.meowlab.fun](https://tech.meowlab.fun) covering browsers, developer tools, and open-source desktop apps.

---

## Public Open API

MeowLab provides a free, zero-auth, CORS-enabled REST API for Minecraft launchers (such as XMCL), bots, and community tools. Interactive documentation and playground: **[meowlab.fun/api/](https://meowlab.fun/api/)**

| Endpoint | Description | Example Parameters |
| :--- | :--- | :--- |
| `GET /api/servers` | Verified Minecraft servers with IP, access mode, versions, tags, icons, and localized descriptions | `?mode=license`, `?mode=offline`, `?lang=en`, `?compact=1`, `?q=skyblock` |
| `GET /api/safety` | Safety status (`verified`, `unverified`, `dangerous`), licenses, and danger reports for all projects | `?status=dangerous`, `?category=launcher`, `?slug=tlauncher` |
| `GET /badge/:slug.svg` | Embeddable SVG rating & listing badge for GitHub READMEs | `https://meowlab.fun/badge/xmcl.svg` |

```bash
curl "https://meowlab.fun/api/servers?mode=license&lang=en&compact=1"
```

---

## Discord Bot

The MeowLab Discord Bot runs directly on Cloudflare Workers (`POST /api/discord/interactions`) with ephemeral replies (visible only to the caller) and automatic 15-language detection:

- `/server <query>` — Live online count, access mode, versions, tags, and server icon.
- `/safe <project>` — Safety verdict, warning reasons, evidence links, and safe open-source alternatives.
- `/top-servers [mode]` — Top 10 servers sorted by real-time player count.
- `/meowlab` — Quick ecosystem overview and links.

Optional animated cat presence daemon (requires Node.js 22+):

```bash
DISCORD_BOT_TOKEN="your_token" node KFQrncrqoiwqumrcqwoinrqwrcqwoiqwrqwoicuqwcmqwoemqwmcqw/presence.mjs
```

---

## Architecture & Tech Stack

- **Frontend:** [Astro](https://astro.build) static site generation with fast client-side filtering, pagination, and live status hydration.
- **Edge Runtime:** [Cloudflare Workers](https://workers.cloudflare.com/) serving static assets with Edge Caching, `301` canonical redirects, Public REST API, Discord OAuth review proxy, and Discord Interactions.
- **Live Analytics:** Cloudflare Durable Objects (SQLite) for real-time project views and live viewer counters.
- **Translations Submodule:** [`meowlab-lang-web`](https://github.com/BanikikikikiAI/meowlab-lang-web) mounted at `./meowlab-lang-web/`:
  - `ui/<lang>.json` — Full interface translations (15 languages)
  - `projects/<lang>.json` — Translated project taglines, descriptions, and features (15 languages)
  - `readme/README.<lang>.md` — Localized documentation
- **Automation:** GitHub Actions syncs GitHub/GitLab reviews, release changelogs, and YouTube creator status automatically.

---

## Local Development

Clone the repository **including the translations submodule**:

```bash
git clone --recurse-submodules https://github.com/BANSAFAn/meowproject.git
cd meowproject
npm install
npm run dev
```

If you already cloned without `--recurse-submodules`:

```bash
git submodule update --init --recursive
```

Production build:

```bash
npm run build
```

---

## Contributing

- **Submit a Project:** Open a [GitHub Issue](https://github.com/BANSAFAn/meowproject/issues/new/choose) or Pull Request adding a folder under `Meow/projects/<slug>/`.
- **Report Dangerous Software:** Submit an evidence-backed report via GitHub Issues so we can warn the community.
- **Improve Translations:** Submit PRs directly to [BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web).

---

## Mirrors & License

- **Primary Repository:** [GitHub (BANSAFAn/meowproject)](https://github.com/BANSAFAn/meowproject)
- **GitLab Mirror:** [GitLab (banernotfake/meowproject)](https://gitlab.com/banernotfake/meowproject)
- **Codeberg Mirror:** [Codeberg (Baneronetwo/meowlab)](https://codeberg.org/Baneronetwo/meowlab)
- **Translations Repo:** [GitHub (BanikikikikiAI/meowlab-lang-web)](https://github.com/BanikikikikiAI/meowlab-lang-web)
- **License:** Distributed under the **GNU General Public License v3.0 (GPL-3.0)**.
