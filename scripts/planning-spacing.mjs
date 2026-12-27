// Local public HTML and fixture feeds only; no production requests or writes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium, webkit } from "playwright";
import { render } from "../infra/planning.mjs";
import { link } from "./paths.mjs";

const base = "http://127.0.0.1:4991";
const now = Date.parse("2026-12-28T08:00:00Z");
const feed = {
  updated: new Date(now).toISOString(),
  sessions: [{
    name: "Bike", slug: "cycling", instructor: null,
    start: new Date(now + 3600000).toISOString(),
    end: new Date(now + 7200000).toISOString(),
  }],
};
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const hydrated of [false, true]) {
      const context = await browser.newContext({ javaScriptEnabled: hydrated });
      try {
        for (const lang of ["fr", "en"]) {
          for (const [id, event] of [["", false], ["", true], ["agenda", false]]) {
            const path = link(lang, id);
            let html = render(readFileSync("out" + path + "index.html", "utf8"), feed, now, "home");
            assert(html.includes('class="plainWeek"'), path);
            if (event) html = html.replace(
              '<div data-next-event=""></div>',
              '<div data-next-event=""><a href="' + link(lang, "agenda") + '"><span>28 December</span><strong>Fixture event</strong></a></div>',
            );
            const page = await context.newPage();
            await page.clock.setFixedTime(new Date(now));
            await page.route("**/*", async (route) => {
              const url = new URL(route.request().url());
              if (url.origin !== base) return route.abort();
              if (url.pathname === path) return route.fulfill({ contentType: "text/html", body: html });
              if (url.pathname === "/planning.json") return route.fulfill({
                headers: { date: new Date(now).toUTCString() }, json: feed,
              });
              return route.continue();
            });
            await page.goto(base + path);
            const selector = hydrated ? ".schedule.excerpt" : ".plainWeek";
            await page.locator(selector).waitFor();
            if (event) await page.locator("[data-next-event] a").waitFor();
            for (const width of [320, 390, 768, 1280, 1440]) {
              await page.setViewportSize({ width, height: 850 });
              const result = await page.evaluate(({ selector, event, agenda }) => {
                const schedule = document.querySelector(selector);
                const box = (el) => el.getBoundingClientRect();
                const measure = document.createElement("div");
                measure.style.cssText = "position:absolute;visibility:hidden;padding-top:var(--lead);margin-top:var(--section)";
                document.body.append(measure);
                const lead = parseFloat(getComputedStyle(measure).paddingTop);
                const section = parseFloat(getComputedStyle(measure).marginTop);
                measure.remove();
                if (agenda) {
                  const outer = schedule.closest(".initialWeek") || schedule;
                  return { actual: parseFloat(getComputedStyle(outer).marginTop), expected: section };
                }
                const prior = document.querySelector(event ? "[data-next-event] a" : ".today");
                return {
                  actual: box(schedule.querySelector("h2")).top - box(prior).bottom,
                  expected: lead,
                };
              }, { selector, event, agenda: id === "agenda" });
              assert(Math.abs(result.actual - result.expected) <= 2,
                JSON.stringify({ engine: engine.name(), hydrated, lang, id, event, width, ...result }));
            }
            await page.close();
          }
        }
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}
console.log("120 spacing checks passed: FR/EN, Chromium/WebKit, five widths, initial HTML and hydration, with/without event and agenda.");
