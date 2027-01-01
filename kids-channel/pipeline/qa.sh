#!/bin/bash
# qa.sh video.mp4 tag -> 10 stills + contact sheet in qa/
v=$1; tag=$2; mkdir -p qa/$tag
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $v)
for i in $(seq 0 9); do t=$(python3 -c "print(round($d*($i+0.5)/10,2))"); ffmpeg -v error -y -ss $t -i $v -frames:v 1 qa/$tag/q$i.png; done
ffmpeg -v error -y -i qa/$tag/q%d.png -vf "scale=270:480,tile=5x2" qa/${tag}_contact.jpg
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate -of csv=p=0 $v
ffmpeg -i $v -af ebur128=framelog=quiet -f null - 2>&1 | grep -E "^\s+I:" | tail -1
