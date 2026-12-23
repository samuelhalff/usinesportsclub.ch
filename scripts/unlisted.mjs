import {choose} from "./choose.mjs";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4790";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const page = await b.newPage({ viewport: { width: 390, height: 844 } });
      page.setDefaultTimeout(6500);
      const loaded = page.waitForResponse((r) =>
        r.url().endsWith("/planning.json"),
      );
      await page.goto(base + link(lang, "planning"));
      const data = await (await loaded).json();
      const count = data.sessions.filter(
        (s) => !s.instructor && Date.parse(s.start) > Date.now(),
      ).length;
      await page.locator("button.coach").waitFor();
      if (count) {
        await choose(page.locator("button.coach"), "unlisted");
        const rows = JSON.parse(
          await page.locator(".schedule script").textContent(),
        )["@graph"];
        assert.equal(rows.length, count);
        assert(rows.every((r) => !r.performer));
        await page.reload();
        await page.locator("button.coach").waitFor();
        assert.equal(await page.locator("button.coach").getAttribute("data-value"), "unlisted");
      }
      assert(
        (await page.locator(".week button").first().getAttribute("aria-label"))
          .length > 15,
      );
      console.log(
        engine.name(),
        lang,
        count,
        "séances sans prénom, filtre et données structurées concordants, date accessible longue",
      );
      await page.close();
    }
  } finally {
    await b.close();
  }
}
