import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { tips, tipId } from "../src/lib/guide.ts";
const courses = JSON.parse(
  readFileSync("integration/app/public-activities.json", "utf8"),
);
for (const [name, discipline] of Object.entries(courses)) {
  const html = readFileSync(
    "out/fr/cours/" + discipline + "/index.html",
    "utf8",
  );
  assert.equal(
    tips[discipline].filter(
      ([title, body]) => name === title && body.length > 0,
    ).length,
    1,
    name,
  );
  assert.equal(html.split('id="' + tipId(name) + '"').length, 2, name);
}
console.log(
  Object.keys(courses).length,
  "formats publics avec un texte et une ancre unique dans le HTML de la bonne discipline.",
);
