import {choose} from "./choose.mjs";
const lang = process.env.SITE_LANG === "en" ? "en" : "fr";
import { chromium, webkit } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const dir = "docs/revue/" + (process.argv[2] || "T19");
mkdirSync(dir, { recursive: true });
const base = (process.env.BASE || "http://127.0.0.1:4781") + "/" + lang + "/";
console.log(
  "Largeur puis mesures en pixels [écart hauteur couverture/écran, espace sous la navigation, espace sous le logo et sa légende, distance minimale entre actions, marge droite, marge hors débordement, espace de chaque côté de la flèche, 1 moins le nombre de lignes du libellé planning]. Aucun nombre négatif et premier écart nul exigés.",
);
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({ colorScheme: "light" });
    await p.goto(base);
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [844, 390],
      [1024, 768],
      [1160, 760],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [2560, 1080],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
      });
      const v = await p.evaluate(() => {
        const rect = (s) => document.querySelector(s).getBoundingClientRect();
        const items = [
          ...document.querySelectorAll(
            "header>a,header>nav .menuList button,header>nav .navSchedule,header aside>a,header summary,header .themeChoice",
          ),
        ]
          .map((a) => a.getBoundingClientRect())
          .filter((a) => a.width)
          .sort((a, b) => a.x - b.x);
        const actions = [".motionToggle", ".explore", ".coverSchedule"].map(
          rect,
        );
        const lines = (s) => {
          const range = document.createRange();
          range.selectNodeContents(document.querySelector(s));
          return range.getClientRects().length;
        };
        return [
          rect(".homeCover").height - innerHeight,
          rect(".brand").top - rect("header").bottom,
          rect(".bottom").top - rect(".brand").bottom,
          Math.min(...items.slice(1).map((a, i) => a.x - items[i].right)),
          innerWidth - items.at(-1).right,
          innerWidth - document.documentElement.scrollWidth,
          actions[1].left - actions[0].right,
          actions[2].left - actions[1].right,
          1 - lines(".coverSchedule"),
        ].map(Math.round);
      });
      console.log(engine.name(), width, v);
      if (v.some((n) => n < 0) || v[0]) process.exitCode = 1;
      if (engine === chromium && [390, 1440, 844].includes(width))
        await p.screenshot({
          path: dir + "/accueil-" + width + ".jpg",
          quality: 88,
        });
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator(".explore").click();
    await p.waitForFunction(() => window.scrollY > 500);
    await p.goto(base + (lang === "en" ? "classes/" : "cours/"));
    const select = p.locator("button.themeChoice");
    await p.waitForTimeout(300);
    await choose(select, "dark");
    await p.waitForFunction(
      () => document.documentElement.dataset.theme === "dark",
    );
    await p.goto(base + (lang === "en" ? "timetable/" : "planning/"));
    const scheme = () =>
      p.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    assert.equal(await scheme(), "dark");
    await p.waitForFunction(
      () => document.querySelector("button.themeChoice").dataset.value === "dark",
    );
    await p.emulateMedia({ colorScheme: "dark" });
    await choose(select, "light");
    assert.equal(await scheme(), "light");
    await choose(select, "auto");
    assert.equal(await scheme(), "dark");
    await p.emulateMedia({ colorScheme: "light" });
    await p.waitForFunction(
      () => getComputedStyle(document.documentElement).colorScheme === "light",
    );
    console.log("OK thème", engine.name());
  } finally {
    await b.close();
  }
}
