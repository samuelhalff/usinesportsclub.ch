// Derive descriptors from real widths. Some originals are narrower than
// the historical "-1280" filename. Never upscale a small original.
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const dir = "public/photos";
const sets = {};
for (const name of readdirSync(dir).filter((s) => s.endsWith("-1280.webp"))) {
  const id = name.slice(0, -"-1280.webp".length);
  const full = sharp(dir + "/" + name);
  const { width } = await full.metadata();
  const sources = [];
  if (width > 480) sources.push([480, 480]);
  if (width > 1000) {
    await full.resize({ width: 840 }).webp({ quality: 82 }).toFile(dir + "/" + id + "-840.webp");
    sources.push([840, 840]);
  }
  sources.push([1280, width]);
  sets[id] = sources.map(([suffix, pixels]) => `/photos/${id}-${suffix}.webp ${pixels}w`).join(", ");
}
mkdirSync("src/generated", { recursive: true });
writeFileSync("src/generated/photos.json", JSON.stringify(sets));
