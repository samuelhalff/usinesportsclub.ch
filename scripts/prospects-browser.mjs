// Run against an isolated official export with NEXT_PUBLIC_SITE_LEADS=1.
// All network requests are intercepted. No CRM, analytics or production calls.
import { link } from "./paths.mjs";
import routes from "../src/i18n/routes.json" with { type: "json" };
import { chromium } from "playwright";
import { resolve, sep } from "node:path";
import assert from "node:assert/strict";
const root = resolve(process.argv[2] ?? "out");
const browser = await chromium.launch();
try {
  for (const locale of ["fr", "en"]) {
    const page = await browser.newPage({
      viewport: { width: 375, height: 760 },
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(5000);
    let hydrate;
    const ready = new Promise(resolve => { hydrate = resolve; });
    const messages = [];
    let waitForReply;
    await page.route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== "https://www.usinesportsclub.ch") return r.abort();
      if (u.pathname === "/planning.json") {
        const now = Date.parse("2026-12-07T08:00:00Z");
        const sessions = ["Bike", "U Sculpt"].map((name, i) => ({
          name, slug: i ? "force" : "cycling", instructor: null,
          start: new Date(now + (30 + i) * 3600000).toISOString(),
          end: new Date(now + (31 + i) * 3600000).toISOString(),
        }));
        sessions.push({
          ...sessions[0],
          start: "2026-12-14T07:00:00.000Z",
          end: "2026-12-14T08:00:00.000Z",
        });
        return r.fulfill({ headers: { Date: new Date(now).toUTCString() }, json: { updated: new Date(now).toISOString(), sessions } });
      }
      if (u.pathname === "/api/contact") {
        messages.push(r.request().postDataJSON());
        await waitForReply;
        return r.fulfill({ status: messages.length === 1 ? 503 : 204 });
      }
      if (u.pathname.startsWith("/_next/") && u.pathname.endsWith(".js")) await ready;
      const file = resolve(
        root,
        "." +
          decodeURIComponent(u.pathname) +
          (u.pathname.endsWith("/") ? "index.html" : ""),
      );
      if (!file.startsWith(root + sep)) return r.abort();
      return r.fulfill({ path: file }).catch(() => r.abort());
    });
    await page.goto("https://www.usinesportsclub.ch/" + locale + "/contact/", { waitUntil: "commit" });
    const form = page.locator("form.enquiry").first();
    const send = form.locator("button[type=submit]");
    assert.ok(await send.isDisabled());
    await send.evaluate(button => button.click());
    hydrate();
    await page.waitForFunction(() => document.querySelector("form.enquiry button[type=submit]:enabled"));
    assert.equal(messages.length, 0, "No replay of an early submit");
    await form.locator("input[name=name]").fill("Exemple");
    await form.locator("input[name=email]").fill("test@example.org");
    await form.locator("textarea[name=note]").fill("Visite de l’équipe");
    const submit = form.locator("button[type=submit]");
    await submit.click();
    await form.getByText(/Envoi non confirmé|Delivery unconfirmed/).waitFor();
    await form.locator("textarea[name=note]").fill("Correction");
    await form.locator("textarea[name=note]").fill("Visite de l’équipe");
    assert.equal(
      await form.locator("textarea[name=note]").inputValue(),
      "Visite de l’équipe",
    );
    await submit.click();
    await form
      .getByText(/Votre demande a été transmise|Your request has been sent/)
      .waitFor();
    assert.equal(messages.length, 2);
    assert.deepEqual(messages[0], messages[1]);
    assert.equal(messages[0].locale, locale);
    assert.ok(messages[0].id);
    assert.ok(await submit.isDisabled());
    console.log(
      locale,
      "· reprise, identifiant stable, confirmation et blocage du double clic",
    );
    const url = "https://www.usinesportsclub.ch/" + locale + "/contact/";
    const coaching = ["coaching/individuel", "coaching/petit-groupe"];
    await page.goto(new URL("/" + locale + "/" + (locale === "fr" ? "coaching" : routes.coaching) + "/", url).href);
    assert.deepEqual(
      await page.locator(".intro .actions a").evaluateAll(links => links.map(a => a.getAttribute("href"))),
      coaching.map(slug => link(locale, slug)),
    );
    for (const topic of ["faq", "bien-etre", "bien-etre/spa", "coaching", ...coaching, ...Object.keys(routes).filter(x => x.startsWith("cours/"))]) {
      await page.goto(url + "?sujet=" + encodeURIComponent(topic) + "#message");
      await page.locator('#message [data-value="' + topic + '"]').waitFor();
      await form.locator('[name="name"]').fill("Exemple");
      await form.locator('[name="email"]').fill("test@example.org");
      await submit.click();
      await form.locator(".testResult strong").waitFor();
      assert.equal(messages.at(-1).topic, topic);
    }
    await page.clock.setFixedTime(new Date("2026-12-07T08:00:00Z"));
    await page.goto(new URL("/" + locale + "/" + (locale === "fr" ? "essai" : routes.essai) + "/", url).href);
    const select = page.locator("#essai [role=combobox]");
    const pick = async name => {
      await select.click();
      await page.getByRole("option").filter({ hasText: name }).first().click();
    };
    await pick("Bike");
    const notice = page.locator("#essai .trialSummary + .fine");
    await notice.waitFor();
    assert.match(await notice.innerText(), /ne vaut pas réservation|not a booking/);
    assert(await notice.evaluate(el => el.nextElementSibling?.matches("form.enquiry") || el.nextElementSibling?.querySelector("form.enquiry") != null));
    await form.locator('[name="name"]').fill("Exemple");
    await form.locator('[name="email"]').fill("test@example.org");
    const toggle = page.locator(".switchEnquiry");
    await form.locator("textarea[name=note]").fill("Préférence du matin");
    await toggle.click();
    await page.locator("#message [role=combobox]:not(.trialChoice)").waitFor();
    await toggle.click();
    await page.locator(".trialChoice").waitFor();
    assert.equal(await form.locator("textarea[name=note]").inputValue(), "Préférence du matin");
    assert.equal(await form.locator('[name="email"]').inputValue(), "test@example.org");
    let reply;
    waitForReply = new Promise(resolve => { reply = resolve; });
    await submit.click();
    await pick("U Sculpt");
    await pick("Bike");
    assert.ok(await submit.isDisabled(), "Pending trial lost its send lock");
    reply();
    await form.locator(".testResult strong").waitFor();
    assert(await submit.isHidden());
    assert.match(await form.locator(".testResult strong").innerText(), /Bike/);
    const prior = messages.at(-1);
    assert.match(prior.summary, /Bike/);
    await pick("U Sculpt");
    assert.equal(await form.locator(".testResult strong").count(), 0);
    assert.equal(await form.locator('[name="email"]').inputValue(), "test@example.org");
    await submit.click();
    await form.locator(".testResult strong").waitFor();
    assert.notEqual(prior.id, messages.at(-1).id);
    assert.match(messages.at(-1).summary, /U Sculpt/);
    await pick("Bike");
    await form.locator('[name="email"]').fill("changed@example.org");
    await pick("U Sculpt");
    assert.equal(await form.locator(".testResult strong").count(), 0);
    assert.ok(await submit.isEnabled());
    console.log(locale, "· motifs de cours, nouvelle séance et confirmation distincte");
    const planning = locale === "fr" ? "planning" : routes.planning;
    const anchor = "session-cycling-" + Date.parse("2026-12-14T07:00:00Z") + "-Bike";
    await page.goto(new URL("/" + locale + "/" + planning + "/?day=2026-12-14#" + anchor, url).href);
    await page.locator("#" + anchor + " .sessionTitle").waitFor();
    assert.equal(await page.locator(".week button").count(), 7);
    for (const link of await page.locator(".schedule .bookClass").all())
      assert.equal(await link.getAttribute("target"), "_blank");
    await page.close();
  }
} finally {
  await browser.close();
}
