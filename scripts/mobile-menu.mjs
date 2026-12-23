import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 320, height: 540 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(4000);
    for (const slug of ["", "planning/", "bien-etre/"]) {
      await p.goto(
        (process.env.BASE || "http://127.0.0.1:4781") + "/fr/" + slug,
        { waitUntil: "networkidle" },
      );
      await p.locator("header summary").tap();
      await p.locator(".mobileMenu button").first().tap();
      const links = p.locator("header details nav a");
      assert((await links.count()) >= 10);
      for (const link of await links.all()) await link.tap({ trial: true });
      await links.first().tap();
      await p.waitForURL("**/fr/le-club/");
      console.log(
        engine.name(),
        slug || "accueil",
        "320 × 540, tous les liens accessibles et ouverture du club",
      );
    }
    await p.goto(
      (process.env.BASE || "http://127.0.0.1:4781") + "/fr/planning/",
      { waitUntil: "networkidle" },
    );
    const coach = p.locator("button.coach");
    if (await coach.isEnabled()) {
      await coach.click();
      const option = p.locator('[data-slot="select-item"]:not([data-value=""])').first();
      const name = await option.innerText();
      await option.click();
      const items = await p.locator(".schedule .teacher").allTextContents();
      assert(items.length && items.every((item) => item === "Avec " + name));
      console.log(engine.name(), "filtre coach OK");
    }
  } finally {
    await browser.close();
  }
}
