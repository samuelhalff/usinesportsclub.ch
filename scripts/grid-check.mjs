import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { link } from "./paths.mjs";
import { render } from "../infra/planning.mjs";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const base = process.env.BASE || "http://127.0.0.1:4791";
const focused = process.env.SESSION_CHECK === "1";
const routes = focused
  ? ["", "planning", "cours", "cours/cycling", "abonnements"]
  : readdirSync("out/fr", { recursive: true })
      .filter((x) => x.endsWith("index.html"))
      .map((x) => x.replace(/\/?index.html$/, ""));
const issues = [];
const engine = process.env.WEBKIT ? webkit : chromium;
const browser = await engine.launch();
const widths = [320, 375, 393, 768, 820, 912, 1024, 1280, 1440];
try {
  for (const lang of ["fr", "en"]) {
    const page = await browser.newPage({
      colorScheme:
        (lang === "en") !== Boolean(process.env.REVERSE_THEME)
          ? "dark"
          : "light",
    });
    if (focused) {
      // Local fixture only. No API call, live dates or dependency on a full class list.
      const now = Date.parse("2026-12-26T08:00:00Z");
      const sessions = ["Bike", "Bike endurance et intervalles"].map(
        (name, i) => ({
          name,
          slug: "cycling",
          instructor: i ? "Alexandre" : null,
          start: new Date(now + (i + 1) * 3600000).toISOString(),
          end: new Date(now + (i + 1) * 3600000 + 2700000).toISOString(),
        }),
      );
      const feed = { updated: new Date(now).toISOString(), sessions };
      for (const [slug, source] of [["home", ""], [undefined, "planning"], ["cycling", "cours/cycling"]]) {
        const html = readFileSync("out" + link(lang, source) + "index.html", "utf8");
        const href = link(lang, "cours/cycling") + (slug === "cycling" ? "#bike" : "");
        assert(render(html, feed, now, slug).includes('href="' + href + '">Bike</a>'));
      }
      await page.clock.setFixedTime(new Date(now));
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== new URL(base).origin) return route.abort();
        if (url.pathname.endsWith("/"))
          return route.fulfill({ path: "out" + url.pathname + "index.html" });
        if (url.pathname !== "/planning.json") return route.continue();
        return route.fulfill({
          headers: { date: new Date(now).toUTCString() },
          json: feed,
        });
      });
    }
    for (const path of routes) {
      await page.goto(base + link(lang, path));
      await page.evaluate(() => document.fonts.ready);
      if (path === "abonnements") await page.locator(".planFit summary").click();
      if (focused && !["cours", "abonnements"].includes(path))
        await page
          .locator(".schedule li .classInfo")
          .first()
          .waitFor({ timeout: 6000 });
      if (path === "planning")
        await page.locator(".schedule").waitFor({ timeout: 6000 });
      for (const width of widths) {
        await page.setViewportSize({ width, height: 850 });
        const result = await page.evaluate((expectInvite) => {
          const found = [];
          const box = (n) => n.getBoundingClientRect();
          const all = (q, n = document) =>
            Array.from(n.querySelectorAll(q)).filter((n) => box(n).width > 0);
          const range = (values) =>
            Math.round(Math.max(...values) - Math.min(...values));
          for (const fit of all(".fitInputs")) {
            const time = fit.querySelector('input[type="time"]');
            const arrival = box(time);
            const duration = box(fit.querySelector(":scope > :last-child [role=combobox]"));
            const sameRow = Math.abs(arrival.top - duration.top) <= 1;
            const gap = sameRow ? duration.left - arrival.right : duration.top - arrival.bottom;
            if (gap < 10 || arrival.right > box(time.parentElement).right + 1 ||
                Math.abs(arrival.height - duration.height) > 1 ||
                getComputedStyle(time).textAlign !== "left")
              found.push(["Off Peak controls", gap, arrival.height, duration.height]);
          }
          const invites = all(".trialInvite");
          if (expectInvite && invites.length !== 1) found.push(["missing trial invitation"]);
          for (const invite of invites) {
            const button = box(invite.querySelector("a"));
            const help = box(invite.querySelector("p"));
            const before = box(invite.previousElementSibling);
            if (button.top - before.bottom < 20 || button.height < 44)
              found.push(["trial inset", button.top - before.bottom, button.height]);
            const stacked = help.top >= button.bottom;
            if (stacked ? help.top - button.bottom < 10 || Math.abs(help.left - button.left) > 1
                        : help.left - button.right < 16)
              found.push(["trial label spacing"]);
            if (Math.max(help.right, button.right) > innerWidth)
              found.push(["trial overflow"]);
          }
          for (const g of all(
            ".panelLinks,.actions,.actionRow,.storeLinks,.mobileStores,.weekHeader,.planningFilters,.sessionActions,.appLinks,.directory,.bottom,header aside",
          )) {
            const children = all(":scope > *", g).filter(
              (e) => getComputedStyle(e).position !== "absolute",
            );
            for (const [i, one] of children.entries())
              for (const two of children.slice(i + 1)) {
                const a = box(one),
                  b = box(two);
                const overlap =
                  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                if (overlap <= 2) continue;
                if (Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1)
                  found.push([
                    "overlap",
                    g.className,
                    one.className,
                    two.className,
                  ]);
                const dy = Math.round(
                  Math.abs(a.top + a.height / 2 - b.top - b.height / 2),
                );
                if (dy > 3)
                  found.push([
                    "centres",
                    g.className,
                    one.className,
                    two.className,
                    dy,
                  ]);
              }
          }
          for (const g of all(".schedule ul")) {
            for (const q of [
              ".sessionTitle",
              ".sessionDay",
              ".classInfo",
              ".format",
              ".teacher",
              ".sessionDuration",
              ".tryClass",
              ".bookClass",
            ]) {
              const col = all(q, g).map(
                (e) => box(e)[q === ".sessionDuration" ? "right" : "left"],
              );
              if (range(col) > 1) found.push(["column", q, range(col)]);
            }
          }
          for (const week of all(".schedule .week")) {
            if (week.scrollWidth > week.clientWidth + 1)
              found.push(["week overflow"]);
            for (const label of all("button:disabled small", week)) {
              const range = document.createRange();
              range.selectNodeContents(label);
              const text = range.getBoundingClientRect(),
                parent = box(label.parentElement);
              if (
                Math.min(text.left - parent.left, parent.right - text.right) < 3
              )
                found.push(["day inset", label.textContent]);
            }
          }
          for (const row of all(".schedule li:has(.classInfo)")) {
            const item = (q) => box(row.querySelector(q));
            const top = ["time", ".classInfo", ".sessionDuration"].map(
              (q) => item(q).top,
            );
            if (range(top) > 2) found.push(["session top", range(top)]);
            if (!row.querySelector(".sessionActions")) continue;
            const book = item(".bookClass"),
              trial = item(".tryClass"),
              info = item(".classInfo");
            if (book.top >= info.bottom && Math.abs(book.left - info.left) > 2)
              found.push(["actions indent", book.left - info.left]);
            if (
              Math.abs(
                book.top + book.height / 2 - trial.top - trial.height / 2,
              ) > 2
            )
              found.push(["actions split"]);
          }
          for (const a of all(".schedule .bookClass,.schedule .tryClass")) {
            const text = document.createRange();
            text.selectNodeContents(a);
            const rect = text.getBoundingClientRect(),
              area = box(a);
            if (
              rect.height > parseFloat(getComputedStyle(a).lineHeight) * 1.4 ||
              Math.abs(
                rect.left + rect.width / 2 - area.left - area.width / 2,
              ) > 2 ||
              area.height < 43.9
            )
              found.push(["session label", a.className, a.textContent]);
          }
          for (const bio of all(".staff .bio")) {
            const children = all(":scope > *", bio);
            for (let i = 1; i < children.length; i++) {
              if (box(children[i]).top < box(children[i - 1]).bottom - 1)
                found.push(["bio overlap", bio.querySelector("h2").innerText]);
            }
          }
          const tour = all(".tour article")[1];
          if (tour && innerWidth > 800) {
            const left = box(document.querySelector(".clubStory p")).left;
            if (Math.abs(left - box(tour).left) > 1)
              found.push(["tour", left, box(tour).left]);
          }
          for (const a of all("a,button,select")) {
            const s = getComputedStyle(a);
            if (s.backgroundColor === s.color && a.innerText.trim())
              found.push(["invisible", a.className]);
            if (
              a.scrollWidth > a.clientWidth + 2 &&
              a.clientWidth &&
              a.matches(".cta,button,.classInfo,.bookClass")
            )
              found.push([
                "overflow",
                a.className,
                a.scrollWidth - a.clientWidth,
              ]);
          }
          return found;
        }, path === "" || path === "cours");
        for (const r of result) issues.push([lang, path, width, ...r]);
      }
    }
    if (focused) {
      const discipline = base + link(lang, "cours/cycling");
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        for (const source of ["", "planning"]) {
          await page.goto(base + link(lang, source));
          const bike = page.locator(".classInfo").first();
          await bike.scrollIntoViewIfNeeded();
          await bike.click();
          await page.waitForURL(discipline, { timeout: 5000 });
          await page.locator(".schedule .classInfo").first().waitFor();
          await page.evaluate(() => document.fonts.ready);
          assert.equal(await page.evaluate(() => scrollY), 0, lang + " " + source);
          // A second click within the discipline should still reach the exact format.
          await page.locator(".classInfo").first().click();
          await page.waitForURL(discipline + "#bike", { timeout: 5000 });
          await page.locator("#bike").waitFor();
          assert(await page.evaluate(() => {
            const title = document.querySelector("#bike h2").getBoundingClientRect();
            return title.top >= 0 && title.bottom <= innerHeight;
          }));
        }
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
writeFileSync(process.argv[2], JSON.stringify(issues, null, 2));
console.log(
  routes.length * 2 * widths.length,
  engine.name(),
  issues.length,
  "issues",
);
if (issues.length) process.exitCode = 1;
