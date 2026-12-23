import {choose} from "./choose.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://localhost:4781";
const browser = await chromium.launch();
try {
  for (const width of [360, 390, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 875 } });
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (value) => {
            window.copiedSummary = value;
          },
        },
      }),
    );
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", (er) => errors.push(er.message));
    const open = async (path) => {
      const res = await page.goto(base + "/fr/" + path + "/");
      assert.equal(res.status(), 200);
      if (base.startsWith("https"))
        assert.match(res.headers()["x-robots-tag"], /noindex/);
      await page.evaluate(() => document.fonts.ready);
    };
    const leaked = [];
    page.on("request", (r) => {
      if (
        r.method() === "POST" ||
        /alex|example.com/i.test(r.url() + (r.postData() || ""))
      )
        leaked.push(r.method());
    });
    for (const [path, choice] of [
      ["visite", "Cours collectifs"],
      ["cours/reformer", "En duo"],
      ["abonnements", "Off Peak"],
    ]) {
      await open(path);
      const form = page.locator("#demande");
      assert.match(
        await form.locator(".directContact").getAttribute("href"),
        /^mailto:reception@usinesportsclub.ch/,
      );
      assert.equal(await form.locator("input:checked").count(), 0);
      if (path === "visite") {
        await form.locator("[name=interest]").nth(1).check();
        await page.keyboard.press("Tab");
        const week = form.locator(".visitPeriod button");
        assert(await week.evaluate((b) => b === document.activeElement));
        await choose(week, 2);
        await form.getByLabel("Mardi").check();
        await form.getByLabel("Mercredi").check();
        assert(await form.getByLabel("Samedi").isDisabled());
      }
      if (path === "abonnements") {
        await page.locator(".plansGrid a").last().click();
        await form.getByRole("button",{name:"Modifier",exact:true}).click();
        await page.waitForFunction(
          () =>
            document.querySelector("#demande input[name=interest]:checked")
              ?.value === "1",
        );

        await form.locator("[name=interest]").first().check();
        assert.equal(await form.locator("[name=slot]").count(), 7);
      }
      await form.locator("[name=interest]").nth(1).check();
      if (path === "abonnements")
        assert.equal(await form.locator("[name=slot]").count(), 5);
      await form.locator("[name=slot]").nth(1).check();
      assert.equal(
        await form
          .locator("input:not([type=radio]):not([type=checkbox])")
          .count(),
        0,
      );
      await form.locator("[name=slot]").nth(1).focus();
      await page.keyboard.press("Tab");
      assert(
        await form
          .locator("[type=submit]")
          .evaluate((b) => b === document.activeElement),
      );
      await page.keyboard.press("Enter");
      const result = form.locator(".receipt");
      await result.waitFor();
      if (path === "visite") {
        assert.match(
          await result.innerText(),
          /mardi \d+ .+? ou le mercredi \d+ /,
        );
        assert((await result.innerText()).includes("À quelle heure"));
      }
      assert((await result.innerText()).includes(choice));
      assert(
        (await result.innerText()).includes("reception@usinesportsclub.ch"),
      );
      assert(
        await result
          .locator("h2")
          .evaluate((b) => b === document.activeElement),
      );
      if (width === 390 && path === "visite" && process.argv[2])
        await page.screenshot({
          path: "docs/revue/" + process.argv[2] + "/message390.jpg",
        });
      await result.locator(".previewToggle").click();
      assert((await result.innerText()).includes("Rien ne sera envoyé"));
      await result.locator(".previewToggle").click();
      await form.locator(".emailFallback summary").click();
      await form.locator(".emailFallback").getByText("Copier ma demande", { exact: true }).click();
      await form
        .getByRole("button", { name: "Demande copiée", exact: true })
        .waitFor({ timeout: 3000 });
      const text = await page.evaluate(() => window.copiedSummary);
      assert(
        text.toLowerCase().includes(choice.toLowerCase()) &&
          !text.includes("Alex") &&
          !text.includes("@"),
      );
      const draft = new URL(
        await result.locator(".draft").getAttribute("href"),
      );
      assert.equal(draft.protocol, "mailto:");
      assert(draft.searchParams.get("subject").includes(choice));
      await form.getByText("Copier l’adresse", { exact: true }).click();
      assert.equal(
        await page.evaluate(() => window.copiedSummary),
        "reception@usinesportsclub.ch",
      );
      assert.equal(draft.searchParams.get("body"), text);
      assert.equal(await result.locator(".draftBody").textContent(), text);
      await form.getByText("Modifier", { exact: true }).click();

      assert(await form.locator("[name=interest]").nth(1).isChecked());
      await form.locator("[type=submit]").click();
      await form.getByText("Effacer mes choix").click();
      assert.equal(await form.locator("input:checked").count(), 0);
      assert.deepEqual(leaked, []);
    }
    await open("planning");
    if (width < 600) {
      await page.locator("header summary").focus();
      await page.keyboard.press("Enter");
      assert(await page.locator("header details nav").isVisible());
      for (const link of await page.locator("header details nav a").all()) {
        await link.scrollIntoViewIfNeeded();
        assert(
          await link.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return el.contains(
              document.elementFromPoint(
                r.left + r.width / 2,
                r.top + r.height / 2,
              ),
            );
          }),
          "Lien du menu masqué",
        );
      }
      if (width === 390 && process.argv[2])
        await page.screenshot({
          path: "docs/revue/" + process.argv[2] + "/menu390.jpg",
        });
      await page.keyboard.press("Escape");
      assert(!(await page.locator("header details nav").isVisible()));
    }
    const last = page.locator(".week button:enabled").last();
    await last.click();
    assert.equal(await last.getAttribute("aria-checked"), "true");
    await choose(page.locator("button.discipline"), 1);
    const value = await page.locator("button.discipline").getAttribute("data-value");
    const links = await page
      .locator(".schedule li a.classInfo")
      .evaluateAll((items) => items.map((a) => a.getAttribute("href")));
    assert(
      links.length &&
        links.every(
          (link) => link.split("#")[0] === "/fr/cours/" + value + "/",
        ),
    );
    const events = JSON.parse(
      await page.locator(".schedule script").textContent(),
    )["@graph"];
    assert(events.length >= links.length);
    assert(
      links.every((href) => events.some((event) => event.url.endsWith(href))),
    );
    assert(
      events.every(
        (event) => new URL(event.url).pathname === "/fr/cours/" + value + "/",
      ),
    );
    assert(
      events.every((e) => Date.parse(e.endDate) > Date.parse(e.startDate)),
    );
    const row = page.locator(".schedule li").first();
    assert.match(
      await row.locator("a.classInfo").getAttribute("href"),
      /^\/fr\/cours\//,
    );
    assert.equal(
      await page
        .locator(
          ".schedule li button,.schedule li [href^=http]:not(.bookClass)",
        )
        .count(),
      0,
    );
    const checkLinks = async () => {
      assert.equal(
        await page.locator(".appLinks .playStore").getAttribute("href"),
        "https://play.google.com/store/apps/details?id=ch.usinesportsclub.app",
      );
      assert.match(
        await page.locator(".appLinks .appleStore").getAttribute("href"),
        /apps.apple.com.*6818196144/,
      );
      assert.match(
        await page.locator(".appLinks .memberAccess").getAttribute("href"),
        /app.usinesportsclub.ch\/compte\/reserver$/,
      );
    };
    await checkLinks();
    assert(
      await page
        .locator("time")
        .first()
        .evaluate((t) => t.getBoundingClientRect().top < 550),
    );
    assert(
      await page
        .locator(".appLinks")
        .evaluate((e) => e.getBoundingClientRect().top < innerHeight),
    );
    await page.route("**/planning.json", (r) =>
      r.fulfill({ json: { updated: "2022-01-01", sessions: [] } }),
    );
    await open("planning");
    await page.waitForSelector(".fallback");
    assert.equal(await page.locator("time").count(), 0);
    await page.unroute("**/planning.json");
    // Simulate failure of both the HTML relay and JSON. Initial JSON-only
    // failure is covered separately in initial-outage.mjs.
    await page.route(
      "**/fr/planning/",
      async (route) => {
        const response = await route.fetch();
        await route.fulfill({
          response,
          path: "out/fr/planning/index.html",
          contentType: "text/html; charset=utf-8",
        });
      },
      { times: 1 },
    );
    await page.route("**/planning.json", (r) => r.fulfill({ status: 503 }));
    await open("planning");
    await page.waitForSelector(".fallback");
    await checkLinks();
    assert.deepEqual(errors, []);
    await open("equipe");
    await page.waitForSelector(".directory .pick button:enabled");

    await choose(page.locator(".directory .pick button").first(), "Danse");
    await choose(page.locator(".directory .pick button").last(), "Italien");
    assert.equal(await page.locator(".staff article").count(), 1);
    await choose(page.locator(".directory .pick button").last(), "Russe");
    assert.equal(await page.locator(".staff article").count(), 0);
    await page.locator(".directory > button").click();
    assert.equal(await page.locator(".staff article").count(), 12);
    for (const path of ["application", ""]) {
      await page.goto(base + "/fr/" + (path ? path + "/" : ""));
      assert.match(
        await page.locator(".storeLinks .cta").getAttribute("href"),
        /6818196144/,
      );
      assert.equal(
        await page.locator(".storeLinks .playStore").getAttribute("href"),
        "https://play.google.com/store/apps/details?id=ch.usinesportsclub.app",
      );
    }
    await page.close();
    console.log(
      width,
      (width < 600 ? "menu mobile clavier, " : "") +
        "visite, Reformer duo et tarifs sans saisie de coordonnées, brouillon mailto contrôlé, Tab et Entrée, récapitulatif, focus et effacement, copie simulée sans coordonnées, aucun POST ni coordonnées transmis, filtre et jour, planning en lecture seule et replis, destinations app et web OK",
    );
  }
} finally {
  await browser.close();
}
