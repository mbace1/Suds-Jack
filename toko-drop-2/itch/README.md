# Toko Drop 2.0 — the itch.io kit

Everything for the itch.io page, in one place. Upload from here.

| File | What it is | Where it goes on itch |
|---|---|---|
| `tokodropv177.html` | The whole game, v177, in one file: code, three.js and all 36 rooms | **Uploads**: tick "This file will be played in the browser" |
| `cover.png` | The cover the owner picked on 30 Oct ("core"), 1260 × 1000 | **Cover image** (itch asks for 630 × 500; this is 2×) |
| `screenshots/` | 11 pictures at 1920 × 1080, from the v177 build: the nine arcade worlds mid-fight, the campaign grid, a boss room. The first with the larger HUD a big screen gets (v176) | **Screenshots** |
| `gif/` | All nine worlds in 16 s, ending on the logo, from the v177 build: `tokodrop-nine-worlds.gif` (480 px, 7 MB) and `-small.gif` (360 px, about 4 MB) | **Screenshots** (itch plays GIFs there) |

Settings (owner, 18 Nov 2026): HTML, played in the browser, 960 × 540, Mobile friendly on, Fullscreen button on, "Automatically start on page load" off, pricing "$0 or donate", release status In development.

**The file is rebuilt every 10 or 20 versions, not every release** (owner, 18 Dec 2026: "Only ship itch.io every 10 or 20 versions"). The live site, `main` and Sharez get every version; this folder holds the last build, v177 (the tenth polish version, with re-shot pictures), until the next one is due: v187 at the earliest, v197 at the latest.

Only the current build's `.html` is kept here. When a new version ships, its file replaces this one: `tokodropv177.html`, and so on. The folder follows every build; uploading to itch can lag behind it (owner, 19 Nov: "We can push later versions to itch, but keep the folder up to date"). How each part is made is in `../AGENTS.md`, "The itch.io upload".

The screenshots read `webgl2` in the corner because they were rendered in a container without WebGPU. The game looks the same either way.

Live copy of this folder: https://mbace1.github.io/Suds-Jack/toko-drop-2/itch/

---

## The next upload: v177 (plan, 1 Dec 2026; moved to v167 on 6 Dec, v169 and then v177 on 18 Dec)

**On itch now:** v155 (18 Nov, DESIGN.md decision log). **Ready:** v177, built and checked 18 Dec. Twenty-two versions sit between them.

### Checked on the file itself (AGENTS.md, "Before handing it over")
- **Served alone**, the file makes no request besides the page itself.
- **The title** reads `2.0 · v177`, and in a 960 × 540 frame (itch's) it shows whole, with nothing to scroll (v168).
- **TODAY'S ROOM loads** from inside the file (checked 18 Dec), and so does **THE WEEK'S GAUNTLET** (its five rooms).
- **A campaign room starts** (`__toko.room('anvil')`).
- **No page error.**

### What the owner does on itch (about 5 minutes)
1. **Download the file.** Get `tokodropv177.html` from https://mbace1.github.io/Suds-Jack/toko-drop-2/itch/tokodropv177.html (save the page), or from this folder in the repo.
2. **Replace the upload.** itch → *Edit game* → **Uploads**: delete `tokodropv155.html`, upload `tokodropv177.html`, and tick "This file will be played in the browser". The embed settings above don't change.
3. **Optional: swap the pictures.** Replace the screenshots and the GIF with this folder's. They show each world's own enemies (v163) and the larger HUD of a big screen (v176).
4. **Save**, then open the page on a phone and play one room.
5. **Optional: post the devlog below** (*Devlog* → *New post*).

**Saves.** A player's records live in the browser for itch's site, not in the file. Replacing the upload is not expected to reset them, but play one room after the swap and look at RECORDS to be sure.

### Devlog draft (English; Finnish and Japanese are the owner's call, DESIGN §8 F)

> **Toko Drop 2.0 — v177: TODAY, a new room every day and a gauntlet every week**
>
> - **TODAY.** The daily run now comes with a daily room: a campaign room with one twist it never had (another world's current, the dark, a slippery floor, a banked score, no hits allowed…), the same for everyone, new at midnight UTC. Your best, your tries and your grade for the day, and a line to share.
> - **THIS WEEK.** Five twisted rooms in a row that climb to a boss, on three hits for all five. One score, one grade, a new gauntlet every Monday.
> - **Bosses come in two kinds.** An ENDURANCE boss you outlast, then a STRATEGIC boss you read, by turns, world after world. The campaign's boss rooms fight the same way.
> - **Every world has its own enemies.** The driveway's ORANGE shooters, the sewer's SLUG, and each later world's signature gel now fill its big waves instead of turning up once.
> - **Worlds 7–9 change shape, not speed.** Linked pairs and new forms, at world 6's pressure.
> - **Fairer starts.** Nothing lands on top of you, in ARCADE or a campaign room, and the first boss has eased back.
> - **The campaign reads better.** Room 1 asks for nothing but getting through; endurance rooms are graded on score, the time you cut off the boss's clock and the hits you took; room 12 now asks for what it pays (lead the drift).
> - **A pause menu and settings list made for players.** The sticks follow your thumb, and the start menu is one clean list.
> - **Made to fit this page.** Every menu shows whole in itch's frame, a laptop's window and a phone held sideways; a result has its words on the left and its buttons on the right.
> - **At home in a frame.** The arrow keys and the mouse wheel no longer scroll this page while you play, and a click outside the game pauses it.
> - **Keys, pad or thumbs.** The menus name the controls in your hands. The arrows and the d-pad go where the eye goes, a held direction repeats, and the menus answer with a small sound.
> - **Big screens.** On a large monitor or in fullscreen, the HUD, the banners and the menus are drawn larger. The mouse is a crosshair during a run.
> - **Finnish and Japanese.** A run's banners (a boss's acts, SWARM, HEAVY) are now in the language you chose.
> - **A sign of life while it loads.** Three dots where there was a dark page.
> - **Older browsers** fall back to WebGL 2 on their own; a browser that can draw neither way now says so in a sentence.
>
> Free, in the browser, on a phone or a desktop. Thanks for playing — and for any donation.

### The page's text (PROPOSAL, 18 Dec 2026; English only; the owner's to change or throw away)

Written from what the game has at v177. itch's fields are in bold.

**Short description or tagline:**

> A twin-stick swarm shooter for a thumb or two: nine worlds, 36 rooms, a new room every day.

**Description:**

> Gels pour in. You have a gun, a dash and three hits.
>
> - **ARCADE.** Nine worlds, each with its own enemies, its own floor and a boss. Go for a score.
> - **CAMPAIGN.** 36 short rooms, each with one idea and a grade to earn.
> - **TODAY.** One room with a twist, the same for everyone, new at midnight UTC.
> - **THIS WEEK.** Five twisted rooms in a row on three hits, ending on a boss. New every Monday.
>
> Plays in the browser on a phone (two thumbs), a keyboard and mouse, or a gamepad. English, Finnish and Japanese. Free; your records stay in your browser.

**Not claimed above, on purpose:** a frame rate, a list of supported browsers, and iPhone, because none of the three has been measured (DESIGN §8).

### Still open before the status leaves "In development" (DESIGN §8)
- **Not needed for this upload.** The devices row (iPhone), the playtests, a frame-rate target, the version tag, and the page text in the languages the target needs.
- **Next after this.** The rest of `../docs/CHALLENGES_AND_PROGRESSION.md`: the share line's week strip and the calendar in RECORDS, then MODS and the level.
