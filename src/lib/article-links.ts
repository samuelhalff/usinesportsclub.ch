import studies from "@/editorial/studies.json";
import { readFileSync } from "node:fs";
export function articleLinks(slug: string, language: string) {
  const html = readFileSync(
    "src/editorial/" + language + "/" + slug.split("/")[1] + ".html",
    "utf8",
  );
  const urls = new Set(
    Array.from(html.matchAll(/href="(https:\/\/[^"]+)"/g), (m) => m[1]),
  );
  return [...urls].flatMap((url): Record<string, unknown>[] => {
    if (Object.hasOwn(studies, url))
      return [{ ...studies[url as keyof typeof studies], url }];
    if (
      ["www.hepa.admin.ch", "www.swissolympic.ch"].includes(
        new URL(url).hostname,
      )
    )
      return [{ "@type": "CreativeWork", url }];
    return [];
  });
}
