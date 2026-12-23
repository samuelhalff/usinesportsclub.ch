import { link } from "./paths.mjs";
import { readdirSync } from "node:fs";
import assert from "node:assert/strict";
const base = process.env.BASE || "https://usine.ark-fid.ch";
const paths = readdirSync("out/fr", { recursive: true })
  .filter((f) => f.endsWith("index.html"))
  .flatMap((x) =>
    ["fr", "en"].map((lang) => link(lang, x.replace(/\/?index.html$/, ""))),
  );
import routes from "../src/i18n/routes.json" with { type: "json" };
assert.equal(paths.length, Object.keys(routes).length * 2);
const robots = await fetch(base + "/robots.txt");
assert.match(await robots.text(), /User-agent: \*\s+Disallow: \/\s*$/i);
let checked = 0;
async function check(path, status = 200) {
  const r = await fetch(base + path, { redirect: "manual" });
  assert.equal(r.status, status, path);
  assert.match(r.headers.get("x-robots-tag"), /noindex/i, path);
  const body = await r.text();
  if (paths.includes(path)) {
    assert.match(body, /<meta name="robots" content="noindex/, path);
    assert(!body.includes("Opéra"), path);
    assert(body.includes('<html lang="' + path.slice(1, 3) + '-CH"'), path);
    checked++;
  }
}
for (let i = 0; i < paths.length; i += 4)
  await Promise.all(paths.slice(i, i + 4).map((p) => check(p)));
await check("/", 301);
await check("/fr/verification-404/", 404);
await check("/planning.json");
console.log(
  checked,
  "pages publiques HTML et en-têtes noindex. Racine, erreur 404, planning et robots vérifiés.",
);
