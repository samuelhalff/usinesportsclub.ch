import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4792";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const p = await b.newPage({
        viewport: { width: 320, height: 580 },
        hasTouch: true,
        isMobile: true,
        colorScheme: lang === "fr" ? "dark" : "light",
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(5000);
      await p.goto(base + link(lang, "planning"));
      await p.locator(".week button:enabled").first().waitFor();
      const list = p.locator('[data-slot="select-content"]');
      const control = p.locator("button.discipline");
      await control.press("Enter");
      await list.waitFor();
      await p.keyboard.press("End");
      await p.waitForFunction(
        () =>
          document.activeElement ===
          Array.from(document.querySelectorAll("[role=option]")).at(-1),
      );
      await p.keyboard.press("Enter");
      await list.waitFor({ state: "hidden" });
      assert(await control.getAttribute("data-value"));
      await p.waitForFunction(
        () =>
          document.activeElement ===
          document.querySelector("button.discipline"),
      );
      await control.tap();
      await list.waitFor();
      const panel = await list.boundingBox(),
        field = await control.boundingBox();
      assert(Math.abs(panel.width - field.width) < 2);
      await p.keyboard.press("Escape");
      await list.waitFor({ state: "hidden" });
      await p.goto(base + link(lang, "contact") + "#essai");
      const trial = p.locator("#essai [role=combobox]");
      await trial.tap();
      await list.waitFor();
      await p.keyboard.press("End");
      await p.waitForFunction(
        () =>
          document.activeElement ===
          Array.from(document.querySelectorAll("[role=option]")).at(-1),
      );
      const last = list.getByRole("option").last();
      await last.scrollIntoViewIfNeeded();
      assert(
        await last.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= innerHeight + 1;
        }),
      );
      await last.tap();
      await list.waitFor({ state: "hidden" });
      assert.equal(
        await trial.getAttribute("data-value"),
        new URL(p.url()).searchParams.get("seance"),
      );
      await p.goto(base + link(lang, "coaching"));
      await p.locator("header summary").tap();
      const menu = p.locator("header details nav");
      await menu.waitFor();
      await p.locator("button.themeChoice").tap();
      await list.waitFor();
      await p.keyboard.press("Escape");
      await list.waitFor({ state: "hidden" });
      assert(await menu.isVisible());
      await p.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      assert.deepEqual(errors, []);
      console.log(
        engine.name(),
        lang,
        "320px, sélecteur au clavier, largeur, dernier créneau tactile, focus, apparence et double Échap OK",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
}
