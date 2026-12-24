import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import legacy from "../src/editorial/legacy.json" with { type: "json" };
import { link } from "./paths.mjs";
const base = process.env.BASE || "https://usine.ark-fid.ch";
const checkRobots =
  base === "https://www.usinesportsclub.ch"
    ? assert.doesNotMatch
    : assert.match;
const routes = { "/": "", ...legacy };
const lines = [
  "Joomla,Destination,Statut HTTP,Cible HTTP,Ancre,Variantes vérifiées",
];
const tests = Object.entries({
  ...routes,
  "/component/users/login": "application",
  "/images/planning/Planning-Nov-Dec-26.pdf": "planning",
});
const cache = new Map();
async function check([old, target]) {
  const [slug, id] = target.split("#");
  const dest = link("fr", slug);
  const login = old === "/component/users/login";
  const variants = login
    ? [old, old + "/"]
    : old === "/" || old.endsWith(".pdf")
      ? [old]
      : [old, old + "/", old + ".html", "/index.php" + old, old.toUpperCase()];
  for (const variant of variants) {
    const query = "?utm_source=controle&v=2";
    const r = await fetch(base + variant + query, { redirect: "manual" });
    assert.equal(r.status, 301, variant);
    checkRobots(r.headers.get("x-robots-tag") || "", /noindex/i);
    const url = new URL(r.headers.get("location"), base);
    assert.equal(
      url.href,
      base + dest + (login ? "" : query) + (id ? "#" + id : ""),
      variant,
    );
    if (!cache.has(dest))
      cache.set(
        dest,
        fetch(url, { redirect: "manual" }).then(async (page) => {
          assert.equal(page.status, 200, dest);
          checkRobots(page.headers.get("x-robots-tag") || "", /noindex/i);
          return page.text();
        }),
      );
    const page = await cache.get(dest);
    if (id) assert(page.includes('id="' + id + '"'), old);
  }
  return [
    old,
    dest + (id ? "#" + id : ""),
    301,
    200,
    id ? "OK" : "",
    variants.length,
  ].join(",");
}
for (let i = 0; i < tests.length; i += 4)
  lines.push(...(await Promise.all(tests.slice(i, i + 4).map(check))));
const path = process.argv[2];
if (path) writeFileSync(path, lines.join("\n") + "\n");
console.log(
  Object.keys(routes).length,
  "URL Joomla + PDF et connexion, 301 directes, paramètres supprimés sur la connexion, ancres conservées,",
  cache.size,
  "destinations 200",
);
