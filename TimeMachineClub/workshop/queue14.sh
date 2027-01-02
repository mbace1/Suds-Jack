#!/bin/bash
# film 3 waits for film 2
cd "$(dirname "$0")"; D=$PWD; while pgrep -f "queue13.sh" >/dev/null; do sleep 5; done
one() { for q in "$@"; do s=${q%%:*}; p=72; n=9; [ "$s" = sivu ] && p=170 && n=8; L=$D/log/f14_v1_$s.log; (cd snap14; uv run -q --with bpy --with numpy --with scikit-image --with pillow python -u f14.py $s $D/out/f14_v1/$s $p $n) > $L 2>&1; echo "exit $?" >> $L; done; }
one ovi v1700 kuningas sota kakku & one sekaisin kolme lisaa katoaa loppu sivu & wait; echo done > log/q14.done
