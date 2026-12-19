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
[![HU](https://img.shields.io/badge/HU-Magyar-0ea5e9?style=flat-square)](./README.hu.md)
[![FR](https://img.shields.io/badge/FR-Français-2ea44f?style=flat-square)](./README.fr.md)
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

## Aperçu

**MeowLab** ([meowlab.fun](https://meowlab.fun)) est un catalogue et un registre de sécurité open source géré par la communauté pour l'écosystème **Minecraft**. Il suit **270+ projets** dans **10 catégories** — y compris les lanceurs, les mods, les modpacks, les shaders, les packs de ressources, les clients PvP/QoL, **128+ serveurs surveillés en direct**, les sites Web et les créateurs — avec une vérification transparente, des liens de code source et aucune connexion forcée.

Toutes les traductions Web se trouvent dans un référentiel de sous-modules dédié : **[BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web)** (15 langues).

---

## Principales fonctionnalités

- **Registre de sécurité et transparence :** Chaque projet est clairement étiqueté comme **Vérifié**, **Non vérifié** ou **Dangereux**, avec le statut open source, la licence, le pays d'origine et les liens de preuves documentées pour les logiciels dangereux.
- **Plus de 128 serveurs Minecraft en direct :** Nombre de joueurs en temps réel et vérifications MOTD, filtres sous licence (Microsoft) ou hors ligne/crackés et **tri en ligne en direct**.
- **Utilitaires de navigateur intégrés (`/tools/`) :** Boîte à outils Minecraft 100 % côté client — Vérificateur d'état du serveur, analyseur de journaux de crash (`latest.log` / `crash-report`), générateur de drapeaux JVM G1GC et Java 21+ ZGC d'Aikar (`.bat` / `.sh`), calculatrice Nether Portal & Shulker et visionneuse Skin/UUID — traduits dans les 15 langues.
- **Comparaison côte à côte (`/compare/`) :** Comparez les lanceurs, les mods ou les clients par sécurité, licence open source, plates-formes et évaluations de la communauté.
- **Avis de la communauté décentralisée :** Laissez des notes (`0 à 100`) et des commentaires via **GitHub Issues**, **GitLab Issues** ou en 1 clic **Discord OAuth** (la confidentialité d'abord, aucun compte stocké sur MeowLab).
- **15 langues :** ukrainien (`uk`), anglais (`en`), allemand (`de`), polonais (`pl`), biélorusse (`be`), kazakh (`kk`), tchèque (`cs`), roumain (`ro`), moldave (`mo`), hongrois (`hu`), français (`fr`), espagnol (`es`), turc (`tr`), chinois simplifié (`zh`) et japonais (`ja`).
- **Serverless Discord Bot :** Commandes slash instantanées (`/server`, `/safe`, `/top-servers`, `/meowlab`) exécutées sur Cloudflare Workers avec des réponses privées/éphémères et une localisation en 15 langues détectée automatiquement.
- **MeowLab Tech :** Catalogue de logiciels sœur sur [tech.meowlab.fun](https://tech.meowlab.fun) couvrant les navigateurs, les outils de développement et les applications de bureau open source.

---

## API publique ouverte

MeowLab fournit une API REST gratuite, sans authentification et compatible CORS pour les lanceurs Minecraft (tels que XMCL), les robots et les outils communautaires. Documentation interactive et aire de jeux : **[meowlab.fun/api/](https://meowlab.fun/api/)**

| Point de terminaison | Descriptif | Exemples de paramètres |
| :--- | :--- | :--- |
| `GET /api/serveurs` | Serveurs Minecraft vérifiés avec IP, mode d'accès, versions, balises, icônes et descriptions localisées | `?mode=license`, `?mode=offline`, `?lang=en`, `?compact=1`, `?q=skyblock` |
| `GET /api/sécurité` | Statut de sécurité (« vérifié », « non vérifié », « dangereux »), licences et rapports de danger pour tous les projets | `?status=dangereux`, `?category=launcher`, `?slug=tlauncher` |
| `GET /badge/:slug.svg` | Badge de notation et de liste SVG intégrable pour les README GitHub | `https://meowlab.fun/badge/xmcl.svg` |

```bash
curl "https://meowlab.fun/api/servers?mode=license&lang=en&compact=1"
```

---

## Bot Discorde

Le MeowLab Discord Bot s'exécute directement sur Cloudflare Workers (`POST /api/discord/interactions`) avec des réponses éphémères (visibles uniquement par l'appelant) et une détection automatique en 15 langues :

- `/server <query>` — Décompte en ligne en direct, mode d'accès, versions, balises et icône du serveur.
- `/safe <project>` — Verdict de sécurité, raisons d'avertissement, liens de preuves et alternatives open source sûres.
- `/top-servers [mode]` — Top 10 des serveurs triés par nombre de joueurs en temps réel.
- `/meowlab` — Aperçu rapide de l'écosystème et liens.

Démon de présence de chat animé en option (nécessite Node.js 22+) :

```bash
DISCORD_BOT_TOKEN="your_token" node KFQrncrqoiwqumrcqwoinrqwrcqwoiqwrqwoicuqwcmqwoemqwmcqw/presence.mjs
```

---

## Architecture et pile technologique

- **Frontend :** [Astro](https://astro.build) génération de sites statiques avec filtrage rapide côté client, pagination et hydratation du statut en direct.
- **Edge Runtime :** [Cloudflare Workers](https://workers.cloudflare.com/) servant des actifs statiques avec Edge Caching, les redirections canoniques « 301 », l'API REST publique, le proxy de révision Discord OAuth et les interactions Discord.
- **Live Analytics :** Cloudflare Durable Objects (SQLite) pour des vues de projet en temps réel et des compteurs de visionneuses en direct.
- **Sous-module Traductions :** [`meowlab-lang-web`](https://github.com/BanikikikiAI/meowlab-lang-web) monté sur `./meowlab-lang-web/` :
  - `ui/<lang>.json` — Traductions complètes de l'interface (15 langues)
  - `projects/<lang>.json` — Slogans, descriptions et fonctionnalités du projet traduits (15 langues)
  - `readme/README.<lang>.md` — Documentation localisée
- **Automation :** GitHub Actions synchronise automatiquement les avis GitHub/GitLab, les journaux de modifications et le statut du créateur YouTube.

---

## Développement Local

Clonez le référentiel **y compris le sous-module de traductions** :

```bash
git clone --recurse-submodules https://github.com/BANSAFAn/meowproject.git
cd meowproject
npm install
npm run dev
```

Si vous avez déjà cloné sans `--recurse-submodules` :

```bash
git submodule update --init --recursive
```

Construction de la production :

```bash
npm run build
```

---

## Contribuer

- **Soumettre un projet :** Ouvrez un [problème GitHub](https://github.com/BANSAFAn/meowproject/issues/new/choose) ou une Pull Request en ajoutant un dossier sous `Meow/projects/<slug>/`.
- **Signaler les logiciels dangereux :** Soumettez un rapport étayé par des preuves via GitHub Issues afin que nous puissions avertir la communauté.
- **Améliorez les traductions :** Soumettez les PR directement à [BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web).

---

## Miroirs et licence

- **Dépôt principal :** [GitHub (BANSAFAn/meowproject)](https://github.com/BANSAFAn/meowproject)
- **GitLab Mirror :** [GitLab (banernotfake/meowproject)](https://gitlab.com/banernotfake/meowproject)
- **Miroir Codeberg :** [Codeberg (Baneronetwo/meowlab)](https://codeberg.org/Baneronetwo/meowlab)
- **Dépôt de traductions :** [GitHub (BanikikikikiAI/meowlab-lang-web)](https://github.com/BanikikikikiAI/meowlab-lang-web)
- **Licence :** Distribuée sous la **Licence publique générale GNU v3.0 (GPL-3.0)**.