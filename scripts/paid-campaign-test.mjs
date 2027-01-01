import assert from "node:assert/strict";
import { parsePilot, pilotLabel, restorePilot, labelledSummary, withoutAdIds } from "../src/lib/paid-campaign.ts";
import { continueSession, uuidv7 } from "../src/lib/anonymous-session.ts";
import { failureReason, leadType, nextAttempt, statusReason } from "../src/lib/enquiry-event.ts";
const google = "utm_source=google&utm_medium=cpc&utm_campaign=usine_search_jan2027";
const meta = "utm_source=instagram&utm_medium=cpc&utm_campaign=usine_meta_jan2027";
assert.deepEqual(parsePilot(google + "&utm_content=club"), { name: "usine_search_jan2027", source: "google", content: "club" });
assert.deepEqual(parsePilot(meta + "&utm_content=architecture"), { name: "usine_meta_jan2027", source: "instagram", content: "architecture" });
assert.equal(parsePilot(google + "&utm_content=foo@example.org&gclid=individual").content, "");
for (const bad of ["", "utm_campaign=usine_search_jan2027", google.replace("google","instagram"), google + "&utm_source=google", google.replace("cpc","organic"), google.replace("2027","2026"), "utm_campaign=constructor&utm_source=google&utm_medium=cpc"]) assert.equal(parsePilot(bad), null, bad);
const arrived = Date.parse("2027-01-10T10:00:00Z"), day = 86400000;
const dated = { ...parsePilot(google), at: arrived }, grant = arrived + 180 * day;
const stored = { ...dated, grant };
assert.deepEqual(restorePilot(JSON.stringify(stored), arrived, grant), dated);
assert.deepEqual(restorePilot(JSON.stringify(stored), arrived + day - 1, grant), dated);
assert.equal(restorePilot(JSON.stringify(stored), arrived + day, grant), null);
assert.equal(restorePilot(JSON.stringify(stored), arrived - 1, grant), null);
assert.equal(restorePilot(JSON.stringify({ ...parsePilot(google), grant }), arrived, grant), null);
assert.equal(restorePilot(JSON.stringify({ ...stored, source: "bad" }), arrived, grant), null);
assert.equal(restorePilot("not json", arrived, grant), null);
// Stored under another acceptance, or before acceptances were identified.
assert.equal(restorePilot(JSON.stringify(stored), arrived, grant + 1), null);
assert.equal(restorePilot(JSON.stringify(dated), arrived, grant), null);

const site = "https://www.usinesportsclub.ch/fr/";
for (const [from, to] of [
  ["", ""],
  ["?seance=12#essai", "?seance=12#essai"],
  ["#tarif-3-mensuel", "#tarif-3-mensuel"],
  ["#", "#"],
  ["?seance=12&gclid=X&UTM_Source=x&_gl=1*a", "?seance=12"],
  ["#gclid=X", ""],
  ["#essai&gclid=X", "#essai"],
  ["#essai?fbclid=X", "#essai"],
  ["#GCLID=X&essai", ""],
  ["#%67clid%3DX", ""],
  ["#essai%26gclid%3DX", "#essai"],
  ["#unknown_click_id=X", ""],
  ["#gclid=%E0%A4%A", ""],
]) {
  assert.equal(withoutAdIds(site + from), site + to, from);
  assert.equal(withoutAdIds(site + to), site + to, "Cleaning must be stable: " + from);
}

// Retry contract: same identifier, never a new campaign, never a late measurement.
const ids = ["first", "second", "third"], newId = () => ids.shift();
const none = { campaign: "", measured: false }, both = { campaign: "A", measured: true };
const consented = nextAttempt(undefined, both, newId);
assert.deepEqual(consented, { id: "first", ...both });
assert.deepEqual(nextAttempt(consented, both, newId), consented);
assert.deepEqual(nextAttempt(consented, none, newId), { id: "first", ...none });
assert.deepEqual(nextAttempt(consented, { campaign: "", measured: true }, newId), { id: "first", campaign: "", measured: true });
assert.deepEqual(nextAttempt(consented, { campaign: "B", measured: true }, newId), { id: "first", ...none });
assert.deepEqual(nextAttempt(consented, { campaign: "A", measured: false }, newId), { id: "first", ...none });
const refused = nextAttempt(undefined, none, newId);
assert.deepEqual(nextAttempt(refused, both, newId), { id: "second", ...none }, "Accepted after the first attempt");
assert.deepEqual(nextAttempt(undefined, { campaign: "A", measured: false }, newId), { id: "third", ...none });
assert.equal(labelledSummary("Visite", "Origine"), "Visite\n\nOrigine");
assert.equal(labelledSummary("x".repeat(1500), "Origine").length, 1500);
assert.equal(pilotLabel(parsePilot(google + "&utm_content=club")), "Origine déclarée par le lien publicitaire : usine_search_jan2027 / google / club");
assert.equal(pilotLabel(parsePilot(google + "&utm_content=foo@example.org")), "Origine déclarée par le lien publicitaire : usine_search_jan2027 / google");

const now = Date.parse("2027-01-10T10:00:00Z"), minute = 60000;
const id = uuidv7(now);
assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
assert.equal(parseInt(id.replaceAll("-", "").slice(0, 12), 16), now);
assert.notEqual(uuidv7(now), id);
const first = continueSession(null, now);
const next = continueSession(JSON.stringify(first), now + 29 * minute);
assert.deepEqual(next, { id: first.id, start: now, last: now + 29 * minute });
assert.equal(continueSession(JSON.stringify(next), now + 58 * minute).id, first.id);
assert.notEqual(continueSession(JSON.stringify(first), now + 30 * minute).id, first.id);
assert.notEqual(continueSession(JSON.stringify({ ...first, last: now + 1439 * minute }), now + 1440 * minute).id, first.id);
// Values from the previous version, damaged values and future clocks start afresh.
for (const bad of ["", "not json", "null", crypto.randomUUID(), JSON.stringify({ ...first, id: "foo@example.org" }), JSON.stringify({ ...first, last: now + minute })])
  assert.notEqual(continueSession(bad, now).id, first.id, bad);

assert.equal(leadType("visite"), "visit");
assert.equal(leadType("contact"), "general");
assert.equal(leadType("coaching/individuel"), "coaching");
assert.equal(leadType("cours/cycling"), "class");
for (const unknown of ["", "foo@example.org", "constructor", "coaching-prive"]) assert.equal(leadType(unknown), "other", unknown);
assert.deepEqual([409, 422, 429, 503, 403].map(statusReason), ["conflict", "invalid", "rate_limited", "unavailable", "rejected"]);
assert.equal(failureReason(new DOMException("", "TimeoutError")), "timeout");
assert.equal(failureReason(new TypeError("Failed to fetch")), "network");
console.log("Paid campaign, anonymous session, closed vocabularies and CRM summary contract OK");
