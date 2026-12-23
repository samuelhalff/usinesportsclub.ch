import assert from "node:assert/strict";
import { request } from "node:http";
import { resolve } from "node:path";
import { chromium, webkit } from "playwright";
import { setTimeout as delay } from "node:timers/promises";

export async function testContactOrigin(docker, web, local) {
  const network = "usine-test-" + web.slice(0, 12);
  const host = "www.usinesportsclub.ch";
  const send = (path, method, body, headers = {}) =>
    new Promise((ok, fail) => {
      const req = request(
        local + path,
        { method, headers: { ...headers, host } },
        (res) => {
          const chunks = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () =>
            ok({
              status: res.statusCode,
              body: Buffer.concat(chunks),
              headers: {
                "content-type":
                  res.headers["content-type"] || "application/octet-stream",
                ...(res.headers["content-security-policy"]
                  ? {
                      "content-security-policy":
                        res.headers["content-security-policy"],
                    }
                  : {}),
              },
            }),
          );
        },
      );
      req.on("error", fail);
      req.end(body);
    });
  docker("network", "create", "--internal", network);
  let mail;
  try {
    docker("network", "connect", network, web);
    mail = docker(
      "run",
      "--rm",
      "-d",
      "--network",
      network,
      "--network-alias",
      "contact",
      "--read-only",
      "--cap-drop=ALL",
      "-v",
      resolve("infra/contact") + ":/contact:ro",
      "node:22-bookworm-slim",
      "node",
      "/contact/fixture.mjs",
    );
    for (let i = 0; i < 60 && !docker("logs", mail).includes("READY"); i++)
      await delay(200);
    assert(docker("logs", mail).includes("READY"));
    for (const engine of [chromium, webkit]) {
      const browser = await engine.launch();
      try {
        for (const language of ["fr", "en"]) {
          const page = await browser.newPage({
            serviceWorkers: "block",
            viewport: { width: 390, height: 844 },
            reducedMotion: "reduce",
          });
          page.setDefaultTimeout(8000);
          const statuses = [];
          await page.route("**/*", async (route) => {
            const req = route.request(),
              url = new URL(req.url());
            if (url.origin !== "https://" + host) return route.abort();
            const isPost = req.method() === "POST";
            if (isPost && url.pathname !== "/api/contact") return route.abort();
            const body = req.postDataBuffer();
            const result = await send(
              url.pathname,
              req.method(),
              body,
              isPost
                ? {
                    "x-real-ip":
                      "192.0.2." +
                      ((engine === chromium ? 10 : 20) +
                        (language === "fr" ? 1 : 2)),
                    "content-length": body.length,
                    "content-type": req.headers()["content-type"],
                    origin: req.headers().origin,
                  }
                : {},
            );
            if (isPost) statuses.push(result.status);
            return route.fulfill(result);
          });
          await page.goto("https://" + host + "/" + language + "/contact/");
          const form = page.locator("form.enquiry").first();
          await form.locator("[name=name]").fill("Test");
          await form.locator("[name=email]").fill("test@example.org");
          await form
            .locator("textarea")
            .fill("REJECT-" + language + engine.name());
          await form.locator("[type=submit]").click();
          await form.locator('[role=status] a[href^="tel:"]').waitFor();
          await form
            .locator("textarea")
            .fill("LOCAL-FORM-" + language + engine.name());
          await form.locator("[type=submit]").click();
          await form.locator("[role=status] strong").waitFor();
          assert.deepEqual(statuses, [503, 204]);
          console.log(
            engine.name(),
            language,
            "navigateur → Nginx de lancement → relais → SMTP isolé, refus et remise confirmés.",
          );
          await page.close();
        }
      } finally {
        await browser.close();
      }
    }
    const testLimit = async (ip) =>
      (
        await send("/api/contact", "POST", Buffer.from("{}"), {
          "x-real-ip": ip,
          "content-type": "application/json",
          "content-length": 2,
          origin: "https://www.usinesportsclub.ch",
        })
      ).status;
    const attempts = [];
    for (let n = 0; n < 5; n++) attempts.push(await testLimit("192.0.2.30"));
    assert.deepEqual(attempts, [422, 422, 422, 422, 429]);
    assert.equal(await testLimit("192.0.2.31"), 422);
    console.log("Nginx, rafale limitée par IP, autre visiteur toujours admis.");
    assert.equal(
      docker("logs", mail).split("SMTP local accepté").length - 1,
      4,
    );
  } finally {
    if (mail) docker("rm", "-f", mail);
    docker("network", "disconnect", network, web);
    docker("network", "rm", network);
  }
}
