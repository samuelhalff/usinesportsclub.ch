import { readFileSync } from "node:fs";
export function articleLinks(slug: string, language: string) {
  const html = readFileSync(
    "src/editorial/" + language + "/" + slug.split("/")[1] + ".html",
    "utf8",
  );
  // Research articles and institutional guidance. Event and directory links are navigation.
  const publishers = new Set([
    "journals.plos.org",
    "pubmed.ncbi.nlm.nih.gov",
    "pmc.ncbi.nlm.nih.gov",
    "www.hepa.admin.ch",
    "www.swissolympic.ch",
  ]);
  return [
    ...new Set(
      Array.from(html.matchAll(/href="(https:\/\/[^"]+)"/g), (m) => m[1]),
    ),
  ].filter((href) => publishers.has(new URL(href).hostname));
}
