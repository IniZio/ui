#!/bin/bash
start=$(date +%s.%N)
bash "$@"
status=$?
printf 'timed %.1fs %s\n' "$(echo "$(date +%s.%N) - $start" | bc)" "$2"
exit $status
