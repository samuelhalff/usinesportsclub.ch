#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
npm run typecheck
npm run build
npm test
test "$(cat public/robots.txt | tail -1)" = 'Disallow: /'
remote=dev/usinesportsclub-preview
scp infra/prices.mjs infra/live.mjs infra/events.mjs infra/planning.mjs infra/compose.yml infra/preview.conf infra/tunnel.yml immich:$remote/
rsync -az --exclude=/planning.json --delay-updates out/ immich:$remote/public/
ssh immich "cd $remote && docker compose up -d && docker compose restart planning && docker compose exec -T web nginx -t && docker compose exec -T web nginx -s reload"
