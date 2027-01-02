#!/bin/bash
# work.sh <queue file>: two hands take lines "script shot outdir first last step" from the queue until it is empty. frames that exist are skipped
cd "$(dirname "$0")"; Q=$1; export TH=2
hand(){ while :; do L=$(flock $Q.lock bash -c "head -n1 $Q; sed -i 1d $Q"); [ -z "$L" ] && { [ -f $Q.more ] && sleep 5 && continue; break; }; set -- $L; echo "$(date +%T) $L" >> $Q.log; ./go.sh snap15/$1 $2 $PWD/out/$3/$2 72 6 $4 $5 $6 > log_$2_$4.txt 2>&1; echo "$(date +%T) end $2 $4 $?" >> $Q.log; done; }
touch $Q.lock; hand & hand & hand & wait; echo "$(date +%T) empty" >> $Q.log
