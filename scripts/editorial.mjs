import { chromium, webkit } from "playwright";
import { link } from "./paths.mjs";
import assert from "node:assert/strict";
import catalog from "../src/editorial/catalog.json" with { type: "json" };
import legacy from "../src/editorial/legacy.json" with { type: "json" };
import { readFileSync } from "node:fs";
const base = process.env.BASE || "http://127.0.0.1:4792";
const dir = "docs/revue/" + (process.argv[2] || "T52");
const issues = [];
for (const item of catalog.filter(
  (x) => x.slug.startsWith("journal/") || x.slug === "conditions-generales",
)) {
  const get = (lang) =>
    readFileSync(
      "src/editorial/" + lang + "/" + item.slug.split("/").at(-1) + ".html",
      "utf8",
    );
  const anchors = (s) =>
    Array.from(s.matchAll(/href="([^"]+)"/g), (m) => m[1]).sort();
  assert.deepEqual(anchors(get("fr")), anchors(get("en")), item.slug);
}
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const p = await b.newPage({
        reducedMotion: "reduce",
        colorScheme: lang === "fr" ? "light" : "dark",
      });
      p.setDefaultTimeout(5000);
      p.on("pageerror", (e) => issues.push(e.message));
      for (const id of [
        ...catalog.map((x) => x.slug),
        "equipe",
        "coaching",
        "cours",
        "entreprises",
        "abonnements",
      ]) {
        const res = await p.goto(base + link(lang, id));
        assert.equal(res.status(), 200);
        await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            Array.from(document.images, (i) => {
              i.loading = "eager";
              return i.decode();
            }),
          );
        });
        if (id === "mentions-legales") {
          const notice = p.locator(".privacyNotice");
          assert.equal(
            await notice
              .locator(
                'a[href="https://app.usinesportsclub.ch/confidentialite#suppression"]',
              )
              .count(),
            1,
          );
          for (const target of ["contact", "app", "rights"])
            assert.equal(await notice.locator("#" + target).count(), 1);
          assert.match(await notice.innerText(), /EXIAL SA/);
        }
        if (id.startsWith("journal/")) {
          const story = await p.evaluate(() =>
            JSON.parse(
              document.querySelector('script[type="application/ld+json"]')
                .textContent,
            )["@graph"].find((node) => node["@type"] === "BlogPosting"),
          );
          for (const c of story.citation.filter(
            (c) => !c.url.endsWith(".pdf"),
          )) {
            assert.equal(c["@type"], "ScholarlyArticle");
            assert(
              c.author.length > 0 &&
                c.author.every(
                  (person) => person.name && person["@type"] === "Person",
                ),
            );
            assert(
              c.name &&
                /^\d{4}$/.test(c.datePublished) &&
                c.sameAs.startsWith("https://doi.org/10."),
            );
          }
          const sources = await p
            .locator('article .reading a[href^="https://"]')
            .evaluateAll((nodes) => [
              ...new Set(nodes.map((node) => node.getAttribute("href"))),
            ]);
          assert.deepEqual(
            story.citation.map((c) => c.url),
            sources.filter(
              (href) =>
                !/^https:\/\/www\.(generaligenevemarathon\.com|orientation\.ch|swissboxing\.ch)\//.test(
                  href,
                ),
            ),
            id,
          );
        }
        if (id === "partenaires") {
          assert.equal(
            await p.locator(".partnerDirectory details").count(),
            15,
          );
          await p.evaluate(() =>
            document
              .querySelectorAll(".partnerDirectory details")
              .forEach((el) => (el.open = true)),
          );
        }
        for (const width of [320, 390, 820, 1280]) {
          await p.setViewportSize({ width, height: 844 });
          const check = await p.evaluate(async () => {
            window.scrollTo({
              top: document.body.scrollHeight,
              behavior: "instant",
            });
            await new Promise((r) => requestAnimationFrame(r));
            const overflow = document.documentElement.scrollWidth - innerWidth;
            const clipped = Array.from(
              document.querySelectorAll(
                "main h1, main h2,main summary,main .cta,main p",
              ),
            )
              .filter(
                (e) =>
                  !e.classList.contains("visuallyHidden") &&
                  e.clientWidth &&
                  e.scrollWidth > e.clientWidth + 2 &&
                  !e.closest("table"),
              )
              .map((e) => e.textContent.slice(0, 36));
            const legacy = [...document.links]
              .filter((a) => a.hostname === "www.usinesportsclub.ch")
              .map((a) => a.href);
            const bottom =
              innerHeight -
              Math.max(
                ...Array.from(
                  document.querySelectorAll("footer a"),
                  (el) => el.getBoundingClientRect().bottom,
                ),
              );
            window.scrollTo({ top: 0, behavior: "instant" });
            await new Promise((r) => requestAnimationFrame(r));
            return { overflow, clipped, legacy, bottom };
          });
          if (
            check.overflow ||
            check.clipped.length ||
            check.legacy.length ||
            check.bottom < 0
          )
            issues.push([engine.name(), lang, id, width, check]);
          if (
            engine === chromium &&
            [390, 1280].includes(width) &&
            (!id.includes("/") || id === "journal/sauna-hammam")
          )
            await p.screenshot({
              path:
                dir +
                "/" +
                lang +
                "-" +
                id.replace("/", "-") +
                "-" +
                width +
                ".jpg",
              quality: 84,
              fullPage:
                width === 1280 &&
                [
                  "journal",
                  "coaching",
                  "equipe",
                  "entreprises",
                  "abonnements",
                  "cours",
                ].includes(id),
            });
        }
      }
      await p.goto(base + link(lang, "partenaires") + "#grand-theatre");
      await p.waitForSelector("#grand-theatre[open]");
      await p.close();
      console.log(engine.name(), lang, "19 pages, 4 largeurs");
    }
  } finally {
    await b.close();
  }
}
if (process.env.REMOTE)
  for (const [old, id] of Object.entries(legacy)) {
    const [slug, hash] = id.split("#");
    const r = await fetch(base + old + "?ref=test", { redirect: "manual" });
    assert.equal(r.status, 301, old);
    assert.equal(
      new URL(r.headers.get("location"), base).href,
      base + link("fr", slug) + "?ref=test" + (hash ? "#" + hash : ""),
    );
  }
console.log(JSON.stringify(issues, null, 1));
if (issues.length) process.exitCode = 1;
