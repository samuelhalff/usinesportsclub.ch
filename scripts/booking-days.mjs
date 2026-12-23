import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { link } from "./paths.mjs";
const base = process.env.BASE || "http://127.0.0.1:4790";
const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });
for (const engine of [chromium, webkit]) {
  const b = await engine.launch();
  try {
    for (const lang of ["fr", "en"]) {
      const p = await b.newPage({
        viewport: { width: 360, height: 760 },
        timezoneId: "America/Los_Angeles",
      });
      p.setDefaultTimeout(7000);
      await p.goto(base + link(lang, "planning"));
      await p.locator(".schedule .bookClass").first().waitFor();
      assert.equal(
        await p.locator(".guestAccess").getAttribute("href"),
        link(lang, "contact") + "#essai",
      );
      let checked = 0;
      for (const day of await p.locator(".week button:enabled").all()) {
        await day.click();
        const rows = await p
          .locator(".schedule li:has(time)")
          .evaluateAll((rows) =>
            rows.map((row) => {
              const book = document.querySelector(".dayBooking .bookClass"),
                trial = row.querySelector(".tryClass");
              const a = book.getBoundingClientRect(),
                b = trial.getBoundingClientRect();
              return [
                row.querySelector("time").dateTime,
                book.href,
                trial.href,
                Math.min(a.width, a.height, b.width, b.height),
                a.bottom <= b.top,
              ];
            }),
          );
        for (const [start, book, trial, size, apart] of rows) {
          assert.equal(
            book,
            "https://app.usinesportsclub.ch/compte/reserver?jour=" +
              date.format(new Date(start)),
          );
          assert.equal(new URL(trial).pathname, link(lang, "contact"));
          assert(size >= 44 && apart);
          checked++;
        }
      }
      assert(checked > 0);
      console.log(
        engine.name(),
        lang,
        checked,
        "séances associées à la bonne journée de réservation à Genève, liens d’essai distincts, cibles ≥ 44 px. Aucun clic sur un compte.",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
}
