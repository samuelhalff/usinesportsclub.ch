import { webkit, chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE || "https://usine.ark-fid.ch";
for (const engine of [webkit, chromium]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const p = await b.newPage({
        viewport: { width: 393, height: 852 },
        isMobile: true,
        colorScheme: "dark",
      });
      await p.goto(base + "/" + lang + "/");
      await p.waitForSelector(".excerpt .sessionTitle", { timeout: 7000 });
      await p.evaluate(() => document.fonts.ready);
      for (const width of [393, 320, 375, 430, 768, 1280, 393]) {
        await p.setViewportSize({ width, height: 852 });
        const x = await p.locator(".excerpt .classInfo").evaluateAll((links) =>
          links.map((el) =>
            [...el.querySelectorAll(".sessionTitle,.format,.teacher")].map(
              (n) => {
                const r = document.createRange();
                r.selectNodeContents(n.firstChild);
                return Math.round(r.getBoundingClientRect().left);
              },
            ),
          ),
        );
        console.log(engine.name(), lang, width, JSON.stringify(x));
        if (width === 393 && engine === webkit && lang === "fr")
          await p
            .locator(".excerpt")
            .screenshot({
              path: "docs/revue/T46/" + (process.argv[2] || "apres") + ".png",
            });
        if (process.argv[2] !== "avant")
          assert(Math.max(...x.flat()) - Math.min(...x.flat()) <= 1);
      }
      await p.addStyleTag({
        content: ".excerpt li * {font-size: 120% !important}",
      });
      const enlarged = await p
        .locator(".excerpt .sessionTitle")
        .evaluateAll((ns) => ns.map((n) => n.getBoundingClientRect().left));
      assert(Math.max(...enlarged) - Math.min(...enlarged) < 1);
      console.log(
        engine.name(),
        lang,
        "texte agrandi, titres alignés",
        enlarged,
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
}
