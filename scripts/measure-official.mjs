import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import http from "node:http";
import routes from "../src/i18n/routes.json" with { type: "json" };
import closures from "../src/lib/closures.json" with { type: "json" };
import { link } from "./paths.mjs";
import { readFileSync } from "node:fs";
const tagFile = process.env.OFFLINE_GOOGLE_TAG;
const posthogKey = process.env.NEXT_PUBLIC_USINE_POSTHOG_KEY || "";
const choiceKey = "usine-measure-v3", earlierKeys = ["usine-measure-v1", "usine-measure-v2"];
const host = "www.usinesportsclub.ch",
  origin = "https://" + host;
const base = "http://127.0.0.1:" + Number(process.env.PORT || 4991);
function get(path, domain = host) {
  return new Promise((ok, fail) => {
    http
      .get(base + path, { headers: { host: domain } }, (r) => {
        const a = [];
        r.on("data", (x) => a.push(x));
        r.on("end", () =>
          ok({
            status: r.statusCode,
            headers: r.headers,
            body: Buffer.concat(a),
          }),
        );
      })
      .on("error", fail);
  });
}
const profile = await get("/llms.txt");
assert.equal(profile.status, 200);
assert.match(profile.headers["content-type"], /text\/plain/);
assert.equal((await get("/llms.txt", "test.invalid")).status, 404);
for (const locale of ["fr", "en"]) {
  for (const id of ["abonnements", "planning", "contact", "essai"]) {
    assert(profile.body.toString().includes(origin + link(locale, id)));
  }
}
const csp = (await get("/fr/")).headers["content-security-policy"] || "";
assert.equal(csp.includes("https://eu.i.posthog.com"), Boolean(posthogKey), "PostHog CSP must match the official build configuration");
const sitemap = (await get("/sitemap.xml")).body.toString();
assert.match((await get("/robots.txt")).body.toString(), /Allow: \/\nSitemap:/);
assert.equal((await get("/sitemap.xml", "test.invalid")).status, 404);
assert.match(
  (await get("/fr/", "test.invalid")).headers["x-robots-tag"],
  /noindex/,
);
for (const id of Object.keys(routes))
  for (const locale of ["fr", "en"]) {
    const path = link(locale, id),
      r = await get(path),
      s = r.body.toString();
    assert.equal(r.status, 200, path);
    assert(!r.headers["x-robots-tag"]);
    assert(!s.includes("noindex"), path);
    assert(!s.includes('href="' + link(locale, "contact") + '#essai"'), "Legacy trial link on " + path);
    if (id === "" || id === "cours" || id === "planning")
      assert(s.includes('href="' + link(locale, "essai") + '"'), "Missing trial page link on " + path);
    assert(s.includes('rel="canonical" href="' + origin + path + '"'), path);
    for (const [lang, target] of [
      ["fr-CH", "fr"],
      ["en-CH", "en"],
      ["x-default", "fr"],
    ])
      assert(
        s
          .toLowerCase()
          .includes(
            (
              'hreflang="' +
              lang +
              '" href="' +
              origin +
              link(target, id) +
              '"'
            ).toLowerCase(),
          ),
        path,
      );
    assert(s.includes("google-site-verification"));
    assert(sitemap.includes("<loc>" + origin + path + "</loc>"));
    assert(!s.includes('https://www.usinesportsclub.ch/contact"'), path);
  }
console.log(
  Object.keys(routes).length * 2 + " pages indexables, canonicals, robots, sitemap, vérification Google, hôte secondaire bloqué",
);
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const locale of ["fr", "en"]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 780 },
      });
      page.setDefaultTimeout(6000);
      const payloads = [], phPayloads = [];
      const external = [],
        errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.route("**/*", async (route) => {
        const u = new URL(route.request().url());
        if (u.origin !== origin) {
          if (u.origin === "https://eu.i.posthog.com" && u.pathname === "/capture/") {
            phPayloads.push(JSON.parse(route.request().postData() || "{}"));
            return route.fulfill({ status: 204, headers: { "access-control-allow-origin": origin } });
          }
          if (tagFile && u.hostname !== "www.googletagmanager.com") {
            assert.match(u.hostname, /(^|\.)(google-analytics\.com|analytics\.google\.com)$/, "Advertising request");
            payloads.push(
              decodeURIComponent(
                u.search + " " + (route.request().postData() || ""),
              ),
            );
            return route.fulfill({ status: 204 });
          }
          external.push(u.hostname);
          return route.fulfill({
            status: 200,
            contentType: "application/javascript",
            body: tagFile ? readFileSync(tagFile) : "",
          });
        }
        const r = await get(u.pathname);
        delete r.headers["transfer-encoding"];
        delete r.headers.connection;
        await route.fulfill(r);
      });
      await page.goto(
        origin +
          "/" +
          locale +
          "/?utm_source=newsletter&utm_medium=email&email=PRIVATETEST#PRIVATETEST",
      );
      const buttons = page.locator(".measureChoice button");
      await buttons.first().waitFor();
      assert.deepEqual(external, []);
      assert.deepEqual(phPayloads, []);
      // Honor old refusals, and do not silently upgrade an old acceptance.
      for (const key of earlierKeys) {
        for (const yes of [false, true]) {
          await page.evaluate(([key, yes]) => localStorage.setItem(key, JSON.stringify({ yes, until: Date.now() + 86400000 })), [key, yes]);
          await page.reload();
          await (yes ? buttons.first() : page.locator(".measureSettings")).waitFor();
          assert.equal(await buttons.count(), yes ? 2 : 0, key);
          assert.deepEqual(external, []);
          assert.deepEqual(phPayloads, []);
        }
      }
      await buttons.first().click();
      await page.reload();
      await page.locator(".measureSettings").waitFor();
      assert.deepEqual(external, []);
      if (engine === chromium) {
        await page.addScriptTag({ content: readFileSync("node_modules/axe-core/axe.min.js", "utf8") });
        const violations = await page.evaluate(async () =>
          (await axe.run({
            runOnly: { type: "rule", values: ["color-contrast", "label-content-name-mismatch", "region", "landmark-banner-is-top-level"] },
          })).violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)]),
        );
        assert.deepEqual(violations, [], locale);
      }
      const captureResponse = (event) => page.waitForResponse((response) =>
        response.url() === "https://eu.i.posthog.com/capture/" &&
        JSON.parse(response.request().postData() || "{}").event === event);
      await page.locator(".measureSettings").click();
      const phView = posthogKey ? captureResponse("$pageview") : null;
      await buttons.last().click();
      await page.waitForFunction(() => !!window.dataLayer);
      if (phView) await phView;
      const phActions = posthogKey ? Promise.all(
        ["contact_email", "contact_phone", "booking_open", "trial_open", "store_open", "directions_open"].map(captureResponse)
      ) : null;
      await page.evaluate(() => {
        window.addEventListener("click", (e) => e.preventDefault());
        for (const href of [
          "mailto:test@example.test?body=PRIVATETEST",
          "tel:0123",
          "https://app.usinesportsclub.ch/compte/reserver?jour=PRIVATETEST",
          "/fr/essai/",
          "https://apps.apple.com/ch/app",
          "https://www.google.com/maps/search/?q=test",
        ]) {
          const a = document.createElement("a");
          a.href = href;
          document.body.append(a);
          a.dispatchEvent(
            new MouseEvent("click", { bubbles: true, cancelable: true }),
          );
          a.remove();
        }
      });
      if (phActions) await phActions;
      if (posthogKey) {
        assert.deepEqual(phPayloads.map((p) => p.event).sort(),
          ["$pageview", "contact_email", "contact_phone", "booking_open", "trial_open", "store_open", "directions_open"].sort());
        assert(phPayloads.every((p) => p.api_key === posthogKey && p.distinct_id &&
          p.properties.$session_id === p.distinct_id &&
          p.properties.utm_source === "newsletter" && p.properties.utm_medium === "email" &&
          p.properties.$process_person_profile === false && p.properties.$geoip_disable === true &&
          p.properties.site_language === locale && !JSON.stringify(p.properties).includes("PRIVATETEST")));
        assert.equal(new Set(phPayloads.map((p) => p.distinct_id)).size, 1);
      } else {
        assert.deepEqual(phPayloads, []);
      }
      if (tagFile) {
        await page.waitForTimeout(6000);
        const combined = payloads.join(" ");
        assert(
          !combined.includes("PRIVATETEST"),
          "Donnée de test dans le transport Google",
        );
        assert.equal((combined.match(/en=page_view\b/g) || []).length, 1);
        // Google's own fields: campaign source and medium, ads denied, analytics granted.
        const view = payloads.find((p) => /en=page_view\b/.test(p));
        for (const field of [/[?&\s]cs=newsletter\b/, /[?&\s]cm=email\b/, /[?&]gcs=G101\b/])
          assert.match(view, field);
        assert.doesNotMatch(combined, /gclid|gbraid|wbraid/i);
        for (const k of [
          "booking_open",
          "contact_email",
          "trial_open",
          "directions_open",
          "store_open",
          "contact_phone",
        ])
          assert.equal(combined.split("en=" + k).length - 1, 1, k);
      }
      const data = await page.evaluate(() =>
        window.dataLayer.map((x) => Array.from(x)),
      );
      assert(!JSON.stringify(data).includes("PRIVATETEST"));
      assert.deepEqual(
        data.filter((x) => x[0] === "event").map((x) => x[1]),
        [
          "page_view",
          "contact_email",
          "contact_phone",
          "booking_open",
          "trial_open",
          "store_open",
          "directions_open",
        ],
      );
      assert.equal(
        data.find((x) => x[1] === "page_view")[2].campaign_source,
        "newsletter",
      );
      assert.deepEqual(errors, []);
      assert.deepEqual(external, ["www.googletagmanager.com"]);
      if (tagFile) {
        // A refusal made in another tab must silence the real tag without a reload.
        const choose = (yes) => page.evaluate(([key, yes]) => {
          localStorage.setItem(key, JSON.stringify({ yes, until: Date.now() + 15552000000 }));
          if (!yes) window.dispatchEvent(new StorageEvent("storage", { key }));
        }, [choiceKey, yes]);
        await choose(false);
        const count = payloads.length;
        await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(6000);
        assert.equal(payloads.length, count, "Google request after withdrawal");
        assert.deepEqual((await page.context().cookies()).filter((c) => c.name.startsWith("_ga")), []);
        await choose(true);
      }
      await page.goto(origin + "/" + locale + "/contact/");
      await page.waitForFunction(() => !!window.dataLayer);
      assert.equal(
        await page.evaluate(
          () => window.dataLayer.filter((x) => x[1] === "page_view").length,
        ),
        1,
      );
      // Await both writes in WebKit's network process before taking a snapshot.
      // Exercise one domain cookie and one host-only cookie as before.
      await page.context().addCookies([
        { name: "_ga", value: "TEST", domain: "." + host, path: "/", secure: true },
        { name: "_ga_GNP2DRDTMS", value: "TEST", url: origin + "/", secure: true },
      ]);
      assert.deepEqual(
        [
          ...new Set(
            (await page.context().cookies())
              .filter((c) => c.name.startsWith("_ga"))
              .map((c) => c.name),
          ),
        ].sort(),
        ["_ga", "_ga_GNP2DRDTMS"],
      );
      await page.locator(".measureSettings").click();
      await buttons.first().click();
      await page.waitForLoadState("load");
      assert.equal(
        (await page.context().cookies()).filter((c) => c.name.startsWith("_ga"))
          .length,
        0,
      );
      await page.locator(".measureSettings").waitFor();
      assert.equal(
        await page.evaluate((keys) =>
          keys.every((key) => localStorage.getItem(key)?.includes('"yes":false')),
          [choiceKey, ...earlierKeys],
        ),
        true,
      );
      console.log(
        engine.name(),
        locale,
        "refus, acceptation, événements, retrait OK",
      );
      // A static export may have been built days ago. Hydration must remove
      // expired closures and reveal later ones as the Geneva date changes.
      for (const [at, today, horizon] of [
        ["2026-12-27T12:00:00Z", "2026-12-27", "2027-02-25"],
        ["2027-01-04T12:00:00Z", "2027-01-04", "2027-03-05"],
      ]) {
        await page.clock.setFixedTime(new Date(at));
        await page.goto(origin + link(locale, "abonnements"));
        await page.locator("footer").waitFor();
        const expected = closures.filter(({ from, to }) => to >= today && from <= horizon).map(({ from }) => from);
        await page.waitForFunction((dates) => {
          const actual = [...document.querySelectorAll("footer [data-closure-from]")].map((n) => n.getAttribute("data-closure-from"));
          return JSON.stringify(actual) === JSON.stringify(dates);
        }, expected);
      }
      assert.deepEqual(errors, []);
      console.log(engine.name(), locale, "fermetures à jour après changement de date");
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
