# MeowLab

[![EN](https://img.shields.io/badge/EN-English-0ea5e9?style=flat-square)](../README.md)
[![UK](https://img.shields.io/badge/UK-Українська-0ea5e9?style=flat-square)](./README.uk.md)
[![DE](https://img.shields.io/badge/DE-Deutsch-0ea5e9?style=flat-square)](./README.de.md)
[![PL](https://img.shields.io/badge/PL-Polski-0ea5e9?style=flat-square)](./README.pl.md)
[![BE](https://img.shields.io/badge/BE-Беларуская-0ea5e9?style=flat-square)](./README.be.md)
[![KK](https://img.shields.io/badge/KK-Қазақша-0ea5e9?style=flat-square)](./README.kk.md)
[![CS](https://img.shields.io/badge/CS-Čeština-0ea5e9?style=flat-square)](./README.cs.md)
[![RO](https://img.shields.io/badge/RO-Română-2ea44f?style=flat-square)](./README.ro.md)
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

## Prezentare generală

**MeowLab** ([meowlab.fun](https://meowlab.fun)) este un catalog și un registru de siguranță open source, condus de comunitate, pentru ecosistemul **Minecraft**. Urmărește **270+ proiecte** în **10 categorii** – inclusiv lansatoare, mod-uri, modpack-uri, shadere, pachete de resurse, clienți PvP/QoL, **128+ servere monitorizate live**, site-uri web și creatori – cu verificare transparentă, link-uri la codul sursă și zero autentificări forțate.

Toate traducerile web trăiesc într-un depozit de submodule dedicat: **[BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web)** (15 limbi).

---

## Caracteristici cheie

- **Registrul de siguranță și transparență:** Fiecare proiect este etichetat în mod clar ca **Verificat**, **Neverificat** sau **Periculos**, cu statut open-source, licență, țara de origine și link-uri de dovezi documentate pentru software nesigur.
- **128+ servere Minecraft live:** Număr de jucători în timp real și verificări MOTD, filtre licențiate (Microsoft) vs. offline/crăcate și **sortare online live**.
- **Utilități de browser încorporate (`/tools/`):** Cutie de instrumente Minecraft 100% pe partea client - Verificator de stare a serverului, Analizor de jurnal de blocare (`latest.log` / `crash-report`), Generatorul de steaguri JVM ZGC de Aikar G1GC și Java 21+ (`.bat` / Calculator Nether, Portal și Shuer`/Vizualizare UUer) tradus în toate cele 15 limbi.
- **Comparație alăturată (`/compare/`):** Comparați lansatoarele, modurile sau clienții în funcție de siguranță, licență open-source, platforme și evaluări ale comunității.
- **Recenzii descentralizate ale comunității:** lăsați evaluări (`0–100`) și comentarii prin **Probleme GitHub**, **Probleme GitLab** sau **Discord OAuth** cu un singur clic (în primul rând confidențialitatea, fără conturi stocate pe MeowLab).
- **15 limbi:** ucraineană (`uk`), engleză (`en`), germană (`de`), poloneză (`pl`), belarusă (`be`), kazah (`kk`), cehă (`cs`), română (`ro`), moldovenească (`mo`), maghiară (`hu`), franceză (`fr`), spaniolă (`es`), turcă (`tr``), chineză simplificată (`tr`), chineză simplificată (`tr`).`
- **Serverless Discord Bot:** Comenzi oblice instant (`/server`, `/safe`, `/top-servers`, `/meowlab`) care rulează pe Cloudflare Workers cu răspunsuri private/efemere și localizare în 15 limbi detectată automat.
- **MeowLab Tech:** Catalog de software surori la [tech.meowlab.fun](https://tech.meowlab.fun) care acoperă browsere, instrumente pentru dezvoltatori și aplicații desktop open-source.

---

## Public Open API

MeowLab oferă un API REST gratuit, fără autorizare, compatibil CORS pentru lansatoarele Minecraft (cum ar fi XMCL), roboți și instrumente comunitare. Documentație interactivă și loc de joacă: **[meowlab.fun/api/](https://meowlab.fun/api/)**

| Punct final | Descriere | Exemplu de parametri |
| :--- | :--- | :--- |
| `GET /api/servers` | Servere Minecraft verificate cu IP, mod de acces, versiuni, etichete, pictograme și descrieri localizate | `?mode=license`, `?mode=offline`, `?lang=en`, `?compact=1`, `?q=skyblock` |
| `GET /api/safety` | Starea siguranței („verificată”, „neverificată”, „periculoasă”), licențe și rapoarte de pericol pentru toate proiectele | `?status=dangerous`, `?category=lansator`, `?slug=tlauncher` |
| `GET /badge/:slug.svg` | Evaluare SVG și insigna de listare încorporabile pentru README-uri GitHub | `https://meowlab.fun/badge/xmcl.svg` |

[[CODE_0]]]

---

## Discord Bot

MeowLab Discord Bot rulează direct pe Cloudflare Workers (`POST /api/discord/interactions`) cu răspunsuri efemere (vizibile numai pentru apelant) și detectare automată în 15 limbi:

- `/server <query>` — Număr online live, modul de acces, versiuni, etichete și pictograma server.
- `/safe <project>` — Verdict de siguranță, motive de avertizare, link-uri de dovezi și alternative sigure de tip open-source.
- `/top-servers [mode]` — Cele mai bune 10 servere sortate după numărul de jucători în timp real.
- `/meowlab` — Prezentare rapidă a ecosistemului și link-uri.

Daemon animat de prezență a pisicii opțional (necesită Node.js 22+):

[[CODE_1]]]

---

## Arhitectură și stivă tehnologică

- **Frontend:** [Astro](https://astro.build) generare de site-uri statice cu filtrare rapidă pe partea clientului, paginare și hidratare a stării live.
- **Edge Runtime:** [Cloudflare Workers](https://workers.cloudflare.com/) care oferă materiale statice cu Edge Caching, redirecționări canonice `301`, API REST public, proxy de revizuire Discord OAuth și interacțiuni Discord.
- **Live Analytics:** Cloudflare Durable Objects (SQLite) pentru vizualizări în timp real ale proiectelor și contoare de vizualizare live.
- **Submodul de traduceri:** [`meowlab-lang-web`](https://github.com/BanikikikiAI/meowlab-lang-web) montat la `./meowlab-lang-web/`:
  - `ui/<lang>.json` — Traduceri complete de interfață (15 limbi)
  - `projects/<lang>.json` — Slogan, descrieri și caracteristici ale proiectului traduse (15 limbi)
  - `readme/README.<lang>.md` — Documentație localizată
- **Automatizare:** GitHub Actions sincronizează automat recenziile GitHub/GitLab, jurnalele de modificări ale lansărilor și starea creatorului YouTube.

---

## Dezvoltare locală

Clonează depozitul **inclusiv submodulul de traduceri**:

[[CODE_2]]]

Dacă ați clonat deja fără `--recurse-submodules`:

[[CODE_3]]]

Construcție de producție:

[[CODE_4]]]

---

## Contribuie

- **Trimite un proiect:** Deschide o [Problemă GitHub](https://github.com/BANSAFAn/meowproject/issues/new/choose) sau Pull Request adăugând un folder sub `Meow/projects/<slug>/`.
- **Raportați software periculos:** Trimiteți un raport susținut de dovezi prin GitHub Issues, astfel încât să putem avertiza comunitatea.
- **Îmbunătățiți traducerile:** Trimiteți PR-uri direct la [BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikiAI/meowlab-lang-web).

---

## Oglinzi și licență

- **Depozitul principal:** [GitHub (BANSAFAn/meowproject)](https://github.com/BANSAFAn/meowproject)
- **GitLab Mirror:** [GitLab (banernotfake/meowproject)](https://gitlab.com/banernotfake/meowproject)
- **Codeberg Mirror:** [Codeberg (Baneronetwo/meowlab)](https://codeberg.org/Baneronetwo/meowlab)
- **Translations Repo:** [GitHub (BanikikikikiAI/meowlab-lang-web)](https://github.com/BanikikikikiAI/meowlab-lang-web)
- **Licență:** Distribuit sub **GNU General Public License v3.0 (GPL-3.0)**.