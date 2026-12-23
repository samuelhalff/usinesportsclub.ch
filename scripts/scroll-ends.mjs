import registry from "../src/i18n/routes.json" with { type: "json" };
const pageCount = Object.keys(registry).length;
import { link } from "./paths.mjs";
const lang = process.env.SITE_LANG === "en" ? "en" : "fr";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
const base = process.env.BASE || "http://127.0.0.1:4781";
const dir = "docs/revue/" + (process.argv[2] || "T27") + "/scroll";
mkdirSync(dir, { recursive: true });
const routes = readdirSync("out/" + lang + "", { recursive: true })
  .filter((f) => f.endsWith("index.html"))
  .map((f) => "/" + lang + "/" + f.slice(0, -10));
assert.equal(routes.length, pageCount);
const results = [];
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const [width, height, theme, safe] of [
      [320, 540, "light", 0],
      [390, 664, "dark", 34],
      [740, 360, "light", 21],
      [1440, 900, "dark", 0],
    ]) {
      const mobile = width <= 800;
      const p = await b.newPage({
        isMobile: mobile,
        hasTouch: mobile,
        viewport: { width, height },
        colorScheme: theme,
      });
      p.setDefaultTimeout(4500);
      const name = engine.name() + "-" + width;
      const samples = process.env.SMOKE
        ? [
            "/" + lang + "/",
            link(lang, "cours/yoga"),
            link(lang, "bien-etre"),
            link(lang, "planning"),
          ]
        : routes;
      for (const route of samples) {
        const response = await p.goto(base + route);
        assert.equal(response.status(), 200);
        await p.evaluate(async (inset) => {
          if (inset)
            document.documentElement.style.setProperty(
              "--safe-bottom",
              inset + "px",
            );
          await document.fonts.ready;
        }, safe);
        const check = async (menu) => {
          const result = await p.evaluate(
            async ({ menu, safe }) => {
              const el = menu
                ? document.querySelector("header details nav")
                : document.scrollingElement;
              const frame = () =>
                new Promise((resolve) => requestAnimationFrame(resolve));
              for (const part of [0.5, 1, 1]) {
                el.scrollTop = el.scrollHeight * part;
                await frame();
              }
              await frame();
              const edge = Math.min(
                innerHeight,
                visualViewport?.height ?? innerHeight,
              );
              const bar = document
                .querySelector(".quick")
                ?.getBoundingClientRect();
              const boundary = bar?.height ? bar.top : edge - safe;
              const targets = menu
                ? [document.querySelector(".menuCall span")]
                : [...document.querySelectorAll("footer a")]
                    .sort(
                      (a, b) =>
                        b.getBoundingClientRect().bottom -
                        a.getBoundingClientRect().bottom,
                    )
                    .slice(0, 2);
              const hits = targets.map((a) => {
                const r = a.getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(a);
                const line = [...range.getClientRects()].at(-1) ?? r;
                const x = line.left + line.width / 2,
                  y = line.bottom - 2;
                const hit = document.elementFromPoint(x, y);
                return {
                  text: a.textContent,
                  gap: Math.floor(boundary - r.bottom),
                  visible:
                    r.top >= 0 &&
                    line.bottom <= boundary + 1 &&
                    line.left >= -1 &&
                    line.right <= innerWidth + 1 &&
                    !!hit &&
                    hit.closest("a") === a.closest("a"),
                };
              });
              return {
                remaining: Math.round(
                  el.scrollHeight - el.scrollTop - el.clientHeight,
                ),
                hits,
                bar: Math.round(bar?.height || 0),
              };
            },
            { menu, safe },
          );
          const row = { name, route, menu, safe, ...result };
          results.push(row);
          if (route === link(lang, "cours/yoga") && mobile)
            await p.screenshot({
              path: dir + "/" + name + (menu ? "-menu" : "-pied") + ".jpg",
              quality: 88,
            });
          assert(
            Math.abs(row.remaining) <= 1 &&
              row.hits.every(
                (t) => t.visible && t.gap >= (menu ? 48 : mobile ? 32 : 0),
              ),
            JSON.stringify(row),
          );
          if (menu) assert.equal(row.bar, 0);
        };
        if (mobile) {
          await p.locator("header summary").tap();
          await p.locator("header details[open] nav").waitFor();
          await check(true);
          await p.locator("header summary").tap();
          assert(!(await p.locator("header details nav").isVisible()));
        }
        await check(false);
      }
      await p.close();
      console.log(name, theme, safe + "px simulés", samples.length, "pages OK");
    }
  } finally {
    await b.close();
    writeFileSync(dir + "/mesures.json", JSON.stringify(results, null, 2));
  }
}
