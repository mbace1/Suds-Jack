#!/bin/bash
# qa.sh <name>: frames, length, loudness, and a sheet of 24 pictures
cd "$(dirname "$0")"; f=renders/$1.mp4
ffprobe -v error -select_streams v -show_entries stream=nb_frames,duration,width,height,r_frame_rate -of csv=p=0 $f; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $f)
ffmpeg -hide_banner -nostats -i $f -vn -af loudnorm=print_format=json -f null - 2>&1 | grep -E 'input_(i|tp)' &
ffmpeg -loglevel error -y -i $f -vf "fps=24/$D,scale=216:-1,tile=8x3" -frames:v 1 qa_$1.png & wait; ls -la $f | awk '{print $5}'
