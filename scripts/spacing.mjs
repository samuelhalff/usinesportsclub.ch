import { chromium } from "playwright";
import { readdirSync } from "node:fs";
const b = await chromium.launch();
for (const width of [390, 1280]) {
  const p = await b.newPage({ viewport: { width, height: 840 } });
  for (const file of readdirSync("out/fr", { recursive: true }).filter((x) =>
    x.endsWith("index.html"),
  )) {
    const path = file.replace("index.html", "");
    await p.goto((process.env.BASE || "http://127.0.0.1:4791") + "/fr/" + path);
    await p.waitForFunction(
      () => !document.querySelector(".initialWeek"),
      undefined,
      { timeout: 5000 },
    );
    console.log(
      width,
      path || "home",
      await p.evaluate(async () => {
        await document.fonts.ready;
        let last = 0;
        return [...document.querySelectorAll("main > *,footer")]
          .filter(
            (e) => e.offsetHeight && !e.classList.contains("visuallyHidden"),
          )
          .map((e) => {
            let r = e.getBoundingClientRect(),
              s = getComputedStyle(e),
              t = parseFloat(s.paddingTop),
              d = parseFloat(s.paddingBottom);
            const extra = e.matches(".schedule.excerpt + .tips")
              ? parseFloat(getComputedStyle(e.firstElementChild).paddingTop)
              : 0;
            let gap = Math.round(r.top + t + extra - last);
            last = r.bottom - d;
            return (e.classList[0] || e.tagName) + ":" + gap;
          })
          .join(" ");
      }),
    );
  }
  await p.close();
}
await b.close();
