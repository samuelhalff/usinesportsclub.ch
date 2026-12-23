import {choose} from "./choose.mjs";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
const base = process.env.BASE || "http://127.0.0.1:4781";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 320, height: 568 },
      colorScheme: "dark",
      timezoneId: "America/New_York",
    });
    p.setDefaultTimeout(7000);
    const writes = [];
    p.on("request", (r) => {
      if (r.method() !== "GET") writes.push(r.method());
    });
    await p.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.testDraft = text;
          },
        },
      }),
    );
    await p.clock.setFixedTime(new Date("2026-12-22T23:30:00Z"));
    await p.goto(base + "/en/visit/");
    await p.waitForSelector(".prepare:enabled");
    await p.locator("[name=interest]").first().check();
    await choose(p.locator(".visitPeriod button"), "0");
    assert(await p.getByLabel(/^Friday /).isDisabled());
    assert(await p.getByLabel(/^Wednesday /).isDisabled());
    await p.getByLabel(/^Thursday /).check();
    await p.getByLabel("Morning", { exact: true }).check();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.getByRole("button", { name: "Continue" }).click();
    await p.locator(".emailFallback summary").click();
    const draft = new URL(
      await p.locator(".receipt .draft").getAttribute("href"),
    );
    assert(
      draft.searchParams.get("body").includes("Thursday 24 December 2026"),
    );
    await p.getByRole("button", { name: "Copy my request" }).click();
    await p.getByRole("button", { name: "Request copied" }).waitFor();
    assert.equal(
      await p.evaluate(() => window.testDraft),
      draft.searchParams.get("body"),
    );
    assert.deepEqual(writes, []);
    console.log(
      engine.name(),
      "EN · 320 px, thème sombre, fuseau New York, date de Genève, fermeture et semaine vérifiées, copie simulée identique au brouillon. Aucun envoi.",
    );
  } finally {
    await b.close();
  }
}
