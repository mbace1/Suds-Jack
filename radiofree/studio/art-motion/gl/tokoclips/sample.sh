#!/usr/bin/env bash
# A worked example of the 30-second recipe in README.md: Toko clips + one gameplay file -> a vertical GL NEWS item.
#   gl/tokoclips/sample.sh <clips root> <color> <gameplay 16:9 video> <out.mp4> "<GAME NAME>" "<line 1>" "<line 2>"
# <clips root> holds desk/<color>/ and slot/<color>/ (gl/tokoclips/out, or a fresh render dir). Silent: sound is not made yet.
set -euo pipefail
R=$1; C=$2; GP=$3; OUT=$4; NAME=${5:-GAME}; L1=${6:-}; L2=${7:-}
HERE=$(cd "$(dirname "$0")" && pwd); FONT="$HERE/../../am/代码工程/lib/fonts/Anton-400.woff"
T=$(mktemp -d); D="$R/desk/$C/gl-toko-desk-$C"; SL="$R/slot/$C/gl-toko-slot-$C"
X="-c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -r 30 -an"
txt() { printf "drawtext=fontfile='%s':text='%s':fontsize=%s:fontcolor=white:borderw=6:bordercolor=black@0.85:x=(w-tw)/2:y=%s" "$FONT" "$1" "$2" "$3"; }
tag="drawtext=fontfile='$FONT':text='SAMPLE CUT':fontsize=30:fontcolor=white@0.5:x=w-tw-40:y=40"
# 1 open, with the item's label   2 throw
ffmpeg -v error -y -i "$D-open.mp4" -vf "$(txt 'INDIE FIND' 110 1500):enable='gte(t,1.4)',$tag" $X "$T/1.mp4"
ffmpeg -v error -y -i "$D-throw.mp4" -vf "$tag" $X "$T/2.mp4"
# 3 gameplay full frame: the 16:9 picture sharp in the middle over a blurred copy of itself, the game's name under it
ffmpeg -v error -y -ss 2 -t 7 -i "$GP" -filter_complex "[0]split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=30:4,eq=brightness=-0.06:saturation=1.8:gamma=1.1[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2,$(txt "$NAME" 120 1340),$tag" $X "$T/3.mp4"
# 4 back
ffmpeg -v error -y -i "$D-back.mp4" -vf "$tag" $X "$T/4.mp4"
# 5-7 Toko under the slot, gameplay BEHIND the transparent hole (x 60, y 250, 960x540)
slot() { # clip, gameplay start, seconds, caption, out
  ffmpeg -v error -y -ss "$2" -t "$3" -i "$GP" -c:v libvpx-vp9 -stream_loop -1 -i "$SL-$1-alpha.webm" -filter_complex "color=black:s=1080x1920:r=30[k];[0]scale=960:540[g];[k][g]overlay=60:250:shortest=1[b];[b][1]overlay=0:0:shortest=1,$(txt "$4" 84 1560),$tag" -t "$3" $X "$5"; }
slot wow 9 2.4 "" "$T/5.mp4"
slot idle 11.4 4 "$L1" "$T/6.mp4"
slot idle 15.4 4 "$L2" "$T/7.mp4"
slot nod 19.4 2 "" "$T/8.mp4"
# 9 outro
ffmpeg -v error -y -i "$D-outro.mp4" -vf "$tag" $X "$T/9.mp4"
for i in 1 2 3 4 5 6 7 8 9; do echo "file '$T/$i.mp4'"; done > "$T/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$T/list.txt" -c:v libx264 -crf 21 -maxrate 13M -bufsize 26M -preset slow -pix_fmt yuv420p -movflags +faststart "$OUT"
rm -rf "$T"; echo "wrote $OUT"
