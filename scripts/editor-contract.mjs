import assert from "node:assert/strict";
import { faq as french } from "../src/lib/guide.ts";
import { faq as english } from "../src/i18n/guide.en.ts";
import { readFaq, previewFaq, draftFaq } from "../integration/app/editor.mjs";
const source = french.map((row, i) => [row, english[i]]);
const baseline = structuredClone(source);
const manager = { me: { id: 7, roles: ["direction"] } };
const list = readFaq(manager, source);
assert.equal(new Set(list.map((r) => r.id)).size, source.length);
const { id, revision } = list[0];
const input = {
  id,
  revision,
  fr: "Merci de contacter la réception.",
  en: "Please contact reception.",
};
for (const fn of [readFaq, previewFaq, draftFaq]) {
  for (const roles of [[], ["coach"], ["responsable"]])
    assert.throws(
      () => fn({ me: { id: 2, roles } }, source, input),
      /direction/,
    );
}
for (const bad of [
  { fr: "<strong>HTML</strong>" },
  { fr: list[0].fr },
  { en: "pay CHF 100" },
  { en: "https://example.org" },
  { id: "missing" },
  { revision: "old" },
])
  assert.throws(() => draftFaq(manager, source, { ...input, ...bad }));
const diff = previewFaq(manager, source, input);
const result = draftFaq(manager, source, input);
assert.deepEqual(result.after, diff.after);
assert.equal(result.before.en, english[0][1]);
assert.equal(result.actor, 7);
assert.equal(result.draftId, draftFaq(manager, source, input).draftId);
assert.deepEqual(source, baseline);
const changed = structuredClone(source);
changed[0][0][1] += "!";
assert.throws(() => draftFaq(manager, changed, input), /périmée/);
console.log(
  source.length,
  "paires de FAQ, lecture, aperçu et brouillon. Rôles simulés, contenu refusé, versions périmées, intégrité de la source et identifiant stable vérifiés. Aucun enregistrement distant.",
);

// Test the three staff adapters without installing or connecting the app.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
const kit = {
  direction: (roles) => roles.includes("direction"),
  tool: (spec) => spec,
};
const dependencies = {
  "server-only": {},
  zod: createRequire(import.meta.url)("next/dist/compiled/zod"),
  "@/lib/mcp-staff-kit": kit,
  "./editor.mjs": { draftFaq, readFaq, previewFaq },
};
const code = ts.transpileModule(
  readFileSync("integration/app/mcp-site-editor.ts", "utf8"),
  {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    },
  },
).outputText;
const adapter = {};
new Function("require", "exports", code)((key) => dependencies[key], adapter);
const log = [];
const [read, compare, save] = adapter.siteEditor(
  async () => source,
  async (draft) => log.push(draft),
);
for (const method of [read, compare, save]) {
  assert.equal(method.qui(["direction"]), true);
  assert.equal(method.qui(["coach"]), false);
  await assert.rejects(
    method.faire(input, { me: { id: 8, roles: ["coach"] } }),
    /direction/,
  );
}
assert.deepEqual(await read.faire({}, manager), list);
assert.deepEqual(await compare.faire(input, manager), diff);
assert.equal((await save.resume(input, manager)).lignes.length, 2);
assert.throws(() => save.schema.parse({ ...input, publish: true }));
await assert.rejects(
  save.faire({ ...input, revision: "old" }, manager),
  /périmée/,
);
assert.equal(log.length, 0);
assert.deepEqual(await save.faire(save.schema.parse(input), manager), {
  brouillon: result.draftId,
  publie: false,
});
assert.equal(log.length, 1);
console.log(
  "Trois outils MCP simulés, schéma Zod, confirmation, refus, brouillon en mémoire uniquement.",
);
