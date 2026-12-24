// Stable entry point installed once next to the hosting package.json.
// Only the deployment account can write to .deploy. There is no HTTP restart route.
import { createHash } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  mkdirSync,
  cpSync,
  rmSync,
  readdirSync,
  statSync,
} from "node:fs";
import { get } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { join } from "node:path";
import assert from "node:assert/strict";

const dir = ".deploy",
  state = join(dir, "state.json");
const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const save = (file, value) => {
  writeFileSync(file + ".tmp", JSON.stringify(value), { mode: 0o600 });
  renameSync(file + ".tmp", file);
};
const valid = (id) =>
  /^(?:release-[a-f0-9]{40}-[0-9]+-[0-9]+|candidate-[a-f0-9]{8})$/.test(id);
const port = Number(process.env.PORT || 3000);
let active = read(state),
  child,
  stopping = false;
assert(valid(active.current));
const probe = (path) =>
  new Promise((resolve, reject) => {
    const request = get(
      {
        host: "127.0.0.1",
        port,
        path,
        headers: { Host: "www.usinesportsclub.ch" },
        agent: false,
      },
      (r) => {
        let data = "";
        r.setEncoding("utf8");
        r.on("data", (chunk) => (data += chunk));
        r.on("error", reject);
        r.on("end", () =>
          resolve({
            status: r.statusCode,
            html: data,
            id: r.headers["x-usine-release"],
          }),
        );
      },
    );
    request.setTimeout(3000, () => request.destroy(Error("timeout")));
    request.on("error", reject);
  });
async function stop() {
  const old = child;
  if (!old || old.exitCode !== null || old.signalCode !== null) return;
  const done = once(old, "exit");
  old.kill("SIGTERM");
  const timer = setTimeout(() => old.kill("SIGKILL"), 30000);
  try {
    await done;
  } finally {
    clearTimeout(timer);
  }
}
for (const sig of ["SIGTERM", "SIGINT"])
  process.once(sig, async () => {
    stopping = true;
    await stop();
    process.exit(0);
  });
async function start(id) {
  assert(valid(id) && !stopping);
  child = spawn(process.execPath, [join(id, "start-configured.mjs")], {
    stdio: "inherit",
    env: { ...process.env, USINE_RELEASE: id },
  });
  for (let i = 0; i < 60; i++) {
    await sleep(150);
    assert(child.exitCode === null && child.signalCode === null && !stopping);
    const r = await probe("/fr/contact/").catch(() => null);
    if (!r) continue;
    assert(r.status === 200 && r.html.includes('action="/api/contact"'));
    if (id.startsWith("release-")) assert.equal(r.id, id);
    assert.equal((await probe("/api/contact")).status, 405);
    assert.equal((await probe("/en/events/")).status, 200);
    return;
  }
  throw Error("Démarrage trop long");
}
function extract({ id, sha256 }) {
  assert(valid(id) && id.startsWith("release-") && !existsSync(id));
  const file = join(dir, id + ".tgz");
  assert(statSync(file).size < 100 * 1024 * 1024);
  assert.equal(
    createHash("sha256").update(readFileSync(file)).digest("hex"),
    sha256,
  );
  mkdirSync(id);
  execFileSync("tar", ["-xzf", file, "-C", id, "--no-same-owner"]);
  const manifest = read(join(id, "manifest.json"));
  assert(manifest.official && manifest.leads && manifest.editor);
  assert.deepEqual(
    read(join(id, "package.json")).dependencies,
    read("package.json").dependencies,
    "dependencies",
  );
  assert(existsSync(join(id, "start-configured.mjs")));
  // Preserve hashed assets of the release still open in visitors' browsers.
  const assets = "site/_next/static";
  const own = (folder) =>
    readdirSync(join(folder, assets), { recursive: true }).filter((x) =>
      statSync(join(folder, assets, x)).isFile(),
    );
  save(join(id, "assets.json"), own(id));
  const previous = existsSync(join(active.current, "assets.json"))
    ? new Set(read(join(active.current, "assets.json")))
    : null;
  cpSync(join(active.current, assets), join(id, assets), {
    filter: (src) =>
      !previous ||
      statSync(src).isDirectory() ||
      previous.has(src.slice(join(active.current, assets).length + 1)),
    recursive: true,
    force: false,
  });
}
async function switchTo(id) {
  const before = active.current;
  await stop();
  try {
    await start(id);
    const next = { current: id, previous: before };
    save(state, next);
    active = next;
  } catch (err) {
    await stop();
    await recover();
    throw err;
  }
}
async function recover() {
  for (let delay = 1000; !stopping; delay = Math.min(delay * 2, 30000)) {
    try {
      await start(active.current);
      return;
    } catch {
      await stop();
      console.error("Échec de reprise, nouvelle tentative", delay);
      await sleep(delay);
    }
  }
}
await recover();
while (!stopping) {
  await sleep(2000);
  if (stopping) break;
  if (child.exitCode !== null || child.signalCode !== null) await recover();
  const ticket = join(dir, "request.json");
  if (!existsSync(ticket)) continue;
  renameSync(ticket, join(dir, "processing.json"));
  let req,
    phase = "request";
  try {
    req = read(join(dir, "processing.json"));
    if (req.rollback) {
      assert.equal(req.rollback, active.current);
      assert(valid(active.previous));
      await switchTo(active.previous);
    } else {
      phase = "archive";
      try {
        extract(req);
      } finally {
        if (valid(req.id)) rmSync(join(dir, req.id + ".tgz"), { force: true });
      }
      phase = "startup";
      await switchTo(req.id);
    }
    save(join(dir, "result.json"), {
      ticket: req.ticket,
      ok: true,
      current: active.current,
    });
    console.log("Version active", active.current);
    phase = "cleanup";
    // Keep the two most recent inactive builds in addition to the rollback target.
    const unused = readdirSync(".")
      .filter(
        (x) =>
          valid(x) &&
          x.startsWith("release-") &&
          ![active.current, active.previous].includes(x),
      )
      .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
    for (const x of unused.slice(2)) rmSync(x, { recursive: true });
  } catch (e) {
    if (phase !== "cleanup")
      save(join(dir, "result.json"), {
        ticket: req?.ticket,
        ok: false,
        current: active.current,
        reason: e.message === "dependencies" ? "dependencies" : phase,
      });
    console.error("Incident de publication", phase, e.code ?? e.name);
  }
}
