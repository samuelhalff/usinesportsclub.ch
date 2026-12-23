import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE || "https://usine.ark-fid.ch";
const data = await (await fetch(base + "/planning.json")).json();
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    await p.clock.install();
    let feed = data;
    await p.route("**/planning.json", (r) =>
      feed ? r.fulfill({ json: feed }) : r.fulfill({ status: 503 }),
    );
    await p.goto(base + "/fr/planning/");
    const first = p.locator(".schedule li:has(time)").first();
    await first.waitFor({ timeout: 8000 });
    const marker = await first.locator(".tryClass").getAttribute("href");
    const start = await first.locator("time").getAttribute("datetime");
    feed = {
      ...data,
      updated: new Date(
        await p.evaluate(() => Date.now() + 30000),
      ).toISOString(),
      sessions: data.sessions.filter((x) => x.start !== start),
    };
    await p.clock.fastForward(31000);
    await p.waitForFunction(
      (href) =>
        ![...document.querySelectorAll(".schedule a.tryClass")].some(
          (a) => a.getAttribute("href") === href,
        ),
      marker,
      { timeout: 5000 },
    );
    const events = JSON.parse(
      await p.locator(".schedule script").textContent(),
    )["@graph"];
    assert(!events.some((x) => Date.parse(x.startDate) === Date.parse(start)));
    feed = null;
    await p.clock.fastForward(31000);
    await p.locator(".ageNote[role=status]").waitFor({ timeout: 5000 });
    assert(await first.isVisible());
    await p.clock.fastForward(95000);
    await p.locator(".fallback").waitFor({ timeout: 6000 });
    assert.equal(await p.locator(".schedule time").count(), 0);
    feed = {
      ...data,
      updated: new Date(
        await p.evaluate(() => Date.now() + 31000),
      ).toISOString(),
    };
    await p.clock.fastForward(31000);
    await first.waitFor({ timeout: 6000 });
    assert.equal(await first.locator(".tryClass").getAttribute("href"), marker);
    console.log(
      engine.name(),
      "simulation locale sur la page hébergée, retrait du cours dans la liste et le JSON-LD, panne courte avec avertissement, expiration puis rétablissement sans rechargement. Aucune écriture dans l’app.",
    );
  } finally {
    await b.close();
  }
}
