#!/bin/bash
# Downloads the royalty-free music and CC0 SFX used by the proof into audio_src/ (nothing here is committed; see CREDITS.md for licences).
# Run from the folder that holds pipeline/:  bash tools/fetch_audio.sh
set -e
D="$(cd "$(dirname "$0")/.." && pwd)/audio_src"; mkdir -p "$D"; cd "$D"
# Instruments: VSCO 2 Community Edition (CC0 1.0), raw files from https://github.com/sgossner/VSCO-2-CE (licence kept next to them)
mkdir -p vsco; ( cd vsco
R=https://raw.githubusercontent.com/sgossner/VSCO-2-CE/HEAD
curl -sL -m 60 -o LICENSE_VSCO2CE.txt $R/LICENSE
tree=$(curl -sL -m 60 https://api.github.com/repos/sgossner/VSCO-2-CE/git/trees/HEAD?recursive=1)
for p in $(echo "$tree" | grep -o '"path": *"[^"]*\.wav"' | sed 's/"path": *"//;s/"$//' | sed 's/ /%20/g' | grep -E '/(KSHarp|LDFlute_susNV|LogDrum(Hi|Lo)_MedM|Tumba-(HitN|Tap1)|Quinto-(HitN|Tap1)|Conga-(HitN|Tap1)|Claves1_Hit|Tamb1-(Hit|Shake)|Triangle6-Hit|BellTree_Stroke1|Marimba_hit_Outrigger_(C2|F3|C4|G4|B4|C6)_loud_01|glock_medium_(G4|C5|G5|C6))[^/]*\.wav$'); do
  curl -sL -m 90 -O "$R/$p"; done ); true
# SFX: Freesound, all CC0 1.0 (the page is checked for the CC0 licence text; the site's HQ preview mp3 is used)
fs() { # <page url> <name>
  curl -sL -m 30 -A 'Mozilla/5.0' "$1" -o page_$2.html
  grep -q 'publicdomain/zero/1.0' page_$2.html || { echo "NOT CC0: $1"; exit 1; }
  curl -sL -m 60 -o $2.mp3 "$(grep -o 'https://cdn.freesound.org/previews/[^"]*-hq.mp3' page_$2.html | head -1)"
}
fs https://freesound.org/people/Vrymaa/sounds/753282/ parchment
fs https://freesound.org/people/FableVision_Studios/sounds/182869/ sandy_steps
fs https://freesound.org/people/piedoom/sounds/234221/ paper_rip
fs https://freesound.org/people/jeneveev/sounds/544639/ curtain
fs https://freesound.org/people/Breviceps/sounds/457529/ stone_sarc
fs https://freesound.org/people/moxobna/sounds/133893/ jar_set
fs https://freesound.org/people/martinimeniscus/sounds/199332/ sand_pour
rm -f page_*.html; ls -la
