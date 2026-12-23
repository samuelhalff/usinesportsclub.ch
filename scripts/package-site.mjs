import { launchConfig, aliasConfig } from "./launch-server.mjs";
import {
  cpSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readFileSync,
} from "node:fs";
import { join, resolve, relative, isAbsolute } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
export function packageSite(dir, target) {
  const rel = relative(process.cwd(), resolve(target));
  assert(
    rel.startsWith("../") && isAbsolute(target) && !existsSync(target),
    "Use a new absolute directory outside this checkout",
  );
  const config = launchConfig(dir);
  assert(
    config.includes("location = /api/contact") &&
      config.includes("location @static_schedule"),
  );
  assert(
    !readFileSync(join(dir, "fr/contact/index.html"), "utf8").includes(
      "actualForm",
    ),
  );
  mkdirSync(target);
  cpSync(dir, join(target, "public"), {
    recursive: true,
    filter: (path) => !/\/(planning|tarifs)\.json$/.test(path),
  });
  writeFileSync(join(target, "default.conf"), config);
  writeFileSync(join(target, "legacy-host.conf"), aliasConfig(dir));
  cpSync("infra/production.yml", join(target, "compose.yml"));
  for (const name of ["events", "live", "planning", "prices", "price-sheet"])
    cpSync("infra/" + name + ".mjs", join(target, "relay", name + ".mjs"));
  execFileSync("docker", ["compose", "config", "--quiet"], {
    cwd: target,
    env: {
      ...process.env,
      CONTACT_IMAGE: "example.invalid/contact:test",
      SMTP_HOST: "example.invalid",
      SMTP_USER: "test@example.invalid",
      SMTP_PASSWORD_FILE: "/run/secrets/example",
    },
  });
  console.log(
    "Lot isolé vérifié, Compose valide, aucun prix ou planning statique. Aucune activation.",
  );
}
