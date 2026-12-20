# MeowLab RSS Bot (`meowlabsik`)

Official Devvit automation bot for **r/Meowlabs**, operated by the MeowLab open-source community directory ([meowlab.fun](https://meowlab.fun)).

## What it does
- Periodically checks the public read-only RSS feed (`https://meowlab.fun/rss.xml`) every 30 minutes.
- Tracks already-seen project URLs in installation-scoped Redis so existing items are never re-posted.
- Publishes newly added Minecraft launchers, mods, modpacks, servers, and community tools to **r/Meowlabs**.
- Provides two moderator-only subreddit menu actions (`MeowLab: Sync New Projects Now` and `MeowLab: Post Latest Project Now`).

## Fetch Domains
- `meowlab.fun` — Read-only HTTP GET requests to `https://meowlab.fun/rss.xml` (our own public open-source project catalog RSS feed) to detect newly added projects and announce them in `r/Meowlabs`. No user data or Reddit data is sent to `meowlab.fun`.

## Privacy Policy & Source
- Privacy Policy: https://meowlab.fun/privacy/
- Source Code (GPL-3.0): https://github.com/BANSAFAn/meowproject
