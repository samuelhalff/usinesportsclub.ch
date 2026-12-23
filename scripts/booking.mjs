import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const dir = "docs/revue/" + (process.argv[2] || "T21");
const base = (process.env.BASE || "http://127.0.0.1:4781") + "/fr/";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const writes = [];
    p.on("request", (r) => {
      if (r.method() !== "GET") writes.push(r.method());
    });
    for (const slug of [
      "cycling",
      "force",
      "danse",
      "cardio",
      "yoga",
      "pilates",
      "boxe",
    ]) {
      await p.goto(base + "cours/" + slug + "/");
      await p.waitForSelector(".fallback,.schedule time", { timeout: 6000 });
      const buttons = p.locator(".courseBooking");
      if (await p.locator(".schedule time").count()) {
        assert.equal(await buttons.count(), 1);
        const links = await buttons
          .locator("a")
          .evaluateAll((nodes) => nodes.map((n) => new URL(n.href).hostname));
        assert.deepEqual(links, [
          "apps.apple.com",
          "play.google.com",
          "app.usinesportsclub.ch",
        ]);
        if (slug === "cycling" && engine === chromium)
          await buttons.screenshot({ path: dir + "/reservation390.jpg" });
        console.log(engine.name(), slug, "séance, deux boutiques et compte");
      } else {
        assert.equal(await buttons.count(), 0);
        console.log(
          engine.name(),
          slug,
          "aucune séance, bloc de réservation absent",
        );
      }
    }
    await p.goto(base + "planning/");
    const trial = p.locator(".tryClass").first();
    const expected = new URL(
      await trial.getAttribute("href"),
      base,
    ).searchParams.get("seance");
    await trial.click();
    await p.waitForSelector(".trialChoice", { timeout: 5000 });
    assert.equal(await p.locator("#essai [role=combobox]").getAttribute("data-value"), expected);
    const draft = new URL(
      await p.locator("#essai .trialEmail").getAttribute("href"),
    );
    const french = await p.locator(".trialChoice").textContent();
    assert(draft.searchParams.get("body").includes(french));
    assert.equal(draft.protocol, "mailto:");
    console.log(
      "Séance du planning reprise dans le sélecteur et le brouillon. Aucun envoi.",
    );
    await p.goto(p.url().replace("/fr/contact/", "/en/contact/"));
    await p.waitForSelector(".trialChoice", { timeout: 5000 });
    assert.equal(await p.locator("#essai [role=combobox]").getAttribute("data-value"), expected);
    const english = await p.locator(".trialChoice").textContent();
    assert.match(english, / at [0-9]{2}:[0-9]{2}/);
    assert.equal(english.split(" · ")[0], french.split(" · ")[0]);
    const email = new URL(
      await p.locator("#essai .trialEmail").getAttribute("href"),
    );
    assert.equal(email.protocol, "mailto:");
    assert(email.searchParams.get("body").includes(english));
    assert(email.searchParams.get("body").startsWith("Hello,"));
    await p.route("**/planning.json", (r) =>
      r.fulfill({ json: { updated: "2022-01-01", sessions: [] } }),
    );
    await p.goto(base + "cours/cycling/");
    await p.waitForTimeout(350);
    assert.equal(await p.locator(".courseBooking").count(), 0);
    await p.goto(base + "contact/#essai");
    await p.waitForTimeout(350);
    assert.equal(await p.locator(".trial [role=combobox]").count(), 0);
    assert.equal(await p.locator('.trial a[href^="tel:"]').count(), 1);
    assert.deepEqual(writes, []);
    console.log(
      "Flux périmé, aucun créneau proposé, appel possible, aucun envoi.",
    );
  } finally {
    await browser.close();
  }
}
