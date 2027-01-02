#!/bin/bash
# prev.sh <step> <script:shot>...   small, quick, into out/pv/<shot>
cd "$(dirname "$0")"; N=$1; shift; export TH=2; renice -n 17 $$ >/dev/null
one(){ s=${1%%:*}; k=${1##*:}; mkdir -p out/pv/$s; rm -rf out/pv/$s/$k; ./go.sh $s.py $k $PWD/out/pv/$s/$k 20 2 0 999 $N > out/pv/$s/$k.log 2>&1; grep -A12 "Traceback" out/pv/$s/$k.log | tail -4; }
export -f one; export N; printf '%s\n' "$@" | xargs -P ${PJ:-3} -I{} bash -c 'one {}'
