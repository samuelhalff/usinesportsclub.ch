// Run on the hosting account from the npm start directory, once per installation.
// Keep the currently served build for the first supervised launch.
import {
  readFileSync,
  existsSync,
  writeFileSync,
  copyFileSync,
  mkdirSync,
  cpSync,
} from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const pkg = JSON.parse(readFileSync("package.json"));
const current = pkg.scripts.start.match(
  /^node (candidate-[0-9a-f]{8})\/start-configured\.mjs$/,
)?.[1];
assert(current && existsSync(join(current, "start-configured.mjs")));
const dir = ".deploy";
assert(!existsSync(dir), "Déjà installé ou préparation incomplète");
const file = new URL("server.mjs", import.meta.url);
const source = readFileSync(file);
assert(source.includes("X-Usine-Release"));
const live = readFileSync(join(current, "server.mjs"));
assert.equal(
  createHash("sha256").update(live).digest("hex"),
  process.argv[2],
  "Serveur de départ inattendu",
);
const id =
  "release-" +
  createHash("sha256")
    .update(current)
    .update(source)
    .digest("hex")
    .slice(0, 40) +
  "-0-0";
assert(!existsSync(id));
mkdirSync(dir, { mode: 0o700 });
cpSync(current, id, { recursive: true });
copyFileSync(file, join(id, "server.mjs"));
copyFileSync(
  new URL("supervise.mjs", import.meta.url),
  join(dir, "supervise.mjs"),
);
copyFileSync("package.json", join(dir, "package.backup.json"));
writeFileSync(join(dir, "state.json"), JSON.stringify({ current: id }), {
  mode: 0o600,
});
pkg.scripts.start = "node .deploy/supervise.mjs";
writeFileSync(
  join(dir, "package.ready.json"),
  JSON.stringify(pkg, null, 2) + "\n",
);
console.log(
  "Préparation terminée",
  id,
  ". Tester avant de remplacer package.json.",
);
