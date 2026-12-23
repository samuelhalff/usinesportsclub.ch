import {choose} from "./choose.mjs";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "https://usine.ark-fid.ch";
const sample = await (await fetch(base + "/planning.json")).json();
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const p = await b.newPage({ viewport: { width: 390, height: 700 } });
      p.setDefaultTimeout(5000);
      await p.clock.install();
      let connected = true;
      await p.route("**/planning.json", (r) =>
        connected
          ? r.fulfill({
              json: { ...sample, updated: new Date().toISOString() },
            })
          : r.abort(),
      );
      await p.goto(base + link(lang, "contact") + "#essai");
      const select = p.locator("#essai [role=combobox]");
      await choose(select, 1);
      const choice = await select.getAttribute("data-value");
      const letter = await p.locator("#essai .trialEmail").getAttribute("href");
      connected = false;
      await p.clock.fastForward(31000);
      await p.locator("#essai .ageNote").waitFor();
      assert.equal(await select.getAttribute("data-value"), choice);
      assert.equal(
        await p.locator("#essai .trialEmail").getAttribute("href"),
        letter,
      );
      connected = true;
      await p.clock.fastForward(31000);
      await p.locator("#essai .ageNote").waitFor({ state: "detached" });
      assert.equal(await select.getAttribute("data-value"), choice);
      console.log(
        engine.name(),
        lang,
        "panne brève simulée, choix du cours et brouillon conservés, avertissement retiré à la reprise.",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
}
