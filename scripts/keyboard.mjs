import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:4781";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 800 },
    });
    const press = (key) =>
      page.keyboard.press(engine === webkit && key === "Tab" ? "Alt+Tab" : key);
    const tabTo = async (selector) => {
      for (let i = 0; i < 32; i++) {
        if (
          await page.evaluate(
            (sel) => document.activeElement.matches(sel),
            selector,
          )
        )
          return;
        await press("Tab");
      }
      throw Error("Focus inaccessible sur " + selector);
    };
    await page.goto(base + "/fr/visite/");
    await page.waitForSelector(".prepare:enabled");
    const group = page.locator("#demande");
    const snapshot = await group.ariaSnapshot();
    for (const s of [
      "Tout le club",
      "Mardi",
      "Samedi",
      "Midi",
      "Préparer mon e-mail",
    ])
      assert(snapshot.includes(s), s);
    await tabTo("input[name=interest]");
    await press("ArrowRight");
    await tabTo("[aria-label=Mardi]");
    await press("Space");
    await tabTo("[aria-label=Samedi]");
    await press("Space");
    await tabTo("[name=slot]");
    await press("ArrowRight");
    await tabTo("button[type=submit]");
    await press("Enter");
    await page.locator(".receipt h2").waitFor({ timeout: 2500 });
    const response = await group.ariaSnapshot();
    for (const s of [
      "Cours collectifs",
      "mardi ou le samedi",
      "Midi",
      "Modifier",
      "Effacer mes choix",
    ])
      assert(response.includes(s), s);
    await tabTo(".receipt .actions button");
    await press("Enter");
    await page.waitForSelector("input[name=interest]");
    assert(await page.locator("[name=interest]").nth(1).isChecked());
    console.log(
      engine.name(),
      "visite au clavier (Tab Chromium, Option+Tab WebKit) à Modifier, choix et résumé accessibles dans l’arbre d’accessibilité. Aucun lecteur d’écran physique.",
    );
  } finally {
    await browser.close();
  }
}
