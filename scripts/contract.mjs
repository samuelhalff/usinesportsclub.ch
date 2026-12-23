// Exercise the proposed app route with simulated dependencies only.
import ts from "typescript";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const dir = "integration/app/";
const activities = JSON.parse(
  readFileSync(dir + "public-activities.json", "utf8"),
);
const code = ts.transpileModule(readFileSync(dir + "route.ts", "utf8"), {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.CommonJS,
  },
}).outputText;
const env = { PUBLIC_GROUP_TIMETABLE: "0" },
  exports = {};
const start = new Date(Date.now() + 60000),
  end = new Date(+start + 3600000);
const row = {
  activity: "Bike",
  start,
  end,
  coach: "Private",
  coachId: 99,
  booked: 12,
};
const mocks = {
  connection: async () => {},
  dayKey: () => "",
  addDays: () => "",
  cacheLife: () => {},
  cacheTag: () => {},
  zurichToUtc: () => new Date(),
  listSessions: async () => [
    row,
    { ...row, coach: "Ruth Exemple", activity: "U Sculpt 45 min" },
    { ...row, activity: "Private" },
    { ...row, activity: "Bootcamp" },
    { ...row, activity: "Body Combat" },
    { ...row, start: new Date(0) },
  ],
  packCreditFor: (a) => a === "Bootcamp",
  includedKindFor: (a) => a === "Body Combat",
  default: activities,
};
new Function("exports", "require", "process", code)(
  exports,
  (name) => (name.endsWith("first-names.json") ? { default: ["Ruth"] } : mocks),
  {
    env,
  },
);
assert.equal((await exports.GET()).status, 404);
env.PUBLIC_GROUP_TIMETABLE = "1";
const payload = await (await exports.GET()).json();
assert.deepEqual(
  payload.sessions.map((x) => x.name),
  ["Bike", "U Sculpt 45 min"],
);
assert.deepEqual(Object.keys(payload.sessions[0]).sort(), [
  "end",
  "instructor",
  "name",
  "slug",
  "start",
]);
assert.deepEqual(
  payload.sessions.map((r) => r.instructor),
  [null, "Ruth"],
);
mocks.listSessions = async () => {
  throw Error();
};
assert.equal((await exports.GET()).status, 503);
console.log("Contrat app vérifié avec dépendances simulées");
