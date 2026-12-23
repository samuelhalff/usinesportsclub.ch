import { visitWeeks } from "../src/lib/visit.ts";
import assert from "node:assert/strict";
import { closedDays as closed } from "../src/lib/calendar.ts";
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
