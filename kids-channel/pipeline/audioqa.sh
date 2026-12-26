#!/bin/bash
# audioqa.sh file.wav|mp4 outprefix : integrated loudness, LRA, true peak, plus a spectrogram + waveform image
f="$1"; o="$2"
ffmpeg -hide_banner -nostats -i "$f" -af ebur128=peak=true -f null - 2>&1 | awk '/Summary/{s=1} s' | grep -E "I:|LRA:|Peak:" | tr -s ' ' | tr '\n' ' '; echo
ffmpeg -v error -y -i "$f" -lavfi "showspectrumpic=s=1200x400:legend=0:scale=log[s];[0:a]showwavespic=s=1200x200:colors=white[w];[s][w]vstack" -frames:v 1 "$o.png"
