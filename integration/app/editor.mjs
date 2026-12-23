// The app owns authentication and storage. This module has no deployment privileges.
import { createHash } from "node:crypto";
const digest = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
function editorId(ctx) {
  const me = ctx?.me;
  if (
    !Number.isSafeInteger(me?.id) ||
    me.id <= 0 ||
    !Array.isArray(me.roles) ||
    !me.roles.includes("direction")
  )
    throw Error("Accès réservé à la direction.");
  return me.id;
}
function clean(text) {
  if (
    typeof text !== "string" ||
    text.trim().length < 8 ||
    text.length > 480 ||
    /[<>\x00-\x1f]|https?:|www\.|mailto:|\bCHF\b/i.test(text)
  )
    throw Error("Réponse attendue en texte simple, sans lien ni tarif.");
  return text.trim();
}
export function readFaq(ctx, source) {
  editorId(ctx);
  return source.map(([fr, en]) => ({
    id: digest([fr[0], en[0]]).slice(0, 16),
    questionFr: fr[0],
    questionEn: en[0],
    fr: fr[1],
    en: en[1],
    revision: digest([fr, en]),
  }));
}
export function previewFaq(ctx, source, input) {
  const actor = editorId(ctx);
  const row = readFaq(ctx, source).find((r) => r.id === input.id);
  if (!row || row.revision !== input.revision)
    throw Error("Version périmée ou question inconnue.");
  const before = { fr: row.fr, en: row.en };
  const after = { fr: clean(input.fr), en: clean(input.en) };
  if (before.fr === after.fr || before.en === after.en)
    throw Error("Modifier la réponse dans les deux langues.");
  return { id: row.id, revision: row.revision, actor, before, after };
}
export function draftFaq(ctx, source, input) {
  const draft = previewFaq(ctx, source, input);
  return {
    ...draft,
    draftId: digest(draft),
    createdAt: new Date().toISOString(),
  };
}
