import {choose} from "./choose.mjs";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:4781";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 720 },
      colorScheme: "dark",
    });
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(base + "/fr/planning/");
    await p.waitForSelector(".tryClass");
    await choose(p.locator("button.discipline"), "yoga");
    await p.waitForSelector(".tryClass");
    const search = new URL(p.url()).search;
    assert(search.includes("discipline=yoga"));
    await p.locator("header .language").click();
    await p.waitForURL(base + "/en/timetable/" + search);
    await p.waitForFunction(
      () => document.querySelector("button.discipline")?.dataset.value === "yoga",
    );
    await p.locator(".tryClass").first().click();
    await p.waitForSelector(".trialChoice");
    const trial = new URL(p.url());
    assert(trial.searchParams.get("seance") && trial.hash === "#essai");
    assert.match(
      decodeURIComponent(await p.locator(".trialEmail").getAttribute("href")),
      /Hello/,
    );
    await p.locator("header .language").click();
    await p.waitForURL(trial.href.replace("/en/trial/", "/fr/essai/"));
    await p.waitForSelector(".trialChoice");
    assert.match(
      decodeURIComponent(await p.locator(".trialEmail").getAttribute("href")),
      /Bonjour/,
    );
    await p.goto(base + "/fr/cours/cycling/#sur-le-velo");
    await p.locator("header .language").click();
    await p.waitForURL(base + "/en/classes/cycling/#sur-le-velo");
    assert.equal(
      await p.locator("#sur-le-velo h2").textContent(),
      "On the bike",
    );
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      base,
      "FR → EN → FR, filtre yoga, séance, ancre et brouillon localisés, sans envoi.",
    );
  } finally {
    await b.close();
  }
}
