import { link } from "./paths.mjs";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const files = readdirSync("out/fr", { recursive: true }).filter((f) =>
  f.endsWith("index.html"),
);
const titles = new Set(),
  descriptions = new Set();
import routes from "../src/i18n/routes.json" with { type: "json" };
assert.deepEqual(
  files.map((f) => f.replace(/\/?index.html$/, "")).sort(),
  Object.keys(routes).sort(),
);
for (const lang of ["fr", "en"])
  for (const f of files) {
    const en = lang === "en";
    const id = f.replace(/\/?index.html$/, "");
    const html = readFileSync("out" + link(lang, id) + "index.html", "utf8");
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1, f);
    assert.match(html, /noindex/);
    assert.doesNotMatch(
      html,
      /opéra(?![a-z])|HeitzFit4|localhost|undefined\.webp/i,
    );
    const title = html.match(/<title>(.*?)<\/title>/)?.[1],
      desc = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert(title && desc && !titles.has(title) && !descriptions.has(desc), f);
    titles.add(title);
    descriptions.add(desc);
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const [address, fragment] = url.split("#");
      const pathname = address.split("?")[0];
      const target =
        "out" +
        decodeURIComponent(pathname) +
        (pathname.endsWith("/") ? "index.html" : "");
      assert(existsSync(target), url + " from " + f);
      if (fragment)
        assert(
          readFileSync(target, "utf8").includes('id="' + fragment + '"'),
          url,
        );
    }
    assert(
      title.length <= 60 && desc.length >= 130 && desc.length <= 155,
      f + " " + title.length + " " + desc.length,
    );
    const locked = {
      "index.html": "L’Usine Sports Club Genève | Fitness, coaching et spa",
      "cours/index.html": "Cours collectifs à Genève | L’Usine",
      "planning/index.html": "Planning des cours collectifs | L’Usine Genève",
      "coaching/index.html": "Coaching sportif à Genève | L’Usine",
      "bien-etre/index.html": "Sauna, hammam et soins à Genève | L’Usine",
      "visite/index.html": "Demander une visite de L’Usine à Genève | Contact",
    };
    if (!en && locked[f]) assert.equal(title, locked[f], f);
    assert.equal((html.match(/<header[ >]/g) || []).length, 1, f);
    assert.equal(
      (
        html.match(
          en
            ? /aria-label="Site appearance · Automatic"/g
            : /aria-label="Apparence du site · Automatique"/g,
        ) || []
      ).length,
      1,
      f,
    );
    assert(html.includes('<html lang="' + lang + '-CH"'), f);
    assert(html.includes('property="og:locale" content="' + lang + '_CH"'), f);
    assert(html.includes('href="' + link(en ? "fr" : "en", id) + '"'), f);
    if (en) {
      const anchors = (source) =>
        [...source.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]).sort();
      assert.deepEqual(
        anchors(html),
        anchors(readFileSync("out/fr/" + f, "utf8")),
        id,
      );
    }
    if (en)
      assert.doesNotMatch(
        html
          .replace(/<script[^>]*>.*?<\/script>/gs, "")
          .replace(/<[^>]*>/g, " "),
        /Demander une visite|Appeler la réception|Télécharger l’app|Cours collectifs|Aller au contenu|Lundi au vendredi|En savoir plus/i,
        f,
      );
    assert.match(
      html,
      /<meta name="twitter:card" content="summary_large_image"/,
    );
    const share = html.match(/<meta property="og:image" content="([^"]+)"/)[1];
    assert(existsSync("out" + new URL(share).pathname), f);
    assert.equal(new URL(share).origin, "https://usine.ark-fid.ch", f);
    assert.equal(
      html.match(/<meta name="twitter:image" content="([^"]+)"/)[1],
      share,
      f,
    );
    assert.equal(
      new URL(html.match(/<meta property="og:url" content="([^"]+)"/)[1])
        .origin,
      new URL(share).origin,
      f,
    );
    const nodes = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1],
    )["@graph"];
    const page = nodes.find((n) => n["@id"]?.endsWith("#page"));
    const club = nodes.find((n) => n["@type"] === "HealthClub");
    assert.equal(page.inLanguage, lang + "-CH");
    assert.equal(page.name, title.replaceAll("&amp;", "&"), f);
    assert.equal(page.description, desc.replaceAll("&amp;", "&"), f);
    assert.equal(page.about["@id"], club["@id"], f);
    assert.equal(club.address.addressLocality, "Genève");
    assert(club.telephone && club.openingHoursSpecification.length === 3);
    assert.equal(new Set(nodes.map((n) => n["@id"])).size, nodes.length, f);
    if (page["@type"] === "FAQPage")
      for (const q of page.mainEntity) {
        assert(
          html
            .split('<script type="application/ld+json">')
            .join("")
            .includes(q.name),
        );
        assert(html.includes(">" + q.acceptedAnswer.text + "<"), q.name);
      }
  }
console.log(files.length * 2, "pages, titres, liens et schémas vérifiés");
if (existsSync("out/planning.json")) {
  const rows = JSON.parse(readFileSync("out/planning.json", "utf8")).sessions;
  for (const r of rows) {
    assert.deepEqual(Object.keys(r).sort(), [
      "end",
      "instructor",
      "name",
      "slug",
      "start",
    ]);
    assert(
      r.instructor === null ||
        JSON.parse(
          readFileSync("integration/app/public-first-names.json", "utf8"),
        ).includes(r.instructor),
    );
    assert(existsSync("out/fr/cours/" + r.slug + "/index.html"));
    assert(Date.parse(r.end) > Date.parse(r.start));
  }
  console.log(rows.length, "séances");
}
if (process.env.BASE) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 850 });
      for (const slug of [
        "",
        "cours/",
        "cours/reformer/",
        "bien-etre/",
        "planning/",
        "visite/",
      ]) {
        const r = await page.goto(process.env.BASE + "/fr/" + slug);
        assert.equal(r.status(), 200);
        await page.evaluate(() => document.fonts.ready);
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          slug + width,
        );
        if (slug === "cours/") {
          await page.getByRole("button", { name: "Mobilité" }).click();
          assert.equal(await page.locator(".cards a:visible").count(), 2);
        }
        if (slug === "planning/" && process.env.FRESH) {
          await page.waitForSelector("time", { timeout: 8000 });
          await page.locator(".week button:enabled").last().click();
          assert.match(
            await page.locator(".appLinks .appleStore").getAttribute("href"),
            /apps.apple.com.*6818196144/,
          );
          assert.equal(
            await page
              .locator(".schedule li a[href^=http]:not(.bookClass)")
              .count(),
            0,
          );
        }
        if (!slug && width === 390) {
          await page.locator("header summary").click();
          assert(await page.locator("header details nav").isVisible());
        }
      }
    }
    console.log(errors);
    assert(!errors.length);
  } finally {
    await browser.close();
  }
}
