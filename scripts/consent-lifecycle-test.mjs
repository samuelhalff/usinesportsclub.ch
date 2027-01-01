// Runs the real src/lib/measurement.ts in simulated pages. No browser, no network.
// Covers what a browser cannot replay quickly: consent expiry, sleeping tabs,
// the back/forward cache and a withdrawal followed by a new acceptance.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { mock } from "node:test";
import { fileURLToPath } from "node:url";

const src = new URL("../src/", import.meta.url);
registerHooks({
  resolve(specifier, context, next) {
    if (!specifier.startsWith("@/")) return next(specifier, context);
    const url = new URL(specifier.slice(2), src);
    if (!existsSync(url)) url.pathname += ".ts";
    return { url: url.href, shortCircuit: true };
  },
  load(url, context, next) {
    const { pathname } = new URL(url);
    if (!url.startsWith(src.href) || !/\.(ts|json)$/.test(pathname)) return next(url, context);
    const text = readFileSync(fileURLToPath(url), "utf8");
    return {
      format: "module",
      shortCircuit: true,
      source: pathname.endsWith(".ts") ? stripTypeScriptTypes(text) : "export default " + text,
    };
  },
});
process.env.NEXT_PUBLIC_SITE_MODE = "official";
process.env.NEXT_PUBLIC_USINE_POSTHOG_KEY = "phc_testonlytestonlytestonly";

const origin = "https://www.usinesportsclub.ch", day = 86400000, consent = 180 * day;
const killSwitch = "ga-disable-G-GNP2DRDTMS";
const keys = ["usine-measure-v1", "usine-measure-v2", "usine-measure-v3"];
const pilotKey = "usine-paid-campaign-v1", sessionKey = "usine-session";
const paid = "?utm_source=google&utm_medium=cpc&utm_campaign=usine_search_jan2027&utm_content=club&gclid=CLICKTEST";
const label = "Origine déclarée par le lien publicitaire : usine_search_jan2027 / google / club";
mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.parse("2027-01-10T10:00:00Z") });

const storage = () => {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, String(value)),
    removeItem: (key) => void data.delete(key),
  };
};
const set = (name, value) => Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
let count = 0;
// A browser shares localStorage and cookies. Each tab has its own sessionStorage.
function browser() {
  const local = storage(), captures = [], cleared = [];
  let front;
  const tab = () => {
    const session = storage();
    const open = async (path, { type = "navigate", referrer = "", gpc = false, lockedUrl = false } = {}) => {
      const page = {
        reloads: 0, scripts: 0, session,
        window: new EventTarget(),
        document: Object.assign(new EventTarget(), {
          referrer, readyState: "complete", visibilityState: "visible",
          createElement: () => ({}),
          head: { append: () => page.scripts++ },
        }),
        location: new URL(origin + path),
      };
      Object.defineProperty(page.document, "cookie", { set: (value) => cleared.push(value) });
      page.location.reload = () => page.reloads++;
      const timeOrigin = Date.now();
      page.show = () => {
        front = page;
        set("window", page.window);
        set("document", page.document);
        set("location", page.location);
        set("localStorage", local);
        set("sessionStorage", session);
        set("navigator", { globalPrivacyControl: gpc });
        set("performance", { timeOrigin, getEntriesByType: () => [{ type }] });
        set("history", {
          state: null,
          replaceState: (_state, _title, url) => {
            if (lockedUrl) throw new Error("locked");
            page.location.href = String(url);
          },
        });
        set("fetch", async (url, options) => void captures.push([url, JSON.parse(options.body)]));
      };
      page.show();
      page.m = await import(new URL("lib/measurement.ts", src).href + "?page=" + ++count);
      page.changes = 0;
      page.m.watchConsent(() => page.changes++);
      page.m.syncChoice();
      page.layer = () => (page.window.dataLayer ?? []).map((x) => Array.from(x));
      page.events = (name) => page.layer().filter((x) => x[0] === "event" && x[1] === name).map((x) => x[2]);
      page.off = () => page.window[killSwitch] === true;
      page.visible = () => page.document.dispatchEvent(new Event("visibilitychange"));
      page.restored = () => {
        page.show();
        page.window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
      };
      page.told = () => page.window.dispatchEvent(Object.assign(new Event("storage"), { key: keys[2] }));
      return page;
    };
    return { open, session };
  };
  return { tab, local, captures, cleared, front: () => front };
}
function silenced(page, text) {
  const before = page.layer().length;
  assert(page.off(), text + ": Google still enabled");
  page.m.record("contact_email");
  assert.equal(page.m.campaignLabel(), "", text + ": campaign kept");
  assert.equal(page.m.measuring(), false, text);
  assert.equal(page.layer().length, before, text + ": event after the end");
  assert.equal(page.session.getItem(pilotKey), null, text + ": stored campaign");
  assert.equal(page.session.getItem(sessionKey), null, text + ": stored session");
}

// Nothing before the choice. Then one landing, a clean address and a live tag.
{
  const b = browser(), page = await b.tab().open("/fr/contact/" + paid);
  assert.deepEqual([page.layer(), b.captures, page.scripts], [[], [], 0]);
  page.m.choose(true);
  assert.equal(page.scripts, 1);
  assert.deepEqual(page.layer()[0], ["consent", "default", {
    ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied",
  }]);
  assert.equal(page.off(), false);
  assert.equal(page.events("campaign_landing").length, 1);
  assert.equal(page.events("page_view")[0].campaign_name, "usine_search_jan2027");
  assert.equal(page.m.campaignLabel(), label);
  assert.equal(page.location.href, origin + "/fr/contact/");
  assert.doesNotMatch(JSON.stringify([page.layer(), b.captures]), /CLICKTEST|gclid/);
  // Accepting again neither extends the choice nor interrupts the measurement.
  const saved = b.local.getItem(keys[2]);
  assert(!JSON.stringify([page.layer(), b.captures]).includes(JSON.parse(saved).grant));
  mock.timers.tick(1000);
  page.m.choose(true);
  assert.equal(b.local.getItem(keys[2]), saved);
  assert.equal(page.off(), false);
}

// Change the choice after the first valid read. Even another acceptance cannot
// authorise initialisation for the grant we just read.
for (const change of ["removed", "refused", "replaced"]) {
  const b = browser(), page = await b.tab().open("/fr/" + paid);
  const saved = { yes: true, until: Date.now() + consent, grant: crypto.randomUUID() };
  b.local.setItem(keys[2], JSON.stringify(saved));
  const read = b.local.getItem;
  b.local.getItem = (key) => {
    const value = read(key);
    if (key === keys[2]) {
      b.local.getItem = read;
      if (change === "removed") b.local.removeItem(key);
      else b.local.setItem(key, JSON.stringify({ ...saved, yes: change !== "refused", grant: crypto.randomUUID() }));
    }
    return value;
  };
  page.m.enable();
  assert.deepEqual([page.layer(), b.captures, page.scripts, page.m.measuring()], [[], [], 0, false], change);
  assert.equal(page.session.getItem(pilotKey), null, change);
}

// Consent can also end during URL cleanup, event recording or script creation.
for (const point of ["cleanup", "record", "script"]) {
  const b = browser(), page = await b.tab().open("/fr/" + paid);
  const revoke = () => b.local.removeItem(keys[2]);
  if (point === "cleanup") {
    const replace = history.replaceState;
    history.replaceState = (...args) => { replace(...args); revoke(); };
  } else if (point === "record") {
    const capture = globalThis.fetch;
    set("fetch", (...args) => { revoke(); return capture(...args); });
  } else page.document.createElement = () => { revoke(); return {}; };
  page.m.choose(true);
  if (point === "cleanup") assert.deepEqual([page.layer(), b.captures], [[], []]);
  assert.equal(page.scripts, 0, point);
  assert.equal(page.m.measuring(), false, point);
  assert.equal(page.session.getItem(pilotKey), null, point);
  assert.equal(page.session.getItem(sessionKey), null, point);
}

// Immediate refusal.
{
  const b = browser(), page = await b.tab().open("/fr/contact/" + paid);
  page.m.choose(false);
  assert.deepEqual([page.layer(), b.captures, page.scripts, page.reloads], [[], [], 0, 0]);
  assert.equal(page.m.campaignLabel(), "");
  assert(keys.every((key) => JSON.parse(b.local.getItem(key)).yes === false));
  // Changing one's mind allows measurement, not the campaign that was refused.
  mock.timers.tick(1000);
  page.m.choose(true);
  assert.equal(page.events("page_view")[0].campaign_name, undefined);
  assert.equal(page.events("campaign_landing").length, 0);
  assert.equal(page.m.campaignLabel(), "");
}

// Consent ends in an open page. The switch closes first, without any timer or event.
for (const wake of ["timer", "visible", "restored", "record"]) {
  const b = browser(), page = await b.tab().open("/fr/contact/");
  page.m.choose(true);
  // Land again on a paid link a few hours before the consent ends.
  mock.timers.tick(consent - 3600000);
  const late = await b.tab().open("/fr/contact/" + paid);
  assert.equal(late.m.campaignLabel(), label);
  const before = late.changes;
  b.cleared.length = 0;
  if (wake === "timer") mock.timers.tick(3600000);
  else {
    // Move the clock without running timers: the device was asleep.
    const now = Date.now();
    const real = Date.now;
    Date.now = () => now + 3600000;
    assert(late.off(), "Google enabled after expiry, before any wake-up event");
    if (wake === "record") late.m.record("contact_email");
    else late[wake]();
    silenced(late, wake);
    Date.now = real;
    mock.timers.tick(3600000);
  }
  silenced(late, wake);
  assert(late.changes > before, wake + ": the banner was not told");
  assert(b.cleared.some((value) => value.startsWith("_ga=;")), wake + ": cookies kept");
  assert.equal(late.reloads, 0, wake + ": a half-written enquiry would be lost");
  // Accepting again here starts on the next page, without the old campaign.
  late.m.choose(true);
  silenced(late, wake + ", accepted again");
  const next = await b.tab().open("/fr/");
  assert.equal(next.off(), false);
  assert.equal(next.m.campaignLabel(), "");
}

// Withdrawn then accepted again while this page was in the back/forward cache,
// asleep, or busy enough to receive both storage events after the second choice.
for (const wake of ["restored", "visible", "told"]) {
  const b = browser(), tab = b.tab();
  const old = await tab.open("/fr/contact/" + paid);
  old.m.choose(true);
  const session = old.session.getItem(sessionKey);
  const campaign = old.session.getItem(pilotKey);
  mock.timers.tick(1000);
  const other = await b.tab().open("/fr/");
  other.m.choose(false);
  assert.equal(other.reloads, 1);
  mock.timers.tick(1000);
  const again = await b.tab().open("/fr/");
  again.m.choose(true);
  b.cleared.length = 0;
  old.show();
  assert(old.off(), wake + ": the old page reuses the new acceptance");
  old[wake]();
  silenced(old, wake);
  assert.deepEqual(b.cleared, [], wake + ": cookies of the new acceptance removed");
  again.show();
  assert.equal(again.off(), false);
  // The tab itself was elsewhere: its stored campaign and session must not return.
  tab.session.setItem(pilotKey, campaign);
  tab.session.setItem(sessionKey, session);
  const back = await tab.open("/fr/", { type: "back_forward" });
  assert.equal(back.m.campaignLabel(), "", wake);
  assert.notEqual(JSON.parse(tab.session.getItem(sessionKey)).id, JSON.parse(session).id);
}

// A later visit in the same tab can end or replace this page's campaign.
for (const organic of [true, false]) {
  const b = browser(), tab = b.tab(), old = await tab.open("/fr/contact/" + paid);
  old.m.choose(true);
  mock.timers.tick(1000);
  const later = await tab.open(organic ? "/fr/" : "/fr/" + paid.replace("=club", "=cours"),
    { referrer: "https://www.google.com/" });
  const expected = organic ? "" : label.replace(" / club", " / cours");
  assert.equal(later.m.campaignLabel(), expected);
  old.restored();
  assert.equal(old.m.campaignLabel(), expected);
  assert.equal(old.layer().filter(([name]) => name === "config").at(-1)[2].campaign_content, organic ? "" : "cours");
  old.m.record("contact_email");
  assert.equal(old.events("contact_email")[0].campaign_content, organic ? undefined : "cours");
  assert.equal(b.captures.at(-1)[1].properties.utm_content, organic ? undefined : "cours");
  assert.equal(old.events("campaign_landing").length, 1);
}

// Same tab, new grant. Even a clock that has not advanced cannot merge the two.
for (const elapsed of [0, 1000]) {
  const b = browser(), tab = b.tab(), old = await tab.open("/fr/" + paid);
  old.m.choose(true);
  const first = JSON.parse(tab.session.getItem(sessionKey));
  mock.timers.tick(elapsed);
  const other = await b.tab().open("/fr/");
  other.m.choose(false);
  other.m.choose(true);
  mock.timers.tick(1);
  const latest = await tab.open("/fr/" + paid, { referrer: "https://www.google.com/" });
  const session = tab.session.getItem(sessionKey), campaign = tab.session.getItem(pilotKey);
  assert.equal(latest.m.campaignLabel(), label);
  assert.notEqual(JSON.parse(session).grant, first.grant);
  assert.notEqual(JSON.parse(session).id, first.id);
  old.restored();
  assert(old.off());
  assert.equal(old.m.campaignLabel(), "");
  assert.equal(tab.session.getItem(sessionKey), session);
  assert.equal(tab.session.getItem(pilotKey), campaign);
}

// An older unanswered ad page restored in the same tab cannot displace a later visit.
for (const organic of [true, false]) {
  const b = browser(), tab = b.tab(), older = await tab.open("/fr/contact/" + paid);
  mock.timers.tick(1000);
  const later = await tab.open(organic ? "/fr/" : "/fr/" + paid.replace("=club", "=cours"),
    { referrer: "https://www.google.com/" });
  later.m.choose(true);
  const expected = organic ? "" : label.replace(" / club", " / cours");
  assert.equal(later.m.campaignLabel(), expected);
  older.restored();
  assert.equal(older.m.campaignLabel(), expected);
  assert.equal(older.events("campaign_landing").length, 0);
}

// An unanswered paid page comes back after a refusal and an acceptance made elsewhere.
{
  const b = browser(), page = await b.tab().open("/fr/contact/" + paid);
  mock.timers.tick(1000);
  const other = await b.tab().open("/fr/");
  other.m.choose(false);
  mock.timers.tick(1000);
  other.m.choose(true);
  page.restored();
  assert.equal(page.events("page_view").length, 1);
  assert.equal(page.m.campaignLabel(), "");
  // The language link carries the address to a new page: still the refused campaign.
  const english = await b.tab().open("/en/contact/" + paid, { referrer: origin + "/fr/contact/" });
  assert.equal(english.m.campaignLabel(), "");
  // A new click on the ad, after that, is a real arrival.
  const fresh = await b.tab().open("/fr/contact/" + paid, { referrer: "https://www.google.com/" });
  assert.equal(fresh.m.campaignLabel(), label);
}

// Repeated arrivals: every real click counts, a reload or the Back button never does.
{
  const b = browser(), tab = b.tab();
  const first = await tab.open("/fr/" + paid);
  first.m.choose(true);
  for (const [path, type, landings] of [
    ["/fr/", "reload", 0],
    ["/fr/contact/", "back_forward", 0],
    ["/fr/" + paid, "navigate", 1],
  ]) {
    mock.timers.tick(60000);
    const page = await tab.open(path, { type, referrer: "https://www.google.com/" });
    assert.equal(page.events("campaign_landing").length, landings, type);
    assert.equal(page.m.campaignLabel(), label, type);
  }
  assert.equal(JSON.parse(tab.session.getItem(pilotKey)).at, Date.now(), "The new arrival must be dated");
  mock.timers.tick(day);
  assert.equal(b.front().m.campaignLabel(), "", "24 hours");
  assert.equal(b.front().off(), false, "Consent outlives the campaign");
}

// Reloaded before any choice: the arrival date is lost, so the campaign is too.
for (const type of ["reload", "back_forward"]) {
  const b = browser(), page = await b.tab().open("/fr/" + paid, { type });
  page.m.choose(true);
  assert.equal(page.events("page_view")[0].campaign_source, undefined);
  assert.equal(page.events("campaign_landing").length, 0);
}

// Only an exact pilot enters the paid figures. Other known sources are unchanged.
for (const [query, source, medium] of [
  ["utm_source=google&utm_medium=cpc", undefined, undefined],
  ["utm_source=google&utm_medium=cpc&utm_campaign=usine_search_jan2028", undefined, undefined],
  ["utm_source=Google&utm_medium=CPC&utm_campaign=usine_search_jan2027", undefined, undefined],
  ["utm_source=facebook&utm_medium=paid_social&utm_campaign=usine_meta_jan2027", undefined, undefined],
  ["utm_source=newsletter&utm_medium=email", "newsletter", "email"],
  ["utm_source=chatgpt.com", "chatgpt.com", "referral"],
  ["utm_source=chatgptxcom", undefined, undefined],
]) {
  const page = await browser().tab().open("/fr/?" + query);
  page.m.choose(true);
  const [view] = page.events("page_view");
  assert.deepEqual([view.campaign_source, view.campaign_medium], [source, medium], query);
  assert.equal(page.m.campaignLabel(), "", query);
}

// Identifiers in the fragment. Anchors survive. An address that resists blocks everything.
{
  const page = await browser().tab().open("/fr/planning/" + paid + "#essai&gclid=CLICKTEST");
  page.m.choose(true);
  assert.equal(page.location.href, origin + "/fr/planning/#essai");
  const locked = await browser().tab().open("/fr/#gclid=CLICKTEST", { lockedUrl: true });
  locked.m.choose(true);
  assert.deepEqual([locked.layer(), locked.scripts, locked.m.measuring()], [[], 0, false]);
}

// Global Privacy Control wins over an acceptance and never lets the tag start.
{
  const b = browser(), first = await b.tab().open("/fr/");
  first.m.choose(true);
  const page = await b.tab().open("/fr/" + paid, { gpc: true });
  assert.deepEqual([page.layer(), page.scripts], [[], 0]);
}
// A response or retry after a newer paid arrival must not credit that arrival.
{
  const {nextAttempt} = await import("../src/lib/enquiry-event.ts");
  const b = browser(), tab = b.tab(), p = await tab.open("/fr/contact/" + paid);
  p.m.choose(true);
  const first = nextAttempt(undefined, {campaign:p.m.campaignLabel(), measured:p.m.measuring()}, () => "one");
  mock.timers.tick(1000);
  await tab.open("/fr/?utm_source=instagram&utm_medium=cpc&utm_campaign=usine_meta_jan2027&utm_content=routine");
  p.restored();
  const retry = nextAttempt(first, {campaign:p.m.campaignLabel(), measured:p.m.measuring()}, () => "two");
  assert.deepEqual(retry, {id:"one", campaign:"", measured:false});
  const captureCount = b.captures.length;
  p.m.record("generate_lead", "body", {lead_type:"visit"}, first.campaign);
  assert.equal(p.events("generate_lead").length, 0);
  assert.equal(b.captures.length, captureCount);
}
// Withdrawal while reading the campaign must not return a campaign to the CRM.
{
  const {nextAttempt} = await import("../src/lib/enquiry-event.ts");
  const b = browser(), tab = b.tab(), p = await tab.open("/fr/contact/" + paid);
  p.m.choose(true);
  const read = tab.session.getItem;
  tab.session.getItem = k => {const v = read(k); if(k === pilotKey) b.local.removeItem(keys[2]); return v;};
  const send = nextAttempt(undefined, {campaign:p.m.campaignLabel(), measured:p.m.measuring()}, () => "one");
  assert.deepEqual(send, {id:"one", campaign:"", measured:false});
}
mock.timers.reset();
console.log("Consent lifecycle OK: expiry, sleep, back/forward cache, renewed acceptance, arrivals, exact pilots, fragments, GPC (simulated pages)");
