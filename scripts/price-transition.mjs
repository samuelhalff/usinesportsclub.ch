import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium, webkit } from "playwright";
import { renderRates } from "../infra/price-sheet.mjs";
import { terms, maxAgeMs } from "../infra/prices.mjs";
import { link } from "./paths.mjs";

const base = process.env.BASE || "http://127.0.0.1:4991";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const locale of ["fr", "en"]) {
      const path = link(locale, "abonnements");
      const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
      p.setDefaultTimeout(6000);
      const now = Date.now();
      const prices = {
        updated: new Date(now).toISOString(), currency: "CHF", version: 1,
        offers: Object.entries(terms).flatMap(([family, keys]) =>
          keys.map(key => ({
            family, unit: key[0] === "m" ? "month" : "week",
            duration: Number(key.slice(1)), cents: 1200,
          })),
        ),
      };
      let ttl = maxAgeMs;
      await p.route(base + path, route => route.fulfill({
        contentType: "text/html",
        body: renderRates(readFileSync("out" + path + "index.html", "utf8"), prices, now + maxAgeMs - ttl),
      }));
      const feed = base + "/tarifs.json";
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      await p.route(feed, async route => {
        await gate;
        return route.fulfill({
          json: prices, headers: { Date: new Date(now).toUTCString() },
        });
      });
      const requested = p.waitForRequest(feed);
      await p.goto(base + path, { waitUntil: "domcontentloaded" });
      await requested;
      await p.evaluate(() => document.fonts.ready);
      const summary = p.locator(".annualRates strong");
      assert.equal(await summary.count(), 2, "Comparison vanished during hydration");
      const top = () => p.locator(".planFit").evaluate(el => el.getBoundingClientRect().top + scrollY);
      const before = await top();
      const card = p.locator(".plansGrid article").first();
      assert.match(await card.locator(".planTotal").innerText(), /12 CHF/);
      await card.getByRole("combobox").click();
      await p.getByRole("option", { name: locale === "fr" ? "6 mois" : "6 months", exact: true }).click();
      assert.doesNotMatch(await card.locator(".planTotal").innerText(), /CHF/, "Annual price shown for a different term");
      release();
      await p.locator(".plansGrid .planTotal b").first().waitFor();
      assert(Math.abs((await top()) - before) < 2, "Price refresh shifted the form");
      await p.unroute(feed);
      ttl = 1300;
      let fail;
      const delay = new Promise(resolve => { fail = resolve; });
      await p.route(feed, async route => {
        await delay;
        await route.fulfill({ status: 503 });
      });
      await p.reload();
      await summary.first().waitFor({ state: "detached" });
      assert.equal(await p.locator("#rate-data").count(), 0);
      fail();
      await p.close();
      console.log(engine.name(), locale, "comparaison stable et expiration serveur");
    }
  } finally {
    await browser.close();
  }
}
