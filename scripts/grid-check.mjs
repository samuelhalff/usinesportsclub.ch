import { chromium, webkit } from "playwright";
import { link } from "./paths.mjs";
import { readdirSync, writeFileSync } from "node:fs";
const base = process.env.BASE || "http://127.0.0.1:4791";
const routes = readdirSync("out/fr", { recursive: true })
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
    for (const path of routes) {
      await page.goto(base + link(lang, path));
      await page.evaluate(() => document.fonts.ready);
      if (path === "planning")
        await page.locator(".schedule").waitFor({ timeout: 6000 });
      for (const width of widths) {
        await page.setViewportSize({ width, height: 850 });
        const result = await page.evaluate(() => {
          const found = [];
          const box = (n) => n.getBoundingClientRect();
          const all = (q, n = document) =>
            Array.from(n.querySelectorAll(q)).filter((n) => box(n).width > 0);
          const range = (values) =>
            Math.round(Math.max(...values) - Math.min(...values));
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
        });
        for (const r of result) issues.push([lang, path, width, ...r]);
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
