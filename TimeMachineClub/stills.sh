#!/bin/bash
# stills.sh <composition> <seconds...>  : bundle, then frames into ../st
C=$1; shift; export C; cd "$(dirname "$0")/studio"; mkdir -p ../st; rm -f ../st/*.jpg; npx remotion bundle src/index.ts --out-dir ../bundle --log=error >/dev/null 2>&1
B=/opt/pw-browsers/chromium_headless_shell
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c 'npx remotion still ../bundle $C ../st/$(printf "%05.1f" {}).jpg --frame=$(python3 -c "print(int({}*60))") --image-format=jpeg --scale=0.4 --gl=swangle --browser-executable='$B' --log=error 2>&1 | cut -c1-300 | tail -2'
cd ../st; uv run -q --with pillow python - <<'P'
from PIL import Image, ImageDraw; import glob
F=sorted(glob.glob('*.jpg')); n=len(F); c=min(7,n); r=-(-n//c); S=Image.new('RGB',(c*260,r*462))
for i,f in enumerate(F): m=Image.open(f).resize((256,455)); S.paste(m,(i%c*260,i//c*462)); ImageDraw.Draw(S).text((i%c*260+6,i//c*462+4),f[:-4],fill=(255,255,0))
S.save('../sheet.png')
P
