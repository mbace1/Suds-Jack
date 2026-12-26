#!/bin/bash
# seg.sh <composition> <name> <from-to>
cd "$(dirname "$0")/studio"; npx remotion render ../bundle $1 ../seg_$2.mp4 --frames=$3 --gl=swangle --browser-executable=/opt/pw-browsers/chromium_headless_shell --concurrency=4 --codec=h264 --crf=17 --muted --log=error > ../seg_$2.log 2>&1; echo "exit $?" >> ../seg_$2.log
