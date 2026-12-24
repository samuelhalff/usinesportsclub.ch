// Isolated local server, fake administrators, no app or production requests.
import { createServer } from "node:http";
import { once } from "node:events";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join, sep } from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";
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
const browser = await chromium.launch();
try {
  assert.equal((await fetch(origin, { method: "POST" })).status, 401);
  const nonce = randomUUID();
  await call("lire", {}, 0, 401);
  const first = await call("lire", {}, 7, 200, nonce);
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
  assert.equal((await call("lire")).contenu[cible].fr, first.contenu[cible].fr);
  assert.ok(
    (await call("comparer", { brouillon })).lignes[0].includes(edit.fr),
  );
  await call("publier", { brouillon });
  await call("publier", { brouillon: other.brouillon }, 7, 409);
  app = editor({ dir, secret, root, base });
  assert.equal((await call("lire")).contenu[cible].en, edit.en);
  async function publish(fields) {
    const { version } = await call("lire");
    const draft = await call("preparer", { version, ...fields });
    await call("publier", { brouillon: draft.brouillon });
  }
  const date = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  await publish({ cible: "horaire/" + date, debut: "09:15", fin: "17:15" });
  await publish({
    cible: "annonce",
    fr: "Information ponctuelle",
    en: "Temporary update",
    format: "popup",
    debut: new Date(Date.now() - 10000).toISOString().replace(/\.\d+Z/, "Z"),
    fin: new Date(Date.now() + 600000).toISOString().replace(/\.\d+Z/, "Z"),
  });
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
    await page.locator("dialog.siteNews button").click();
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
    assert.deepEqual(errors, []);
    await page.close();
  }
  const restore = await call("restaurer", {
    version: (await call("lire")).version,
    restaurer: first.historique[0].version,
  });
  await call("publier", { brouillon: restore.brouillon });
  assert.deepEqual((await call("lire")).contenu, first.contenu);
  console.log(
    "Édition · signature, rejeu, isolation, validation, conflit, persistance, restauration, popup mobile, horaires et FAQ FR/EN + JSON-LD vérifiés",
  );
} finally {
  await browser.close();
  server.close();
  rmSync(dir, { recursive: true, force: true });
}
