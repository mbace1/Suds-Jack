# Toko Drop 2.0 — the itch.io kit

Everything for the itch.io page, in one place. Upload from here.

| File | What it is | Where it goes on itch |
|---|---|---|
| `tokodropv197.html` | The whole game, v197, in one file: code, three.js and all 36 rooms | **Uploads**: tick "This file will be played in the browser" |
| `cover.png` | The cover the owner picked on 30 Oct ("core"), 1260 × 1000 | **Cover image** (itch asks for 630 × 500; this is 2×) |
| `gif/tokodrop-jelly.gif` | Big jellies cut apart, close up | **Screenshots**, first. itch plays GIFs there |
| `gif/tokodrop-waves.gif` | Waves pouring in from one side, then from both | **Screenshots**, second |
| `screenshots/` | 13 pictures at 1920 × 1080, from v197: two jellies being cut, the nine worlds mid-fight, a boss room, a cleared room's grade. The two jellies are shot from closer than the game's own camera | **Screenshots**, after the GIFs, in their number order |
| The trailer (sent to the owner 24 Dec, not kept here: 16 MB) | 33 s, 1280 × 720, with sound; ends on the logo and "Toko" | YouTube (or Vimeo), then its link in **Gameplay video or trailer**: itch takes a link there, not a file |

The order is the owner's (23 Dec): juicy gels first, clean arcade action second. If that does not work, swap them.

Settings (owner, 18 Nov 2026): HTML, played in the browser, 960 × 540, Mobile friendly on, Fullscreen button on, "Automatically start on page load" off, pricing "$0 or donate", release status In development.

**The file is rebuilt every 10 or 20 versions, not every release** (owner, 18 Dec 2026: "Only ship itch.io every 10 or 20 versions"). The live site, `main` and Sharez get every version. This folder holds v197; the next is due between v207 and v217.

Only the current build's `.html` is kept here. How each part is made is in `../AGENTS.md`, "The itch.io upload".

The pictures were rendered in a container without WebGPU, on the WebGL 2 path. The game looks the same either way.

Live copy of this folder: https://mbace1.github.io/Suds-Jack/toko-drop-2/itch/

---

## This upload: v197 (24 Dec 2026)

**On itch now, as far as our notes say:** v155 (18 Nov), on a hidden page. **Ready:** v197. Forty-two versions sit between them.

### What the owner does on itch (about 10 minutes)
1. **Download the file.** `tokodropv197.html` from https://mbace1.github.io/Suds-Jack/toko-drop-2/itch/tokodropv197.html (save the page), or from this folder in the repo.
2. **Replace the upload.** itch → *Edit game* → **Uploads**: delete the old `tokodropv….html`, upload `tokodropv197.html`, tick "This file will be played in the browser". The embed settings above don't change.
3. **Swap the pictures.** Remove the old screenshots. Add the two GIFs, then the screenshots in their number order.
4. **Page text.** Paste the tagline and the description below.
5. **Save**, open the page on a phone, and play one room and one ARCADE run.
6. **Post the devlog** below (*Devlog* → *New post*).
7. **When it plays well, make it public:** *Edit game* → **Visibility & access** → Public. Until then only you can see it.

**Credits (owner, 23 Dec): one word, Toko.** No other name on the page, in the trailer or in the game.

**Saves.** A player's records live in the browser for itch's site, not in the file. Replacing the upload is not expected to reset them. ARCADE bests start again on purpose (v196 changed the weapons); the old ones stay in RECORDS, marked "before v196".

### Checked on the file itself (AGENTS.md, "Before handing it over")
24 Dec, in Chromium only, in a 960 × 540 frame on another site, as itch shows it:
- **It loads nothing but itself**, and the title reads `2.0 · v197` with nothing to scroll.
- **ARCADE starts** and brings the new wave shapes; **a campaign room starts**.
- **TODAY and THIS WEEK are inside the file**, every day and week to the end of 2027.
- **No page error.**
- **Not checked:** itch.io itself, a real phone or pad, Safari or Firefox.

### Devlog

> **Toko Drop 2.0 — v197: jelly you can cut apart**
>
> - **The jellies are jelly now.** Every shot bores a real hole where it hits. Saw a big cube from one side to the other and it comes apart where you cut it: slabs slide off, lumps drop, the rest hangs on until the end. Every big kind has something of its own set inside and comes apart its own way, bosses too.
> - **Five weapons you can tell apart.** LASER goes through everything in its line. SHOTGUN is slow, heavy and short, so get close. BURST thumps, then waits. SPREAD fans out. RAPID stitches a line. Each has its own shot, sound and hole.
> - **Waves with a shape, from every side.** A flood along one wall, a pincer from two, a line of shooters. Waves used to open on the right four times out of five.
> - **Nine worlds that look like places.** The ice is dark in the middle, so you can see the fight. The river runs ink blue. When the walls close in, you see which one stops you.
> - **TODAY.** A campaign room with a twist it never had, the same for everyone, new at midnight UTC. Your grade goes on a calendar, and your week fits in a line to share.
> - **THIS WEEK.** Five twisted rooms in a row, climbing to a boss, on three hits for all five. New every Monday.
> - **A cleared room is a moment.** What is left bursts, and your grade lands on a splat.
> - **ARCADE bests start again,** because the weapons changed. Your old ones are kept in RECORDS.
> - Also: pad rumble, menus for keys, pad or thumbs, bigger text on big screens, and every line in English, Finnish and Japanese.
>
> Free, in the browser, on a phone or a desktop. Thanks for playing, and for any donation.
>
> Toko

### The page's text (PROPOSAL, 24 Dec 2026; English only; the owner's to change or throw away)

**Short description or tagline:**

> A twin-stick arcade shooter where the enemies are jelly, and you cut them apart.

**Description:**

> Jellies pour in. You have a gun, a dash and three hits.
>
> Every shot bores a real hole. Saw a big cube in half and it falls in half.
>
> - **ARCADE.** Nine worlds, each with its own enemies, its own floor and a boss. Go for a score.
> - **CAMPAIGN.** 36 short rooms, each with one idea and a grade to earn.
> - **TODAY.** One room with a twist, the same for everyone, new at midnight UTC.
> - **THIS WEEK.** Five twisted rooms in a row on three hits, ending on a boss. New every Monday.
>
> Plays in the browser on a phone (two thumbs), a keyboard and mouse, or a gamepad. English, Finnish and Japanese. Free; your records stay in your browser.
>
> Toko

**Not claimed above, on purpose:** a frame rate, a list of supported browsers, and iPhone, because none of the three has been measured (DESIGN §8).

### Still open before the status leaves "In development" (DESIGN §8)
- **Not needed for this upload.** The devices row (iPhone), the playtests, a frame-rate target, the version tag, and the page text in the languages the target needs.
- **Next after this.** The campaign grows from 36 to 50 rooms, for the next itch update.
