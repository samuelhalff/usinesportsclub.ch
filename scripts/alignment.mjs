import { link } from "./paths.mjs";
const lang = process.env.SITE_LANG === "en" ? "en" : "fr";
import { chromium } from "playwright";
import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
const dir = "docs/revue/" + (process.argv[2] || "T19") + "/alignements";
mkdirSync(dir, { recursive: true });
const paths = readdirSync("out/fr", { recursive: true })
  .filter((f) => f.endsWith("index.html"))
  .map((f) => f.slice(0, -10))
  .sort();
const b = await chromium.launch();
try {
  for (const width of [1440, 390]) {
    const p = await b.newPage({
      colorScheme: process.env.DARK ? "dark" : "light",
      viewport: { width, height: width === 390 ? 844 : 900 },
      deviceScaleFactor: width === 390 ? 0.65 : 0.45,
    });
    const sheets = [],
      report = [];
    for (const [idx, path] of paths.entries()) {
      await p.goto(
        (process.env.BASE || "http://127.0.0.1:4781") +
          link(lang, path.slice(0, -1)),
      );
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images].map((i) => {
            i.loading = "eager";
            return i.decode().catch(() =>
              i.decode().catch(() => {
                throw Error(i.currentSrc);
              }),
            );
          }),
        );
      });
      await p.waitForTimeout(65);
      const result = await p.evaluate(() => {
        const data = [];
        for (const e of document.querySelectorAll(
          "header,main,footer,.hero,.panel,.intro,.cards,.appBand,.row,.schedule,.plans,.welcome,.extra,.brand,.today,.weekView,.weekHeader,.profiles,.tips,.tour,.more,.quick,.actions,.courseLead,.clubStory,.filters",
        )) {
          const { x, y, width, height } = e.getBoundingClientRect();
          if (width && height)
            data.push([
              e.className || e.tagName,
              ...[x, y, width, height].map(Math.round),
            ]);
        }
        const overflow = [
          ...document.querySelectorAll("main *,header *,footer *"),
        ]
          .filter(
            (el) =>
              !el.closest("details:not([open]) nav") &&
              !(
                el.matches(".visuallyHidden") &&
                el.clientWidth === 1 &&
                getComputedStyle(el).overflow === "hidden"
              ) &&
              el.clientWidth > 0 &&
              el.scrollWidth > el.clientWidth + 3 &&
              !el.matches("img,.cards a,.cutPhoto,select,input,.week"),
          )
          .map((el) => [
            el.className || el.tagName,
            el.scrollWidth - el.clientWidth,
          ]);
        return { data, overflow };
      });
      report.push({ path, ...result });
      const shot = await p.screenshot({
        type: "jpeg",
        quality: 83,
        fullPage: true,
        path: dir + "/" + width + "-" + idx + ".jpg",
      });
      const w = width === 390 ? 124 : 247;
      const thumb = await sharp(shot).resize(w).png().toBuffer();
      sheets.push({ input: thumb, left: (idx % 7) * (w + 6), top: 0 });
      if (sheets.length === 7) {
        const h = Math.max(
          ...(await Promise.all(
            sheets.map(async (s) => (await sharp(s.input).metadata()).height),
          )),
        );
        await sharp({
          create: {
            width: (w + 6) * 7,
            height: h,
            channels: 3,
            background: "#aaa",
          },
        })
          .composite(sheets)
          .jpeg({ quality: 88 })
          .toFile(
            dir + "/planche" + width + "-" + Math.floor(idx / 7) + ".jpg",
          );
        sheets.length = 0;
      }
    }
    writeFileSync(dir + "/" + width + ".json", JSON.stringify(report, null, 2));
    console.log(
      width,
      report
        .filter((r) => r.overflow.length)
        .map((r) => [r.path, JSON.stringify(r.overflow).slice(0, 90)]),
    );
    await p.close();
  }
} finally {
  await b.close();
}
