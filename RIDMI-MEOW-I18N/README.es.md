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
[![FR](https://img.shields.io/badge/FR-Français-0ea5e9?style=flat-square)](./README.fr.md)
[![ES](https://img.shields.io/badge/ES-Español-2ea44f?style=flat-square)](./README.es.md)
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

## Descripción general

**MeowLab** ([meowlab.fun](https://meowlab.fun)) es un catálogo de código abierto y un registro de seguridad impulsado por la comunidad para el ecosistema de **Minecraft**. Realiza un seguimiento de **más de 270 proyectos** en **10 categorías**, incluidos lanzadores, modificaciones, paquetes de modificaciones, sombreadores, paquetes de recursos, clientes PvP/QoL, **más de 128 servidores monitoreados en vivo**, sitios web y creadores, con verificación transparente, enlaces de código fuente y cero inicios de sesión forzados.

Todas las traducciones web se encuentran en un repositorio de submódulos dedicado: **[BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web)** (15 idiomas).

---

## Características clave

- **Registro de seguridad y transparencia:** Cada proyecto está claramente etiquetado como **Verificado**, **No verificado** o **Peligroso**, con estado de código abierto, licencia, país de origen y enlaces de evidencia documentada para software inseguro.
- **Más de 128 servidores Live Minecraft:** Recuento de jugadores en tiempo real y comprobaciones MOTD, filtros con licencia (Microsoft) frente a fuera de línea/crackeados y **Clasificación en vivo en línea**.
- **Utilidades de navegador integradas (`/tools/`):** Caja de herramientas de Minecraft 100 % del lado del cliente: Comprobador de estado del servidor, Analizador de registros de fallas (`latest.log` / `crash-report`), Generador de banderas JVM G1GC y Java 21+ ZGC de Aikar (`.bat` / `.sh`), Nether Portal y Shulker Calculator y Visor de aspectos/UUID, traducidos a los 15 idiomas.
- **Comparación lado a lado (`/compare/`):** Compare lanzadores, modificaciones o clientes por seguridad, licencia de código abierto, plataformas y calificaciones de la comunidad.
- **Reseñas de la comunidad descentralizada:** Deje calificaciones (`0–100`) y comentarios a través de **GitHub Issues**, **GitLab Issues** o **Discord OAuth** con 1 clic (privacidad primero, no hay cuentas almacenadas en MeowLab).
- **15 idiomas:** ucraniano (`uk`), inglés (`en`), alemán (`de`), polaco (`pl`), bielorruso (`be`), kazajo (`kk`), checo (`cs`), rumano (`ro`), moldavo (`mo`), húngaro (`hu`), francés (`fr`), español (`es`), turco (`tr`), chino simplificado (`zh`) y japonés (`ja`).
- **Bot de Discord sin servidor:** Comandos de barra diagonal instantáneos (`/server`, `/safe`, `/top-servers`, `/meowlab`) que se ejecutan en Cloudflare Workers con respuestas privadas/efímeras y localización en 15 idiomas detectada automáticamente.
- **MeowLab Tech:** Catálogo de software hermano en [tech.meowlab.fun](https://tech.meowlab.fun) que cubre navegadores, herramientas de desarrollo y aplicaciones de escritorio de código abierto.

---

## API pública abierta

MeowLab proporciona una API REST gratuita, sin autenticación y habilitada para CORS para lanzadores de Minecraft (como XMCL), bots y herramientas comunitarias. Documentación interactiva y área de juegos: **[meowlab.fun/api/](https://meowlab.fun/api/)**

| Punto final | Descripción | Parámetros de ejemplo |
| :--- | :--- | :--- |
| `GET /api/servidores` | Servidores de Minecraft verificados con IP, modo de acceso, versiones, etiquetas, íconos y descripciones localizadas | `?mode=licencia`, `?mode=fuera de línea`, `?lang=en`, `?compact=1`, `?q=skyblock` |
| `GET /api/seguridad` | Estado de seguridad (`verificado`, `no verificado`, `peligroso`), licencias e informes de peligro para todos los proyectos | `?status=peligroso`, `?categoría=launcher`, `?slug=tlauncher` |
| `OBTENER /badge/:slug.svg` | Insignia de listado y calificación SVG incrustable para archivos README de GitHub | `https://meowlab.fun/badge/xmcl.svg` |

[[[CÓDIGO_0]]]

---

## Bot de discordia

El MeowLab Discord Bot se ejecuta directamente en Cloudflare Workers (`POST /api/discord/interactions`) con respuestas efímeras (visibles solo para la persona que llama) y detección automática en 15 idiomas:

- `/server <consulta>`: recuento en vivo en línea, modo de acceso, versiones, etiquetas e ícono del servidor.
- `/safe <proyecto>`: veredicto de seguridad, motivos de advertencia, enlaces de evidencia y alternativas seguras de código abierto.
- `/top-servers [modo]` — Los 10 mejores servidores ordenados por recuento de jugadores en tiempo real.
- `/meowlab`: descripción general rápida del ecosistema y enlaces.

Demonio de presencia de gato animado opcional (requiere Node.js 22+):

[[[CÓDIGO_1]]]

---

## Pila de arquitectura y tecnología

- **Frontend:** [Astro](https://astro.build) generación de sitios estáticos con filtrado rápido del lado del cliente, paginación e hidratación del estado en vivo.
- **Edge Runtime:** [Cloudflare Workers](https://workers.cloudflare.com/) ofrece activos estáticos con Edge Caching, redirecciones canónicas `301`, API REST pública, proxy de revisión de Discord OAuth e interacciones de Discord.
- **Live Analytics:** Cloudflare Durable Objects (SQLite) para vistas de proyectos en tiempo real y contadores de espectadores en vivo.
- **Submódulo de Traducciones:** [`meowlab-lang-web`](https://github.com/BanikikikikiAI/meowlab-lang-web) montado en `./meowlab-lang-web/`:
  - `ui/<lang>.json` — Traducciones completas de la interfaz (15 idiomas)
  - `projects/<lang>.json` — Lemas, descripciones y características del proyecto traducidos (15 idiomas)
  - `readme/README.<lang>.md` — Documentación localizada
- **Automatización:** GitHub Actions sincroniza automáticamente las reseñas de GitHub/GitLab, los registros de cambios de versiones y el estado del creador de YouTube.

---

## Desarrollo Local

Clona el repositorio **incluido el submódulo de traducciones**:

[[[CÓDIGO_2]]]

Si ya clonaste sin `--recurse-submodules`:

[[[CÓDIGO_3]]]

Construcción de producción:

[[[CÓDIGO_4]]]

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
