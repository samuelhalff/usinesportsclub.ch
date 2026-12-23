import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4792";
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const p = await b.newPage({
        viewport: { width: lang === "en" ? 320 : 390, height: 760 },
        colorScheme: lang === "en" ? "dark" : "light",
      });
      p.setDefaultTimeout(5000);
      await p.goto(base + link(lang, "abonnements"));
      const fit = p.locator(".planFit");
      await fit.locator("summary").click();
      const time = fit.locator("input");
      const expectPlan = async (hour, plan) => {
        await time.fill(hour);
        if (plan) await fit.locator('a[href="#plan-' + plan + '"]').waitFor();
        else await fit.locator(".fitResult a").waitFor({ state: "detached" });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      };
      await expectPlan("11:00", "OP");
      await expectPlan("11:01", "FP");
      await expectPlan("16:30", "OP");
      await expectPlan("17:00", "FP");
      await expectPlan("21:31", null);
      await fit.getByRole("combobox").first().click();
      await p
        .getByRole("option", {
          name: lang === "fr" ? "Dimanche" : "Sunday",
          exact: true,
        })
        .click();
      await expectPlan("17:01", null);
      await expectPlan("17:00", "OP");
      await fit.locator("a").click();
      await p.waitForURL("**/#plan-OP");
      await p.locator('#plan-OP a[href^="#tarif-"]').click();
      await p
        .locator('#demande [name="slot"]:checked')
        .waitFor({ state: "attached" });
      console.log(
        engine.name(),
        lang,
        "limites, dimanche, largeur et transfert devis OK",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
}
