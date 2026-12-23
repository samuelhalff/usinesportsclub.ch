import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "https://usine.ark-fid.ch";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const page = await b.newPage({ viewport: { width: 390, height: 844 } });
      page.setDefaultTimeout(6000);
      const minutes = lang === "fr" ? 15 : -15;
      await page.clock.setFixedTime(new Date(Date.now() + minutes * 60000));
      await page.goto(base + link(lang, "planning"));
      await page.locator(".dayBooking").waitFor();
      assert((await page.locator(".schedule time").count()) > 0);
      await page.goto(base + link(lang, "visite"));
      await page.locator(".prepare .exceptions").waitFor();
      console.log(
        engine.name(),
        lang,
        minutes,
        "minutes de décalage simulé, cours visibles, fermetures présentes dans le formulaire sans semaine choisie.",
      );
      await page.close();
    }
  } finally {
    await b.close();
  }
}
