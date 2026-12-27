import { visitWeeks } from "../src/lib/visit.ts";
import assert from "node:assert/strict";
import { closedDays as closed, genevaDate, upcomingClosures } from "../src/lib/calendar.ts";
for (const locale of ["fr-CH", "en-GB"]) {
  const weeks = visitWeeks(new Date("2026-12-22T23:30:00Z"), closed, locale);
  assert.equal(weeks[0].tomorrowIndex, 3);
  assert.equal(weeks[1].tomorrowIndex, -1);
  assert.deepEqual(weeks[0].days, [
    false,
    false,
    false,
    true,
    false,
    true,
    true,
  ]);
  assert.deepEqual(weeks[1].numbers, [28, 29, 30, 31, 1, 2, 3]);
  assert(weeks[1].dates[5].endsWith("2027"));
  assert.deepEqual(weeks[1].days, [
    true,
    true,
    true,
    false,
    false,
    false,
    false,
  ]);
  const winter = visitWeeks(new Date("2026-10-25T22:50:00Z"), [], locale);
  assert.equal(winter[1].tomorrowIndex, 0);
  assert.deepEqual(winter[0].days, Array(7).fill(false));
  assert.deepEqual(winter[1].numbers, [26, 27, 28, 29, 30, 31, 1]);
  const summer = visitWeeks(new Date("2026-03-29T22:30:00Z"), [], locale);
  assert.deepEqual(summer[0].numbers, [30, 31, 1, 2, 3, 4, 5]);
  assert.deepEqual(summer[0].days, [false, true, true, true, true, true, true]);
  console.log(
    locale,
    "· Genève, changements d’heure, fermeture, dimanche et passage à la nouvelle année vérifiés.",
  );
}

const ranges = [
  { from: "2026-12-25", to: "2026-12-25" },
  { from: "2026-12-31", to: "2027-01-03" },
  { from: "2027-08-01", to: "2027-08-01" },
];
assert.equal(genevaDate(new Date("2026-12-31T23:00:00Z")), "2027-01-01");
assert.equal(genevaDate(new Date("2027-03-28T22:00:00Z")), "2027-03-29");
assert.deepEqual(upcomingClosures("2026-12-27", false, ranges), [ranges[1]]);
assert.deepEqual(upcomingClosures("2027-01-03", false, ranges), [ranges[1]]);
assert.deepEqual(upcomingClosures("2027-01-04", false, ranges), []);
assert.deepEqual(upcomingClosures("2027-01-04", true, ranges), [ranges[2]]);
const edge = [{ from: "2027-05-01", to: "2027-05-01" }];
assert.deepEqual(upcomingClosures("2027-03-02", false, edge), edge);
assert.deepEqual(upcomingClosures("2027-03-01", false, edge), []);
console.log("Geneva closure dates: past dates, inclusive end and calendar-day horizon verified.");
