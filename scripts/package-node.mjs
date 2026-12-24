// Standalone preview for Infomaniak's managed Node.js runtime.
import {
  cpSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  lstatSync,
} from "node:fs";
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
    pages.push(url);
    if (lang === "en" && id !== routes[id]) redirects["/en/" + id + "/"] = url;
  }
}
for (const [old, target] of Object.entries(legacy)) {
  const [id, anchor] = target.split("#");
  redirects[old] = link("fr", id) + (anchor ? "#" + anchor : "");
}
mkdirSync(dir);
for (const file of [
  "server.mjs",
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
  JSON.stringify({ pages, redirects, csp, official, leads }),
);
console.log(
  pages.length,
  official ? "pages, domaine officiel" : "pages, préversion uniquement",
);
