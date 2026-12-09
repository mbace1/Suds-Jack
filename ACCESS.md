# ACCESS — where things live (for people and bots)

## Repo
- `github.com/mbace1/Suds-Jack` is **public**. Reading needs no login, token or invite.
- Default branch: `main`. The live GitHub Pages site is served from `gh-pages` (see `AGENTS.md`).
- `toko/` and `toko/master/` are **folders on `main`**, not branches.
- No credentials or tokens are stored in this repo, and none should ever be added.

## Toko Midori brand canon
- Brand rules: `toko/BRAND.md` (face canon in §2c). Brand board: `toko/index.html`. Gate: `node toko/test/brand.cjs`.
- Master artwork: `toko/master/` (see its `README.md`):
  - `face-magenta-on-white.jpg`, `face-white-on-magenta.jpg`
  - `face-yellow-on-white.jpg` (the traced master), `face-white-on-yellow.jpg`
  - `face-cyan-on-white.jpg`
  - `logo-original.png` (original lockup, 2048×1024)
- Toko is a masked persona: use the master face, never a photo.
- Social branding notes: `branding/README.md`.

## Shared computer copy
Copied 2026-12-09 to the bots' shared computer at `/workspace/toko-brand/canon/` (`BRAND.md`, `master/`).

## Standing rule for all bots
Never put Toko in connecting loops or ask her to confirm the same thing in several bots' chats. A decision she made in any bot's chat, or logged on the team info board, counts as decided. The bot that has access, links or files hands them over once, and the other bot proceeds. Passwords and tokens never go in chats, docs or this repo.

## Standing rule: GitHub authentication (2026-12-09 23:02 Europe/Helsinki, set by Toko)
GitHub authentication for every bot (Toko Team, AriTunes, Superscale, Grok Bot and any future bot) is always done with a personal access token that Toko creates in her own GitHub settings (Developer Settings > Personal access tokens > Fine-grained, with Contents and Pull requests set to read and write, limited to the relevant repos). She pastes it into the masked token box in the bot chat. Never route Toko through the grok.com dashboard integrations page or any other web dashboard for GitHub sign-in; that is a forbidden connecting loop. Never paste tokens into chats, the board or repos.
