import { bookingSelection } from "../infra/events.mjs";
import { link } from "./paths.mjs";
const lang = process.env.SITE_LANG === "en" ? "en" : "fr";
import { readFileSync } from "node:fs";
import { isPlanningRoute, render } from "../infra/planning.mjs";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
const html = readFileSync(
  "out" + link(lang, "planning") + "index.html",
  "utf8",
);
const feed = JSON.parse(readFileSync("out/planning.json", "utf8"));
const sourceTime = Date.parse(feed.updated);
for (const age of [-1, 120000, 120001, 86400000, 86400001])
  assert.equal(render(html, feed, sourceTime + age), html);
for (const invalid of [undefined, null, {}, { updated: "abc", sessions: [] }])
  assert.equal(render(html, invalid), html);
const base = process.env.BASE || "http://127.0.0.1:4781";
const local = base.includes("127.0.0.1");
const expectedFeed = local
  ? feed
  : await (await fetch(base + "/planning.json")).json();
const pageURL = base + link(lang, "planning");
const pageHTML = local
  ? render(html, feed)
  : await (await fetch(pageURL)).text();
const graph = JSON.parse(
  pageHTML.match(
    /<script id="week-data" type="application\/ld\+json">([^<]+)<\/script>/,
  )[1],
)["@graph"];
assert(graph.length > 0);
assert.equal(new Set(graph.map(e => e.url)).size, graph.length);
for (const entry of graph) {
  const href = new URL(entry.url);
  assert.equal(entry["@type"], "Event");
  assert(href.pathname.startsWith("/" + lang + "/") && href.hash, entry.url);
  assert(entry.description && entry.image);
  assert.equal(href.pathname, link(lang, "planning"));
  assert.equal(href.searchParams.get("day"), new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" }).format(new Date(entry.startDate)));
  assert(pageHTML.includes('id="' + href.hash.slice(1) + '"'), entry.url);
}
console.log(
  "Liens vers les formats, images et descriptions validés pour",
  graph.length,
  "séances.",
);
assert.equal(new Set(graph.map((g) => g["@id"])).size, graph.length);
assert(graph.every((g) => Date.parse(g.endDate) > Date.parse(g.startDate)));
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const javaScriptEnabled of [false, true]) {
      const p = await browser.newPage({
        javaScriptEnabled,
        viewport: { width: 390, height: 844 },
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      if (local)
        await p.route(pageURL, (r) =>
          r.fulfill({
            contentType: "text/html; charset=utf-8",
            body: pageHTML,
          }),
        );
      await p.goto(pageURL);
      if (javaScriptEnabled) {
        await p.waitForSelector(".week button", { timeout: 5500 });
        const eventKeys = (entries) =>
          entries.map((e) => [
            e["@id"],
            e.name,
            e.description,
            e.url,
            e.image,
            e.startDate,
            e.endDate,
          ]);
        const hydrated = JSON.parse(
          await p.locator(".schedule script").textContent(),
        )["@graph"];
        assert.deepEqual(eventKeys(hydrated), eventKeys(graph));
        assert.equal(await p.locator("#week-data").count(), 0);
        await p.locator(".week button:enabled").last().click();
        assert.equal(await p.locator(".plainWeek").count(), 0);
      } else {
        await p.waitForSelector(".plainWeek li", { timeout: 5000 });
        assert.equal(await p.locator(".plainWeek li").count(), graph.length);
        const actions = await p
          .locator(".plainWeek li")
          .evaluateAll((rows) =>
            rows.map((row) => [
              row.querySelector("time").dateTime,
              row.querySelector(".bookClass").href,
              row.querySelector(".plainActions a:last-child").href,
              row.querySelector(".bookClass").getAttribute("href"),
            ]),
          );
        const fmt = new Intl.DateTimeFormat("sv-SE", {
          timeZone: "Europe/Zurich",
        });
        for (const [start, booking, trial, raw] of actions) {
          const day = fmt.format(new Date(start));
          assert.equal(new URL(booking).searchParams.get("jour"), day);
          const row = expectedFeed.sessions.find(
            (x) =>
              x.start === start && trial.includes(encodeURIComponent(x.name)),
          );
          assert(row, trial);
          assert.equal(raw, bookingSelection(row));
          const dest = new URL(trial);
          assert.equal(dest.pathname, link(lang, "essai"));
          assert.equal(dest.hash, "#essai");
          assert(
            dest.searchParams
              .get("seance")
              .includes("-" + Date.parse(start) + "-"),
          );
        }
        console.log(
          lang,
          actions.length,
          "liens membre et essai contrôlés dans le HTML initial.",
        );
        if (engine === chromium && process.argv[2])
          await p.screenshot({
            path: "docs/revue/" + process.argv[2] + "/sans-js.jpg",
          });
      }
      assert.deepEqual(errors, []);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      console.log(
        engine.name(),
        base,
        javaScriptEnabled
          ? "Filtres après hydratation"
          : "Séances dans la page sans JavaScript",
        graph.length,
        "événements dans le HTML reçu, sans erreur.",
      );
      await p.close();
    }
  } finally {
    await browser.close();
  }
}
console.log(
  "Absence, erreur de date et expiration à 120 secondes testées par simulation. Aucun ancien cours rendu.",
);
const slugs = [
  "cycling",
  "force",
  "danse",
  "yoga",
  "pilates",
  "boxe",
  "cardio",
];
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  for (const slug of slugs) {
    const route = link(lang, "cours/" + slug);
    const url = base + route;
    const source = local
      ? render(
          readFileSync("out" + route + "index.html", "utf8"),
          feed,
          Date.now(),
          slug,
        )
      : await (await fetch(url)).text();
    const expected = expectedFeed.sessions
      .filter((s) => s.slug === slug && Date.parse(s.start) > Date.now())
      .slice(0, 3);
    const raw = source.match(
      /<script id="week-data" type="application\/ld\+json">([^<]+)<\/script>/,
    );
    const events = raw ? JSON.parse(raw[1])["@graph"] : [];
    assert.deepEqual(
      events.map((s) => s.startDate),
      expected.map((s) => s.start),
      slug,
    );
    assert.equal(
      (source.match(/<li><time datetime=/g) || []).length,
      expected.length,
    );
    if (local)
      await p.route(url, (r) =>
        r.fulfill({ contentType: "text/html; charset=utf-8", body: source }),
      );
    await p.goto(url);
    await p.waitForSelector(".schedule time,.fallback", { timeout: 5000 });
    assert.deepEqual(errors, []);
    console.log(
      slug,
      expected.length,
      "séances en HTML et JSON-LD, hydratation vérifiée.",
    );
  }
  await p.goto(base + link(lang, "coaching"));
  assert.equal(
    await p.locator(".intro .cta").first().getAttribute("href"),
    link(lang, "equipe"),
  );
  await p.goto(pageURL);
  const box = await p
    .locator(".tryClass")
    .first()
    .boundingBox({ timeout: 4000 });
  assert(box.height >= 44 && box.width >= 44, JSON.stringify(box));
  console.log(
    "Cible Essai",
    box.width,
    box.height,
    "px. Trouver mon coach ouvre le répertoire.",
  );
} finally {
  await b.close();
}
const agendaPath = link(lang, "agenda");
assert(isPlanningRoute(agendaPath), "Agenda must use the live initial renderer");
const agenda = local
  ? render(readFileSync("out" + agendaPath + "index.html", "utf8"), feed, Date.now(), "home")
  : await (await fetch(base + agendaPath)).text();
const agendaSeed = JSON.parse(agenda.match(/<script type="application\/json" id="schedule-seed">([^<]+)<\/script>/)[1]);
assert(agendaSeed.sessions.length > 0 && agendaSeed.sessions.length <= 3);
assert(agenda.includes('class="plainWeek"'), "Agenda lacks initial schedule markup");

const home = local
  ? render(
      readFileSync("out/" + lang + "/index.html", "utf8"),
      feed,
      Date.now(),
      "home",
    )
  : await (await fetch(base + "/" + lang + "/")).text();
const homeEvents = JSON.parse(
  home.match(
    /<script id="week-data" type="application\/ld\+json">([^<]+)<\/script>/,
  )[1],
)["@graph"];
assert.equal(homeEvents.length, 3);
assert(
  homeEvents.every(
    (event) =>
      event.location.address.addressLocality === "Genève" &&
      event.eventStatus === "https://schema.org/EventScheduled",
  ),
);
console.log(
  "Accueil, trois prochaines séances, adresse et statut dans le HTML.",
);
const client = await webkit.launch();
try {
  const p = await client.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  if (local)
    await p.route(base + "/" + lang + "/", (r) =>
      r.fulfill({ contentType: "text/html; charset=utf-8", body: home }),
    );
  await p.goto(base + "/" + lang + "/");
  await p.waitForSelector(".schedule.excerpt time", { timeout: 5000 });
  await p.goto(base + link(lang, "cours/cycling"));
  await p.waitForSelector(".schedule .tryClass", { timeout: 5000 });
  await p.locator(".intro .cta").click();
  await p.waitForFunction(
    () =>
      document.querySelector("button.discipline")?.dataset.value === "cycling",
    null,
    { timeout: 5000 },
  );
  assert.deepEqual(errors, []);
  console.log(
    "WebKit, accueil interactif, essai sur Cycling et planning filtré vérifiés.",
  );
} finally {
  await client.close();
}
