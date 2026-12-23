import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { render } from "../infra/planning.mjs";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4790";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const path = link(lang, "planning");
      const page = await b.newPage({ viewport: { width: 390, height: 844 } });
      page.setDefaultTimeout(5000);
      const now = Date.now();
      const feed = {
        updated: new Date(now).toISOString(),
        sessions: [
          {
            name: "Bike",
            slug: "cycling",
            start: new Date(now + 3600000).toISOString(),
            end: new Date(now + 7200000).toISOString(),
            instructor: null,
          },
        ],
      };
      const html = render(
        readFileSync("out" + path + "index.html", "utf8"),
        feed,
        now,
      );
      await page.clock.install({
        time: new Date(now + (lang === "fr" ? 900000 : -900000)),
      });
      await page.route(base + path, (r) =>
        r.fulfill({ body: html, contentType: "text/html; charset=utf-8" }),
      );
      await page.route("**/planning.json", (r) => r.fulfill({ status: 503 }));
      await page.goto(base + path);
      await page.locator(".schedule .ageNote").waitFor();
      assert.equal(await page.locator(".schedule time").count(), 1);
      assert.equal(await page.locator(".memberAccess:visible").count(), 0);
      await page.clock.fastForward(121000);
      await page.locator(".fallback").waitFor();
      assert.equal(await page.locator("time").count(), 0);
      assert(await page.locator(".memberAccess").isVisible());
      console.log(
        engine.name(),
        lang,
        "503 initial avec horloge décalée de 15 minutes, séance serveur conservée avec avertissement, expiration et accès membre de secours vérifiés.",
      );
      await page.close();
    }
  } finally {
    await b.close();
  }
}
