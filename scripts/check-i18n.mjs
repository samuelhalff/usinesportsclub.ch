import routes from "../src/i18n/routes.json" with { type: "json" };
// Gistéo (site/scripts/check-i18n.mts) checks translated keys before Next.
// Here UI pairs are typed at the call site and content is keyed by page or class.
import assert from "node:assert/strict";
import * as fr from "../src/lib/guide.ts";
import * as en from "../src/i18n/guide.en.ts";
import { pages } from "../src/lib/pages.ts";
import { pages as translated } from "../src/i18n/pages.en.ts";
import { english } from "../src/i18n/seo.en.ts";
assert.equal(new Set(Object.values(routes)).size, pages.length + 1);
assert.deepEqual(
  Object.keys(routes).sort(),
  ["", ...pages.map((p) => p.slug)].sort(),
);
const slugs = pages.map((p) => p.slug);
assert.deepEqual(Object.keys(english).sort(), ["", ...slugs].sort());
assert.deepEqual(
  translated.map((p) => p.slug),
  slugs,
);
for (const [i, page] of translated.entries()) {
  assert(page.name.trim() && page.intro.trim(), page.slug);
  assert.equal(!!page.detail, !!pages[i].detail, page.slug);
}
for (const key of ["tips", "formats", "qualifications"])
  assert.deepEqual(
    Object.keys(fr[key]).sort(),
    Object.keys(en[key]).sort(),
    key,
  );
assert.deepEqual(
  fr.faq.map((x) => x[2]),
  en.faq.map((x) => x[2]),
);
assert.deepEqual(
  fr.coaches.map((x) => [x[0], x[1], x[4]]),
  en.coaches.map((x) => [x[0], x[1], x[4]]),
);
for (const [slug, entries] of Object.entries(fr.tips)) {
  assert.equal(entries.length, en.tips[slug].length, slug);
  for (const [i, [name]] of entries.entries()) {
    assert.equal(fr.tipId(name), en.tipId(en.tips[slug][i][0]), slug);
    if (fr.formats[name]) assert.equal(name, en.tips[slug][i][0], slug);
  }
}
console.log(
  "FR/EN",
  slugs.length + 1,
  "pages et métadonnées,",
  fr.faq.length,
  "FAQ,",
  fr.coaches.length,
  "profils,",
  Object.values(fr.tips).flat().length,
  "notes de cours.",
);

// The editorial archive is rendered as static HTML. Accept only the markup
// used by the reviewed files, and compare link targets across languages.
import { readFileSync } from "node:fs";
import catalog from "../src/editorial/catalog.json" with { type: "json" };
import legacy from "../src/editorial/legacy.json" with { type: "json" };
function archive(lang) {
  const read = (file) =>
    readFileSync("src/editorial/" + lang + "/" + file, "utf8");
  const partners = JSON.parse(read("partners.json"));
  const docs = Object.fromEntries(
    catalog
      .filter((s) => s.slug.startsWith("journal/") || s.slug === "conditions-generales")
      .map(({ slug }) => [slug, read(slug.split("/").at(-1) + ".html")]),
  );
  for (const partner of partners) {
    assert(/^[a-z0-9-]+$/.test(partner.id) && partner.name);
    const id = "partenaires#" + partner.id;
    assert(!Object.hasOwn(docs, id) && Object.values(legacy).includes(id), id);
    docs[id] = partner.html;
  }
  const signatures = {};
  for (const [id, html] of Object.entries(docs)) {
    if (id.startsWith("journal/"))
      assert.doesNotMatch(html.trim(), /<\/h2>\s*(?:<h2>|$)/, lang + " " + id);
    for (const [, row] of html.matchAll(/<table>.*?<tr>(.*?)<\/tr>/gs))
      assert(row.includes("<th>"), id);
    const safe = html.replace(
      /<\/?(?:p|h[234]|strong|em|i|b|sup|ol|ul|li|table|thead|tbody|tr|th|td|summary|details)>|<(?:hr|br)\s*\/?>|<div class="tableScroll">|<\/div>|<\/a>|<a href="(?:@[a-z0-9\/-]*|(?:https?:\/\/|mailto:|tel:)[^"<>\s]+)">/g,
      "",
    );
    assert(
      !safe.includes("<"),
      "Unsupported archive markup " + lang + " " + id,
    );
    signatures[id] = [
      Array.from(html.matchAll(/href="([^"]+)"/g), (m) => m[1]).sort(),
      (html.match(/<table>/g) || []).length,
      (html.match(/<details>/g) || []).length,
    ];
  }
  for (const id of Object.values(legacy))
    assert(docs[id] || Object.hasOwn(routes, id.split("#")[0]), id);
  return signatures;
}
assert.deepEqual(archive("fr"), archive("en"));
