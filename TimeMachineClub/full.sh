#!/bin/bash
# full.sh <composition> <spec id> <out name>   whole film with its mix, from its own bundle so work can go on
cd "$(dirname "$0")/studio"; B=../b_$1; rm -rf $B; npx remotion bundle src/index.ts --out-dir $B --log=error > /dev/null 2>&1
npx remotion render $B $1 ../full_$1.mp4 --gl=swangle --browser-executable=/opt/pw-browsers/chromium_headless_shell --concurrency=4 --codec=h264 --crf=17 --muted --log=error > ../full_$1.log 2>&1; echo "exit $?" >> ../full_$1.log
ffmpeg -loglevel error -y -i ../full_$1.mp4 -i public/$2/mix.wav -map 0:v -map 1:a -c:v libx264 -crf 21 -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ../renders/$3.mp4 && echo done >> ../full_$1.log; rm -rf $B
