# MeowLab

[![EN](https://img.shields.io/badge/EN-English-0ea5e9?style=flat-square)](../README.md)
[![UK](https://img.shields.io/badge/UK-Українська-0ea5e9?style=flat-square)](./README.uk.md)
[![DE](https://img.shields.io/badge/DE-Deutsch-0ea5e9?style=flat-square)](./README.de.md)
[![PL](https://img.shields.io/badge/PL-Polski-2ea44f?style=flat-square)](./README.pl.md)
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

## Przegląd

**MeowLab** ([meowlab.fun](https://meowlab.fun)) to katalog i rejestr bezpieczeństwa o otwartym kodzie źródłowym, prowadzony przez społeczność, dla ekosystemu **Minecraft**. Śledzi **ponad 270 projektów** w **10 kategoriach** – w tym programy uruchamiające, mody, pakiety modów, shadery, pakiety zasobów, klienci PvP/QoL, **ponad 128 serwerów monitorowanych na żywo**, strony internetowe i twórcy – z przejrzystą weryfikacją, linkami do kodu źródłowego i zerowym wymuszonym logowaniem.

Wszystkie tłumaczenia internetowe znajdują się w dedykowanym repozytorium podmodułów: **[BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web)** (15 języków).

---

## Kluczowe funkcje

- **Rejestr bezpieczeństwa i przejrzystość:** każdy projekt jest wyraźnie oznaczony jako **Zweryfikowany**, **Niezweryfikowany** lub **Niebezpieczny**, ze statusem open source, licencją, krajem pochodzenia i udokumentowanymi linkami do dowodów na obecność niebezpiecznego oprogramowania.
- **Ponad 128 serwerów Minecraft na żywo:** Liczba graczy w czasie rzeczywistym i sprawdzanie MOTD, filtry licencjonowane (Microsoft) i offline/cracked oraz **Sortowanie na żywo w Internecie**.
- **Wbudowane narzędzia przeglądarki (`/tools/`):** Zestaw narzędzi Minecraft w 100% po stronie klienta — sprawdzanie stanu serwera, analizator dziennika awarii (`latest.log` / `crash-report`), generator flag JVM Aikar G1GC i Java 21+ ZGC (`.bat` / `.sh`), portal Nether i kalkulator Shulkera oraz przeglądarkę skórek/UUID — przetłumaczone na wszystkie 15 języków.
- **Bezpośrednie porównanie (`/compare/`):** Porównaj programy uruchamiające, modyfikacje lub klientów pod względem bezpieczeństwa, licencji open source, platform i ocen społeczności.
- **Zdecentralizowane recenzje społeczności:** Pozostawiaj oceny (`0–100`) i komentarze za pośrednictwem **Problemy z GitHub**, **Problemy z GitLab** lub jednym kliknięciem **Discord OAuth** (prywatność jest najważniejsza, żadne konta nie są przechowywane w MeowLab).
- **15 języków:** ukraiński (`uk`), angielski (`en`), niemiecki (`de`), polski (`pl`), białoruski (`be`), kazachski (`kk`), czeski (`cs`), rumuński (`ro`), mołdawski (`mo`), węgierski (`hu`), francuski (`fr`), hiszpański (`es`), turecki (`tr`), chiński uproszczony (`zh`) i japoński (`ja`).
- **Bezserwerowy bot Discord:** Natychmiastowe polecenia ukośnikowe (`/server`, `/safe`, `/top-servers`, `/meowlab`) działające na pracownikach Cloudflare z prywatnymi/tymczasowymi odpowiedziami i automatycznie wykrywaną lokalizacją na 15 języków.
– **MeowLab Tech:** siostrzany katalog oprogramowania pod adresem [tech.meowlab.fun](https://tech.meowlab.fun) obejmujący przeglądarki, narzędzia dla programistów i aplikacje komputerowe typu open source.

---

## Publiczne otwarte API

MeowLab zapewnia bezpłatny interfejs API REST z zerowym uwierzytelnianiem i obsługą CORS dla programów uruchamiających Minecraft (takich jak XMCL), botów i narzędzi społecznościowych. Interaktywna dokumentacja i plac zabaw: **[meowlab.fun/api/](https://meowlab.fun/api/)**

| Punkt końcowy | Opis | Przykładowe parametry |
| :--- | :--- | :--- |
| `POBIERZ /api/serwery` | Zweryfikowane serwery Minecraft z adresem IP, trybem dostępu, wersjami, tagami, ikonami i zlokalizowanymi opisami | `?tryb=licencja`, `?tryb=offline`, `?lang=en`, `?compact=1`, `?q=skyblock` |
| `POBIERZ /api/safety` | Status bezpieczeństwa („zweryfikowany”, „niezweryfikowany”, „niebezpieczny”), licencje i raporty o zagrożeniach dla wszystkich projektów | `?status=niebezpieczny`, `?kategoria=launcher`, `?slug=tlauncher` |
| `POBIERZ /badge/:slug.svg` | Możliwość osadzenia plakietki z ocenami i listami SVG dla plików README GitHub | `https://meowlab.fun/badge/xmcl.svg` |

[[[KOD_0]]]

---

## Bot Discorda

MeowLab Discord Bot działa bezpośrednio na Cloudflare Workers („POST /api/discord/interactions”) z efemerycznymi odpowiedziami (widocznymi tylko dla osoby dzwoniącej) i automatycznym wykrywaniem w 15 językach:

- `/server <query>` — Liczba aktywnych połączeń online, tryb dostępu, wersje, znaczniki i ikona serwera.
- `/safe <project>` — Werdykt dotyczący bezpieczeństwa, powody ostrzeżeń, linki do dowodów i bezpieczne alternatywy typu open source.
- `/top-servers [tryb]` — 10 najlepszych serwerów posortowanych według liczby graczy w czasie rzeczywistym.
- `/meowlab` — Szybki przegląd ekosystemu i linki.

Opcjonalny animowany demon obecności kota (wymaga Node.js 22+):

[[[KOD_1]]]

---

## Architektura i stos technologii

- **Frontend:** [Astro](https://astro.build) generowanie statycznej witryny z szybkim filtrowaniem po stronie klienta, paginacją i aktualizowaniem statusu na żywo.
- **Środowisko wykonawcze Edge:** [Pracownicy Cloudflare](https://workers.cloudflare.com/) obsługujący zasoby statyczne za pomocą buforowania brzegowego, przekierowań kanonicznych „301”, publicznego interfejsu API REST, serwera proxy recenzji Discord OAuth i interakcji Discord.
- **Analiza na żywo:** Trwałe obiekty Cloudflare (SQLite) umożliwiające przeglądanie projektów w czasie rzeczywistym i liczniki widzów na żywo.
- **Podmoduł tłumaczeń:** [`meowlab-lang-web`](https://github.com/BanikikikikiAI/meowlab-lang-web) zamontowany w `./meowlab-lang-web/`:
  - `ui/<lang>.json` — Pełne tłumaczenia interfejsu (15 języków)
  - `projects/<lang>.json` — Przetłumaczone slogany, opisy i funkcje projektów (15 języków)
  - `readme/README.<lang>.md` — zlokalizowana dokumentacja
- **Automatyzacja:** GitHub Actions automatycznie synchronizuje recenzje GitHub/GitLab, dzienniki zmian wydań i status twórcy YouTube.

---

## Rozwój lokalny

Sklonuj repozytorium **w tym podmoduł tłumaczeń**:

[[[KOD_2]]]

Jeśli już sklonowałeś bez `--recurse-submodules`:

[[[KOD_3]]]

Wersja produkcyjna:

[[[KOD_4]]]

---

## Wkład

- **Prześlij projekt:** Otwórz [Problem GitHub](https://github.com/BANSAFAn/meowproject/issues/new/choose) lub żądanie ściągnięcia, dodając folder w obszarze `Meow/projects/<slug>/`.
- **Zgłoś niebezpieczne oprogramowanie:** prześlij raport poparty dowodami za pośrednictwem GitHub Problemy, abyśmy mogli ostrzec społeczność.
- **Ulepsz tłumaczenia:** przesyłaj żądania PR bezpośrednio do [BanikikikikiAI/meowlab-lang-web](https://github.com/BanikikikikiAI/meowlab-lang-web).

---

## Lustra i licencja

- **Repozytorium główne:** [GitHub (BANSAFAn/meowproject)](https://github.com/BANSAFAn/meowproject)
- **GitLab Mirror:** [GitLab (banernotfake/meowproject)](https://gitlab.com/banernotfake/meowproject)
- **Codeberg Mirror:** [Codeberg (Baneronetwo/meowlab)](https://codeberg.org/Baneronetwo/meowlab)
- **Repo tłumaczeń:** [GitHub (BanikikikikiAI/meowlab-lang-web)](https://github.com/BanikikikikiAI/meowlab-lang-web)
- **Licencja:** Rozpowszechniana na podstawie **GNU General Public License v3.0 (GPL-3.0)**.