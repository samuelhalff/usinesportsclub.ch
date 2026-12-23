import { mkdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
mkdirSync("public/share", { recursive: true });
for (const id of Object.keys(
  JSON.parse(readFileSync("docs/photos.json", "utf8")),
)) {
  if (!id.startsWith("coach-"))
    await sharp("public/photos/" + id + "-1280.webp")
      .resize(1200, 630, { position: "attention" })
      .jpeg({ quality: 82 })
      .toFile("public/share/" + id + ".jpg");
}
