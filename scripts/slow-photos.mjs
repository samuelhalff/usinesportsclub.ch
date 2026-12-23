import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4792";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"])
      for (const [slug, photo] of [
        ["equipe", "equipe"],
        ["bien-etre/cupping", "cupping"],
      ])
        for (const width of [320, 390, 1024]) {
          const p = await b.newPage({
            viewport: { width, height: 844 },
            reducedMotion: "reduce",
          });
          let release;
          const held = new Promise((resolve) => {
            release = resolve;
            setTimeout(resolve, 5000).unref();
          });
          let intercepted = false;
          await p.route("**/photos/" + photo + "-*.webp", async (r) => {
            intercepted = true;
            await held;
            await r.continue();
          });
          await p.goto(base + link(lang, slug), {
            waitUntil: "commit",
          });
          const img = p.locator(".intro .cutPhoto img");
          await img.waitFor({ state: "attached" });
          await p.waitForTimeout(450);
          const rect = () =>
            img.evaluate((el) => el.getBoundingClientRect().bottom);
          const before = await rect();
          assert(await img.evaluate((el) => !el.complete));
          release();
          await img.evaluate((el) => el.decode());
          const after = await rect();
          assert(intercepted);
          const delta = Math.abs(after - before);
          console.log(engine.name(), lang, slug, width, delta.toFixed(2), "px");
          assert(delta < 2);
          await p.close();
        }
  } finally {
    await b.close();
  }
}
