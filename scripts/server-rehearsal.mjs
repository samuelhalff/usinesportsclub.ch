import { launchConfig, aliasConfig } from "./launch-server.mjs";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import legacy from "../src/editorial/legacy.json" with { type: "json" };
import { link } from "./paths.mjs";
const docker = (...args) =>
  execFileSync("docker", args, { encoding: "utf8", timeout: 30000 }).trim();
export async function testOrigin(cwd) {
  const dir = join(cwd, "out");
  assert.throws(() => launchConfig("out"));
  const config = launchConfig(dir);
  // Loopback is an additional name only inside this disposable Docker test.
  writeFileSync(
    join(cwd, "default.conf"),
    process.env.LIGHTHOUSE_BIN
      ? config.replace(
          "server_name www.usinesportsclub.ch;",
          "server_name www.usinesportsclub.ch 127.0.0.1;",
        )
      : config,
  );
  writeFileSync(join(cwd, "aliases.conf"), aliasConfig(dir));
  const id = docker(
    "run",
    "--rm",
    "-d",
    "-p",
    "127.0.0.1::80",
    "-v",
    dir + ":/usr/share/nginx/html:ro",
    "-v",
    join(cwd, "default.conf") + ":/etc/nginx/conf.d/default.conf:ro",
    "-v",
    join(cwd, "aliases.conf") + ":/etc/nginx/legacy-host.conf:ro",
    "nginx:1.27-alpine",
  );
  try {
    const local = "http://" + docker("port", id, "80/tcp");
    const origin = "https://www.usinesportsclub.ch";
    docker("exec", id, "nginx", "-t");
    // Use curl for an explicit virtual host, which fetch can silently override.
    const request = (path, host = "www.usinesportsclub.ch") =>
      execFileSync(
        "curl",
        [
          "-sS",
          "--max-time",
          "6",
          "--retry",
          "2",
          "--retry-connrefused",
          "-H",
          "Host: " + host,
          "-i",
          local + path,
        ],
        { encoding: "utf8" },
      );
    for (const p of [
      "/fr/le-club/",
      "/en/club/",
      "/robots.txt",
      "/sitemap.xml",
      "/fr/journal/reformer/",
    ]) {
      const r = request(p);
      assert.match(r, /^HTTP\/1.1 200/);
      assert.doesNotMatch(
        r,
        /noindex|usine\.ark-fid\.ch|Disallow: \/|noarchive/i,
      );
      assert.match(r, /Strict-Transport-Security:/i);
      assert.match(r, /Cache-Control: no-cache/i);
    }
    assert.match(
      request("/photos/coach-ruth-480.webp"),
      /Cache-Control: public, max-age=3600/i,
    );
    let count = 0;
    for (const [old, target] of Object.entries({
      "/": "",
      ...legacy,
      "/images/planning/Planning-Nov-Dec-26.pdf": "planning",
      "/component/users/login": "application",
    })) {
      const login = old === "/component/users/login";
      const variants = login
        ? [old, old + "/"]
        : old === "/" || old.endsWith(".pdf")
          ? [old]
          : [
              old,
              old + "/",
              old + ".html",
              "/index.php" + old,
              old.toUpperCase(),
            ];
      for (const variant of variants) {
        count += 2;
        const [slug, anchor] = target.split("#");
        for (const host of ["www.usinesportsclub.ch", "usinesportsclub.ch"]) {
          const r = request(variant + "?ref=test", host);
          assert.match(r, /^HTTP\/1.1 301/);
          const dest = new URL(r.match(/Location: ([^\r\n]+)/i)[1], origin);
          assert.equal(
            dest.href,
            origin +
              link("fr", slug) +
              (login ? "" : "?ref=test") +
              (anchor ? "#" + anchor : ""),
            old,
          );
        }
      }
    }
    assert.match(request("/fr/no-such-page/"), /^HTTP\/1.1 404/);
    assert.match(request("/fr/", "invalid.example"), /^HTTP\/1.1 404/);
    console.log(
      "Nginx local,",
      count,
      "redirections testées sur les deux hôtes, sitemap, robots, en-têtes et 404 conformes.",
    );
    if (process.env.TEST_CONTACT)
      await (
        await import("./contact-origin.mjs")
      ).testContactOrigin(docker, id, local, cwd);
    if (process.env.LIGHTHOUSE_BIN) {
      for (const page of [
        "/fr/abonnements/",
        "/en/faq/",
        "/fr/journal/running/",
        "/en/team/",
      ]) {
        const result = JSON.parse(
          execFileSync(
            process.env.LIGHTHOUSE_BIN,
            [
              local + page,
              "--only-categories=seo",
              "--chrome-flags=--headless --disable-extensions --no-first-run",
              "--quiet",
              "--output=json",
              "--output-path=stdout",
            ],
            { encoding: "utf8", timeout: 60000, maxBuffer: 12000000 },
          ),
        );
        assert.equal(result.finalDisplayedUrl, local + page);
        console.log(
          "Lighthouse SEO local",
          page,
          result.categories.seo.score * 100,
          result.categories.seo.auditRefs
            .filter((ref) => ref.weight && result.audits[ref.id].score === 0)
            .map((r) => r.id),
        );
      }
    }
  } finally {
    docker("rm", "-f", id);
  }
}
