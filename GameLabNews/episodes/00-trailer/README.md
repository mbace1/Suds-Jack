# How to build an episode from this one

    NODE_PATH=$(npm root -g) node render.mjs <out dir> --stills 0.8,6,20     # look first
    NODE_PATH=$(npm root -g) node render.mjs <out dir>                       # frames + picture.mp4 (about a minute)

Copy the folder, then change the drawing functions and the words. Keep these:
- **Three zones that never overlap:** name on top, picture in the bordered window, words below it. Compose the picture for the window, never under the words.
- **Main GL's skeleton:** two-line hook with the accent bar on line two, title card, three numbered beats, flat accent end card.
- **One accent, `#FB5416`.** Everything else is slate, grey or white.
- **The hook is readable on frame 1**, because that is the thumbnail.
- **One idea per beat, shown as something that happens.** If a beat is only text on a card, find the picture.
- Every number in a real episode goes in a `sources.md` next to the script, with a link that somebody opened and read.

Fonts: Inter and IBM Plex Mono, SIL OFL 1.1 (licences in `fonts/`).
