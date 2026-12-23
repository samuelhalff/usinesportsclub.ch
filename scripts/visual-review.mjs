import { chromium } from "playwright";
const dir = "docs/revue/" + process.argv[2];
const base = process.env.BASE || "http://127.0.0.1:4781";
const b = await chromium.launch();
try {
  for (const width of [1440, 390]) {
    const p = await b.newPage({
      viewport: { width, height: width > 600 ? 940 : 844 },
    });
    for (const slug of [
      "cours",
      "cours/cycling",
      "coaching/petit-groupe",
      "bien-etre/cupping",
      "cours/yoga",
      "equipe",
    ]) {
      await p.goto(base + "/fr/" + slug + "/");
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images].map((i) => {
            i.loading = "eager";
            return i.decode();
          }),
        );
      });
      const selector =
        slug === "cours" ? ".cards" : slug === "equipe" ? ".staff" : ".intro";
      await p
        .locator(selector)
        .first()
        .screenshot({
          path: dir + "/" + slug.replace("/", "-") + "-photo-" + width + ".png",
        });
    }
    await p.close();
  }
} finally {
  await b.close();
}
