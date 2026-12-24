// Run against an isolated official export with NEXT_PUBLIC_SITE_LEADS=1.
// All network requests are intercepted. No CRM, analytics or production calls.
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
    const messages = [];
    await page.route("**/*", async (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== "https://www.usinesportsclub.ch") return r.abort();
      if (u.pathname === "/api/contact") {
        messages.push(r.request().postDataJSON());
        return r.fulfill({ status: messages.length === 1 ? 503 : 204 });
      }
      const file = resolve(
        root,
        "." +
          decodeURIComponent(u.pathname) +
          (u.pathname.endsWith("/") ? "index.html" : ""),
      );
      if (!file.startsWith(root + sep)) return r.abort();
      return r.fulfill({ path: file }).catch(() => r.abort());
    });
    await page.goto("https://www.usinesportsclub.ch/" + locale + "/contact/");
    const form = page.locator("form.enquiry").first();
    await form.locator("input[name=name]").fill("Exemple");
    await form.locator("input[name=email]").fill("test@example.org");
    await form.locator("textarea[name=note]").fill("Visite de l’équipe");
    const submit = form.locator("button[type=submit]");
    await submit.click();
    await form.getByText(/Envoi non confirmé|Delivery unconfirmed/).waitFor();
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
    await page.close();
  }
} finally {
  await browser.close();
}
