import { readFileSync } from "node:fs";
import QRCode from "qrcode";
const source = readFileSync("src/lib/club.ts", "utf8");
const app = source.match(/app: "(https:\/\/apps.apple.com\/[^"]+)"/)[1];
await QRCode.toFile("public/app-qr.svg", app, { margin: 3 });
const android = source.match(
  /android:\s*"(https:\/\/play.google.com\/[^"]+)"/,
)[1];
await QRCode.toFile("public/android-qr.svg", android, { margin: 4 });
