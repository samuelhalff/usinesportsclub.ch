import registry from "../src/i18n/routes.json" with { type: "json" };
const pageCount = Object.keys(registry).length;
import { link } from "./paths.mjs";
const lang = process.env.SITE_LANG === "en" ? "en" : "fr";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const dir = "docs/revue/" + (process.argv[2] || "T20");
const base = process.env.BASE || "https://usine.ark-fid.ch";
const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const reports = ["", "dark"].flatMap((mode) => {
  const folder = dir + mode;
  const audit = read(folder + "/audit.json");
  assert.deepEqual(audit.violations, {});
  assert.equal(audit.pages, pageCount);
  return [390, 1440].map((width) => ({
    folder,
    width,
    rects: read(folder + "/alignements/" + width + ".json"),
  }));
});
const lines = [
  "# Revue des pages",
  "",
  "Contrôle du HTML de la préversion le " +
    new Date().toISOString() +
    ". Pour chaque page, les quatre liens ouvrent les captures locales complètes. Les audits axe portent sur 390 et 1 280 px. Les mesures de débordement portent sur les blocs visibles à 390 et 1 440 px.",
  "",
  "| Page en ligne | Clair mobile | Clair bureau | Sombre mobile | Sombre bureau |",
  "|---|---|---|---|---|",
];
for (const [i, { path }] of reports[0].rects.entries()) {
  const url = base + link(lang, path.slice(0, -1));
  const r = await fetch(url, { redirect: "manual" });
  assert.equal(r.status, 200, url);
  const html = await r.text();
  assert.match(r.headers.get("x-robots-tag"), /noindex/i);
  assert.match(html, /<meta name="robots" content="noindex/);
  const local = readFileSync(
    "out" + link(lang, path.slice(0, -1)) + "index.html",
    "utf8",
  );
  for (const re of [
    /<title>.*?<\/title>/,
    /<meta name="description"[^>]+>/,
    /<meta property="og:image"[^>]+>/,
    /<meta name="twitter:card"[^>]+>/,
    /<script type="application\/ld\+json">.*?<\/script>/,
  ]) {
    assert(local.match(re));
    assert.equal(html.match(re)?.[0], local.match(re)[0], url);
  }
  const shots = reports.map(({ folder, width, rects }) => {
    assert.equal(rects[i].path, path);
    assert.deepEqual(rects[i].overflow, [], path);
    const file = folder + "/alignements/" + width + "-" + i + ".jpg";
    assert(existsSync(file));
    return "[" + width + "](../" + file.slice("docs/revue/".length) + ")";
  });
  lines.push(
    "| [" +
      (path || "Accueil") +
      "](" +
      url +
      ") | " +
      shots.join(" | ") +
      " |",
  );
}
assert.equal(lines.length, pageCount + 6);
writeFileSync(dir + "/PAGES.md", lines.join("\n") + "\n");
console.log(
  `${pageCount} pages hébergées, métadonnées et JSON-LD identiques à l’export, noindex, ${pageCount * 4} captures contrôlées.`,
);
