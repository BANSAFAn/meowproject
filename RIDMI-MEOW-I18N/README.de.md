# MeowLab

[![EN](https://img.shields.io/badge/EN-English-0ea5e9?style=flat-square)](../README.md)
[![UK](https://img.shields.io/badge/UK-Українська-0ea5e9?style=flat-square)](./README.uk.md)
[![DE](https://img.shields.io/badge/DE-Deutsch-2ea44f?style=flat-square)](./README.de.md)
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

## Übersicht

**MeowLab** ([meowlab.fun](https://meowlab.fun)) ist ein quelloffener, von der Community betriebener Katalog und ein Sicherheitsregister für das **Minecraft**-Ökosystem. Es verfolgt **270+ Projekte** in **10 Kategorien** – einschließlich Launcher, Mods, Modpacks, Shader, Ressourcenpakete, PvP/QoL-Clients, **128+ live überwachte Server**, Websites und Ersteller – mit transparenter Überprüfung, Quellcode-Links und ohne erzwungene Anmeldungen.

Alle Webübersetzungen befinden sich in einem speziellen Submodul-Repository: **[BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web)** (15 Sprachen).

---

## Hauptmerkmale

- **Sicherheitsregister und Transparenz:** Jedes Projekt ist eindeutig als **Verifiziert**, **Unverifiziert** oder **Gefährlich** gekennzeichnet, mit Open-Source-Status, Lizenz, Herkunftsland und dokumentierten Beweislinks für unsichere Software.
- **Über 128 Live-Minecraft-Server:** Spieleranzahl und MOTD-Überprüfungen in Echtzeit, lizenzierte (Microsoft) vs. Offline-/Cracked-Filter und **Live-Online-Sortierung**.
- **Integrierte Browser-Dienstprogramme (`/tools/`):** 100 % clientseitige Minecraft-Toolbox – Serverstatus-Checker, Crash-Log-Analysator (`latest.log` / `crash-report`), Aikars G1GC & Java 21+ ZGC JVM Flags Generator (`.bat` / `.sh`), Nether Portal & Shulker-Rechner und Skin/UUID-Viewer – übersetzt in alle 15 Sprachen.
- **Direkter Vergleich (`/compare/`):** Vergleichen Sie Launcher, Mods oder Clients nach Sicherheit, Open-Source-Lizenz, Plattformen und Community-Bewertungen.
- **Dezentrale Community-Bewertungen:** Hinterlassen Sie Bewertungen („0–100“) und Kommentare über **GitHub Issues**, **GitLab Issues** oder 1-Klick **Discord OAuth** (Datenschutz geht vor, keine Konten werden auf MeowLab gespeichert).
- **15 Sprachen:** Ukrainisch (`uk`), Englisch (`en`), Deutsch (`de`), Polnisch (`pl`), Weißrussisch (`be`), Kasachisch (`kk`), Tschechisch (`cs`), Rumänisch (`ro`), Moldauisch (`mo`), Ungarisch (`hu`), Französisch (`fr`), Spanisch (`es`), Türkisch (`tr`), vereinfachtes Chinesisch (`zh`) und Japanisch (`ja`).
- **Serverloser Discord-Bot:** Sofortige Slash-Befehle („/server“, „/safe“, „/top-servers“, „/meowlab“), die auf Cloudflare Workers mit privaten/flüchtigen Antworten und automatisch erkannter 15-Sprachen-Lokalisierung ausgeführt werden.
- **MeowLab Tech:** Schwestersoftwarekatalog unter [tech.meowlab.fun](https://tech.meowlab.fun) mit Browsern, Entwicklertools und Open-Source-Desktop-Apps.

---

## Öffentliche offene API

MeowLab bietet eine kostenlose, CORS-fähige REST-API ohne Authentifizierung für Minecraft-Launcher (wie XMCL), Bots und Community-Tools. Interaktive Dokumentation und Spielplatz: **[meowlab.fun/api/](https://meowlab.fun/api/)**

| Endpunkt | Beschreibung | Beispielparameter |
| :--- | :--- | :--- |
| `GET /api/servers` | Verifizierte Minecraft-Server mit IP, Zugriffsmodus, Versionen, Tags, Symbolen und lokalisierten Beschreibungen | `?mode=license`, `?mode=offline`, `?lang=en`, `?compact=1`, `?q=skyblock` |
| `GET /api/safety` | Sicherheitsstatus („verifiziert“, „nicht verifiziert“, „gefährlich“), Lizenzen und Gefahrenberichte für alle Projekte | `?status=gefährlich`, `?category=launcher`, `?slug=tlauncher` |
| `GET /badge/:slug.svg` | Einbettbares SVG-Bewertungs- und Auflistungsabzeichen für GitHub-READMEs | `https://meowlab.fun/badge/xmcl.svg` |

```bash
curl "https://meowlab.fun/api/servers?mode=license&lang=en&compact=1"
```

---

## Discord Bot

Der MeowLab Discord Bot läuft direkt auf Cloudflare Workern („POST /api/discord/interactions“) mit kurzlebigen Antworten (nur für den Anrufer sichtbar) und automatischer 15-Sprachen-Erkennung:

- „/server <Abfrage>“ – Live-Online-Zählung, Zugriffsmodus, Versionen, Tags und Serversymbol.
- „/safe <Projekt>“ – Sicherheitsurteil, Warngründe, Beweislinks und sichere Open-Source-Alternativen.
- „/top-servers [mode]“ – Die 10 besten Server, sortiert nach Spieleranzahl in Echtzeit.
- „/meowlab“ – Kurzübersicht über das Ökosystem und Links.

Optionaler Daemon für animierte Katzenpräsenz (erfordert Node.js 22+):

```bash
DISCORD_BOT_TOKEN="your_token" node KFQrncrqoiwqumrcqwoinrqwrcqwoiqwrqwoicuqwcmqwoemqwmcqw/presence.mjs
```

---

## Architektur- und Technologie-Stack

- **Frontend:** [Astro](https://astro.build) statische Site-Generierung mit schneller clientseitiger Filterung, Paginierung und Live-Status-Hydratierung.
- **Edge Runtime:** [Cloudflare Workers](https://workers.cloudflare.com/) stellt statische Assets mit Edge Caching, kanonischen „301“-Weiterleitungen, öffentlicher REST-API, Discord OAuth-Überprüfungs-Proxy und Discord-Interaktionen bereit.
- **Live Analytics:** Cloudflare Durable Objects (SQLite) für Echtzeit-Projektansichten und Live-Viewer-Zähler.
- **Übersetzungs-Submodul:** [`meowlab-lang-web`](https://github.com/BanikikikikiAI/meowlab-lang-web) gemountet unter `./meowlab-lang-web/`:
  - „ui/<lang>.json“ – Vollständige Schnittstellenübersetzungen (15 Sprachen)
  - „projects/<lang>.json“ – Übersetzte Projekt-Slogans, Beschreibungen und Funktionen (15 Sprachen)
  - „readme/README.<lang>.md“ – Lokalisierte Dokumentation
- **Automatisierung:** GitHub Actions synchronisiert GitHub/GitLab-Rezensionen, Release-Änderungsprotokolle und den YouTube-Erstellerstatus automatisch.

---

## Lokale Entwicklung

Klonen Sie das Repository **einschließlich des Übersetzungs-Submoduls**:

```bash
git clone --recurse-submodules https://github.com/BANSAFAn/meowproject.git
cd meowproject
npm install
npm run dev
```

Wenn Sie bereits ohne „--recurse-submodules“ geklont haben:

```bash
git submodule update --init --recursive
```

Produktionsaufbau:

```bash
npm run build
```

---

## Mitwirken

- **Ein Projekt einreichen:** Öffnen Sie ein [GitHub Issue](https://github.com/BANSAFAn/meowproject/issues/new/choose) oder einen Pull Request und fügen Sie einen Ordner unter „Meow/projects/<slug>/“ hinzu.
- **Gefährliche Software melden:** Senden Sie einen evidenzbasierten Bericht über GitHub Issues, damit wir die Community warnen können.
- **Übersetzungen verbessern:** Senden Sie PRs direkt an [BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web).

---

## Spiegel & Lizenz

- **Primäres Repository:** [GitHub (BANSAFAn/meowproject)](https://github.com/BANSAFAn/meowproject)
- **GitLab Mirror:** [GitLab (banernotfake/meowproject)](https://gitlab.com/banernotfake/meowproject)
- **Codeberg Mirror:** [Codeberg (Baneronetwo/meowlab)](https://codeberg.org/Baneronetwo/meowlab)
- **Übersetzungs-Repo:** [GitHub (BanikikikikiAI/meowlab-lang-web)](https://github.com/BanikikikikiAI/meowlab-lang-web)
- **Lizenz:** Verteilt unter der **GNU General Public License v3.0 (GPL-3.0)**.