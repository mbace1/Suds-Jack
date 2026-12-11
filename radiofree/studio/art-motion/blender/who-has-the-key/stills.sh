#!/usr/bin/env bash
# WHO HAS THE KEY?: five captioned stills + a contact sheet.
#   blender/who-has-the-key/stills.sh <scratch dir> [--no-render]
# Renders each shot in Blender (Cycles, CPU), burns the shot's tag in, then runs the house caption pass over them
# (pipeline/plan.mjs + pipeline/text/overlay.html), so the type is the same as every other RFH film.
set -euo pipefail
A=$(cd "$(dirname "$0")/../.." && pwd); F=$A/blender/who-has-the-key; O=${1:?scratch dir}; mkdir -p "$O/final" "$O/plan" "$O/src" "$O/cap"
SHOTS=(door inside desk cabinet hook); cd "$A"
if [ "${2:-}" != "--no-render" ]; then for s in "${SHOTS[@]}"; do uv run -q --with bpy --with fonttools python "$F/scene.py" "$s" "$O/final/$s.png" --samples "${SAMPLES:-24}" | grep '^RENDER'; done; fi
node pipeline/plan.mjs "$F" en "$O/plan" >/dev/null 2>&1 || true   # the plan is written before the engine-only eras step fails
[ -f "$O/plan/plan.json" ] || { echo "no plan.json"; exit 1; }
FONT=$(python3 - <<PY
import os, tempfile; print(os.path.join(tempfile.gettempdir(), 'whk-fonts', 'Poppins-600.ttf'))
PY
)
rm -f "$O"/src/f*.jpg; TS=""
python3 - "$O" "$F" > "$O/shots.txt" <<'PY'
import json, sys
O, F = sys.argv[1:]; p = json.load(open(O + '/plan/plan.json')); ui = json.load(open(F + '/copy.json'))['ui']
sh = p['shots']; ends = [s['t0'] for s in sh[1:]] + [p['end']]
for i, (s, e) in enumerate(zip(sh, ends)):
    open(f"{O}/tag{i + 1}.txt", 'w').write(ui[f'tag{i + 1}']['en'])
    print(s['id'], round(s['t0'] * 30), round(e * 30), round(s['t0'] + (e - s['t0']) * 0.8, 2), i + 1)
PY
while read -r id a b t n; do
  ffmpeg -nostdin -v error -y -i "$O/final/$id.png" -vf "drawtext=fontfile='$FONT':textfile='$O/tag$n.txt':expansion=none:fontsize=25:fontcolor=0x17120a:box=1:boxcolor=0xf0a338@0.96:boxborderw=13:x=(w-tw)/2:y=1586" -q:v 2 "$O/src/$id.jpg"
  for ((k=a+1;k<=b+2;k++)); do ln -sf "$O/src/$id.jpg" "$O/src/f$(printf %05d $k).jpg"; done; TS="$TS,$t"
done < "$O/shots.txt"
N=$(ls "$O"/src/f*.jpg | wc -l)
NODE_PATH=$(npm root -g) node pipeline/render.mjs pipeline/text/overlay.html "$O/cap" --fonts am/代码工程/lib/fonts --lang en --mount _out="$O" --query "plan=/_out/plan/plan.json&src=/_out/src/&n=$N" --stills "${TS#,}" | tail -1
i=0; IN=(); for f in $(ls "$O"/cap/t*.png | sort -V); do i=$((i+1)); cp "$f" "$A/previews/who-has-the-key-still-$i.png"; IN+=(-i "$f"); done
ffmpeg -v error -y "${IN[@]}" -filter_complex "hstack=$i,scale=2700:-1" "$A/previews/who-has-the-key-stills.png"
python3 - "$O" <<'PY'
import json, sys
for c in json.load(open(sys.argv[1] + '/cap/report.json'))['captions']: print(c['id'], max(c['widths']), 'inSafe' if c['inSafe'] else 'OUT OF SAFE', c.get('covers'))
PY
