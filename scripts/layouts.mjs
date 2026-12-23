import { link } from "./paths.mjs";
const lang = process.env.SITE_LANG === "en" ? "en" : "fr";
import { chromium } from "playwright";
import { readdirSync } from "node:fs";
import assert from "node:assert/strict";
const paths = readdirSync("out/" + lang, { recursive: true })
  .filter((x) => x.endsWith("index.html"))
  .map((x) => "/" + lang + "/" + x.slice(0, -10));
const browser = await chromium.launch();
const base = process.env.BASE || "http://localhost:4781";
const issues = [];
try {
  for (const width of [320, 360, 768, 850, 1024, 1440]) {
    const page = await browser.newPage({
      colorScheme: process.env.DARK ? "dark" : "light",
      viewport: { width, height: 800 },
    });
    for (const path of paths) {
      const res = await page.goto(base + path);
      assert.equal(res.status(), 200);
      await page.evaluate(() => document.fonts.ready);
      if (path === link(lang, "planning")) {
        await page.waitForSelector("time");
        for (const day of await page.locator(".week button:enabled").all()) {
          await day.click();
          if (
            await page.evaluate(
              () => document.documentElement.scrollWidth > innerWidth,
            )
          )
            issues.push([width, path, await day.innerText()]);
        }
      }
      const spill = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (spill > 0) issues.push([width, path, spill]);
    }
    await page.close();
    console.log(width, paths.length, "pages");
  }
  console.log(issues);
  assert.equal(issues.length, 0);
} finally {
  await browser.close();
}
