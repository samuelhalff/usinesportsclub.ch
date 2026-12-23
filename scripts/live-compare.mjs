import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { publicFeed } from "../infra/live.mjs";
import names from "../integration/app/public-first-names.json" with { type: "json" };
import activities from "../integration/app/public-activities.json" with { type: "json" };
const live = await publicFeed(activities, names)();
const fromSite = process.env.BASE;
const reference = fromSite
  ? await (
      await fetch(fromSite + "/planning.json", { cache: "no-store" })
    ).json()
  : JSON.parse(readFileSync("public/planning.json"));
const normalize = (rows) =>
  rows
    .filter((s) => Date.parse(s.start) > Date.now())
    .map((s) => {
      assert.deepEqual(Object.keys(s).sort(), [
        "end",
        "instructor",
        "name",
        "slug",
        "start",
      ]);
      return [
        s.name,
        s.slug,
        s.instructor,
        Date.parse(s.start),
        Date.parse(s.end),
      ].join("|");
    })
    .sort();
const current = normalize(live.sessions),
  prev = normalize(reference.sessions);
console.log(
  new Date().toISOString(),
  "App",
  live.updated,
  current.length,
  "séances",
  fromSite ? "préversion" : "relevé MCP",
  reference.updated,
  prev.length,
  "séances",
);
assert(current.length > 0);
if (fromSite)
  assert(Math.abs(Date.now() - Date.parse(reference.updated)) < 120000);
assert.equal(current.length, prev.length);
assert(
  current.every((s, i) => s === prev[i]),
  "Écart à examiner avant mise en ligne",
);
console.log(
  "Identité vérifiée sur les cinq champs publics pour chaque séance.",
);
