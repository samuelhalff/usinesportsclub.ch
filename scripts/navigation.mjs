import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4792",
  dir = "docs/revue/" + (process.argv[2] || "T53");
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const p = await b.newPage({
        viewport: { width: 1440, height: 880 },
        colorScheme: lang === "fr" ? "light" : "dark",
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(4000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      const home = base + link(lang);
      await p.goto(home);
      await p.evaluate(() => document.fonts.ready);
      const triggers = p.locator(".menuList button"),
        panel = p.locator(".navPanel"),
        desktop = p.locator(".menuList .navSchedule");
      const labels = async (list) =>
        (await list.allTextContents()).map((x) =>
          x.trim().replace(/[↗→]/g, "").trim(),
        );
      const menuNames = [
        ...(await labels(triggers)),
        ...(await labels(desktop)),
      ];
      assert.deepEqual(menuNames, await labels(p.locator(".footTitle")));
      assert.equal(await desktop.getAttribute("href"), link(lang, "planning"));
      const links = [];
      for (let i = 0; i < 5; i++) {
        const trigger = triggers.nth(i);
        await trigger.focus();
        await trigger.press("Enter");
        await panel.waitFor();
        const anchors = panel.locator("a");
        links.push(
          await anchors.evaluateAll((els) =>
            els.map((a) => a.getAttribute("href")),
          ),
        );
        const footer = await p
          .locator(".footNav>div")
          .nth(i)
          .locator("a")
          .evaluateAll((els) => els.map((a) => a.getAttribute("href")));
        assert.deepEqual(links[i], footer);
        await trigger.press("ArrowDown");
        await p.waitForFunction(() =>
          document.activeElement?.matches(".navPanel a"),
        );
        await p.keyboard.press("Escape");
        await panel.waitFor({ state: "hidden" });
        assert(await trigger.evaluate((e) => e === document.activeElement));
      }
      await triggers.first().hover();
      await panel.waitFor();
      await panel.locator("a").last().hover();
      await p.waitForTimeout(230);
      assert(await panel.isVisible());
      await panel.locator("a").last().click();
      await p.waitForURL(base + link(lang, "journal"));
      await p.locator(".menuList .navSchedule").click();
      await p.waitForURL(base + link(lang, "planning"));
      assert.deepEqual(errors, []);
      await p.close();
      const m = await b.newPage({
        viewport: { width: 390, height: 760 },
        hasTouch: true,
        isMobile: true,
        colorScheme: "dark",
        reducedMotion: "reduce",
      });
      m.setDefaultTimeout(5000);
      m.on("pageerror", (e) => errors.push(e.message));
      await m.goto(home);
      const summary = m.locator("header summary"),
        menu = m.locator("header details nav");
      await summary.tap();
      await menu.waitFor();
      assert.deepEqual(
        await labels(menu.locator("button,.navSchedule")),
        menuNames,
      );
      for (let i = 0; i < 5; i++) {
        const btn = menu.locator("button").nth(i);
        await btn.tap();
        const shown = menu.locator(
          "[data-slot=accordion-content][data-state=open] a",
        );
        await shown.first().waitFor();
        assert.deepEqual(
          await shown.evaluateAll((els) =>
            els.map((a) => a.getAttribute("href")),
          ),
          links[i],
        );
        await shown.last().tap({ trial: true });
        assert(await m.locator("header aside>.cta").isVisible());
      }
      await menu.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await m.waitForTimeout(100);
      const bottom = await menu.locator(".menuCall span").boundingBox();
      assert(bottom && bottom.y + bottom.height <= 712, JSON.stringify(bottom));
      if (engine === webkit)
        await m.screenshot({ path: dir + "/end-" + lang + ".jpg" });
      await m.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      await m.waitForFunction(() => !document.querySelector("main").inert);
      await summary.tap();
      await menu.locator("button").first().tap();
      await menu.locator('a[href$="#espaces"]').tap();
      await m.waitForURL(base + link(lang, "le-club") + "#espaces");
      await m.waitForFunction(
        () =>
          Math.abs(
            document.querySelector("#espaces").getBoundingClientRect().top,
          ) < 100,
      );
      await m.evaluate(() => scrollTo(0, 0));
      await summary.tap();
      await menu.locator(".navSchedule").tap();
      await m.waitForURL(base + link(lang, "planning"));
      assert.deepEqual(errors, []);
      console.log(
        engine.name(),
        lang,
        menuNames.join(" · "),
        links.flat().length,
        "liens identiques, clavier, survol, tactile, planning, ancre et adresse OK",
      );
      await m.close();
    }
  } finally {
    await b.close();
  }
}
