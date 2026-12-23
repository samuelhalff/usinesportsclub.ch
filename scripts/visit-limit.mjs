import {choose} from "./choose.mjs";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:4781";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await page.clock.setFixedTime(new Date("2026-12-23T12:00:00Z"));
    await page.goto(base + "/fr/visite/");
    await page.waitForSelector(".prepare:enabled");
    await page.getByLabel("Mardi").check();
    await choose(page.locator(".visitPeriod button"), "0");
    for (const d of ["Lundi", "Mardi", "Mercredi", "Vendredi"])
      assert(await page.getByLabel(d).isDisabled());
    assert(!(await page.getByLabel("Mardi").isChecked()));
    assert.match(
      await page.locator(".demoNote[role=status]").innerText(),
      /Jours retirés.*Mardi/,
    );
    assert(await page.getByLabel("Jeudi").isEnabled());
    await choose(page.locator(".visitPeriod button"), "1");
    assert(
      (await page.locator(".demoNote[role=status]").innerText()).includes(
        "28 décembre 2026",
      ),
    );
    console.log(
      engine.name(),
      "23 décembre simulé, jours passés et fermeture du 25 exclus, semaine suivante datée.",
    );
    for (const d of ["Jeudi", "Vendredi", "Samedi", "Dimanche"])
      assert(await page.getByLabel(d).isDisabled(), d);
    assert(await page.getByLabel("Mercredi").isEnabled());
    console.log(
      engine.name(),
      "Fermeture du 31 décembre au 3 janvier inclus vérifiée.",
    );
    await choose(page.locator(".visitPeriod button"), "");
    await page.clock.setFixedTime(new Date());
    await page.getByLabel("Mardi").check();
    await page.getByLabel("Soir", { exact: true }).check();
    await page.getByLabel("Dimanche").check();
    assert.equal(await page.getByLabel("Soir", { exact: true }).count(), 0);
    await page.getByLabel("Mardi").uncheck();
    assert.equal(await page.getByLabel("Soir", { exact: true }).count(), 0);
    assert.equal(await page.locator("[name=slot]:checked").count(), 0);
    await page.goto(base + "/fr/abonnements/");
    await page.locator("[name=interest]").first().check();
    await page.getByLabel("Sans engagement", { exact: true }).check();
    await page.locator("#demande button[type=submit]").click();
    const msg = await page.locator(".draftBody").innerText();
    assert.match(msg, /Full Peak sans engagement/);
    assert(!msg.includes("durée de"));
    await page.goto(base + "/fr/planning/");
    const next = page.locator(".nextSessions");
    if (
      (await next.isVisible()) ||
      (await next
        .waitFor({ timeout: 1500 })
        .then(() => true)
        .catch(() => false))
    ) {
      const date = await page.locator(".week [aria-checked=true]").innerText();
      await next.click();
      assert.notEqual(
        date,
        await page.locator(".week [aria-checked=true]").innerText(),
      );
      console.log(engine.name(), "Changement de jour depuis la liste vérifié.");
    }
    console.log(
      engine.name(),
      "Dimanche seul sans soir et demande sans engagement vérifiés. Aucun envoi.",
    );
  } finally {
    await browser.close();
  }
}
