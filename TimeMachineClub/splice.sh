#!/bin/bash
# splice.sh <composition> <seg name> <from> <to> <spec id> <out name>   a new part (seg.sh) into the full render, and the mix again
cd "$(dirname "$0")"; F=full_$1.mp4; ffmpeg -loglevel error -y -i $F -i seg_$2.mp4 -i studio/public/$5/mix.wav -filter_complex "[0:v]trim=end_frame=$3,setpts=PTS-STARTPTS[a];[1:v]setpts=PTS-STARTPTS[b];[0:v]trim=start_frame=$(($4+1)),setpts=PTS-STARTPTS[c];[a][b][c]concat=n=3:v=1[v]" -map "[v]" -map 2:a -r 60 -c:v libx264 -crf 20 -preset veryfast -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart renders/$6.mp4 && echo spliced
