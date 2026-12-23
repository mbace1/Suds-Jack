#!/bin/bash
# render.sh [en fi]: Remotion render per language, the mix is already loudness-normalised (-14 LUFS, true peak <= -1.5 dBTP) by pipeline/prep.py, so the streams are copied; logs timings
cd "$(dirname "$0")/studio"; mkdir -p ../renders ../work
for l in ${@:-en fi}; do
  s=$(date +%s)
  npx remotion render proof-$l ../work/tmc_${l}_raw.mp4 --gl=swangle --bundle-cache=false --concurrency=6 --codec=h264 --crf=18 --audio-codec=aac --log=error
  m=$(date +%s)
  ffmpeg -v error -y -i ../work/tmc_${l}_raw.mp4 -c copy ../renders/tmc_proof_${l}.mp4
  e=$(date +%s); echo "render_$l remotion=$((m-s))s loudnorm=$((e-m))s" >> ../render_times_tmc.log
done
echo RENDER_DONE >> ../render_times_tmc.log
