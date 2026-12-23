import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const p = await browser.newPage({
    colorScheme: process.env.DARK ? "dark" : "light",
    viewport: { width: 390, height: 800 },
  });
  const base = process.env.BASE || "http://127.0.0.1:4781";
  const audit = async (state) => {
    await p.waitForTimeout(400);
    const issues = await p.evaluate(async () =>
      (
        await axe.run({
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
        })
      ).violations.map((v) => [v.id, v.nodes[0].target]),
    );
    console.log(state, issues.length, "violation(s)", issues);
    assert.deepEqual(issues, []);
  };
  for (const path of ["visite", "cours/reformer", "abonnements", "planning"]) {
    await p.goto(base + "/fr/" + path + "/");
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    if (path === "planning") {
      await p.locator("header summary").click();
      await audit("Menu ouvert");
      await p.locator("header summary").click();
      await p.locator(".week button:enabled").last().click();
      await audit("Changement de jour");
      continue;
    }
    await p.locator("[name=interest]").nth(1).check();
    if (path === "visite") {
      await p.getByLabel("Mardi").check();
      await p.getByLabel("Samedi").check();
    }
    await p.locator("[name=slot]").nth(1).check();
    await audit(path + " formulaire rempli");
    await p.locator("button[type=submit]").click();
    await p.locator(".receipt").waitFor();
    await audit(path + " brouillon");
    await p.locator(".emailFallback summary").click();
    await p.mouse.move(0, 0);
    await p.waitForTimeout(350);
    const colors = await p
      .locator(".receipt .draft")
      .evaluate((e) => [
        getComputedStyle(e).color,
        getComputedStyle(e).backgroundColor,
      ]);
    assert.deepEqual(colors, ["rgb(26, 24, 21)", "rgb(237, 201, 141)"]);
    await p.locator(".receipt .draft").hover();
    await p.waitForTimeout(350);
    assert.equal(
      await p
        .locator(".receipt .draft")
        .evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgb(246, 243, 237)",
    );
    console.log("Lien brouillon", colors);
    console.log(
      "Couleurs Modifier",
      await p
        .locator(".receipt .actions button")
        .first()
        .evaluate((e) => [
          getComputedStyle(e).color,
          getComputedStyle(e.closest("section")).backgroundColor,
        ]),
    );
  }
} finally {
  await browser.close();
}
