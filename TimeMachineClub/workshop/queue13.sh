#!/bin/bash
# film 2 waits for film 1 to finish, then two shots at a time
cd "$(dirname "$0")"; D=$PWD; while pgrep -f "all.sh f12" >/dev/null; do sleep 5; done
one() { for s in "$@"; do L=$D/log/f13_v1_$s.log; (cd snap13; uv run -q --with bpy --with numpy --with scikit-image --with pillow python -u f13.py $s $D/out/f13_v1/$s 72 9) > $L 2>&1; echo "exit $?" >> $L; done; }
one jatti nimi novgorod kirjaimet hevonen loppu & one peto karkaa kirje maa oma & wait; echo done > log/q13.done
