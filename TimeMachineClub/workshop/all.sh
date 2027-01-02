#!/bin/bash
# all.sh <film> <version> <pct> <samples> <shots...>: from the frozen copy in snap/, so work can go on. Pictures that exist are not made again.
cd "$(dirname "$0")"; F=$1 V=$2 P=$3 M=$4; shift 4; D=$PWD; for s in "$@"; do L=$D/log/${F}_${V}_$s.log; (cd snap; uv run -q --with bpy --with numpy --with scikit-image --with pillow python -u $F.py $s $D/out/${F}_$V/$s $P $M) > $L 2>&1; echo "exit $?" >> $L; done
