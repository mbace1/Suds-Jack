# GameLabNews — Handle, Domain & Profile Kit

*All checks performed on **Dec 18, 2026** (Europe/Helsinki, UTC+2). No accounts were created and no verification codes were triggered.*

*Update, Dec 18: a Grok bot will likely create the channels (see `README.md`, rule 4). Logins go to the main password document in the owner's Google Drive, never into this file. Record here only the handle claimed, the platform and the date.*

---

## 1. Social Handle Availability

| Handle | YouTube | X (Twitter) | Bluesky | Twitch | TikTok | Instagram |
|---|---|---|---|---|---|---|
| **`GameLabNews`** *(Primary)* | **Verified available** (HTTP 404) | **Verified available*** (API v2 Not Found) | **Verified available** (`gamelabnews.bsky.social`, 400 Not Found) | **Verified taken** (active channel meta) | Needs manual check | Needs manual check |
| **`GameLabNewsHQ`** *(Fallback 1)* | **Verified available** (404) | **Verified available*** | **Verified available** | **Verified available** | Needs manual check | Needs manual check |
| **`TheGameLabNews`** *(Fallback 2)* | **Verified available** (404) | **Verified available*** | **Verified available** | **Verified available** | Needs manual check | Needs manual check |
| **`GameLabDesk`** *(Fallback 3)* | **Verified available** (404) | **Verified available*** | **Verified available** | **Verified available** | Needs manual check | Needs manual check |
| `GLNews` | **Verified available** (404) | **Verified taken** (reg. Oct 2009, "General Laboratories") | **Verified available** | **Verified taken** | Needs manual check | Needs manual check |
| `GameLabDaily` | **Verified taken** (HTTP 200) | **Verified available*** | **Verified available** | Not checked | Needs manual check | Needs manual check |

**X API v2 `Not Found` confirms no active account holds the handle; suspended or reserved handles are only confirmed during Toko's manual registration. TikTok and Instagram return login/rate-limit shells to unauthenticated checks and must be verified manually.*

### Recommendation
- **Primary launch wave:** Claim **`@GameLabNews`** on **YouTube**, **X**, and **Bluesky** first.
- Check `@gamelabnews` manually on TikTok and Instagram; if taken (or if Twitch parity matters later), use **`@GameLabNewsHQ`** as the clean universal fallback.

---

## 2. Domain Availability

| Domain | Status | Verification Method |
|---|---|---|
| `gamelabnews.com` | **Verified taken** | Verisign RDAP HTTP 200 — registered `2017-06-15`, expires `2027-06-15`, status `active` |
| **`gamelab.news`** | **Verified available** | Identity Digital RDAP HTTP 404; no DNS NS/A records *(shortest, doubles as a clean Bluesky custom handle `@gamelab.news`)* |
| **`gamelabnews.news`** | **Verified available** | Identity Digital RDAP HTTP 404; no DNS NS/A records |
| **`gamelabnews.tv`** | **Verified available** | nic.tv RDAP HTTP 404; no DNS NS/A records |
| `gamelabnews.gg` | Needs manual check | No public RDAP endpoint for `.gg`; no DNS NS/A records found |

---

## 3. Ready-to-Paste Profile Kit (For Toko's Manual Sign-Ups)

### YouTube (`@GameLabNews`)
```text
Display Name: GameLabNews
Handle: @GameLabNews

About:
Gaming news that's hard to believe — explained fast, sourced clean, and focused on the people and mechanics behind the games.

GameLabNews is the narrated news desk of Gameplay Laboratory (GL), from Helsinki.
Short motion-graphics explainers on gaming hardware, studio moves, engine shifts, and weird industry stories. Every fact linked to primary sources.

Main channel: https://www.youtube.com/@GameplayLaboratory
GO MAKE YOUR OWN.
```

### X (`@GameLabNews`)
```text
Display Name: GameLabNews
Handle: @GameLabNews

Bio (145 chars):
Gaming & dev news from Gameplay Laboratory (Helsinki). Fast narrated explainers, clean primary sources, human side first. GO MAKE YOUR OWN.

Location: Helsinki / Worldwide
```

### Bluesky (`gamelabnews.bsky.social` or `gamelab.news`)
```text
Display Name: GameLabNews
Handle: gamelabnews.bsky.social (or custom domain gamelab.news)

Bio:
Narrated gaming industry, hardware & dev-culture news from Gameplay Laboratory (@gameplaylaboratory.bsky.social), Helsinki.
60s motion-graphics explainers. Primary sources in every drop.
```

### TikTok & Instagram Reels (`@gamelabnews`, fallback `@gamelabnewshq`)
```text
TikTok Bio (75 chars):
Gaming news from Gameplay Laboratory. Fast narrated explainers, sourced.

Instagram Bio (138 chars):
GameLabNews — the news desk of Gameplay Laboratory (@gameplaylaboratory).
60s narrated gaming & dev explainers.
Primary sources in every post.
```
