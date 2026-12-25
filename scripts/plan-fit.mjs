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
      // Wait for the interactive plans before typing into the server-rendered time field.
      await p.locator(".initialRates").waitFor({ state: "detached" });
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
      const receipt = p.locator("#demande .receipt");
      await receipt.waitFor();
      const contrast = await receipt.locator(".actualForm, form.enquiry button[type=submit]").evaluate((el) => {
        const luma = (rgb) =>
          rgb
            .match(/\d+/g)
            .slice(0, 3)
            .reduce((sum, channel, i) => {
              const c = Number(channel) / 255;
              return (
                sum +
                [0.2126, 0.7152, 0.0722][i] *
                  (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
              );
            }, 0);
        const style = getComputedStyle(el);
        const [lo, hi] = [luma(style.color), luma(style.backgroundColor)].sort(
          (a, b) => a - b,
        );
        return (hi + 0.05) / (lo + 0.05);
      });
      console.log(engine.name(), lang, "CTA contrast", contrast.toFixed(1));
      assert(contrast >= 4.5);
      assert.match(await receipt.locator(".draftBody").innerText(), /Off Peak/);
      await receipt
        .getByRole("button", {
          name: lang === "fr" ? "Modifier" : "Edit",
          exact: true,
        })
        .click();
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
