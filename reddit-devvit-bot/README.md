# MeowLab Auto-Poster Bot (`meowlabsik`)

Official Devvit automation bot for **r/Meowlabs**, operated by the MeowLab open-source community directory ([meowlab.fun](https://meowlab.fun)).

## What it does
- Periodically checks a moderator-configured Discord announcements channel via `discord.com` every 15 minutes.
- Tracks already-posted message IDs in installation-scoped Redis so items are never duplicated.
- Publishes newly added Minecraft launchers, mods, modpacks, servers, and community tools to **r/Meowlabs**.
- Provides two moderator-only subreddit menu actions (`MeowLab: Sync New Projects Now` and `MeowLab: Post Latest Project Now`).

## Fetch Domains
- `discord.com` (globally allowlisted) — Read-only HTTP GET requests to the subreddit moderator's configured Discord announcements channel to sync newly added MeowLab catalog entries into `r/Meowlabs`.

## Privacy Policy & Source
- Privacy Policy: https://meowlab.fun/privacy/
- Terms & Conditions: https://meowlab.fun/about/
- Source Code (GPL-3.0): https://github.com/BANSAFAn/meowproject
