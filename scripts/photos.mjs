import sharp from "sharp";
import { readFileSync } from "node:fs";
for (const [name, url] of Object.entries(
  JSON.parse(readFileSync("docs/photos.json", "utf8")),
)) {
  const res = await fetch(url);
  if (!res.ok) throw Error(url);
  const image = sharp(await res.arrayBuffer()).rotate();
  for (const width of [480, 1280])
    await image
      .clone()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile("public/photos/" + name + "-" + width + ".webp");
}
