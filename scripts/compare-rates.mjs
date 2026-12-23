import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4790";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const p = await b.newPage({ viewport: { width: 320, height: 680 } });
      await p.goto(base + link(lang, "abonnements"));
      await p.locator(".prepare:enabled").waitFor();
      await p.locator("input[name=interest]").nth(2).check();
      assert.equal(await p.locator("input[name=slot]").count(), 5);
      await p.locator("input[name=slot]").last().check();
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= 320),
      );
      await p.locator("button[type=submit]").click();
      const message = await p.locator(".draftBody").innerText();
      assert.match(message, /Full Peak.*Off Peak/);
      assert.match(message, /toutes les durées|all available durations/);
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= 320),
      );
      console.log(
        engine.name(),
        lang,
        "comparaison des deux formules, durées communes et demande complète à 320 px sans envoi",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
}
