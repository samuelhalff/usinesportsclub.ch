import { chromium, webkit } from "playwright";
import { link } from "./paths.mjs";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://127.0.0.1:4792";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const lang of ["fr", "en"])
      for (const width of [320, 390, 1280]) {
        const p = await browser.newPage({
          viewport: { width, height: 760 },
          colorScheme: width === 390 ? "light" : "dark",
          reducedMotion: "reduce",
        });
        p.setDefaultTimeout(5000);
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        await p.route("**/*", (r) => {
          const req = r.request();
          if (req.method() !== "GET" || req.url().includes("example.org")) {
            errors.push(req.method());
            return r.abort();
          }
          return r.continue();
        });
        for (const slug of [
          "contact",
          "visite",
          "cours/reformer",
          "abonnements",
          "coaching/individuel",
          "essai",
        ]) {
          await p.goto(
            base +
              link(lang, slug === "essai" ? "contact" : slug) +
              (slug === "essai" ? "#essai" : ""),
          );
          if (slug === "coaching/individuel") {
            await p.locator('a[href*="sujet="]').first().click();
            await p.waitForFunction(
              () =>
                document.querySelector(".enquiry textarea")?.value.length > 10,
            );
          } else if (slug === "essai")
            await p.locator("#essai [role=combobox]").waitFor();
          else if (slug !== "contact") {
            const root = p.locator("#demande");
            await root.locator("[name=interest]").first().check();
            if (slug === "visite")
              await root.locator("input[type=checkbox]").first().check();
            await root.locator("[name=slot]").first().check();
            await root.locator("[type=submit]").click();
          }
          const form = p.locator(".enquiry");
          await form.waitFor();
          if (slug !== "contact") {
            await p.evaluate(
              (deny) =>
                Object.defineProperty(navigator, "clipboard", {
                  configurable: true,
                  value: {
                    writeText: async (text) => {
                      if (deny) throw Error("denied");
                      window.copied = text;
                    },
                  },
                }),
              width === 320,
            );
            await form.locator(".copyRequest").click();
            const copy =
              width === 320
                ? await form.locator("textarea[readonly]").inputValue()
                : await p.evaluate(() => window.copied);
            assert(copy?.length > 10, slug);
            assert.equal(
              await form.locator(".actualForm").getAttribute("href"),
              "https://www.usinesportsclub.ch/contact",
            );
          }
          await form.locator(".previewToggle").click();
          assert(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          if (width === 390 && engine === chromium)
            await form.screenshot({
              path:
                "docs/revue/" +
                (process.argv[2] || "T56") +
                "/" +
                lang +
                "-" +
                slug.replace("/", "-") +
                ".jpg",
            });
          const submit = form.locator("[type=submit]"),
            status = form.locator(".testResult[role=status]");
          await form.locator("input[type=text]").fill("   ");
          await form.locator("input[type=email]").fill("local@example.org");
          await form.locator("textarea:not([readonly])").fill("Question");
          await submit.click();
          await status.waitFor({ state: "hidden", timeout: 1000 });
          await form.locator("input[type=text]").fill("Test");
          await submit.click();
          await status.waitFor();
          assert((await status.innerText()).includes("local@example.org"));
          if (
            width === 390 &&
            engine === chromium &&
            ["essai", "visite"].includes(slug)
          )
            await form.screenshot({
              path:
                "docs/revue/" +
                (process.argv[2] || "T56") +
                "/" +
                lang +
                "-" +
                slug +
                "-result.jpg",
            });
          await status.locator("button").click();
          assert.equal(
            await form.locator("input[type=email]").inputValue(),
            "",
          );
          await status.waitFor({ state: "hidden", timeout: 1000 });
          await form.locator("input[type=text]").fill("Test");
          await form.locator("input[type=email]").fill("local@example.org");
          await form.locator("textarea:not([readonly])").fill("Question");
          await submit.click();
          await status.waitFor();
          assert.match(await status.innerText(), /Aucune demande|No request/);
          assert(!(await p.locator('a[href*="example.org"]').count()));
          await form.locator("textarea:not([readonly])").fill("Change");
          await status.waitFor({ state: "hidden", timeout: 1000 });
          assert.deepEqual(errors, []);
        }
        console.log(engine.name(), lang, width, "6 forms OK");
        await p.close();
      }
  } finally {
    await browser.close();
  }
}
