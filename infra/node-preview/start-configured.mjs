// Dedicated entry point for the official Infomaniak build with both integrations.
import { lstatSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import manifest from "./manifest.json" with { type: "json" };

if (!manifest.official || !manifest.leads || !manifest.editor)
  throw new Error("Export officiel avec formulaires et édition requis.");

const dir = join(homedir(), ".usine-private");
function checkPrivate(file, directory = false) {
  const stat = lstatSync(file);
  if (
    !(directory ? stat.isDirectory() : stat.isFile()) ||
    stat.uid !== process.getuid() ||
    (stat.mode & 0o077) !== 0
  )
    throw new Error("Droits insuffisamment restrictifs sur la configuration.");
}
checkPrivate(dir, true);
for (const name of ["lead.env", "editor.env"]) {
  const file = join(dir, name);
  checkPrivate(file);
  process.loadEnvFile(file);
}
const {
  SITE_LEAD_SECRET: lead,
  SITE_EDITOR_SECRET: editor,
  SITE_EDITOR_DIR: data,
} = process.env;
if (
  !/^[a-f0-9]{64}$/.test(lead ?? "") ||
  !/^[a-f0-9]{64}$/.test(editor ?? "") ||
  lead === editor ||
  !data ||
  realpathSync(data) !== join(realpathSync(dir), "editor")
)
  throw new Error("Configuration du CRM ou de l’édition invalide.");
checkPrivate(data, true);
await import("./server.mjs");
