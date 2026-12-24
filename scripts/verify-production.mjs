import assert from "node:assert/strict";
const base = "https://www.usinesportsclub.ch";
const expected = process.argv[2];
const check = async (path, status = 200) => {
  const r = await fetch(base + path, {
    redirect: "error",
    signal: AbortSignal.timeout(9000),
  });
  assert.equal(r.status, status, path);
  if (expected) assert.equal(r.headers.get("x-usine-release"), expected, path);
  return r;
};
for (const locale of ["fr", "en"]) {
  const html = await (await check("/" + locale + "/contact/")).text();
  assert(html.includes('action="/api/contact"') && !html.includes("noindex"));
  await check(locale === "fr" ? "/fr/agenda/" : "/en/events/");
}
await check("/api/contact", 405);
await check("/api/site-editor", 405);
assert(
  (await (await check("/sitemap.xml")).text()).includes(base + "/fr/agenda/"),
);
console.log(
  "Version publique vérifiée, formulaires FR/EN, agenda et API. Aucun envoi.",
);
