import {choose} from "./choose.mjs";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4790";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const p = await b.newPage({ viewport: { width: 390, height: 700 } });
      p.setDefaultTimeout(6000);
      await p.goto(base + link(lang, "planning"));
      const button = p.locator(".dayBooking a");
      await button.waitFor();
      await p
        .locator(".schedule li:has(time)")
        .nth(3)
        .evaluate((el) => el.scrollIntoView({ block: "start" }));
      await p.waitForTimeout(700);
      const box = await button.boundingBox();
      assert(box && box.y >= 0 && box.y < 90, JSON.stringify(box));
      await p.locator(".schedule li:has(time) .tryClass").nth(3).focus();
      await p.keyboard.press("Tab");
      await p.clock.setFixedTime(new Date("2026-12-23T12:00:00Z"));
      await p.goto(base + link(lang, "visite"));
      await p.locator(".prepare:enabled").waitFor();
      await p.locator("input[name=interest]").first().check();
      await choose(p.locator(".visitPeriod button"), "0");
      await p.locator(".days input").nth(3).check();
      await p.locator("input[name=slot]").first().check();
      await p.locator("button[type=submit]").click();
      assert.match(await p.locator(".visitCall").getAttribute("href"), /^tel:/);
      assert.match(await p.locator(".draft").getAttribute("href"), /^mailto:/);
      console.log(
        engine.name(),
        lang,
        "réservation visible au défilement, téléphone prioritaire pour demain, e-mail disponible, aucune action externe",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
}
