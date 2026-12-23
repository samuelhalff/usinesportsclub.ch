import { chromium } from "playwright";
const b = await chromium.launch();
for (const width of [1280, 390]) {
  const p = await b.newPage({
    viewport: { width, height: width === 390 ? 844 : 900 },
  });
  for (const id of ["", "cours", "bien-etre", "planning", "cours/reformer"]) {
    await p.goto("http://localhost:4781/fr/" + (id ? id + "/" : ""));
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: "docs/revue/" + (id || "home").replace("/", "-") + width + ".jpg",
      quality: 86,
    });
  }
}
await b.close();
