import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:4781";
// Zones en proportion du fichier source, vérifiées sur les photographies du club.
const zones = {
  equipe: [0.27, 0.28, 0.77, 0.44],
  cours: [0.43, 0.26, 0.68, 0.58],
  cycling: [0.445, 0.06, 0.5, 0.165],
  groupe: [0.22, 0.105, 0.76, 0.244],
  cupping: [0.1, 0.065, 0.91, 0.97],
  "boxe-studio": [0.21, 0.23, 0.3, 0.34],
  danse: [0.32, 0.57, 0.378, 0.657],
  yoga: [0.61, 0.78, 0.695, 0.83],
  boxe: [0.53, 0.105, 0.71, 0.35],
};
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage();
    for (const width of [320, 390, 768, 1024, 1280, 1440, 1920]) {
      let n = 0;
      await p.setViewportSize({ width, height: 850 });
      for (const slug of [
        "cours",
        "cours/cycling",
        "coaching",
        "coaching/petit-groupe",
        "bien-etre",
        "bien-etre/cupping",
        "cours/yoga",
        "cours/danse",
        "cours/boxe",
        "application",
      ]) {
        await p.goto(base + "/fr/" + slug + "/");
        const results = await p.evaluate(async (zones) => {
          await document.fonts.ready;
          const entries = [];
          for (const img of document.querySelectorAll("img.photo")) {
            const key = img.src.split("/").pop().replace("-1280.webp", "");
            if (!zones[key] || !img.clientWidth) continue;
            img.loading = "eager";
            await img.decode();
            const { width: w, height: h } = img.getBoundingClientRect();
            const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
            const [x, y] = getComputedStyle(img)
              .objectPosition.split(" ")
              .map((s) => parseFloat(s) / 100);
            const W = img.naturalWidth * scale,
              H = img.naturalHeight * scale;
            const [a, b, c, d] =
              key === "cupping" && img.closest(".cards")
                ? [0.44, 0.81, 0.91, 0.97]
                : zones[key];
            const bounds = [
              (w - W) * x + a * W,
              (h - H) * y + b * H,
              w - ((w - W) * x + c * W),
              h - ((h - H) * y + d * H),
            ];
            entries.push({ key, bounds: bounds.map(Math.round) });
          }
          return entries;
        }, zones);
        for (const r of results) {
          n++;
          assert(
            r.bounds.every((d) => d >= 0),
            JSON.stringify({ width, slug, ...r }),
          );
        }
      }
      console.log(
        engine.name(),
        width,
        n,
        "zones photographiques dans les limites du recadrage rectangulaire",
      );
    }
  } finally {
    await b.close();
  }
}
