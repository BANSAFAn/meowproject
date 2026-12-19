# MeowLab

[![EN](https://img.shields.io/badge/EN-English-0ea5e9?style=flat-square)](../README.md)
[![UK](https://img.shields.io/badge/UK-Українська-0ea5e9?style=flat-square)](./README.uk.md)
[![DE](https://img.shields.io/badge/DE-Deutsch-0ea5e9?style=flat-square)](./README.de.md)
[![PL](https://img.shields.io/badge/PL-Polski-0ea5e9?style=flat-square)](./README.pl.md)
[![BE](https://img.shields.io/badge/BE-Беларуская-0ea5e9?style=flat-square)](./README.be.md)
[![KK](https://img.shields.io/badge/KK-Қазақша-0ea5e9?style=flat-square)](./README.kk.md)
[![CS](https://img.shields.io/badge/CS-Čeština-0ea5e9?style=flat-square)](./README.cs.md)
[![RO](https://img.shields.io/badge/RO-Română-0ea5e9?style=flat-square)](./README.ro.md)
[![MO](https://img.shields.io/badge/MO-Moldovenească-0ea5e9?style=flat-square)](./README.mo.md)
[![HU](https://img.shields.io/badge/HU-Magyar-2ea44f?style=flat-square)](./README.hu.md)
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

## Áttekintés

A **MeowLab** ([meowlab.fun](https://meowlab.fun)) egy nyílt forráskódú, közösségvezérelt katalógus és biztonsági nyilvántartás a **Minecraft** ökoszisztémához. **270+ projektet** követ nyomon **10 kategóriában** – beleértve az indítókat, modokat, modpackokat, shadereket, erőforrás-csomagokat, PvP/QoL klienseket, **128+ élő monitorozású szervert**, webhelyet és alkotót – átlátható ellenőrzéssel, forráskód-hivatkozásokkal és nulla kötelező bejelentkezéssel.

Az összes webes fordítás egy dedikált almodul-tárban található: **[BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web)** (15 nyelven).

---

## Főbb jellemzők

- **Biztonsági nyilvántartás és átláthatóság:** Minden projekt egyértelműen **ellenőrzött**, **ellenőrzött** vagy **veszélyes** címkével van ellátva, nyílt forráskóddal, licenccel, származási országgal és dokumentált hivatkozásokkal a nem biztonságos szoftverekre vonatkozóan.
- **128+ élő Minecraft szerver:** Valós idejű játékosszám és MOTD-ellenőrzés, licencelt (Microsoft) és offline/feltört szűrők, valamint **Élő online rendezés**.
- **Beépített böngésző segédprogramok (`/tools/`):** 100%-ban kliensoldali Minecraft eszköztár — Szerver állapotellenőrző, összeomlási naplóelemző (`latest.log` / `crash-report`), Aikar's G1GC & Java 21+ ZGC JVM Flags Generator, /`Nether. Portalbat`. Számológép és Skin/UUID Viewer – mind a 15 nyelvre lefordítva.
- **Egymás melletti összehasonlítás (`/compare/`):** Hasonlítsa össze az indítókat, modokat vagy klienseket biztonság, nyílt forráskódú licenc, platformok és közösségi értékelések alapján.
- **Decentralizált közösségi értékelések:** Hagyjon értékeléseket (`0–100`) és megjegyzéseket a **GitHub-problémák**, **GitLab-problémák** vagy 1-kattintásos **Discord OAuth** oldalon (első az adatvédelem, a MeowLab nem tárol fiókokat).
- **15 Nyelvek:** ukrán (uk), angol (en), német (de), lengyel (pl), fehérorosz (be), kazah (kk), cseh (cs), román (ro), moldovai (mo), magyar (hu), francia (fr), spanyol (es), török ​​(tr (), zh) kínai.
- **Serverless Discord Bot:** Azonnali perjel parancsok ("/server", "/safe", "/top-servers", "/meowlab"), amelyek a Cloudflare Workers rendszeren futnak privát/tünetes válaszokkal és automatikusan észlelt 15 nyelvű lokalizációval.
- **MeowLab Tech:** Testvérszoftver-katalógus a [tech.meowlab.fun](https://tech.meowlab.fun) webhelyen, amely böngészőket, fejlesztői eszközöket és nyílt forráskódú asztali alkalmazásokat tartalmaz.

---

## Nyilvános nyílt API

A MeowLab ingyenes, nulla hitelesítésű, CORS-kompatibilis REST API-t biztosít a Minecraft indítóprogramokhoz (például XMCL), robotokhoz és közösségi eszközökhöz. Interaktív dokumentáció és játszótér: **[meowlab.fun/api/](https://meowlab.fun/api/)**

| Végpont | Leírás | Példa paraméterek |
| :--- | :--- | :--- |
| `GET /api/servers` | Ellenőrzött Minecraft szerverek IP-vel, hozzáférési móddal, verziókkal, címkékkel, ikonokkal és lokalizált leírásokkal | `?mode=license`, `?mode=offline`, `?lang=en`, `?compact=1`, `?q=skyblock` |
| `GET /api/safety` | Biztonsági állapot ("ellenőrzött", "ellenőrizetlen", "veszélyes"), engedélyek és veszélyjelentések minden projektre vonatkozóan | `?status=veszélyes`, `?category=launcher`, `?slug=tlauncher` |
| `GET /badge/:slug.svg` | Beágyazható SVG-besorolási és listázási jelvény GitHub README-khoz | `https://meowlab.fun/badge/xmcl.svg` |

```bash
curl "https://meowlab.fun/api/servers?mode=license&lang=en&compact=1"
```

---

## Discord Bot

A MeowLab Discord Bot közvetlenül a Cloudflare Workers-en ("POST /api/discord/interactions") fut efemer válaszokkal (csak a hívó számára látható) és automatikus 15 nyelvű észleléssel:

- `/server <query>` – Élő online számlálás, hozzáférési mód, verziók, címkék és szerver ikon.
- `/safe <project>` – Biztonsági ítélet, figyelmeztető okok, bizonyíték hivatkozások és biztonságos nyílt forráskódú alternatívák.
- "/top-servers [mód]" — A 10 legjobb szerver valós idejű játékosok száma alapján rendezve.
- "/meowlab" – Gyors ökoszisztéma áttekintés és hivatkozások.

Opcionális animált macskajelenléti démon (Node.js 22+ szükséges):

```bash
DISCORD_BOT_TOKEN="your_token" node KFQrncrqoiwqumrcqwoinrqwrcqwoiqwrqwoicuqwcmqwoemqwmcqw/presence.mjs
```

---

## Architecture & Tech Stack

- **Frontend:** [Astro](https://astro.build) statikus webhelygenerálás gyors kliensoldali szűréssel, lapozással és élő állapot-hidratálással.
- **Edge Runtime:** [Cloudflare Workers](https://workers.cloudflare.com/) statikus eszközök kiszolgálása Edge gyorsítótárazással, 301-es kanonikus átirányításokkal, nyilvános REST API-val, Discord OAuth felülvizsgálati proxyval és Discord Interactions funkcióval.
- **Élő elemzés:** Cloudflare Durable Objects (SQLite) a valós idejű projektnézetekhez és az élő nézők számlálóihoz.
- **Fordítási almodul:** [`meowlab-lang-web`](https://github.com/BanikikikikiAI/meowlab-lang-web) a `./meowlab-lang-web/` címre felszerelve:
  - "ui/<lang>.json" - Teljes felület fordítások (15 nyelven)
  - `projects/<lang>.json` – Lefordított projektek szlogenjei, leírásai és szolgáltatásai (15 nyelven)
  - `readme/README.<lang>.md` – Lokalizált dokumentáció
- **Automatizálás:** A GitHub Actions automatikusan szinkronizálja a GitHub/GitLab véleményeket, a kiadási változásnaplókat és a YouTube alkotói állapotát.

---

## Helyi fejlesztés

A tár klónozása **beleértve a fordítási almodult**:

```bash
git clone --recurse-submodules https://github.com/BANSAFAn/meowproject.git
cd meowproject
npm install
npm run dev
```

Ha már klónozott "--recurse-submodules" nélkül:

```bash
git submodule update --init --recursive
```

Gyártási felépítés:

```bash
npm run build
```

---

## Hozzájárulás

- **Projekt benyújtása:** Nyisson meg egy [GitHub-problémát] (https://github.com/BANSAFan/meowproject/issues/new/choose) vagy kérjen lekérést, és adjon hozzá egy mappát a „Meow/projects/<slug>/” alatt.
- **Veszélyes szoftver bejelentése:** Nyújtson be bizonyítékokkal alátámasztott jelentést a GitHub Issues oldalon, hogy figyelmeztesse a közösséget.
- **A fordítások javítása:** Közvetlenül a [BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web) címre küldje be a PR-okat.

---

## Tükrök és jogosítvány

- **Elsődleges adattár:** [GitHub (BANSAFan/meowproject)](https://github.com/BANSAFan/meowproject)
- **GitLab Mirror:** [GitLab (banernotfake/meowproject)](https://gitlab.com/banernotfake/meowproject)
- **Codeberg Mirror:** [Codeberg (Baneronetwo/meowlab)](https://codeberg.org/Baneronetwo/meowlab)
- **Translations Repo:** [GitHub (BanikikikikiAI/meowlab-lang-web)](https://github.com/BanikikikikiAI/meowlab-lang-web)
- **Licenc:** A **GNU General Public License v3.0 (GPL-3.0)** alatt terjesztve.