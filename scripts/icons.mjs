import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4792";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"])
      for (const width of [320, 390, 844, 1080, 1280]) {
        const p = await b.newPage({
          viewport: { width, height: 700 },
          reducedMotion: "reduce",
          colorScheme: width === 320 || width === 844 ? "dark" : "light",
        });
        p.setDefaultTimeout(5000);
        for (const slug of ["faq", "partenaires"]) {
          await p.goto(base + link(lang, slug));
          await p.evaluate(() => document.fonts.ready);
          if (slug === "faq" && width <= 1080) {
            const m = p.locator("header summary");
            const initial = await m.boundingBox();
            assert.equal(initial.height, 44);
            await m.click();
            await p.locator("header .menuClose").waitFor();
            assert(!(await p.locator("header .menuBars").isVisible()));
            assert.deepEqual(await m.boundingBox(), initial);
            await m.click();
            await p.locator("header .menuBars").waitFor();
          }
          const summary = p
            .locator("main [data-slot=disclosure] summary")
            .first();
          await summary.click();
          assert.equal(
            await summary.evaluate(
              (el) => getComputedStyle(el, "::after").content,
            ),
            "none",
          );
          const display = () =>
            summary
              .locator(".vertical")
              .evaluate((el) => getComputedStyle(el).display);
          assert.equal(await display(), "none");
          assert.equal((await summary.locator("svg").boundingBox()).width, 34);
          await summary.click();
          assert.notEqual(await display(), "none");
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
        }
        console.log(engine.name(), lang, width, "OK");
        await p.close();
      }
  } finally {
    await b.close();
  }
}
