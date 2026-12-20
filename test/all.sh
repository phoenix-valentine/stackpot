#!/bin/sh
# Runs the whole headless test in four parallel parts. Exit code 0 = everything passed.
cd "$(dirname "$0")/.." || exit 1
d=$(mktemp -d); bad=0
for p in focused careless determinism; do node test/sim.test.js --only=play --part=$p >"$d/$p" 2>&1 & eval "p_$p=$!"; done
node test/sim.test.js --only=rules >"$d/rules" 2>&1 & p_rules=$!
for p in focused careless determinism rules; do
  eval "wait \$p_$p" || bad=1
  echo "--- $p"; grep -E "FAIL|median|escalation|passed|rror" "$d/$p"
done
rm -r "$d"; exit $bad
