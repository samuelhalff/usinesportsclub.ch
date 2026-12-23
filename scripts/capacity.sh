#!/bin/sh
# From repository root, after building out/ and saving a fresh public feed locally.
set -eu
test -s out/planning.json
test -s out/fr/index.html
net=usine-test-$$
docker network create --internal $net >/dev/null
trap 'docker rm -f "$net-web" "$net-feed" >/dev/null; docker network rm "$net" >/dev/null' EXIT
docker run --rm -d --name "$net-feed" --network "$net" --network-alias planning --cpus=.35 --memory=256m --memory-swap=256m --read-only -v "$PWD/out:/site:ro" -v "$PWD/infra/events.mjs:/relay/events.mjs:ro" -v "$PWD/infra/price-sheet.mjs:/relay/price-sheet.mjs:ro" -v "$PWD/infra/prices.mjs:/relay/prices.mjs:ro" -v "$PWD/infra/live.mjs:/relay/live.mjs:ro" -v "$PWD/infra/planning.mjs:/relay/planning.mjs:ro" -v "$PWD/scripts/replay-planning.mjs:/fixture.mjs:ro" node:22-bookworm-slim node --import /fixture.mjs /relay/planning.mjs >/dev/null
docker run --rm -d --name "$net-web" --network "$net" --cpus=.2 --memory=48m --memory-swap=48m -v "$PWD/out:/usr/share/nginx/html:ro" -v "$PWD/infra/preview.conf:/etc/nginx/conf.d/default.conf:ro" nginx:1.27-alpine >/dev/null
sleep 2
docker run --rm -i --network "$net" node:22-bookworm-slim node --input-type=module - "$net-web" <<'JS'
const paths=["fr/","en/timetable/","fr/planning/","en/team/","fr/abonnements/","en/contact/"];
let errors=0,stat=[],count=0;
await Promise.all(Array.from({length:6},async(_,i)=>{
for(let j=0;j<100;j++){
const path=paths[(i+j)%6];
const t=Date.now();const r=await fetch("http://"+process.argv[2]+"/"+path);const text=await r.text();stat.push(Date.now()-t);
if(!r.ok||!text.includes("</html>")||(["fr/","en/timetable/","fr/planning/"].includes(path)&&!text.includes("schedule-seed"))) errors++;
else count++;
}}))
console.log("Local isolé sans accès externe, planning rejoué. Six clients, 600 pages, dont 300 dynamiques.",count,"valides,",errors,"erreurs. p95",stat.sort((a,b)=>a-b)[569],"ms.");
if(errors) process.exitCode=1;
JS
for n in "$net-web" "$net-feed";do docker inspect -f '{{.Name}} {{.HostConfig.NanoCpus}} {{.HostConfig.Memory}} {{.State.OOMKilled}}' "$n";docker exec "$n" cat /sys/fs/cgroup/memory.peak; done
