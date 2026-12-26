#!/bin/bash
# toedit.sh : the pictures go to the edit, and the edit is told how many there are
cd "$(dirname "$0")"; P=../studio/studio/public
for e in 00 01 02 03 04 05 06 07 08 09 10 11 12 13 14; do for d in out/f${e}_v3/*/; do [ -d "$d" ] || continue; s=$(basename $d); mkdir -p $P/ep${e}s/$s; cp -u $d/[0-9][0-9][0-9].* $d/shot.json $P/ep${e}s/$s/ 2>/dev/null; cp -u $d/cues.json $P/ep${e}s/$s/ 2>/dev/null; done; done
cp -u $P/ep13assets/bark210.jpg $P/ep13s/ 2>/dev/null; cp -u $P/ep14assets/kartta.jpg $P/ep14s/ 2>/dev/null
python3 - <<'P'
import glob, json, os
o = {}
for f in glob.glob('out/f[01][0-9]_v3/*/shot.json'): e, s = f.split('/')[1][1:3], f.split('/')[2]; o[f'ep{e}s/{s}'] = json.load(open(f))['n']
json.dump(o, open('../studio/studio/src/episodes/puppetN.json', 'w'), indent=1); print({k: (v, len(glob.glob(f"out/f{k[2:4]}_v3/{k.split('/')[1]}/[0-9][0-9][0-9].*"))) for k, v in o.items()})
P
