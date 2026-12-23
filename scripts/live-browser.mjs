import {choose} from "./choose.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const responses = [];
  p.on("response", async (r) => {
    if (new URL(r.url()).pathname === "/planning.json") {
      const data = await r.json();
      responses.push(data.updated);
      console.log(
        new Date().toISOString(),
        r.status(),
        data.updated,
        data.sessions.length,
        "séances",
      );
    }
  });
  await p.goto("https://usine.ark-fid.ch/fr/planning/");
  await p.waitForSelector(".dayBooking .bookClass", { timeout: 10000 });
  await choose(p.locator("button.discipline"), "yoga");
  for (let i = 0; i < 15 && new Set(responses).size < 2; i++)
    await p.waitForTimeout(5000);
  assert(new Set(responses).size >= 2);
  assert.equal(await p.locator("button.discipline").getAttribute("data-value"), "yoga");
  console.log(
    "Renouvellement automatique du planning dans Chromium, filtre conservé, sans rechargement.",
  );
} finally {
  await b.close();
}
