import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = "https://usine.ark-fid.ch";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const l of ["fr", "en"]) {
      const p = await b.newPage({ viewport: { width: 390, height: 844 } });
      p.setDefaultTimeout(9000);
      await p.route("**/*", (r) =>
        ["GET", "HEAD"].includes(r.request().method())
          ? r.continue()
          : r.abort(),
      );
      await p.goto(base + link(l, "planning"));
      const a = p.locator(".dayBooking a");
      const href = new URL(await a.getAttribute("href"));
      assert.equal(href.origin, "https://app.usinesportsclub.ch");
      assert.equal(href.pathname, "/compte/reserver");
      assert.match(href.search, /^\?jour=\d{4}-\d\d-\d\d$/);
      const target = p.waitForRequest((r) => r.url() === href.href);
      await a.click();
      const req = await target;
      assert.equal(req.method(), "GET");
      await p.waitForURL(/\/connexion/);
      console.log(
        engine.name(),
        l,
        "clic membre",
        href.search,
        "→",
        new URL(p.url()).pathname,
        "paramètre jour présent après redirection",
        decodeURIComponent(p.url()).includes(href.search.slice(1)),
        "aucune connexion ni réservation.",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
}
