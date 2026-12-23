import { contactServer } from "./relay.mjs";
import { SMTPServer } from "smtp-server";
import nodemailer from "nodemailer";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const host = "127.0.0.1",
  origin = "https://www.usinesportsclub.ch";
const messages = [];
let reject = false;
const smtp = new SMTPServer({
  disabledCommands: ["AUTH", "STARTTLS"],
  hidePIPELINING: true,
  disableReverseLookup: true,
  onData(stream, session, done) {
    let text = "";
    stream.on("data", (chunk) => (text += chunk));
    stream.on("end", () => {
      if (reject) return done(Error("test rejection"));
      messages.push(text);
      done();
    });
  },
});
await new Promise((resolve) => smtp.listen(0, host, resolve));
const relay = contactServer(
  nodemailer.createTransport({
    host,
    port: smtp.server.address().port,
    ignoreTLS: true,
  }),
  "test@example.invalid",
);
await new Promise((resolve) => relay.listen(0, host, resolve));
const url = "http://" + host + ":" + relay.address().port + "/api/contact";
const post = async (data, from = origin, client = "127.0.0.1") =>
  (
    await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: from,
        "x-usine-client": client,
      },
      body: JSON.stringify(data),
    })
  ).status;
try {
  const sample = {
    name: "Test",
    email: "test@example.org",
    note: "hello",
    phone: "",
    summary: "",
    website: "",
  };
  assert.equal(await post(sample, "https://example.org"), 403);
  assert.equal(await post({ ...sample, website: "spam" }), 422);
  assert.equal(await post({ ...sample, note: "" }), 422);
  assert.equal(await post({ ...sample, email: "x\r\nx@example.org" }), 422);
  assert.deepEqual(await Promise.all([post(sample), post(sample)]), [204, 204]);
  assert.equal(messages.length, 1);
  assert.match(messages[0], /To: reception@usinesportsclub.ch/);
  assert.match(messages[0], /Reply-To: Test <test@example.org>/);
  console.log(
    "SMTP local uniquement. Origine, piège antispam, en-têtes, champs requis, destinataire fixe et dédoublonnage simultané validés.",
  );
  const isolatedRelay = contactServer(
    { sendMail: async () => ({ accepted: ["reception@usinesportsclub.ch"] }) },
    "test@example.invalid",
  );
  await new Promise((resolve) => isolatedRelay.listen(0, host, resolve));
  try {
    for (const client of ["192.0.2.1", "192.0.2.2", "192.0.2.3", "192.0.2.4"]) {
      for (let i = 0; i < 5; i++) {
        const response = await fetch(
          "http://" +
            host +
            ":" +
            isolatedRelay.address().port +
            "/api/contact",
          {
            method: "POST",
            headers: {
              origin,
              "content-type": "application/json",
              "x-usine-client": client,
            },
            body: JSON.stringify({ ...sample, note: client + " " + i }),
          },
        );
        assert.equal(
          response.status,
          client !== "192.0.2.4" && i < 4 ? 204 : 429,
        );
      }
    }
    console.log(
      "Relais local, quatre adresses dans la même minute. Trois fois quatre demandes admises, cinquième par adresse limitée. Quatrième adresse limitée dès sa première demande, plafond global de douze atteint.",
    );
  } finally {
    isolatedRelay.close();
  }
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch();
    try {
      for (const lang of ["fr", "en"]) {
        const p = await b.newPage({
          viewport: { width: 390, height: 844 },
          reducedMotion: "reduce",
          serviceWorkers: "block",
        });
        p.setDefaultTimeout(6000);
        await p.route("**/*", async (r) => {
          const u = new URL(r.request().url());
          if (u.origin !== origin) return r.abort();
          if (u.pathname === "/api/contact")
            return r.fulfill({
              status: await post(
                r.request().postDataJSON(),
                r.request().headers().origin || "",
                lang + engine.name(),
              ),
            });
          const f = join(
            process.argv[2],
            decodeURIComponent(u.pathname),
            u.pathname.endsWith("/") ? "index.html" : "",
          );
          try {
            readFileSync(f);
            return r.fulfill({ path: f });
          } catch {
            return r.fulfill({ status: 404 });
          }
        });
        await p.goto(origin + "/" + lang + "/contact/");
        const form = p.locator("form.enquiry").first();
        assert.equal(await form.locator(".actualForm").count(), 0);
        await form.locator("input[name=name]").fill("Test");
        await form.locator("input[type=email]").fill("test@example.org");
        await form.locator("textarea").fill(lang + engine.name());
        const button = form.locator("[type=submit]");
        await p.route("**/api/contact", (r) => r.fulfill({ status: 429 }), {
          times: 1,
        });
        await button.click();
        await form
          .locator("[role=status]")
          .getByText(/minute/)
          .first()
          .waitFor();
        assert.equal(
          await form.locator("textarea").inputValue(),
          lang + engine.name(),
        );
        console.log(engine.name(), lang, "429 signalé, texte conservé");
        reject = true;
        await button.click();
        await form
          .locator("[role=status]")
          .getByText(/Envoi non confirmé|Delivery unconfirmed/)
          .waitFor();
        reject = false;
        const before = messages.length;
        await button.click();
        await form.locator("[role=status] strong").waitFor();
        assert.equal(messages.length, before + 1);
        assert(messages.at(-1).includes(lang + engine.name()));
        console.log(
          engine.name(),
          lang,
          "export de lancement, requête routée en local, refus SMTP puis nouvel essai accepté, texte reçu, confirmation affichée.",
        );
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
} finally {
  relay.close();
  smtp.close();
}
