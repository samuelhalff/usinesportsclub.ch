// Isolated local server, fake administrators, no app or production requests.
import { createServer } from "node:http";
import { once } from "node:events";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join, sep } from "node:path";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { editor } from "../infra/node-preview/editor.mjs";
const pkg = resolve(process.argv[2]);
const root = join(pkg, "site");
const base = JSON.parse(readFileSync(join(pkg, "manifest.json"))).editor;
const dir = mkdtempSync(join(tmpdir(), "site-ed-test-"));
const secret = randomBytes(32).toString("hex");
let app = editor({ dir, secret, root, base });
const server = createServer((req, res) => app.handle(req, res)).listen(
  0,
  "127.0.0.1",
);
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
async function call(
  action,
  data = {},
  actor = 7,
  status = 200,
  nonce = randomUUID(),
) {
  const body = JSON.stringify({ action, data, actor, time: Date.now(), nonce });
  const sig = createHmac("sha256", secret).update(body).digest("hex");
  const r = await fetch(origin, {
    method: "POST",
    body,
    headers: { "x-editor-signature": sig },
  });
  assert.equal(r.status, status, action);
  if (status === 200) return r.json();
}
const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
try {
  assert.equal((await fetch(origin, { method: "POST" })).status, 401);
  const nonce = randomUUID();
  await call("lire", {}, 0, 401);
  const first = await call("lire", { page: "faq" }, 7, 200, nonce);
  await call("lire", {}, 7, 409, nonce);
  const version = first.version;
  const cible = base.faq[0];
  const edit = {
    version,
    cible,
    fr: "Voici une réponse de test & ses détails.",
    en: "A sample reply & its details.",
  };
  await call("preparer", { ...edit, fr: "<script>non</script>" }, 7, 422);
  await call(
    "preparer",
    {
      ...edit,
      cible: "horaire/" + base.closed.at(-1),
      debut: "07:00",
      fin: "17:00",
    },
    7,
    422,
  );
  const { brouillon } = await call("preparer", edit);
  assert.equal(first.questions[cible].fr.length > 0, true);
  const other = await call("preparer", { ...edit, en: "Another sample" });
  assert.equal((await call("lire", {}, 8)).brouillons.length, 0);
  await call("publier", { brouillon }, 8, 409);
  assert.equal(
    (await call("lire", { page: "faq" })).contenu[cible].fr,
    first.contenu[cible].fr,
  );
  assert.ok(
    (await call("comparer", { brouillon })).lignes[0].includes(edit.fr),
  );
  await call("publier", { brouillon });
  await call("publier", { brouillon: other.brouillon }, 7, 409);
  app = editor({ dir, secret, root, base });
  assert.equal(
    (await call("lire", { page: "faq" })).contenu[cible].en,
    edit.en,
  );
  async function publish(fields) {
    const { version } = await call("lire");
    const draft = await call("preparer", { version, ...fields });
    await call("publier", { brouillon: draft.brouillon });
  }
  let date,
    days = 30;
  do {
    date = new Date(Date.now() + days++ * 86400000).toISOString().slice(0, 10);
  } while (base.closed.includes(date));
  await publish({ cible: "horaire/" + date, debut: "09:15", fin: "17:15" });
  const meeting = {
    cible: "agenda/atelier-test",
    diffusion: "site_et_app",
    participation: "tous",
    titre_fr: "Atelier de mobilité",
    titre_en: "Mobility workshop",
    fr: "Retrouvez les coachs dans le studio.",
    en: "Meet the coaches in the studio.",
    debut: date + "T10:00:00Z",
    fin: date + "T11:30:00Z",
    lieu: "L’Usine, Genève",
  };
  const news = {
    cible: "annonce/atelier-test",
    fr: "Samedi, découvrez les exercices de mobilité de nos coachs. Rendez-vous à 10 h au studio.",
    en: "Join our coaches in the studio this Saturday at 10 am for a mobility workshop.",
    format: "popup",
    debut: new Date(Date.now() - 10000).toISOString().replace(/\.\d+Z/, "Z"),
    fin: new Date(Date.now() + 600000).toISOString().replace(/\.\d+Z/, "Z"),
  };
  const block = {
    cible: "bloc/contact/accueil",
    fr: "Retrouvez notre équipe à la réception.",
    en: "Meet our team at reception.",
    titre_fr: "Une question ?",
    titre_en: "Any questions?",
  };
  const v = (await call("lire")).version;
  const sample = await call("preparer", {
    version: v,
    modifications: [
      meeting,
      { ...news, debut: date + "T08:00:00Z", fin: date + "T10:00:00Z" },
    ],
  });
  const request = { brouillon: sample.brouillon, lang: "fr" };
  assert.equal((await call("mes_brouillons")).drafts[0].fr, meeting.titre_fr);
  assert.deepEqual((await call("mes_brouillons", {}, 8)).drafts, []);
  await call("apercu", request, 8, 409);
  await call("apercu", { ...request, lang: "xx" }, 7, 422);
  const previewPage = await browser.newPage({
    viewport: { width: 340, height: 650 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  for (const lang of ["fr", "en"]) {
    const { html } = await call("apercu", { ...request, lang });
    assert(!html.includes(" href=") && html.includes("data:font/woff2"));
    assert(!html.includes("<script") && !html.includes("data:text/calendar"));
    await previewPage.setContent(
      '<iframe sandbox="" style="width:320px;height:540px"></iframe>',
    );
    await previewPage
      .locator("iframe")
      .evaluate((frame, html) => (frame.srcdoc = html), html);
    const frame = previewPage.frameLocator("iframe");
    await frame.locator("dialog.siteNews").waitFor({ timeout: 5000 });
    assert.equal(await frame.locator("dialog p").textContent(), news[lang]);
    // Exercise the rendered target inside the script-free sandbox, including hit testing.
    await frame.locator(".dismiss").waitFor({ state: "visible" });
    const box = await frame.locator(".dismiss").boundingBox();
    assert(box && box.width >= 43 && box.height >= 43);
    await previewPage.touchscreen.tap(
      box.x + box.width / 2,
      box.y + box.height / 2,
    );
    await frame.locator("dialog").waitFor({ state: "hidden", timeout: 5000 });
    assert(!(await frame.locator("dialog").isVisible()));
    await frame.locator("input").focus();
    await previewPage.keyboard.press("Space");
    await frame.locator("dialog").waitFor({ state: "visible", timeout: 5000 });
    await previewPage.keyboard.press("Space");
    await frame.locator("dialog").waitFor({ state: "hidden", timeout: 5000 });
    assert(!(await frame.locator("dialog").isVisible()));
    assert.equal(
      await frame.locator("h3").textContent(),
      meeting["titre_" + lang],
    );
  }
  await previewPage.close();
  assert.equal((await call("lire")).version, v);
  assert.deepEqual((await call("agenda_app", {}, 0)).events, []);
  for (const bad of [
    { ...meeting, fin: meeting.debut },
    { ...meeting, diffusion: undefined },
    { ...meeting, diffusion: "membres" },
    { ...meeting, diffusion: "membres", participation: "membres" },
    { ...meeting, diffusion: "inconnu" },
    { ...meeting, cible: "evenement/legacy" },
    { ...block, cible: "bloc/conditions-generales/test" },
    { ...news, fr: "Prix 100 francs" },
    { ...block, cible: "prix/FP" },
  ])
    await call("preparer", { version: v, modifications: [news, bad] }, 7, 422);
  const story = {
    cible: "article/reformer/1",
    fr: "Une séance sur la machine.",
    en: "A session on the machine.",
  };
  const confidential = {
    ...meeting,
    cible: "agenda/confidentiel",
    titre_fr: "Soirée privée",
    titre_en: "Private party",
    lieu: "Lieu confidentiel",
    participation: "membres",
    diffusion: "membres",
  };
  const feed = async () => (await call("agenda_app", {}, 0)).events;
  await call("agenda_app", {}, 7, 401);
  const draftOnly = await call("preparer", { ...confidential, version: v });
  assert.match(draftOnly.lignes[0], /App privée/);
  assert.deepEqual(await feed(), []);
  for (const other of [news, block, meeting, { ...news, cible: "annonce" }])
    await call(
      "preparer",
      { version: v, modifications: [confidential, other] },
      7,
      422,
    );
  await publish(confidential);
  await publish({ modifications: [meeting, news, block, story] });
  assert.deepEqual((await feed()).map((e) => e.id).sort(), [
    "atelier-test",
    "confidentiel",
  ]);
  for (const route of ["/fr/agenda/", "/en/events/", "/fr/", "/en/"]) {
    const raw = app.render(
      readFileSync(join(root, route, "index.html"), "utf8"),
      route,
    );
    assert.doesNotMatch(
      decodeURIComponent(raw.replace(/%(?![0-9a-f]{2})/gi, "%25")),
      /confidentiel|Soirée privée|Private party/i,
    );
  }
  assert.equal(
    (await call("lire", { page: "agenda" })).contenu[meeting.cible].fr,
    meeting.fr,
  );
  await call(
    "preparer",
    { version: (await call("lire")).version, ...news, cible: "annonce/test2" },
    7,
    422,
  );
  for (const lang of ["fr", "en"]) {
    const page = await browser.newPage({
      viewport: { width: 375, height: 720 },
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== "https://www.usinesportsclub.ch") return route.abort();
      const file = resolve(root, "." + decodeURIComponent(url.pathname));
      if (!file.startsWith(root + sep)) return route.abort();
      if (url.pathname.endsWith("/"))
        return route.fulfill({
          contentType: "text/html",
          body: app.render(
            readFileSync(join(file, "index.html"), "utf8"),
            url.pathname,
          ),
        });
      return route.fulfill({ path: file }).catch(() => route.abort());
    });
    await page.goto("https://www.usinesportsclub.ch/" + lang + "/faq/");
    assert.ok(
      (await page.locator("dialog.siteNews a").getAttribute("href")).endsWith(
        "#atelier-test",
      ),
    );
    const sheet = page.locator("dialog.siteNews");
    await sheet.evaluate((el) =>
      Promise.all(el.getAnimations().map((a) => a.finished)),
    );
    for (const [width, height] of [
      [375, 720],
      [667, 320],
      [1280, 820],
    ]) {
      await page.setViewportSize({ width, height });
      const box = await sheet.boundingBox();
      assert.ok(Math.abs(box.y + box.height - height) < 1, JSON.stringify(box));
      assert.ok(Math.abs(box.x * 2 + box.width - width) < 1);
      assert.ok(box.height <= height * 0.85 + 1 && box.width <= 512);
    }
    await page.setViewportSize({ width: 375, height: 720 });
    if (process.env.SHEET_SCREEN)
      await page.screenshot({ path: process.env.SHEET_SCREEN + lang + ".png" });
    if (lang === "fr") {
      const grip = await page.locator(".newsGrip").boundingBox();
      await page.mouse.move(180, grip.y + 12);
      await page.mouse.down();
      await page.mouse.move(180, grip.y + 88, { steps: 5 });
      await page.mouse.up();
    } else await page.locator("dialog.siteNews button").click();
    await sheet.waitFor({ state: "detached", timeout: 1500 });
    await page.evaluate(() => {
      for (const key of Object.keys(localStorage))
        if (key.startsWith("usine-news-")) localStorage.removeItem(key);
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await sheet.waitFor({ state: "visible" });
    assert.equal(await sheet.evaluate((el) => el.getAnimations().length), 0);
    if (lang === "fr") await page.mouse.click(12, 20);
    else await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached", timeout: 1500 });
    await publish({ cible: news.cible, fr: "Information corrigée " + lang });
    await page.reload();
    await page.waitForLoadState("networkidle");
    assert.equal(await page.locator(".siteNews").count(), 0);
    assert.equal(
      await page.locator('[data-edit="faq/0"]').textContent(),
      edit[lang],
    );
    assert.ok(
      (await page.locator("[data-special]").first().textContent()).includes(
        "17:15",
      ),
    );
    const graph = JSON.parse(
      await page.locator('script[type="application/ld+json"]').textContent(),
    )["@graph"];
    assert.equal(
      graph.find((x) => x["@type"] === "FAQPage").mainEntity[0].acceptedAnswer
        .text,
      edit[lang],
    );
    assert.equal(
      graph
        .find((x) => x["@type"] === "HealthClub")
        .specialOpeningHoursSpecification.at(-1).closes,
      "17:15",
    );
    const url = "https://www.usinesportsclub.ch/" + lang + "/";
    await page.goto(url + (lang === "fr" ? "agenda/" : "events/"));
    await page.waitForLoadState("networkidle");
    assert.equal(await page.locator(".siteNews").count(), 0);
    assert.equal(
      await page.locator("[data-agenda] article h3").textContent(),
      meeting["titre_" + lang],
    );
    const file = decodeURIComponent(
      await page.locator("[download]").first().getAttribute("href"),
    );
    assert(
      file.includes("BEGIN:VEVENT") &&
        file.includes("SUMMARY:" + meeting["titre_" + lang]),
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    assert.equal(
      JSON.parse(
        await page.locator('script[type="application/ld+json"]').textContent(),
      )["@graph"].at(-1).name,
      meeting["titre_" + lang],
    );
    await page.goto(url + "contact/");
    assert.equal(
      await page.locator("[data-club-blocks] h2").textContent(),
      block["titre_" + lang],
    );
    await page.goto(url + "journal/reformer/");
    await page.waitForLoadState("networkidle");
    assert.equal(
      await page.locator('[data-edit="article/reformer/1"]').textContent(),
      story[lang],
    );
    await page.goto(url);
    assert.equal(
      await page.locator("[data-next-event] strong").textContent(),
      meeting["titre_" + lang],
    );
    assert.deepEqual(errors, []);
    await page.close();
  }
  await call(
    "preparer",
    {
      version: (await call("lire")).version,
      cible: meeting.cible,
      retirer: true,
    },
    7,
    422,
  );
  await publish({
    modifications: [
      { cible: meeting.cible, retirer: true },
      { cible: news.cible, retirer: true },
    ],
  });
  assert.equal(
    (await call("lire", { page: "agenda" })).contenu[meeting.cible],
    undefined,
  );
  await publish({
    modifications: [
      { ...meeting, diffusion: "site", participation: "membres" },
      news,
    ],
  });
  assert.deepEqual(
    (await feed()).map((e) => e.id),
    ["confidentiel"],
  );
  for (const route of ["/fr/agenda/", "/en/events/"]) {
    const html = app.render(
      readFileSync(join(root, route, "index.html"), "utf8"),
      route,
    );
    assert.ok(
      html.includes(
        route.startsWith("/fr") ? "Réservé aux membres" : "Members only",
      ),
    );
  }
  await publish({
    modifications: [
      { cible: meeting.cible, diffusion: "membres" },
      { cible: news.cible, retirer: true },
    ],
  });
  assert.ok(
    !app
      .render(
        readFileSync(join(root, "fr/agenda/index.html"), "utf8"),
        "/fr/agenda/",
      )
      .includes(meeting.titre_fr),
  );
  await publish({ cible: confidential.cible, retirer: true });
  assert.deepEqual(
    (await feed()).map((e) => e.id),
    ["atelier-test"],
  );
  const late = {
    ...meeting,
    cible: "agenda/minuit",
    debut: "2090-05-16T20:00:00+02:00",
    fin: "2090-05-17T01:00:00+02:00",
  };
  await publish(late);
  assert.match(
    app.render(
      readFileSync(join(root, "fr/agenda/index.html"), "utf8"),
      "/fr/agenda/",
    ),
    /17 mai · 01:00/,
  );
  await call(
    "preparer",
    {
      ...late,
      version: (await call("lire")).version,
      fin: "2090-05-18T01:00:00+02:00",
    },
    7,
    422,
  );
  const restore = await call("restaurer", {
    version: (await call("lire")).version,
    restaurer: first.historique[0].version,
  });
  await call("publier", { brouillon: restore.brouillon });
  assert.deepEqual(await feed(), []);
  assert.deepEqual(
    (await call("lire", { page: "faq" })).contenu,
    first.contenu,
  );
  console.log(
    "Édition · signature, rejeu, isolation, validation, conflit, persistance, restauration, popup mobile, horaires et FAQ FR/EN + JSON-LD vérifiés",
  );
} finally {
  await browser.close();
  server.close();
  rmSync(dir, { recursive: true, force: true });
}
