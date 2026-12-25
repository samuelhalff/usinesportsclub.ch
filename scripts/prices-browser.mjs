import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { terms } from "../infra/prices.mjs";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4792";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      for (const mode of ["off", "ok", "expired", "invalid", "outage"]) {
        const p = await b.newPage({
          viewport: { width: lang === "fr" ? 390 : 320, height: 800 },
          colorScheme: lang === "fr" ? "light" : "dark",
          reducedMotion: "reduce",
        });
        p.setDefaultTimeout(4000);
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        let hits = 0;
        await p.route("**/tarifs.json", (route) => {
          hits++;
          const now = Date.now();
          const data = {
            updated: new Date(
              now - (mode === "expired" ? 601000 : 3000),
            ).toISOString(),
            currency: "CHF",
            version: 1,
            offers: Object.entries(terms).flatMap(([family, keys]) =>
              keys.map((key) => ({
                family,
                unit: key[0] === "m" ? "month" : "week",
                duration: Number(key.slice(1)),
                cents: 100 * Number(key.slice(1)),
              })),
            ),
          };
          if (mode === "invalid") data.offers.pop();
          return mode === "off" || mode === "outage"
            ? route.fulfill({ status: mode === "off" ? 204 : 503 })
            : route.fulfill({
                json: data,
                headers: { Date: new Date(now).toUTCString() },
              });
        });
        const done = p.waitForResponse((r) => r.url().endsWith("/tarifs.json"));
        await p.goto(base + link(lang, "abonnements"));
        await done;
        const cards = p.locator(".plansGrid article");
        assert.equal(await cards.count(), 2);
        if (mode === "ok") {
          await cards.first().getByText("12 CHF", { exact: true }).waitFor();
          await p.locator(".rateSheet summary").click();
          assert.equal(await p.locator(".rateSheet tbody tr").count(), 9);
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          await p.locator(".rateSheet summary").click();
          const sel = cards.first().getByRole("combobox");
          await sel.click();
          await p
            .getByRole("option", {
              name: lang === "fr" ? "6 mois" : "6 months",
              exact: true,
            })
            .click();
          await cards.first().getByText("6 CHF", { exact: true }).waitFor();
          assert.match(await cards.first().locator(".planFee").innerText(), /105 CHF/);
          assert.match(await cards.last().locator(".planFee").innerText(), /111 CHF/);
          assert.equal(await cards.last().locator("b").innerText(), "12 CHF");
          await cards.first().locator('a[href^="#tarif-"]').click();
          const receipt = p.locator("#demande .receipt");
          await receipt.waitFor();
          assert.match(
            await receipt.locator(".draftBody").innerText(),
            /6 (mois|months)/,
          );
          await receipt
            .getByRole("button", {
              name: lang === "fr" ? "Modifier" : "Edit",
              exact: true,
            })
            .click();
          await p
            .locator('#demande [name="slot"]:checked')
            .waitFor({ state: "attached" });
          assert.equal(
            await p.locator('#demande [name="slot"]:checked').inputValue(),
            "1",
          );
        } else {
          assert.equal(await cards.locator(".planTotal b").count(), 0);
          assert.equal(await p.locator(".rateSheet").count(), 0);
        }
        assert.equal(hits, 1);
        assert.deepEqual(errors, []);
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        console.log(engine.name(), lang, mode, "OK");
        await p.close();
      }
    }
  } finally {
    await b.close();
  }
}
