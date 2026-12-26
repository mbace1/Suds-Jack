#!/bin/bash
# patch.sh <composition> <spec id> <out name> <from-to> <from-to> ...   new parts into the full render, and the mix again
cd "$(dirname "$0")"; C=$1 ID=$2 OUT=$3; shift 3; (cd studio; npx remotion bundle src/index.ts --out-dir ../b_p_$C --log=error > /dev/null 2>&1); I="-i full_$C.mp4"; F=""; L=""; at=0; k=0; n=0; N=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 full_$C.mp4 | tr -d ,)
for r in "$@"; do a=${r%-*}; b=${r#*-}; k=$((k+1)); (cd studio; npx remotion render ../b_p_$C $C ../seg_$C$k.mp4 --frames=$r --gl=swangle --browser-executable=/opt/pw-browsers/chromium_headless_shell --concurrency=4 --codec=h264 --crf=17 --muted --log=error) > seg_$C$k.log 2>&1 || { echo "failed $r"; exit 1; }
  I="$I -i seg_$C$k.mp4"; F="$F[0:v]trim=start_frame=$at:end_frame=$a,setpts=PTS-STARTPTS[p$n];[$k:v]setpts=PTS-STARTPTS[q$n];"; L="$L[p$n][q$n]"; n=$((n+1)); at=$((b+1)); done
if [ $at -lt $N ]; then F="$F[0:v]trim=start_frame=$at,setpts=PTS-STARTPTS[t];"; L="$L[t]"; m=$((2*n+1)); else m=$((2*n)); fi
ffmpeg -loglevel error -y $I -i studio/public/$ID/mix.wav -filter_complex "$F${L}concat=n=$m:v=1[v]" -map "[v]" -map $((k+1)):a -r 60 -c:v libx264 -crf 20 -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart ../out/$OUT.mp4 && echo "patched $OUT"; rm -rf b_p_$C
