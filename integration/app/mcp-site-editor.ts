// Proposed integration in apps/web/src/lib next to mcp-staff-kit.
import "server-only";
import * as z from "zod";
import { direction, tool, type StaffTool } from "@/lib/mcp-staff-kit";
import { draftFaq, readFaq, previewFaq } from "./editor.mjs";

type Source = Array<[string[], string[]]>;
export function siteEditor(
  source: () => Promise<Source>,
  saveDraftIfCurrent: (draft: ReturnType<typeof draftFaq>) => Promise<void>,
): StaffTool[] {
  const schema = z
    .object({
      id: z.string().regex(/^[a-f0-9]{16}$/),
      revision: z.string().regex(/^[a-f0-9]{64}$/),
      fr: z.string().min(8).max(480),
      en: z.string().min(8).max(480),
    })
    .strict();
  return [
    tool({
      nom: "site_faq",
      titre: "Lire la FAQ",
      description: "Questions, réponses et versions du site FR et EN.",
      schema: z.object({}),
      qui: direction,
      faire: async (_, ctx) => readFaq(ctx, await source()),
    }),
    tool({
      nom: "site_faq_apercu",
      titre: "Comparer les réponses",
      description: "Afficher les changements sans enregistrer.",
      schema,
      qui: direction,
      faire: async (input, ctx) => previewFaq(ctx, await source(), input),
    }),
    tool({
      nom: "site_faq_brouillon",
      titre: "Préparer un brouillon de FAQ",
      description: "Enregistrer un brouillon bilingue. Aucune publication.",
      schema,
      qui: direction,
      resume: async (input, ctx) => {
        const { before, after } = previewFaq(ctx, await source(), input);
        return {
          titre: "Préparer un brouillon de FAQ",
          lignes: [before.fr + " → " + after.fr, before.en + " → " + after.en],
        };
      },
      faire: async (input, ctx) => {
        const draft = draftFaq(ctx, await source(), input);
        await saveDraftIfCurrent(draft);
        return { brouillon: draft.draftId, publie: false };
      },
    }),
  ];
}
