// Run against an isolated official export with NEXT_PUBLIC_SITE_LEADS=1.
// Every request is answered here. No CRM, analytics, advertising or production call.
// Set NEXT_PUBLIC_USINE_POSTHOG_KEY to the value used for the build, if any.
import { link } from "./paths.mjs";
import { chromium, webkit } from "playwright";
import { resolve, sep } from "node:path";
import assert from "node:assert/strict";
const root = resolve(process.argv[2] ?? "out");
const key = process.env.NEXT_PUBLIC_USINE_POSTHOG_KEY || "";
const origin = "https://www.usinesportsclub.ch";
const google = "https://www.google.com/";
const choices = ["usine-measure-v1", "usine-measure-v2", "usine-measure-v3"];
const uuid7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const label = "Origine déclarée par le lien publicitaire : usine_search_jan2027 / google / club";
const paid =
  "?utm_source=google&utm_medium=cpc&utm_campaign=usine_search_jan2027&utm_content=club" +
  "&gclid=CLICKTEST&gbraid=CLICKTEST&fbclid=CLICKTEST&email=PRIVATETEST";
const secrets = /PRIVATETEST|CLICKTEST|gclid|gbraid|fbclid|example\.org|Personne Fictive|Message confidentiel/;

async function until(check, message) {
  for (let i = 0; i < 120; i++) {
    if (await check()) return;
    await new Promise((done) => setTimeout(done, 50));
  }
  assert.fail(message);
}
// A context stands for one visitor. Its tabs share storage and recorded requests.
async function visitor(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 780 },
    serviceWorkers: "block",
  });
  context.setDefaultTimeout(6000);
  const seen = { posthog: [], google: [], contact: [], replies: [], unexpected: [], errors: [] };
  context.on("page", (page) => page.on("pageerror", (e) => seen.errors.push(e.message)));
  await context.route("**/*", async (route) => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin === "https://eu.i.posthog.com" && url.pathname === "/capture/") {
      seen.posthog.push(JSON.parse(request.postData() || "{}"));
      return route.fulfill({ status: 204, headers: { "access-control-allow-origin": origin } });
    }
    if (url.origin === "https://www.googletagmanager.com") {
      seen.google.push(url.href);
      return route.fulfill({ contentType: "application/javascript", body: "" });
    }
    if (url.origin !== origin) {
      seen.unexpected.push(url.href);
      return route.abort();
    }
    if (url.pathname === "/api/contact") {
      seen.contact.push(request.postDataJSON());
      return route.fulfill({ status: seen.replies.shift() ?? 204 });
    }
    if (url.pathname === "/planning.json")
      return route.fulfill({ json: { updated: new Date().toISOString(), sessions: [] } });
    const file = resolve(
      root,
      "." + decodeURIComponent(url.pathname) + (url.pathname.endsWith("/") ? "index.html" : ""),
    );
    if (!file.startsWith(root + sep)) return route.abort();
    return route.fulfill({ path: file }).catch(() => route.abort());
  });
  return { context, seen };
}
const banner = (page) => page.locator(".measureChoice button");
const answer = (page, yes) => (yes ? banner(page).last() : banner(page).first()).click();
const events = (page) =>
  page.evaluate(() =>
    (window.dataLayer ?? []).map((x) => Array.from(x)).filter((x) => x[0] === "event").map((x) => [x[1], x[2]]),
  );
const named = async (page, name) => (await events(page)).filter(([n]) => n === name);
const measured = (page) => until(async () => (await named(page, "page_view")).length === 1, "No page view");
const saveChoice = (page, name, yes, days = 1) =>
  page.evaluate(
    ([name, yes, days]) => localStorage.setItem(name, JSON.stringify({ yes, until: Date.now() + days * 86400000 })),
    [name, yes, days],
  );
function silent(seen) {
  assert.deepEqual(seen.posthog, []);
  assert.deepEqual(seen.google, []);
}
// A tab stopped by another one is not reloaded, so its old dataLayer stays in memory.
const halted = (page) => page.waitForFunction(() => window["ga-disable-G-GNP2DRDTMS"] === true);
async function cleaned(page, context, reloaded = true) {
  assert.deepEqual(
    await page.evaluate(() => [
      sessionStorage.getItem("usine-session"),
      sessionStorage.getItem("usine-paid-campaign-v1"),
    ]),
    [null, null],
  );
  if (reloaded) assert(await page.evaluate(() => window.dataLayer === undefined));
  assert.deepEqual((await context.cookies()).filter((c) => c.name.startsWith("_ga")), []);
}
async function fill(page) {
  const form = page.locator("form.enquiry").first();
  await page.waitForFunction(() => document.querySelector("form.enquiry button[type=submit]:enabled"));
  await form.locator("input[name=name]").fill("Personne Fictive");
  await form.locator("input[name=email]").fill("test@example.org");
  await form.locator("textarea[name=note]").fill("Message confidentiel");
  return form;
}
const sent = (form) => form.getByText(/Votre demande a été transmise|Your request has been sent/).waitFor();

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const locale of ["fr", "en"]) {
      const contact = origin + link(locale, "contact");
      const done = async ({ context, seen }) => {
        assert.deepEqual(seen.unexpected, [], "Unexpected external request");
        assert.deepEqual(seen.errors, []);
        await context.close();
      };

      // Paid arrival: nothing before the choice, then attribution kept to the enquiry.
      {
        const visit = await visitor(browser), { context, seen } = visit;
        const page = await context.newPage();
        await page.goto(contact + paid, { referer: google });
        await banner(page).first().waitFor();
        silent(seen);
        await cleaned(page, context);
        await answer(page, true);
        await measured(page);
        assert.equal((await named(page, "campaign_landing")).length, 1);
        assert.doesNotMatch(page.url(), /utm_|gclid|gbraid|fbclid/);
        const layer = await page.evaluate(() => window.dataLayer.map((x) => Array.from(x)));
        const denied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
        assert.deepEqual(layer[0], ["consent", "default", { ...denied, analytics_storage: "denied" }]);
        assert.deepEqual(layer[1], ["consent", "update", { analytics_storage: "granted" }]);
        assert.deepEqual(layer.filter((x) => x[0] === "config").map((x) => x[1]), ["G-GNP2DRDTMS"]);
        const [[, view]] = await named(page, "page_view");
        assert.deepEqual(
          [view.campaign_source, view.campaign_medium, view.campaign_name, view.campaign_content],
          ["google", "cpc", "usine_search_jan2027", "club"],
        );

        // The browser keeps the external referrer on reload. The campaign must survive.
        await page.reload();
        await measured(page);
        assert.equal((await named(page, "page_view"))[0][1].campaign_name, "usine_search_jan2027");
        assert.equal((await named(page, "campaign_landing")).length, 0);
        for (const id of ["abonnements", "contact"]) {
          await page.evaluate((href) => {
            const a = document.createElement("a");
            a.href = href;
            document.body.append(a);
            a.click();
          }, link(locale, id));
          await page.waitForURL(origin + link(locale, id));
          await measured(page);
          assert.equal((await named(page, "page_view"))[0][1].campaign_content, "club", id);
        }

        seen.replies.push(503, 204);
        const form = await fill(page), submit = form.locator("button[type=submit]");
        await submit.click();
        await form.getByText(/Envoi non confirmé|Delivery unconfirmed/).waitFor();
        assert.equal((await named(page, "generate_lead")).length, 0, "Lead counted after 503");
        await submit.click();
        await sent(form);
        assert.equal(seen.contact.length, 2);
        assert.deepEqual(seen.contact[0], seen.contact[1]);
        assert(seen.contact[0].summary.endsWith(label), seen.contact[0].summary);
        assert.doesNotMatch(JSON.stringify(seen.contact), /CLICKTEST|PRIVATETEST/);
        assert(await submit.isDisabled());
        await submit.evaluate((button) => button.click());
        const detail = async (name) =>
          (await named(page, name)).map(([, p]) => [p.lead_type, p.error_reason]);
        assert.deepEqual(await detail("enquiry_start"), [["general", undefined]]);
        assert.deepEqual(await detail("enquiry_submit"), [["general", undefined]]);
        assert.deepEqual(await detail("enquiry_error"), [["general", "unavailable"]]);
        assert.deepEqual(await detail("generate_lead"), [["general", undefined]]);
        assert.equal(seen.contact.length, 2);
        assert.doesNotMatch(JSON.stringify(await events(page)), secrets);

        if (key) {
          const sentTo = (name) => seen.posthog.filter((p) => p.event === name);
          await until(() => sentTo("generate_lead").length === 1, "No PostHog lead");
          assert.equal(sentTo("$pageview").length, 4);
          assert.equal(sentTo("campaign_landing").length, 1);
          assert.doesNotMatch(JSON.stringify(seen.posthog), secrets);
          for (const { api_key, distinct_id, properties: p } of seen.posthog) {
            assert.equal(api_key, key);
            assert.match(p.$session_id, uuid7);
            assert.equal(distinct_id, p.$session_id);
            assert.deepEqual(
              [p.utm_source, p.utm_medium, p.utm_campaign, p.utm_content],
              ["google", "cpc", "usine_search_jan2027", "club"],
            );
            assert.equal(p.$process_person_profile, false);
            assert.equal(p.$geoip_disable, true);
            for (const name of Object.keys(p))
              assert.doesNotMatch(name, /^\$utm_|user_agent|^\$referrer$|^\$set|traffic/, name);
          }
          assert.equal(new Set(seen.posthog.map((p) => p.distinct_id)).size, 1);
          if (engine === chromium) assert.equal(sentTo("$pageview")[0].properties.$referring_domain, "www.google.com");
          assert(!Object.hasOwn(sentTo("$pageview").at(-1).properties, "$referring_domain"));
          const before = sentTo("$pageview").at(-1).distinct_id;
          await page.evaluate(() => {
            const s = JSON.parse(sessionStorage.getItem("usine-session"));
            sessionStorage.setItem("usine-session", JSON.stringify({ ...s, start: s.start - 1860000, last: s.last - 1860000 }));
          });
          await page.reload();
          await until(() => sentTo("$pageview").length === 5, "No page view after expiry");
          assert.notEqual(sentTo("$pageview").at(-1).distinct_id, before);
        } else assert.deepEqual(seen.posthog, []);

        // Withdrawal in one tab stops and cleans the other.
        const other = await context.newPage();
        await other.goto(contact + paid);
        await measured(other);
        await context.addCookies([
          { name: "_ga", value: "TEST", domain: ".www.usinesportsclub.ch", path: "/", secure: true },
          { name: "_ga_GNP2DRDTMS", value: "TEST", url: origin + "/", secure: true },
        ]);
        await page.locator(".measureSettings").click();
        await answer(page, false);
        for (const tab of [page, other]) {
          if (tab === other) await halted(tab);
          else await tab.waitForFunction(() => window.dataLayer === undefined && document.readyState === "complete");
          await tab.locator(".measureSettings").waitFor();
          await cleaned(tab, context, tab === page);
          assert.equal(await banner(tab).count(), 0);
        }
        assert.deepEqual(
          await page.evaluate((names) => names.map((n) => JSON.parse(localStorage.getItem(n))?.yes), choices),
          [false, false, false],
        );
        const counts = [seen.posthog.length, seen.google.length];
        const after = await fill(page);
        await after.locator("button[type=submit]").click();
        await sent(after);
        assert.equal(seen.contact.length, 3);
        assert.doesNotMatch(seen.contact[2].summary, /Origine déclarée/);
        assert.deepEqual([seen.posthog.length, seen.google.length], counts);
        await done(visit);
      }

      // A choice made in another tab must reach this one without losing a half-written enquiry.
      {
        const visit = await visitor(browser), { context, seen } = visit;
        const writing = await context.newPage();
        await writing.goto(contact + paid, { referer: google });
        await banner(writing).first().waitFor();
        const other = await context.newPage();
        await other.goto(contact);
        await banner(other).first().waitFor();
        const form = await fill(writing), submit = form.locator("button[type=submit]");
        await writing.evaluate(() => { window.sameDocument = true; });
        const kept = async () => {
          assert(await writing.evaluate(() => window.sameDocument === true), "The tab was reloaded");
          assert.deepEqual(
            await form.locator("input[name=name], input[name=email], textarea[name=note]").evaluateAll((all) => all.map((x) => x.value)),
            ["Personne Fictive", "test@example.org", "Message confidentiel"],
          );
        };
        await answer(other, true);
        await measured(writing);
        await until(async () => (await banner(writing).count()) === 0, "The banner stayed open");
        await kept();
        assert.equal((await named(writing, "campaign_landing")).length, 1);
        seen.replies.push(503, 204);
        await submit.click();
        await form.getByText(/Envoi non confirmé|Delivery unconfirmed/).waitFor();
        assert(seen.contact[0].summary.endsWith(label));

        // Withdrawn between two attempts: the retry keeps its identifier and drops the campaign.
        await other.locator(".measureSettings").click();
        await answer(other, false);
        await halted(writing);
        await kept();
        await cleaned(writing, context, false);
        const counts = [(await events(writing)).length, seen.posthog.length, seen.google.length];
        await submit.click();
        await sent(form);
        assert.equal(seen.contact.length, 2);
        assert.equal(seen.contact[1].id, seen.contact[0].id);
        assert.doesNotMatch(seen.contact[1].summary, /Origine déclarée|usine_search/);
        assert.deepEqual([(await events(writing)).length, seen.posthog.length, seen.google.length], counts);

        // Accepted again elsewhere: this page stays silent until the next navigation.
        await other.waitForFunction(() => window.dataLayer === undefined && document.readyState === "complete");
        await other.locator(".measureSettings").click();
        await answer(other, true);
        await measured(other);
        await writing.waitForTimeout(300);
        assert.equal((await events(writing)).length, counts[0]);
        await writing.reload();
        await measured(writing);
        await done(visit);
      }

      // Visit and trial enquiries: one lead each, even after a double click.
      for (const [id, type] of [["visite", "visit"], ["essai", "trial"]]) {
        const visit = await visitor(browser), { context, seen } = visit;
        const page = await context.newPage();
        await page.goto(origin + link(locale, id) + paid, { referer: google });
        await banner(page).first().waitFor();
        await answer(page, true);
        await measured(page);
        if (id === "visite") {
          await page.waitForSelector(".prepare:enabled");
          await page.locator("#demande [name=interest]").first().check();
          await page.locator("#demande .days input[type=checkbox]").nth(1).check();
          await page.locator("#demande [name=slot]").first().check();
          await page.locator("#demande .prepare button[type=submit]").click();
        }
        const form = await fill(page);
        await form.locator("button[type=submit]").dblclick();
        await sent(form);
        assert.equal(seen.contact.length, 1, id);
        assert.equal(seen.contact[0].topic, id);
        assert(seen.contact[0].summary.endsWith(label), id);
        const leads = await named(page, "generate_lead");
        assert.deepEqual(leads.map(([, p]) => p.lead_type), [type]);
        assert.equal((await named(page, "enquiry_submit")).length, 1, id);
        if (key) {
          const phLeads = () => seen.posthog.filter((p) => p.event === "generate_lead");
          await until(() => phLeads().length > 0, "No PostHog lead");
          assert.deepEqual(phLeads().map((p) => p.properties.lead_type), [type]);
        }
        assert.doesNotMatch(JSON.stringify([await events(page), seen.posthog]), secrets);
        await done(visit);
      }

      // The campaign and the anonymous session both end after 24 hours.
      {
        const visit = await visitor(browser), { context, seen } = visit;
        const page = await context.newPage();
        await page.goto(contact + paid, { referer: google });
        await banner(page).first().waitFor();
        await answer(page, true);
        await measured(page);
        const age = (name, field, hours) =>
          page.evaluate(([name, field, hours]) => {
            const saved = JSON.parse(sessionStorage.getItem(name));
            sessionStorage.setItem(name, JSON.stringify({ ...saved, [field]: saved[field] - hours * 3600000 }));
          }, [name, field, hours]);
        const config = async () =>
          page.evaluate(() => Array.from(window.dataLayer.map((x) => Array.from(x)).find((x) => x[0] === "config"))[2]);
        const views = () => seen.posthog.filter((p) => p.event === "$pageview");
        assert.equal((await config()).campaign_name, "usine_search_jan2027");
        for (const [hours, name] of [[23, "usine_search_jan2027"], [1, undefined]]) {
          await age("usine-paid-campaign-v1", "at", hours);
          if (key) await age("usine-session", "start", hours);
          const before = views().length;
          await page.reload();
          await measured(page);
          const [[, view]] = await named(page, "page_view");
          assert.equal(view.campaign_name, name);
          assert.equal((await config()).campaign_name, name);
          if (!name) assert.equal(view.campaign_source, undefined);
          if (key) {
            await until(() => views().length === before + 1, "No page view after reload");
            const [previous, last] = views().slice(-2).map((p) => p.distinct_id);
            assert.equal(previous === last, Boolean(name), "Session lifetime");
          }
        }
        assert.equal(await page.evaluate(() => sessionStorage.getItem("usine-paid-campaign-v1")), null);
        const form = await fill(page);
        await form.locator("button[type=submit]").click();
        await sent(form);
        assert.doesNotMatch(seen.contact[0].summary, /Origine déclarée|usine_search/);
        await done(visit);
      }

      // Acceptance delayed beyond 24 hours must not revive the original ad URL.
      {
        const visit = await visitor(browser), { context, seen } = visit;
        const page = await context.newPage();
        await context.addInitScript(() => {
          Object.defineProperty(performance, "timeOrigin", { value: Date.now() - 86400001 });
        });
        await page.goto(contact + paid);
        await banner(page).first().waitFor();
        await answer(page, true);
        await measured(page);
        assert.equal((await named(page, "campaign_landing")).length, 0);
        const [[, view]] = await named(page, "page_view");
        assert.equal(view.campaign_name, undefined);
        assert.doesNotMatch(page.url(), /utm_|gclid|gbraid|fbclid/);
        const form = await fill(page);
        await form.locator("button[type=submit]").click();
        await sent(form);
        assert.doesNotMatch(seen.contact[0].summary, /Origine déclarée/);
        await done(visit);
      }

      // Expiry in an OPEN page: a retry keeps its request ID but drops the
      // expired attribution, and the explicit GA defaults are cleared.
      {
        const visit = await visitor(browser), { context, seen } = visit;
        const page = await context.newPage();
        await page.goto(contact + paid);
        await banner(page).first().waitFor();
        await answer(page, true);
        await measured(page);
        seen.replies.push(503, 204);
        const form = await fill(page), submit = form.locator("button[type=submit]");
        await submit.click();
        await form.getByText(/Envoi non confirmé|Delivery unconfirmed/).waitFor();
        assert(seen.contact[0].summary.endsWith(label));
        await page.evaluate(() => {
          const realNow = Date.now.bind(Date);
          Date.now = () => realNow() + 86400001;
        });
        await submit.click();
        await sent(form);
        assert.equal(seen.contact[0].id, seen.contact[1].id);
        assert.doesNotMatch(seen.contact[1].summary, /Origine déclarée/);
        const [[, lead]] = await named(page, "generate_lead");
        assert.equal(lead.campaign_name, undefined);
        const reset = await page.evaluate(() =>
          window.dataLayer.map((x) => Array.from(x)).some(
            (x) => x[0] === "set" && x[1]?.campaign_name === "" && x[1]?.campaign_source === ""
          )
        );
        assert(reset, "Explicit GA campaign defaults stayed set after expiry");
        if (key) {
          await until(() => seen.posthog.some((p) => p.event === "generate_lead"), "No PostHog lead");
          assert.equal(seen.posthog.find((p) => p.event === "generate_lead").properties.utm_campaign, undefined);
        }
        await done(visit);
      }

      // If the URL cannot be scrubbed, fail closed. The form remains available.
      {
        const visit = await visitor(browser), { context, seen } = visit;
        await context.addInitScript(() => {
          const replace = history.replaceState.bind(history);
          history.replaceState = function (state, title, next) {
            if (next && /gclid=/.test(location.search) &&
                !/gclid=/.test(new URL(next, location.href).search))
              throw new Error("Simulated URL cleanup failure");
            return replace(state, title, next);
          };
        });
        const page = await context.newPage();
        await page.goto(contact + paid);
        await banner(page).first().waitFor();
        await answer(page, true);
        await page.locator(".measureSettings").waitFor();
        const form = await fill(page);
        await form.locator("button[type=submit]").click();
        await sent(form);
        assert.doesNotMatch(seen.contact[0].summary, /Origine déclarée/);
        silent(seen);
        await cleaned(page, context);
        await done(visit);
      }

      // Refusal on arrival: the enquiry still works, without attribution.
      {
        const visit = await visitor(browser), { context, seen } = visit;
        const page = await context.newPage();
        await page.goto(contact + paid);
        await banner(page).first().waitFor();
        await answer(page, false);
        const form = await fill(page);
        await form.locator("button[type=submit]").click();
        await sent(form);
        assert.doesNotMatch(JSON.stringify(seen.contact), /Origine déclarée|CLICKTEST|usine_search/);
        silent(seen);
        await cleaned(page, context);
        await done(visit);
      }

      // Earlier choices, then a refusal recorded by an older version after v3 was accepted.
      {
        const visit = await visitor(browser), { context, seen } = visit;
        const page = await context.newPage();
        await page.goto(contact);
        await banner(page).first().waitFor();
        for (const old of choices.slice(0, 2)) {
          await saveChoice(page, old, false);
          await page.reload();
          await page.locator(".measureSettings").waitFor();
          assert.equal(await banner(page).count(), 0, old + " refusal ignored");
          await saveChoice(page, old, true);
          await page.reload();
          await banner(page).first().waitFor();
          await page.evaluate(() => localStorage.clear());
        }
        await saveChoice(page, choices[2], true, 1);
        await saveChoice(page, choices[1], false, 2);
        await page.reload();
        await page.locator(".measureSettings").waitFor();
        assert.equal(await banner(page).count(), 0);
        silent(seen);
        await cleaned(page, context);
        // A newer acceptance replaces that refusal.
        await page.locator(".measureSettings").click();
        await answer(page, true);
        await measured(page);
        await done(visit);
      }

      // Global Privacy Control overrides an acceptance and removes what it left.
      {
        const visit = await visitor(browser), { context, seen } = visit;
        await context.addInitScript((site) => {
          if (location.origin !== site) return;
          Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
          localStorage.setItem("usine-measure-v3", JSON.stringify({ yes: true, until: Date.now() + 86400000 }));
          sessionStorage.setItem("usine-session", "TEST");
          sessionStorage.setItem("usine-paid-campaign-v1", "TEST");
        }, origin);
        await context.addCookies([{ name: "_ga", value: "TEST", domain: ".www.usinesportsclub.ch", path: "/", secure: true }]);
        const page = await context.newPage();
        await page.goto(contact + paid);
        await page.waitForFunction(() => !sessionStorage.getItem("usine-session"));
        const form = await fill(page);
        await form.locator("button[type=submit]").click();
        await sent(form);
        assert.doesNotMatch(seen.contact[0].summary, /Origine déclarée/);
        assert.equal(await page.locator(".measureSettings").count(), 0);
        silent(seen);
        await cleaned(page, context);
        await done(visit);
      }
      console.log(engine.name(), locale, "· campagne, onglets, visite, essai, 24 h, 503 puis 204, retrait, anciens choix et GPC OK");
    }
  } finally {
    await browser.close();
  }
}
