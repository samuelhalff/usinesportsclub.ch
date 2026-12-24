import routes from "../src/i18n/routes.json" with { type: "json" };
import assert from "node:assert/strict";
import { request } from "node:http";
import { resolve, join } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { chromium, webkit } from "playwright";
import { setTimeout as delay } from "node:timers/promises";

export async function testContactOrigin(docker, web, local, cwd) {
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
  let mail, edge;
  try {
    docker("network", "connect", "--alias", "origin", network, web);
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
    // Run the real edge locations inside the isolated network. Only the
    // upstream address changes, since Docker separates the two loopbacks.
    const edgePath = join(cwd, "edge.conf");
    const locations = readFileSync(
      "infra/edge.example.conf",
      "utf8",
    ).replaceAll("http://127.0.0.1:8095", "http://origin:80");
    writeFileSync(
      edgePath,
      "server { listen 80; server_name " + host + ";\n" + locations + "\n}",
    );
    edge = docker(
      "run",
      "--rm",
      "-d",
      "--network",
      network,
      "--network-alias",
      "edge",
      "-v",
      edgePath + ":/etc/nginx/conf.d/default.conf:ro",
      "nginx:1.27-alpine",
    );
    docker("exec", edge, "nginx", "-t");
    const paths = Array.from(
      readFileSync(join(cwd, "out", "sitemap.xml"), "utf8").matchAll(
        /<loc>([^<]+)<\/loc>/g,
      ),
      (m) => new URL(m[1]).pathname,
    );
    assert.equal(paths.length, Object.keys(routes).length * 2);
    const probe = docker(
      "run",
      "--rm",
      "--network",
      network,
      "node:22-bookworm-slim",
      "node",
      "--input-type=module",
      "-e",
      `
      import {request} from 'node:http';
      import assert from 'node:assert/strict';
      const host=${JSON.stringify(host)};
      const read=(path,form=false)=>new Promise((ok,fail)=>{
        const req=request({hostname:"edge",path,method:form?"POST":"GET",headers:{host,...(form?{"content-type":"application/json","content-length":2,origin:"https://"+host}:{})}},res=>{
          let text=""; res.on("data",chunk=>text+=chunk);
          res.on("end",()=>ok({code:res.statusCode,text,headers:res.headers}));
        });req.on("error",fail);req.end(form?"{}":undefined);
      });
      const routes=${JSON.stringify(paths)};
      for(let i=0;i<routes.length;i+=10)await Promise.all(routes.slice(i,i+10).map(async path=>{
        const {text,code,headers}=await read(path);
        assert.equal(code,200,path);
        assert(!headers["x-robots-tag"]&&!/noindex|previewToggle|actualForm|usine[.]ark-fid[.]ch/.test(text),path);
        assert(text.includes('rel="canonical" href="https://'+host+path+'"'),path);
      }));
      const burst=[];for(let i=0;i<5;i++)burst.push((await read("/api/contact",true)).code);
      assert.deepEqual(burst,[422,422,422,422,429]);
      console.log("Proxy frontal et origine isolés, ${paths.length} chemins canoniques HTTP 200 sans marqueur de préversion, limitation par adresse vérifiée.");
    `,
    );
    console.log(probe);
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
    if (edge) docker("rm", "-f", edge);
    if (mail) docker("rm", "-f", mail);
    docker("network", "disconnect", network, web);
    docker("network", "rm", network);
  }
}
