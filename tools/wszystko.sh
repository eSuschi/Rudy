#!/bin/sh
# Pełny przegląd: wszystkie scenariusze po kolei, na końcu podsumowanie błędów. Uruchamiać na początku każdej rundy prac.
cd "$(dirname "$0")/.."
fail=0
for f in tools/scenariusze/*.mjs; do
  n=$(basename "$f" .mjs)
  out=$(node tools/run.mjs "$f" 2>&1)
  e=$(echo "$out" | grep -c 'ERROR')
  b=$(echo "$out" | grep -o '"bad":\[[^]]*\]' | grep -vc '"bad":\[\]')
  [ "$e" != "0" ] || [ "$b" != "0" ] && fail=$((fail + 1))
  echo "$n: błędy=$e naruszenia=$b :: $(echo "$out" | tail -1 | cut -c1-110)"
done
echo "RAZEM scenariuszy z problemami: $fail"
