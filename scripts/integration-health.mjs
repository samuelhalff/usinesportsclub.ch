// Read-only production smoke test. Never sends a form, runs an edit, or logs payloads.
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";
import { validateRates } from "../infra/prices.mjs";

const site = "https://www.usinesportsclub.ch";
const app = "https://app.usinesportsclub.ch";
const versions = new Set();
async function get(base, path, status = 200) {
  const r = await fetch(base + path, { method: "GET", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(12000) });
  assert.equal(r.status, status, path + " HTTP " + r.status);
  if (base === site) {
    const release = r.headers.get("x-usine-release");
    assert(/^release-[a-f0-9]{40}-[0-9]+-[0-9]+$/.test(release || ""), path + " missing release");
    versions.add(release);
  }
  return r;
}
function clock(r) { return (Date.parse(r.headers.get("date")) || Date.now()) + 1000; }
async function planning(base, path) {
  const r = await get(base, path);
  const x = await r.json();
  const stamp = Date.parse(x.updated);
  assert(stamp <= clock(r) && clock(r) - stamp < 120000, path + " not fresh");
  assert(Array.isArray(x.sessions) && x.sessions.length <= 500, path + " invalid sessions");
  for (const s of x.sessions) {
    assert(Object.keys(s).every(k => ["name","slug","instructor","start","end"].includes(k)), path + " unexpected field");
    assert(typeof s.name === "string" && typeof s.slug === "string" && Date.parse(s.start) < Date.parse(s.end), path + " invalid session");
  }
  return x;
}
const scheduleKey = (s) => JSON.stringify([s.name, s.slug, s.instructor, new Date(s.start).toISOString(), new Date(s.end).toISOString()]);
const scheduleKeys = (x, after) => x.sessions.filter(s => Date.parse(s.start) > after).map(scheduleKey).sort();
const priceKeys = (x) => x.offers.map(o => [o.family, o.unit, o.duration, o.cents].join("/")).sort();
async function prices(base, path) {
  const r = await get(base, path);
  return validateRates(await r.json(), clock(r));
}
async function pages(feed, rates) {
  const paths = ["/fr/", "/en/", "/fr/planning/", "/en/timetable/", "/fr/agenda/", "/en/events/", "/fr/abonnements/", "/en/memberships/", "/fr/contact/", "/en/contact/"];
  const results = await Promise.all(paths.map(async path => [path, await (await get(site, path)).text()]));
  for (const [path, html] of results) {
    assert(html.includes('lang="' + (path.startsWith("/fr/") ? "fr-CH" : "en-CH") + '"'), path + " wrong language");
    if (path.includes("contact/")) assert(html.includes('action="/api/contact"'), path + " missing form");
    else if (/abonnements|memberships/.test(path)) {
      const match = html.match(/<script type="application\/ld\+json" id="rate-data">([^<]+)<\/script>/);
      assert(match, path + " no server-rendered prices");
      const offers = JSON.parse(match[1]).offers;
      assert(Array.isArray(offers) && offers.length === 9, path + " missing offers");
      // Compare all rendered amounts (including duplicates) to the live app.
      assert(offers.map(o => Math.round(Number(o.price) * 100)).sort((a,b) => a-b).join() === rates.offers.map(o => o.cents).sort((a,b) => a-b).join(), path + " prices differ from app");
      assert(offers.every(o => o.priceCurrency === "CHF"), path + " wrong currency");
    } else {
      const match = html.match(/<script type="application\/json" id="schedule-seed">([^<]+)<\/script>/);
      if (feed.sessions.some(s => Date.parse(s.start) > Date.now() + 120000)) assert(match, path + " no initial timetable");
      if (match) {
        const seed = JSON.parse(match[1]);
        assert(Date.now() - Date.parse(seed.updated) < 120000, path + " stale initial timetable");
        assert(Array.isArray(seed.sessions), path + " invalid initial timetable");
      }
    }
  }
  await Promise.all([
    get(site, "/api/contact", 405),
    get(site, "/api/site-editor", 405),
  ]);
}
async function check() {
  versions.clear();
  const [up, relay, sourceRates, relayRates] = await Promise.all([
    planning(app, "/api/public/planning"), planning(site, "/planning.json"),
    prices(app, "/api/public/tarifs"), prices(site, "/tarifs.json"),
  ]);
  const after = Date.now() + 120000; // ignore sessions just about to start, while snapshots move
  assert(scheduleKeys(up, after).join("\n") === scheduleKeys(relay, after).join("\n"), "planning differs from app");
  assert(priceKeys(sourceRates).join("\n") === priceKeys(relayRates).join("\n"), "prices differ from app");
  await pages(relay, relayRates);
  assert.equal(versions.size, 1, "production changed during check");
  console.log("Release:", [...versions][0]);
  console.log("Planning: live source and relay agree; " + scheduleKeys(relay, after).length + " upcoming sessions; fresh snapshots.");
  console.log("Prices: 9 live offers match source, relay and FR/EN HTML.");
  console.log("FR/EN: home, timetable, agenda, memberships, contact all return 200. CRM and editor routes configured (GET 405). No writes; authenticated round trip not tested.");
}
// A concurrent schedule or price update can be legitimately in the short relay cache.
// Retry after the 15-second planning and 120-second price caches can both converge.
for (const delay of [0, 20000, 125000]) {
  if (delay) await sleep(delay);
  try { await check(); break; }
  catch(e) {
    console.error("Production check:", e instanceof assert.AssertionError ? e.message : e.name);
    if (delay === 125000) process.exitCode = 1;
  }
}
