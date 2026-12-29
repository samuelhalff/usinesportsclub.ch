// Real supervisor and production export in a private temporary home. No CRM writes.
import { spawn, execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import {
  cpSync,
  writeFileSync,
  readFileSync,
  mkdirSync,
  rmSync,
  renameSync,
  mkdtempSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
import { get } from "node:http";
const pkg = resolve(process.argv[2]);
const home = mkdtempSync(join(tmpdir(), "usine-deploy-")),
  root = join(home, "app"),
  config = join(home, ".usine-private");
const file = (path, text) =>
  writeFileSync(join(root, path), text, { mode: 0o600 });
const base = "candidate-12345678",
  id = "release-" + "a".repeat(40) + "-1-1";
const port = 4996;
const waitFor = async (fn) => {
  for (let i = 0; i < 125; i++) {
    if (await fn()) return;
    await sleep(120);
  }
  throw Error("Échec du contrôle de version");
};
const check = () =>
  new Promise((resolve) => {
    get(
      {
        host: "127.0.0.1",
        port,
        path: "/fr/contact/",
        headers: { Host: "www.usinesportsclub.ch" },
        agent: false,
      },
      (r) => {
        r.resume();
        resolve(r.headers["x-usine-release"]);
      },
    ).on("error", () => resolve(null));
  });
const request = (value) => {
  file(".deploy/request.tmp", JSON.stringify(value));
  renameSync(
    join(root, ".deploy/request.tmp"),
    join(root, ".deploy/request.json"),
  );
};
let supervisor;
try {
  mkdirSync(join(config, "editor"), { recursive: true, mode: 0o700 });
  mkdirSync(join(root, ".deploy"), { recursive: true });
  for (const [kind, value] of [
    ["lead", "SITE_LEAD_SECRET="],
    [
      "editor",
      "SITE_EDITOR_DIR=" + join(config, "editor") + "\nSITE_EDITOR_SECRET=",
    ],
  ])
    writeFileSync(
      join(config, kind + ".env"),
      value + randomBytes(32).toString("hex") + "\n",
      { mode: 0o600 },
    );
  file(".deploy/state.json", JSON.stringify({ current: base }));
  symlinkSync(join(pkg, "node_modules"), join(root, "node_modules"), "dir");
  cpSync(join(pkg, "package.json"), join(root, "package.json"));
  cpSync(pkg, join(root, base), {
    recursive: true,
    filter: (f) => f !== join(pkg, "node_modules"),
  });
  function build(release) {
    const archive = join(root, ".deploy", release + ".tgz");
    execFileSync("tar", ["-czf", archive, "-C", join(root, base), "."], {
      env: { ...process.env, COPYFILE_DISABLE: "1" },
    });
    return {
      id: release,
      sha256: createHash("sha256").update(readFileSync(archive)).digest("hex"),
    };
  }
  const good = build(id);
  const original = readFileSync(join(root, ".deploy", good.id + ".tgz"));
  supervisor = spawn(
    process.execPath,
    [resolve("infra/release/supervise.mjs")],
    {
      cwd: root,
      env: { HOME: home, PORT: String(port), PATH: process.env.PATH },
      stdio: "inherit",
    },
  );
  await waitFor(async () => (await check()) === base);
  request({ ...good, sha256: "0".repeat(64) });
  // Wait for the refusal itself. The supervisor deletes the refused archive before it
  // writes the result, so restoring the file any earlier can lose the valid one.
  await waitFor(() => {
    try {
      return (
        JSON.parse(readFileSync(join(root, ".deploy/result.json"))).ok === false
      );
    } catch {
      return false;
    }
  });
  assert.equal(await check(), base);
  writeFileSync(join(root, ".deploy", good.id + ".tgz"), original);
  request(good);
  await waitFor(async () => (await check()) === id);
  const bingProof = (host) =>
    new Promise((resolve, reject) => {
      get(
        {
          host: "127.0.0.1",
          port,
          path: "/BingSiteAuth.xml",
          headers: { Host: host },
          agent: false,
        },
        (r) => {
          let body = "";
          r.setEncoding("utf8");
          r.on("data", (chunk) => (body += chunk));
          r.on("end", () => resolve({ status: r.statusCode, contentType: r.headers["content-type"], body }));
          r.on("error", reject);
        },
      ).on("error", reject);
    });
  const proof = await bingProof("www.usinesportsclub.ch");
  assert.equal(proof.status, 200);
  assert.match(proof.contentType, /xml/i);
  assert.equal(proof.body, readFileSync(join(pkg, "site", "BingSiteAuth.xml"), "utf8"));
  assert.match(proof.body, /<user>[a-fA-F0-9]{32}<\/user>/);
  assert.equal((await bingProof("localhost")).status, 404);
  file(base + "/start-configured.mjs", "process.exit(2)");
  const bad = build(id + "2");
  cpSync(
    join(pkg, "start-configured.mjs"),
    join(root, base, "start-configured.mjs"),
  );
  request(bad);
  await waitFor(() => {
    try {
      return (
        JSON.parse(readFileSync(join(root, ".deploy/processing.json"))).id ===
        bad.id
      );
    } catch {
      return false;
    }
  });
  await sleep(850);
  await waitFor(async () => (await check()) === id);
  request({ rollback: id });
  await waitFor(async () => (await check()) === base);
  console.log(
    "Version, refus d’archive altérée, reprise automatique et restauration vérifiés",
  );
} finally {
  if (supervisor?.exitCode === null) {
    const done = once(supervisor, "exit");
    supervisor.kill();
    await done;
  }
  rmSync(home, { recursive: true, force: true });
}
