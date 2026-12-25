import assert from "node:assert/strict";
import { bookingSelection } from "../infra/events.mjs";

// The app uses Geneva wall time, even if the visitor is elsewhere.
for (const [utc, expected] of [
  ["2026-12-23T23:30", "matin"],
  ["2026-12-24T10:59", "matin"],
  ["2026-12-24T11:00", "midi"],
  ["2026-12-24T13:00", null],
  ["2026-12-24T15:59", null],
  ["2026-12-24T16:00", "soir"],
  ["2026-06-24T10:00", "midi"],
  ["2026-06-24T15:00", "soir"],
]) {
  const start = utc + ":00Z";
  const end = new Date(Date.parse(start) + 45 * 60000).toISOString();
  const url = new URL(bookingSelection({ start, end }));
  assert.equal(
    url.origin + url.pathname,
    "https://app.usinesportsclub.ch/compte/reserver",
  );
  assert.equal(url.searchParams.get("jour"), utc.slice(0, 8) + "24");
  assert.equal(url.searchParams.get("moment"), expected);
  assert.equal(url.searchParams.get("duree"), "45");
  assert.equal(url.searchParams.size, expected ? 3 : 2);
}
console.log(
  "8 cas de réservation validés, changement de jour, hiver, été et limites des filtres de l’app.",
);

// Different sessions must survive the journey to the member login.
const links = [8, 9].map(h => {
  const start = new Date(Date.UTC(2026, 11, 26, h, 15));
  return new URL(bookingSelection({ name: "U Rox & Run", start: start.toISOString(), end: new Date(+start + 3600000).toISOString() }));
});
assert.notEqual(links[0].href, links[1].href);
assert.equal(links[0].searchParams.get("activite"), "U Rox & Run");
assert.equal(links[0].searchParams.get("debut"), String(Date.UTC(2026, 11, 26, 8, 15)));
assert.equal(links[0].searchParams.get("moment"), links[1].searchParams.get("moment"));

// Each class occurrence has its own public day and fragment, even if the app
// only offers the same booking filters for two sessions.
const { classEvent, sessionAnchor } = await import("../infra/events.mjs");
const occurrences = ["2026-12-23T23:30:00Z", "2026-12-24T10:00:00Z"].map(start => {
  const session = { start, slug: "cycling", name: "Bike" };
  const event = classEvent(session, "https://example.org", { planning: "/fr/planning/" }, {});
  const url = new URL(event.url);
  assert.equal(url.searchParams.get("day"), "2026-12-24");
  assert.equal(url.hash, "#" + sessionAnchor(session));
  return url.href;
});
assert.notEqual(...occurrences);
