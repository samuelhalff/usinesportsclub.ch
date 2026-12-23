import assert from "node:assert/strict";
import { publicFeed } from "../infra/live.mjs";
import names from "../integration/app/public-first-names.json" with { type: "json" };
import activities from "../integration/app/public-activities.json" with { type: "json" };
let now = Date.now(),
  count = 0;
const date = (offset) => new Date(now + offset).toISOString();
const row = {
  name: "Bike",
  slug: "cycling",
  instructor: "Sergio",
  start: date(3600000),
  end: date(5400000),
};
let body = {
  updated: date(0),
  sessions: [{ ...row, booked: 20, coachId: 29 }],
  private: true,
};
const read = publicFeed(
  activities,
  names,
  async (url, opts) => {
    assert.equal(url, "https://app.usinesportsclub.ch/api/public/planning");
    assert.equal(opts.redirect, "error");
    count++;
    return body ? Response.json(body) : new Response(null, { status: 503 });
  },
  () => now,
);
const data = await Promise.all(Array.from({ length: 30 }, () => read()));
assert.equal(count, 1);
assert.deepEqual(data[0], { updated: body.updated, sessions: [row] });
now += 16000;
body = { updated: date(0), sessions: [{ ...row, instructor: "Non public" }] };
assert.equal((await read()).sessions[0].instructor, null);
now += 16000;
body = { updated: date(0), sessions: [] };
assert.deepEqual((await read()).sessions, []);
now += 16000;
body = null;
assert.deepEqual((await read()).sessions, []);
now += 121000;
await assert.rejects(read);
now += 6000;
body = { updated: date(0), sessions: [{ ...row, name: "Coaching" }] };
await assert.rejects(read);
now += 6000;
body = { updated: date(0), sessions: [row] };
assert.deepEqual(await read(), body);
console.log(
  "30 requêtes simultanées, une lecture. Champs privés et prénom inconnu écartés. Annulation, panne, expiration, refus d’un cours privé et reprise vérifiés.",
);
now += 16000;
body = {
  updated: date(0),
  sessions: [
    null,
    { ...row, name: "Nouveau cours" },
    row,
    { ...row, start: [] },
    { ...row, slug: "autre" },
  ],
};
assert.deepEqual(await read(), { updated: body.updated, sessions: [row] });
console.log("Flux mixte : seule la séance publique valide subsiste.");
const appTime = now + 30000;
const shifted = publicFeed(
  activities,
  names,
  async () =>
    Response.json(
      { updated: new Date(appTime).toISOString(), sessions: [row] },
      { headers: { Date: new Date(appTime).toUTCString() } },
    ),
  () => now,
);
assert.equal((await shifted()).sessions.length, 1);
assert(
  shifted.currentTime() >= appTime && shifted.currentTime() <= appTime + 1000,
);
now += 121000;
await assert.rejects(shifted);
console.log(
  "Horloge du relais en retard de 30 secondes, actualité puis expiration du relevé confirmées.",
);
let release;
let calls = 0;
const slow = publicFeed(
  activities,
  names,
  async () => {
    if (++calls === 1)
      return Response.json({ updated: date(0), sessions: [row] });
    return new Promise((resolve) => {
      release = () =>
        resolve(Response.json({ updated: date(0), sessions: [] }));
    });
  },
  () => now,
);
await slow();
now += 16000;
const before = performance.now();
const cached = await slow();
assert.equal(cached.sessions.length, 1);
assert(performance.now() - before < 1000);
release();
await new Promise((resolve) => setTimeout(resolve, 10));
assert.deepEqual((await slow()).sessions, []);
console.log(
  "App lente, cache valide servi en moins d’une seconde, annulation appliquée dès le retour de la réponse.",
);
