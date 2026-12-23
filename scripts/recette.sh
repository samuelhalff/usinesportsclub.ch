#!/bin/sh
# Tests en lecture seule du site servi, hors envoi de courriel et réservation.
set -eu
cd "$(dirname "$0")/.."
tour=${1:?Fournir un nom de revue inédit}
case "$tour" in *[!a-zA-Z0-9_-]*) exit 2;; esac
d=docs/revue/$tour
mkdir "$d"
export BASE=${BASE:-http://127.0.0.1:4781}
unset DARK
FRESH=1 npm test >"$d/build.txt"
node scripts/appearance.mjs "$tour" >"$d/apparence.txt"
node scripts/scroll-ends.mjs "$tour" >"$d/defilement.txt"
node scripts/menu-resize.mjs >"$d/redimensionnement.txt"
node scripts/crops.mjs >"$d/cadrages.txt"
node scripts/actions.mjs "$tour" >"$d/actions.txt"
node scripts/server-planning.mjs "$tour" >"$d/serveur.txt"
node scripts/visit-limit.mjs >"$d/limites.txt"
node scripts/booking.mjs "$tour" >"$d/reservation.txt"
node scripts/journeys.mjs "$tour" >"$d/parcours.txt"
node scripts/webkit.mjs >"$d/webkit.txt"
node scripts/keyboard.mjs >"$d/clavier.txt"
node --experimental-strip-types scripts/off-peak.mjs >"$d/off-peak.txt"
node --experimental-strip-types scripts/course-links.mjs >"$d/liens.txt"
node scripts/visual-review.mjs "$tour"
for suffix in "" dark; do
  if [ "$suffix" = dark ]; then export DARK=1; fi
  node scripts/review.mjs "$tour$suffix"
  node scripts/alignment.mjs "$tour$suffix"
  node scripts/layouts.mjs >"$d/largeurs$suffix.txt"
  node scripts/audit-states.mjs >"$d/etats$suffix.txt"
  node -e 'const a=require("./"+process.argv[1]+"/audit.json"); require("node:assert/strict").deepEqual(a.violations,{})' "$d$suffix"
done
unset DARK
SLOW=1 node scripts/measure.mjs >"$d/mobile-lent.txt"
