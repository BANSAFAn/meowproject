# MeowLab

[![EN](https://img.shields.io/badge/EN-English-0ea5e9?style=flat-square)](../README.md)
[![UK](https://img.shields.io/badge/UK-Українська-0ea5e9?style=flat-square)](./README.uk.md)
[![DE](https://img.shields.io/badge/DE-Deutsch-0ea5e9?style=flat-square)](./README.de.md)
[![PL](https://img.shields.io/badge/PL-Polski-0ea5e9?style=flat-square)](./README.pl.md)
[![BE](https://img.shields.io/badge/BE-Беларуская-0ea5e9?style=flat-square)](./README.be.md)
[![KK](https://img.shields.io/badge/KK-Қазақша-0ea5e9?style=flat-square)](./README.kk.md)
[![CS](https://img.shields.io/badge/CS-Čeština-2ea44f?style=flat-square)](./README.cs.md)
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

## Přehled

**MeowLab** ([meowlab.fun](https://meowlab.fun)) je open source komunitou řízený katalog a bezpečnostní registr pro ekosystém **Minecraft**. Sleduje **270+ projektů** v **10 kategoriích** – včetně launcherů, modů, modpacků, shaderů, zdrojových balíčků, PvP/QoL klientů, **128+ živě monitorovaných serverů**, webových stránek a tvůrců – s transparentním ověřením, odkazy na zdrojový kód a nulovým vynuceným přihlašováním.

Všechny webové překlady jsou k dispozici ve vyhrazeném úložišti submodulů: **[BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web)** (15 jazyků).

---

## Klíčové vlastnosti

- **Bezpečnostní registr a transparentnost:** Každý projekt je jasně označen jako **Ověřený**, **Neověřený** nebo **Nebezpečný** se statusem open source, licencí, zemí původu a zdokumentovanými důkazními odkazy na nebezpečný software.
- **128+ Live Minecraft serverů:** Počet hráčů v reálném čase a kontroly MOTD, licencované (Microsoft) vs. offline/cracked filtry a **Live Online třídění**.
- **Vestavěné nástroje prohlížeče (`/tools/`):** 100% sada nástrojů Minecraft na straně klienta — Kontrola stavu serveru, Analyzátor protokolu Crash (`latest.log` / `Crash-report`), Aikar's G1GC & Java 21+ ZGC JVM Flags Generator (`.shculal Shullator` a `.shculal`, / `.shculal` / `l` Skin/UUID Viewer — přeloženo do všech 15 jazyků.
- **Side-by-Side Comparison (`/compare/`):** Porovnejte launchery, mody nebo klienty podle bezpečnosti, open source licence, platforem a hodnocení komunity.
- **Recenze z decentralizované komunity:** Zanechte hodnocení (`0–100`) a komentáře prostřednictvím **Problémy s GitHub**, **Problémy s GitLab** nebo jedním kliknutím **Discord OAuth** (ochrana soukromí, na MeowLab nejsou uloženy žádné účty).
- **15 jazyků:** ukrajinština (`uk`), angličtina (`en`), němčina (`de`), polština (`pl`), běloruština (`be`), kazašština (`kk`), čeština (`cs`), rumunština (`ro`), moldavština (`mo`), maďarština (`hu`), francouzština (`fr`), španělština (`es`), turečtina (`zh`), japonština`, zjednodušená turečtina (`zh`), zjednodušená).
- **Serverless Discord Bot:** Okamžité příkazy lomítka (`/server`, `/safe`, `/top-servers`, `/meowlab`) běžící na Cloudflare Workers se soukromými/dočasnými odpověďmi a automaticky detekovanou 15jazyčnou lokalizací.
– **MeowLab Tech:** Sesterský softwarový katalog na [tech.meowlab.fun](https://tech.meowlab.fun) pokrývající prohlížeče, vývojářské nástroje a open source desktopové aplikace.

---

## Public Open API

MeowLab poskytuje bezplatné REST API s nulovým ověřením a povoleným CORS pro spouštěče Minecraftu (jako je XMCL), roboty a komunitní nástroje. Interaktivní dokumentace a hřiště: **[meowlab.fun/api/](https://meowlab.fun/api/)**

| Koncový bod | Popis | Příklad Parametry |
| :--- | :--- | :--- |
| `GET /api/servers` | Ověřené servery Minecraft s IP, režimem přístupu, verzemi, značkami, ikonami a lokalizovanými popisy | `?mode=licence`, `?mode=offline`, `?lang=cs`, `?compact=1`, `?q=skyblock` |
| `GET /api/safety` | Stav bezpečnosti (`ověřeno`, `neověřeno`, `nebezpečné`), licence a zprávy o nebezpečí pro všechny projekty | `?status=dangerous`, `?category=launcher`, `?slug=tlauncher` |
| `GET /badge/:slug.svg` | Vložitelné hodnocení SVG a odznak zápisu pro GitHub README | `https://meowlab.fun/badge/xmcl.svg` |

```bash
curl "https://meowlab.fun/api/servers?mode=license&lang=en&compact=1"
```

---

## Discord Bot

MeowLab Discord Bot běží přímo na Cloudflare Workers (`POST /api/discord/interactions`) s pomíjivými odpověďmi (viditelnými pouze pro volajícího) a automatickou detekcí v 15 jazycích:

- `/server <dotaz>` — Aktuální počet online, režim přístupu, verze, značky a ikona serveru.
- `/safe <projekt>` — Bezpečnostní verdikt, důvody varování, odkazy na důkazy a bezpečné alternativy open source.
- `/top-servers [režim]` — Top 10 serverů seřazených podle počtu hráčů v reálném čase.
- `/meowlab` — Rychlý přehled ekosystémů a odkazy.

Volitelný animovaný démon přítomnosti kočky (vyžaduje Node.js 22+):

```bash
DISCORD_BOT_TOKEN="your_token" node KFQrncrqoiwqumrcqwoinrqwrcqwoiqwrqwoicuqwcmqwoemqwmcqw/presence.mjs
```

---

## Architecture & Tech Stack

- **Frontend:** [Astro](https://astro.build) generování statického webu s rychlým filtrováním na straně klienta, stránkováním a hydratací aktuálního stavu.
- **Edge Runtime:** [Cloudflare Workers](https://workers.cloudflare.com/) obsluhující statické prostředky pomocí Edge Caching, `301` kanonických přesměrování, Public REST API, Discord OAuth review proxy a Discord Interactions.
- **Live Analytics:** Cloudflare Durable Objects (SQLite) pro zobrazení projektů v reálném čase a počítadla živých diváků.
- **Podmodul překladů:** [`meowlab-lang-web`](https://github.com/BanikikikikiAI/meowlab-lang-web) připojený na `./meowlab-lang-web/`:
  - `ui/<lang>.json` — Úplné překlady rozhraní (15 jazyků)
  - `projects/<lang>.json` — Přeložené slogany projektu, popisy a funkce (15 jazyků)
  - `readme/README.<lang>.md` — Lokalizovaná dokumentace
- **Automatizace:** Akce GitHub automaticky synchronizují recenze GitHub/GitLab, seznamy změn vydání a stav tvůrců YouTube.

---

## Místní rozvoj

Klonujte úložiště **včetně submodulu překladů**:

```bash
git clone --recurse-submodules https://github.com/BANSAFAn/meowproject.git
cd meowproject
npm install
npm run dev
```

Pokud jste již klonovali bez `--recurse-submodules`:

```bash
git submodule update --init --recursive
```

Produkční sestavení:

```bash
npm run build
```

---

## Přispívání

- **Odeslat projekt:** Otevřete [vydání na GitHubu](https://github.com/BANSAFAn/meowproject/issues/new/choose) nebo vytáhněte žádost o přidání složky pod `Meow/projects/<slug>/`.
- **Nahlásit nebezpečný software:** Odešlete zprávu podloženou důkazy prostřednictvím GitHub Issues, abychom mohli varovat komunitu.
- **Vylepšení překladů:** Odešlete PR přímo na [BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web).

---

## Zrcadla a licence

- **Primární úložiště:** [GitHub (BANSAFAn/meowproject)](https://github.com/BANSAFAn/meowproject)
- **GitLab Mirror:** [GitLab (banernotfake/meowproject)](https://gitlab.com/banernotfake/meowproject)
- **Codeberg Mirror:** [Codeberg (Baneronetwo/meowlab)](https://codeberg.org/Baneronetwo/meowlab)
- **Repo překladů:** [GitHub (BanikikikikiAI/meowlab-lang-web)](https://github.com/BanikikikikiAI/meowlab-lang-web)
- **Licence:** Distribuováno pod **GNU General Public License v3.0 (GPL-3.0)**.