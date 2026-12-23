import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
for (const file of [
  "docs/CONTROLE.md",
  "docs/revue/" + (process.argv[2] || "T23") + "/PAGES.md",
]) {
  const text = readFileSync(file, "utf8");
  const links = [...text.matchAll(/\]\(([^)]+)\)/g)]
    .map((m) => m[1])
    .filter((l) => !l.startsWith("https://"));
  for (const link of links) {
    const path = resolve(dirname(file), link);
    assert(existsSync(path), path);
  }
  console.log(file, links.length, "liens locaux présents");
}
const matrix = readFileSync("docs/CONTROLE-IMAGE.csv", "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(1);
const keys = matrix.map((l) => l.split(";")[0]);
assert.equal(matrix.length, 1097);
assert.equal(new Set(keys).size, matrix.length);
const ref = readFileSync("docs/CONTROLE.md", "utf8");
const families = new Set(keys.map((k) => k.split("-")[0]));
for (const f of [...families, "Total"]) {
  const rows = matrix.filter((l) => f === "Total" || l.startsWith(f + "-"));
  const counts = [..."VPALX"].map(
    (s) => rows.filter((l) => l.split(";")[1] === s).length,
  );
  assert.equal(
    counts.reduce((a, b) => a + b, 0),
    rows.length,
  );
  assert(
    ref.includes("| " + [f, ...counts, rows.length].join(" | ") + " |"),
    f,
  );
}
console.log(
  keys.length,
  "identifiants distincts,",
  families.size,
  "familles, totaux vérifiés",
);
