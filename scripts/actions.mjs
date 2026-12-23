import {choose} from "./choose.mjs";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { mkdirSync } from "node:fs";
const base = process.env.BASE || "http://127.0.0.1:4781";
const dir = "docs/revue/" + (process.argv[2] || "CTA");
mkdirSync(dir, { recursive: true });
const paths = {
  "cours/": ["planning/", "contact/#essai"],
  "": ["cours/", "visite/"],
  "le-club/": ["visite/"],
  "planning/": ["contact/#essai"],
};
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const width of engine === chromium
      ? [320, 390, 768, 1024, 1440]
      : [390]) {
      const p = await browser.newPage({
        viewport: { width, height: 850 },
        hasTouch: width < 700,
      });
      for (const [slug, targets] of Object.entries(paths)) {
        await p.goto(base + "/fr/" + slug);
        await p.evaluate(() => document.fonts.ready);
        const buttons = p.locator(".actionRow .cta");
        assert.equal(await buttons.count(), targets.length);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          slug + width,
        );
        for (const [i, target] of targets.entries()) {
          const btn = buttons.nth(i);
          assert.equal(await btn.getAttribute("href"), "/fr/" + target);
          await btn.click({ trial: true, timeout: 3500 });
          const box = await btn.boundingBox();
          assert(
            box.height >= 51.9 &&
              box.width >= (width <= 700 ? width * 0.88 : 145),
            slug + width + JSON.stringify(box),
          );
        }
        if (slug === "cours/") {
          if (engine === chromium && [390, 1440].includes(width))
            await p
              .locator(".actionRow")
              .last()
              .screenshot({ path: dir + "/cours-" + width + ".png" });
          if (width < 700) await buttons.last().tap();
          else await buttons.last().click();
          await p.waitForURL("**/fr/contact/#essai", { timeout: 4000 });
          const pick = p.locator("#essai [role=combobox]");
          await choose(pick, 1);
          const mail = new URL(
            await p.locator("#essai .trialEmail").getAttribute("href"),
          );
          assert.equal(mail.protocol, "mailto:");
          assert(
            mail.searchParams
              .get("body")
              .includes(await p.locator(".trialChoice").textContent()),
          );
          assert.equal(
            new URL(p.url()).searchParams.get("seance"),
            await pick.getAttribute("data-value"),
          );
          if (width === 390 && engine === chromium)
            await p
              .locator("#essai")
              .screenshot({ path: dir + "/essai390.jpg" });
        }
      }
      console.log(
        engine.name(),
        width,
        "6 boutons visibles, dimensions et destinations vérifiées. Contact accessible.",
      );
      await p.close();
    }
  } finally {
    await browser.close();
  }
}
