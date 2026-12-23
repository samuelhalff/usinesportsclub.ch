import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
const base = process.env.BASE || "http://127.0.0.1:4781";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(4000);
    for (const slug of ["", "cours/yoga/", "bien-etre/"]) {
      await p.goto(base + "/fr/" + slug);
      await p.evaluate(() => document.fonts.ready);
      await p.locator("header summary").tap();
      const menu = p.locator("header details nav");
      await menu.waitFor();
      for (const [width, height] of [
        [390, 844],
        [390, 642],
        [740, 320],
        [320, 460],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        const state = await menu.evaluate(async (nav) => {
          const frame = () =>
            new Promise((resolve) => requestAnimationFrame(resolve));
          await frame();
          await frame();
          nav.scrollTo(0, nav.scrollHeight);
          await frame();
          await frame();
          const link = nav.querySelector(".menuCall span");
          const box = link.getBoundingClientRect();
          const last = document.elementFromPoint(
            box.left + box.width / 2,
            box.bottom - 2,
          );
          return {
            gap: visualViewport.height - box.bottom,
            accessible: last?.closest("a") === link.closest("a"),
            top: box.top,
            navTop: nav.getBoundingClientRect().top,
          };
        });
        assert(
          state.gap >= 48 && state.accessible && state.top >= state.navTop,
          JSON.stringify({ slug, width, height, state }),
        );
      }
      await p.locator("header summary").tap();
      assert.equal(await menu.isVisible(), false);
      console.log(
        engine.name(),
        slug || "accueil",
        "5 hauteurs et orientations avec menu ouvert, dernière ligne accessible après défilement, fermeture OK",
      );
    }
  } finally {
    await b.close();
  }
}
