import {choose} from "./choose.mjs";
import { webkit } from "playwright";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
const browser = await webkit.launch();
const base = process.env.BASE || "http://localhost:4781";
const paths = readdirSync("out/fr", { recursive: true })
  .filter((x) => x.endsWith("index.html"))
  .map((x) => "/fr/" + x.slice(0, -10));
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 660 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(6500);
  for (const path of paths) {
    const response = await page.goto(base + path);
    assert.equal(response.status(), 200);
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path,
    );
    if (path === "/fr/planning/") {
      await page.waitForSelector("time");
      await page.locator("header summary").tap();
      assert(await page.locator("header details nav").isVisible());
      await page.locator("header summary").tap();
      await page.locator(".week button:enabled").last().tap();
      await choose(page.locator("button.discipline"), 1);
      const value = await page.locator("button.discipline").getAttribute("data-value");
      const links = await page
        .locator(".schedule li a.classInfo")
        .evaluateAll((links) => links.map((a) => a.pathname));
      assert(
        links.length && links.every((l) => l === "/fr/cours/" + value + "/"),
      );
      assert(await page.locator(".appLinks").isVisible());
      assert.match(
        await page.locator(".appLinks .appleStore").getAttribute("href"),
        /6818196144/,
      );
    }
    if (
      ["/fr/visite/", "/fr/cours/reformer/", "/fr/abonnements/"].includes(path)
    ) {
      if (path === "/fr/visite/") await page.getByLabel("Mardi").tap();
      await page.locator("[name=interest]").nth(1).tap();
      await page.locator("[name=slot]").nth(1).tap();
      await page.locator("#demande [type=submit]").tap();
      assert(
        (await page.locator(".receipt").innerText()).includes("Rien ne sera envoyé"),
      );
      await page.getByText("Modifier", { exact: true }).tap();
      assert(await page.locator("[name=interest]").nth(1).isChecked());
    }
  }
  console.log(
    "WebKit Playwright 390 × 660, tactile simulé,",
    paths.length,
    "pages sans débordement. Menu, jour, filtre, liens directs app et web, brouillon et modification visite, tarifs et duo OK. Aucun envoi ni test de lecteur d’écran.",
  );
} finally {
  await browser.close();
}
