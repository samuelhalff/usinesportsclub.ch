import assert from "node:assert/strict";
import { publicFeed } from "../infra/live.mjs";
import names from "../integration/app/public-first-names.json" with { type: "json" };
import activities from "../integration/app/public-activities.json" with { type: "json" };
let calls = 0;
const read = publicFeed(activities, names, (...args) => {
  calls++;
  return fetch(...args);
});
const groups = await Promise.all(Array.from({ length: 100 }, () => read()));
assert.equal(calls, 1);
const key = (s) => s.start + "|" + s.name;
const real = groups[0].sessions.map(key).sort();
assert(real.length);
const site = await (
  await fetch("https://usine.ark-fid.ch/planning.json")
).json();
assert.deepEqual(site.sessions.map(key).sort(), real);
console.log(
  "API publique de l’app et relais hébergé identiques sur les horaires et noms des",
  real.length,
  "séances. 100 lectures simultanées, une seule requête réelle à l’app. Relevé app",
  groups[0].updated,
  "relevé site",
  site.updated,
);
