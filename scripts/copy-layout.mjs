import { chromium } from "playwright";
import { link } from "./paths.mjs";
import routes from "../src/i18n/routes.json" with { type: "json" };
import { render } from "../infra/planning.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const b = await chromium.launch(),
  result = [],
  base = process.env.BASE || "http://127.0.0.1:4792";
try {
  for (const lang of ["fr", "en"]) {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    // Local static exports need the same initial timetable as the preview server.
    if (base.includes("127.0.0.1")) {
      const feed = JSON.parse(readFileSync("out/planning.json", "utf8"));
      const catalog = JSON.parse(
        readFileSync("out/schedule-catalog.json", "utf8"),
      )[lang];
      for (const [path, slug] of [
        [link(lang), "home"],
        [catalog.planning, undefined],
        ...Object.entries(catalog.courses).map(([slug, c]) => [c.path, slug]),
      ]) {
        await p.route(base + path, async (route) => {
          const response = await route.fetch();
          await route.fulfill({
            response,
            body: render(await response.text(), feed, Date.now(), slug),
          });
        });
      }
    }
    await p.addInitScript(() => {
      window.shift = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries())
          if (!e.hadRecentInput) window.shift += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    for (const id of Object.keys(routes)) {
      await p.goto(base + link(lang, id));
      await p.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
      });
      if (id === "planning")
        await p.locator(".week button").first().waitFor({ timeout: 5000 });
      await p.waitForTimeout(150);
      const shift = await p.evaluate(() => window.shift);
      for (const width of [390, 320, 768, 1024, 1440]) {
        await p.setViewportSize({ width, height: 844 });
        const row = await p.evaluate(() => {
          const errors = [],
            wraps = [],
            numbers = [];
          for (const el of document.querySelectorAll(
            "main h1,main h2,main h3,.cta,.line,main summary,header button,main button,.tips > div,.tips p,.cards a,.footTitle,.choices label span,.brand p",
          )) {
            const r = el.getBoundingClientRect();
            if (
              el.matches(".visuallyHidden") ||
              !r.width ||
              !el.checkVisibility()
            )
              continue;
            const text = el.innerText.trim().slice(0, 60);
            const c = getComputedStyle(el, "::before").content;
            if (c.includes("counter(")) numbers.push(text);
            if (
              (el.clientWidth && el.scrollWidth > el.clientWidth + 2) ||
              r.left < -1 ||
              r.right > innerWidth + 1
            )
              errors.push(text);
            const range = document.createRange();
            range.selectNodeContents(el);
            const lines = new Set(
              [...range.getClientRects()]
                .filter((r) => r.height && r.width)
                .map((r) => Math.round(r.top)),
            );
            if (
              el.matches(".cta,h1,h2,h3,.line,.choices label span") &&
              lines.size > 1
            )
              wraps.push([el.tagName, lines.size, text]);
          }
          return { errors, wraps, numbers };
        });
        result.push({ lang, id, width, shift, ...row });
      }
      await p.setViewportSize({ width: 390, height: 844 });
    }
    await p.close();
  }
} finally {
  await b.close();
}
writeFileSync(process.argv[2], JSON.stringify(result, null, 2));
console.log(
  result.length,
  "views",
  result.filter((a) => a.errors.length).length,
  "overflow",
  result.filter((a) => a.numbers.length).length,
  "counters",
  Math.max(...result.map((a) => a.shift)),
  "max initial 390px shift",
);
