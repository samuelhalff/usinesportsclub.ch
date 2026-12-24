// Standalone preview for Infomaniak's managed Node.js runtime.
import {
  cpSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  lstatSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join } from "node:path";
import assert from "node:assert/strict";
import legacy from "../src/editorial/legacy.json" with { type: "json" };
import routes from "../src/i18n/routes.json" with { type: "json" };
import { link } from "./paths.mjs";
const dir = resolve(process.argv[2] || "");
assert(
  !existsSync(dir) && !dir.startsWith(resolve("out") + "/"),
  "Choose a new directory outside out/",
);
const read = (file) => readFileSync("out/" + file, "utf8");
const official = process.argv[3] === "--official";
assert.equal(existsSync("out/sitemap.xml"), official);
assert(
  official
    ? read("robots.txt").includes(
        "Sitemap: https://www.usinesportsclub.ch/sitemap.xml",
      )
    : read("robots.txt").trim().endsWith("Disallow: /"),
);
const leads =
  official && read("fr/contact/index.html").includes('action="/api/contact"');
assert.equal(
  leads,
  official && read("en/contact/index.html").includes('action="/api/contact"'),
);
const editor = {
  texts: {},
  faq: [],
  closed: [],
  questions: {},
  pages: Object.keys(routes)
    .filter((k) => !["conditions-generales", "mentions-legales"].includes(k))
    .map((k) => k || "accueil"),
};
const questions = [];
for (const l of ["fr", "en"]) {
  const graph = JSON.parse(
    read(l + "/faq/index.html").match(
      /<script type="application\/ld\+json">([^<]+)<\/script>/,
    )[1],
  )["@graph"];
  editor.closed = graph
    .find((x) => x["@type"] === "HealthClub")
    .specialOpeningHoursSpecification.map((x) => x.validFrom);
  const items = graph.find((x) => x["@type"] === "FAQPage").mainEntity;
  items.forEach((item, i) => {
    (questions[i] ??= {})[l] = item.name;
  });
}
for (const q of questions) {
  const id =
    "faq/" +
    createHash("sha256")
      .update(JSON.stringify([q.fr, q.en]))
      .digest("hex")
      .slice(0, 16);
  editor.questions[id] = q;
  editor.faq.push(id);
}
const pages = [];
const redirects = {
  "/": "/fr/",
  "/images/planning/Planning-Nov-Dec-26.pdf": "/fr/planning/",
};
for (const id of Object.keys(routes)) {
  for (const lang of ["fr", "en"]) {
    const url = link(lang, id);
    assert(
      official
        ? read(url + "index.html").includes(
            'rel="canonical" href="https://www.usinesportsclub.ch' + url + '"',
          ) &&
            !read(url + "index.html").includes('name="robots" content="noindex')
        : read(url + "index.html").includes('name="robots" content="noindex'),
      url,
    );
    for (const [, id, encoded] of read(url + "index.html").matchAll(
      /<p [^>]*data-edit="([^"]+)">([^<]+)<\/p>/g,
    )) {
      const pageKey = id.split("/").slice(1).join("/");
      if (
        !/^faq\/\d+$/.test(id) && !/^article\/[a-z0-9-]+\/\d+$/.test(id) &&
        !/^(coach|formation)\/[a-z0-9-]+$/.test(id) &&
        id !== "accueil/club" &&
        (!/^(intro|detail)\//.test(id) || !editor.pages.includes(pageKey))
      )
        continue;
      const k = id.startsWith("faq/") ? editor.faq[Number(id.slice(4))] : id;
      const plain = encoded
        .replaceAll("&#x27;", "'")
        .replaceAll("&quot;", '"')
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&amp;", "&");
      (editor.texts[k] ??= {})[lang] = plain;
    }
    pages.push(url);
    if (lang === "en" && id !== routes[id]) redirects["/en/" + id + "/"] = url;
  }
}
for (const [old, target] of Object.entries(legacy)) {
  const [id, anchor] = target.split("#");
  redirects[old] = link("fr", id) + (anchor ? "#" + anchor : "");
}
assert(
  editor.faq.length > 0 &&
    editor.faq.every((k) => editor.texts[k]?.fr && editor.texts[k]?.en),
);
for (const [key, pair] of Object.entries(editor.texts))
  assert(pair.fr && pair.en, key);
mkdirSync(dir);
for (const file of [
  "server.mjs",
  ...(official && leads ? ["start-configured.mjs"] : []),
  "editor.mjs",
  "agenda.mjs",
  "prospects.mjs",
  "package.json",
  "package-lock.json",
])
  cpSync("infra/node-preview/" + file, join(dir, file));
for (const module of ["events", "live", "price-sheet", "prices", "planning"])
  cpSync("infra/" + module + ".mjs", join(dir, module + ".mjs"));
const data = join(dir, "site");
cpSync("out", data, {
  recursive: true,
  filter: (src) =>
    !lstatSync(src).isSymbolicLink() &&
    !/^out\/(planning\.json|tarifs\.json|redirects\.conf|\.env.*)$/.test(src),
});
let csp = readFileSync("infra/preview.conf", "utf8").match(
  /Content-Security-Policy "([^"]+)"/,
)[1];
if (official) {
  csp =
    csp.replace(
      "script-src 'self'",
      "script-src 'self' https://www.googletagmanager.com",
    ) +
    "; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com" +
    (process.env.NEXT_PUBLIC_USINE_POSTHOG_KEY
      ? " https://eu.i.posthog.com"
      : "");
}
writeFileSync(
  join(dir, "manifest.json"),
  JSON.stringify({ pages, redirects, csp, official, leads, editor }),
);
console.log(
  pages.length,
  official ? "pages, domaine officiel" : "pages, préversion uniquement",
);
