import assert from "node:assert/strict";
import {
  terms,
  priceReader,
  validateRates,
  maxAgeMs,
} from "../infra/prices.mjs";

let now = Date.parse("2026-12-23T10:00:00Z");
const grid = () => ({
  updated: new Date(now).toISOString(),
  currency: "CHF",
  version: 1,
  offers: Object.entries(terms).flatMap(([family, keys]) =>
    keys.map((key) => ({
      family,
      unit: key.startsWith("m") ? "month" : "week",
      duration: Number(key.slice(1)),
      cents: 12345,
      private: "never forwarded",
    })),
  ),
});
const valid = grid();
assert(!JSON.stringify(validateRates(valid, now)).includes("private"));
for (const override of [
  { version: 2 },
  { updated: "" },
  { currency: "EUR" },
  { offers: valid.offers.slice(1) },
  { offers: [valid.offers[1], ...valid.offers.slice(1)] },
])
  assert.throws(() => validateRates({ ...valid, ...override }, now));
for (const override of [
  { cents: -1 },
  { cents: 1.2 },
  { family: "CE" },
  { duration: "12" },
  { unit: "year" },
]) {
  const next = grid();
  Object.assign(next.offers[0], override);
  assert.throws(() => validateRates(next, now));
}
assert.throws(() => validateRates(valid, now + maxAgeMs));
assert.throws(() => validateRates(valid, now - 1));
let calls = 0,
  fail = false;
const read = priceReader(
  async (url, opts) => {
    calls++;
    assert.equal(url, "https://app.usinesportsclub.ch/api/public/tarifs");
    assert.equal(opts.credentials, "omit");
    assert.equal(opts.redirect, "error");
    return fail ? new Response(null, { status: 503 }) : Response.json(grid());
  },
  () => now,
);
const burst = () => Array.from({ length: 1000 }, () => read());
await Promise.all(burst());
assert.equal(calls, 1);
now += 119999;
await read();
assert.equal(calls, 1);
now++;
fail = true;
assert(
  (await Promise.allSettled(burst())).every((x) => x.status === "rejected"),
);
assert.equal(calls, 2);
now += 59999;
await assert.rejects(read);
assert.equal(calls, 2);
now++;
fail = false;
await Promise.all(burst());
assert.equal(calls, 3);
console.log(
  "1 000 demandes simultanées, une seule lecture. Cache 120 s, pause 60 s après 503, reprise et expiration confirmées.",
);

import { renderRates } from "../infra/price-sheet.mjs";
import { readFileSync } from "node:fs";
for (const url of ["fr/abonnements", "en/memberships"]) {
  const html = readFileSync("out/" + url + "/index.html", "utf8");
  const data = grid();
  const result = renderRates(html, data, now);
  assert(result.includes('data-ttl="' + maxAgeMs + '"'));
  assert(renderRates(html, data, now + maxAgeMs - 1).includes('data-ttl="1"'));
  assert.equal(result.match(/<td>123[.,]45 CHF<\/td>/g)?.length, 9);
  assert.equal(result.match(/data-plan="(?:FP|OP)">123[.,]45 CHF/g)?.length, 2);
  assert.equal(result.match(/222[.,]45 CHF<\/span>/g)?.length, 2);
  const sample = grid();
  sample.offers.reverse();
  for (const row of sample.offers) {
    if (row.duration === 12) row.cents = row.family === "FP" ? 73100 : 51800;
  }
  const comparison = renderRates(html, sample, now);
  assert.match(comparison, /Full Peak<strong>731 CHF<\/strong>/);
  assert.match(comparison, /Off Peak<strong>518 CHF<\/strong>/);
  const schema = JSON.parse(
    result.match(/id="rate-data">([^<]+)<\/script>/)[1],
  );
  assert.equal(schema.offers.length, 9);
  assert.deepEqual(schema.offers.map(o => Number(o.name.match(/\d+/)[0])), [12,6,3,1,1,12,6,3,1]);
  assert(schema.offers.slice(5).every(o => o.description.includes("14:00–17:30")));
  assert(
    schema.offers.every(
      (x) => x.price === "123.45" && x.priceCurrency === "CHF",
    ),
  );
  assert(!result.includes("never forwarded"));
  assert.throws(() => renderRates(html, data, now + maxAgeMs));
  assert.throws(() =>
    renderRates(html, { ...data, offers: data.offers.slice(1) }, now),
  );
}
console.log(
  "Deux langues, neuf tarifs de test identiques dans le HTML et les données structurées. Catalogue incomplet ou périmé refusé.",
);
