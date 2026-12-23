import { readFileSync } from "node:fs";
export function articleLinks(slug: string, language: string) {
  const html = readFileSync(
    "src/editorial/" + language + "/" + slug.split("/")[1] + ".html",
    "utf8",
  );
  return [
    ...new Set(
      Array.from(html.matchAll(/href="(https:\/\/[^"]+)"/g), (m) => m[1]),
    ),
  ];
}
