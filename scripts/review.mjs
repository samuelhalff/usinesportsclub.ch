import { link } from "./paths.mjs";
const lang = process.env.SITE_LANG === "en" ? "en" : "fr";
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, readdirSync } from "node:fs";
const base = process.env.BASE || "http://localhost:4781";
const dir = "docs/revue/" + process.argv[2];
mkdirSync(dir, { recursive: true });
const b = await chromium.launch();
let copy = "",
  report = {};
const paths = readdirSync("out/fr", { recursive: true })
  .filter((f) => f.endsWith("index.html"))
  .map((x) => x.slice(0, -10));
for (const width of [1280, 390]) {
  const page = await b.newPage({
    colorScheme: process.env.DARK ? "dark" : "light",
    viewport: { width, height: width === 390 ? 844 : 900 },
    deviceScaleFactor: width === 390 ? 1 : 0.65,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const slug of paths) {
    const res = await page.goto(base + link(lang, slug.slice(0, -1)));
    const label = slug.slice(0, -1).replace("/", "-") || "home";
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images, (i) => {
          i.loading = "eager";
          return i.decode().catch(async () => {
            await i.decode().catch(() => {
              throw Error(
                "Photo illisible " + i.currentSrc + " sur " + location.pathname,
              );
            });
          });
        }),
      );
    });
    if (["planning", "home"].includes(label))
      await page
        .waitForFunction(
          () => !!document.querySelector("time"),
          {},
          { timeout: 1500 },
        )
        .catch(() => {});
    if (width === 1280) {
      copy += await page.evaluate(
        () =>
          location.pathname +
          " | " +
          document.title +
          "\n" +
          Array.from(
            document.querySelectorAll(
              "main .planBenefits li,main p,main h1,main h2,main summary,main dl, .exceptions, .handoff h2,.schedule li,.brand p, main h3, main label, main .cta, main .playStore, main .line",
            ),
          )
            .map((i) => i.textContent)
            .join(" ") +
          "\n",
      );
    }
    if (
      [
        "home",
        "cours",
        "visite",
        "cours-reformer",
        "planning",
        "bien-etre",
        "le-club",
        "coaching",
        "equipe",
        "abonnements",
        "application",
      ].includes(label)
    )
      await page.screenshot({
        path: dir + "/" + label + width + ".jpg",
        quality: 84,
        fullPage:
          width === 1280 &&
          [
            "home",
            "cours",
            "equipe",
            "bien-etre",
            "abonnements",
            "visite",
            "cours-reformer",
            "le-club",
            "coaching",
            "planning",
          ].includes(label),
      });
    const issue = await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    );
    if (issue || res.status() != 200) throw Error(slug + width);
    if (width === 390 || width === 1280) {
      await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
      const v = await page.evaluate(async () =>
        (
          await axe.run({
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
          })
        ).violations.map((v) => [v.id, v.nodes[0].target[0]]),
      );
      for (const [id, selector] of v)
        (report[id] ??= []).push(label + width + " " + selector);
    }
  }
  if (errors.length) console.log(errors.slice(0, 3));
}
writeFileSync(dir + "/texte.txt", copy);
writeFileSync(
  dir + "/audit.json",
  JSON.stringify(
    {
      checks: "axe-core WCAG A/AA 2.0 + 2.1, 390px + 1280px",
      pages: paths.length,
      violations: report,
    },
    null,
    2,
  ),
);
console.log(
  Object.entries(report).map(([id, items]) => [id, items.length, items[0]]),
);
await b.close();
