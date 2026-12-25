# Toko Midori Games / Radio Free Helsinki: social branding

Two brands, two makers:
- **Toko Midori Games**: `NODE_PATH=$(npm root -g) node branding/make-toko.cjs`. It draws with `toko/js`, the same code as the site, so nothing has to be fetched first.
- **Radio Free Helsinki**: `make.py` (Python Pillow), with the source files extracted to `/tmp/ref/`.

## Face reference (Radio Free Helsinki)
- `toko/master/face-yellow-on-white.jpg` (main, 700×700): the owner's master Toko face. This is the canon per `toko/BRAND.md` §2c, and it is the same trace the RFH studio clay `tokoBadge` uses (`radiofree/studio/clay/puppets.js`, branch `claude/radio-free-helsinki-pvtsw5`). The mask was extracted from the blue channel, upscaled 4× with Lanczos, smoothed and re-thresholded, then recoloured. The face design is unchanged.

## Toko Midori Games (`toko-midori/`)
Redrawn 2026-12-25. The first set (green, a shadow under the face, the name in DejaVu Sans) is in the git history.
- **Profile**: the white face on magenta `#f0027f`. Nothing else, and it fits the circle.
- **Banners**: the logo in magenta on black, beside a wall of the ten colours (`TEN` in `toko/js/palette.js`). One face and one ground to a tile, no shadow anywhere.
- The X header has the name without the face, because X puts the profile picture right under it. On YouTube the logo and all ten colours are inside the part every phone shows.

## Radio Free Helsinki (`radio-free-hki/`)
- Colours: ochre `#e3a33a`, magenta `#f0027f`, night `#0d0f16`.
- Banners (v2, minimal, per Mikael's feedback): a flat `#0d0f16` field, the wordmark in off-white, and ONE accent: a thin magenta `#f0027f` rule. No photo or skyline. On the X header the wordmark is placed right so the avatar has room at the bottom left.
- Profile icon (approved, unchanged): a papercut skyline and radio mast drawn in `make.py` behind the badge.
- Badge: the Toko face in white on a magenta disc, mirroring the studio's `tokoBadge`. The repo has no raster RFH logo; `radiofree/icon-512.png` is a pixel Toko-Move character. The wordmark is set in DejaVu Sans Bold.

## Files
Each folder has `profile-1080.png`, `profile-circle-preview.png`, `x-header-1500x500.png`, `youtube-2560x1440.png` (key content inside the centred 1546×423 area), `generic-1920x1080.png` and `youtube-safe-area-check.png` (red box = safe area).
