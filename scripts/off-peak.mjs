import {choose} from "./choose.mjs";
import { withinTypicalHours as fits } from "../src/lib/off-peak.ts";
import assert from "node:assert/strict";
import { chromium } from "playwright";
for (const [day, start, end, expected] of [
  ["2026-12-23", "17:00", "17:30", true],
  ["2026-12-23", "17:00", "18:00", false],
  ["2026-12-23", "11:45", "14:15", false],
  ["2026-12-23", "20:30", "21:30", true],
  ["2026-12-26", "12:30", "13:30", true],
  ["2026-12-31", "12:30", "13:30", true],
  ["2027-03-26", "12:30", "13:30", true],
])
  assert.equal(fits(day, start, end), expected);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  const base = process.env.BASE || "http://127.0.0.1:4781";
  await page.goto(base + "/fr/planning/");
  await page.getByLabel("Off Peak", { exact: true }).check({ timeout: 5000 });
  const t = new Intl.DateTimeFormat("fr-CH", {
    timeZone: "Europe/Zurich",
    hour: "2-digit",
    minute: "2-digit",
  });
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });
  const seen = new Set();
  for (const day of await page.locator(".week button:enabled").all()) {
    await day.click();
    const entries = await page.locator(".schedule script").allTextContents();
    for (const e of entries.flatMap((x) => JSON.parse(x)["@graph"])) {
      const a = new Date(e.startDate),
        b = new Date(e.endDate);
      assert(fits(date.format(a), t.format(a), t.format(b)));
      seen.add(e["@id"]);
    }
  }
  const n = seen.size;
  assert(n > 0);
  const links = page.locator(".schedule li a");
  await choose(page.locator("button.discipline"), "yoga");
  assert(await page.getByLabel("Off Peak", { exact: true }).isChecked());
  if (await links.count())
    assert(
      (await links.first().getAttribute("href")).startsWith("/fr/cours/yoga/#"),
    );
  const query = new URL(page.url()).searchParams;
  assert.equal(query.get("discipline"), "yoga");
  assert.equal(query.get("off"), "1");
  assert.match(query.get("day"), /^\d{4}-\d{2}-\d{2}$/);
  await page.reload();
  assert.equal(await page.locator("button.discipline").getAttribute("data-value"), "yoga");
  assert(await page.getByLabel("Off Peak", { exact: true }).isChecked());
  assert.equal(
    await page.locator('.week [aria-checked="true"] strong').textContent(),
    query.get("day").slice(-2),
  );
  console.log("Sélection combinée yoga et Off Peak", await links.count());
  console.log(
    "Off Peak, 7 cas limites et",
    n,
    "séances vérifiées dans les données structurées.",
  );
} finally {
  await browser.close();
}
