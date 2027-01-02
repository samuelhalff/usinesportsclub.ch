import assert from "node:assert/strict";
import { join } from "node:path";
import { closedDays } from "../src/lib/calendar.ts";
import { tips as englishTips } from "../src/i18n/guide.en.ts";
import { tips, tipId } from "../src/lib/guide.ts";
// Derived from the actual exported pages, for the read-only schedule renderer.
import { readFileSync, writeFileSync } from "node:fs";
import routes from "../src/i18n/routes.json" with { type: "json" };
import { link } from "./paths.mjs";
const catalog = {};
import articles from "../src/editorial/catalog.json" with { type: "json" };
import legacy from "../src/editorial/legacy.json" with { type: "json" };
const rewrites = Object.entries(legacy).flatMap(([old, target]) => {
  const [id, anchor] = target.split("#");
  assert(Object.hasOwn(routes, id));
  assert(
    /^\/[a-z0-9/-]+$/.test(old) && (!anchor || /^[a-z0-9-]+$/.test(anchor)),
  );
  const html = readFileSync("out" + link("fr", id) + "index.html", "utf8");
  if (anchor) assert(html.includes('id="' + anchor + '"'), old);
  const dest = link("fr", id) + "$is_args$args" + (anchor ? "#" + anchor : "");
  return [
    `location ~* ^/(?:index[.]php/)?${old.slice(1)}(?:[.]html)?/?$ {return 301 "${dest}";}`,
  ];
});
rewrites.push(
  'location = /images/planning/Planning-Nov-Dec-26.pdf {return 301 "/fr/planning/$is_args$args";}',
  'location ~* ^/component/users/login/?$ {return 301 "/fr/application/";}',
);
for (const id of Object.keys(routes)) {
  if (id !== routes[id])
    rewrites.push(
      "location = /en/" +
        id +
        "/ {return 301 " +
        link("en", id) +
        "$is_args$args;}",
    );
}
for (const lang of ["fr", "en"]) {
  const courses = {};
  for (const id of Object.keys(routes).filter(
    (k) => k.startsWith("cours/") && k !== "cours/reformer",
  )) {
    const path = link(lang, id);
    const html = readFileSync("out" + path + "index.html", "utf8");
    const graph = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1],
    )["@graph"];
    const page = graph.find((n) => n["@id"].endsWith("#page"));
    courses[id.slice(6)] = {
      path,
      anchors: Object.fromEntries(
        tips[id.slice(6)].map(([name]) => [name, tipId(name)]),
      ),
      notes: Object.fromEntries(
        (lang === "en" ? englishTips : tips)[id.slice(6)],
      ),
      image: page.image,
      description: page.description,
    };
  }
  catalog[lang] = {
    closed: closedDays,
    contact: link(lang, "contact"),
    trial: link(lang, "essai"),
    planning: link(lang, "planning"),
    agenda: link(lang, "agenda"),
    courses,
  };
}
writeFileSync("out/schedule-catalog.json", JSON.stringify(catalog));
writeFileSync("out/redirects.conf", rewrites.join("\n") + "\n");

for (const file of ["public-activities.json", "public-first-names.json"])
  writeFileSync("out/" + file, readFileSync("integration/app/" + file));

// Only a fully indexable export may produce discovery files. Never invent lastmod.
const canonicals = new Set();
const dates = new Map();
// Editorial revisions in this release only. Never use the build clock.
for (const id of ["", "planning", "cours", "cours/reformer", "abonnements", "contact", "essai", "visite", "faq", "journal",
  // Revised copy, agenda launch, legal links and partner pages in the Dec 24 history.
  "agenda", "cours/cycling", "cours/boxe", "cours/danse", "coaching", "coaching/individuel",
  "bien-etre", "location", "partenaires", "conditions-generales", "mentions-legales"]) {
  for (const lang of ["fr", "en"]) dates.set(link(lang, id), "2026-12-24");
}
for (const id of ["planning", "abonnements", "coaching", "essai", "contact", "visite", "cours/reformer"]) {
  for (const lang of ["fr", "en"]) dates.set(link(lang, id), "2026-12-25");
}
// Spa page and its hub link, Jan 2 release.
for (const id of ["bien-etre", "bien-etre/spa"]) {
  for (const lang of ["fr", "en"]) dates.set(link(lang, id), "2027-01-02");
}
for (const { slug, published, revised } of articles) {
  const modified = revised || published;
  if (!modified) continue;
  assert.equal(new Date(modified).toISOString().slice(0, 10), modified);
  if (published) assert(modified >= published);
  for (const lang of ["fr", "en"]) dates.set(link(lang, slug), modified);
}
const origin = "https://www.usinesportsclub.ch";
for (const id of Object.keys(routes))
  for (const lang of ["fr", "en"]) {
    const url = link(lang, id);
    const file = "out" + url + "index.html";
  const html = readFileSync(file, "utf8");
  // Keep SSR, fonts and JSON-LD available before hydration. Next chunks are
  // async already. Do not record or replay any pre-hydration interactions.
  const deferred = html.replace(
    /<script src="(\/_next\/static\/chunks\/[^"]+)" async=""><\/script>/g,
    '<script type="application/x-usine" data-chunk="$1"></script>',
  );
  const chunks = html.match(/<script src="\/_next\/static\/chunks\/[^"]+"(?! noModule| id="_R_")/g);
  assert(chunks?.length && chunks.length === deferred.split("data-chunk=").length - 1, "Unrecognized Next.js bundle tags: " + url);
  const boot = `<script>requestAnimationFrame(()=>requestAnimationFrame(()=>{for(const tag of document.querySelectorAll("script[data-chunk]")){const js=document.createElement("script");js.src=tag.dataset.chunk;document.head.append(js)}}))</script>`;
  writeFileSync(file, deferred.replace("</body>", boot + "</body>"));
    if (html.includes('name="robots" content="noindex')) continue;
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    assert.equal(canonical, origin + url);
    canonicals.add(canonical);
  }
if (canonicals.size) {
  assert.equal(canonicals.size, Object.keys(routes).length * 2);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...[...canonicals].map((url) => {
      assert.match(
        url,
        /^https:\/\/www\.usinesportsclub\.ch\/(fr|en)\/[a-z0-9/-]*$/,
      );
      const date = dates.get(new URL(url).pathname);
      const lastmod = date ? "<lastmod>" + date + "</lastmod>" : "";
      return "<url><loc>" + url + "</loc>" + lastmod + "</url>";
    }),
    "</urlset>",
  ].join("\n");
  const isolated = "out";
  writeFileSync(join(isolated, "sitemap.xml"), xml);
  writeFileSync(
    join(isolated, "robots.txt"),
    "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
  );
}

// Read the same published club facts as crawlers. Changing prices, classes and
// events belong on their live pages and must not be copied into a static file.
if (canonicals.size) {
  const home = readFileSync("out/fr/index.html", "utf8");
  const graph = JSON.parse(home.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
  const gym = graph["@graph"].find(node => node["@type"] === "HealthClub");
  const address = gym.address;
  const days = { Monday:"lundi", Tuesday:"mardi", Wednesday:"mercredi", Thursday:"jeudi", Friday:"vendredi", Saturday:"samedi", Sunday:"dimanche" };
  const pages = ["le-club", "contact", "abonnements", "conditions-generales",
    "planning", "cours", ...Object.keys(routes).filter(id => id.startsWith("cours/")), "coaching", "bien-etre", "bien-etre/spa", "agenda",
    "application", "essai", "visite", "faq", "journal"];
  const lines = [
    "# " + gym.alternateName,
    "", "> " + gym.description, "",
    [address.streetAddress, address.postalCode + " " + address.addressLocality, address.addressCountry].join(", "),
    gym.telephone + " · " + gym.email, "",
    "## Horaires du club (Europe/Zurich)", "",
    ...gym.openingHoursSpecification.map(({dayOfWeek, opens, closes}) =>
      "- " + dayOfWeek.map(day => days[day] ?? day).join(", ") + " · " + opens + "–" + closes),
    ...gym.specialOpeningHoursSpecification.filter(h => h.opens === "00:00" && h.closes === "00:00")
      .map(h => "- Fermé · " + h.validFrom + (h.validThrough === h.validFrom ? "" : " – " + h.validThrough)),
    "", "Les demandes d’essai et de visite nécessitent une confirmation de la réception. Les membres réservent dans l’application ou dans l’espace membre.",
  ];
  const { weekendAccess, offPeakWindows } = await import("../infra/prices.mjs");
  const { joiningFee } = await import("../infra/price-sheet.mjs");
  const windows = offPeakWindows.map(pair => pair.join("–")).join(", ");
  lines.push("", "## Abonnements et séances",
    "", "Full Peak donne accès au club pendant les heures d’ouverture. Off Peak en semaine : " + windows + ". " + weekendAccess(false) + " Une réservation ne garantit pas l’accès au club.",
    "Off Peak on weekdays: " + windows + ". " + weekendAccess(true) + " Booking a class does not itself grant access.",
    "Première inscription : " + joiningFee + " CHF en plus du tarif de la formule. Les prix par durée sont publiés sur la page Abonnements, les séances individuelles et en duo sur Reformer sont facturées séparément.",
    "Tarifs à jour / Current membership prices: " + origin + link("fr", "abonnements") + " · " + origin + link("en", "abonnements"),
    "For a trial class, ask reception to confirm availability and cost before attending. Members choose their exact class and confirm in the app.");
  for (const lang of ["fr", "en"]) {
    lines.push("", "## " + (lang === "fr" ? "Français" : "English"), "");
    for (const id of pages) {
      const path = link(lang, id);
      assert(canonicals.has(origin + path));
      const title = readFileSync("out" + path + "index.html", "utf8").match(/<title>(.*?)<\/title>/)[1];
      lines.push("- [" + title.replaceAll("&amp;", "&") + "](" + origin + path + ")");
    }
  }
  writeFileSync("out/llms.txt", lines.join("\n") + "\n");
}
