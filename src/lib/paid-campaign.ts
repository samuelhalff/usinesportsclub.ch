// Only known, deliberately published campaign URLs can be attributed.
export const pilots = {
  usine_search_jan2027: ["google"],
  usine_meta_jan2027: ["instagram", "facebook"],
} as const;
type PilotName = keyof typeof pilots;
export type Pilot = { name: PilotName; source: string; content: string };
const contents = ["club", "essai", "cours", "abonnement", "architecture", "wellness", "routine"];
export function parsePilot(search: string): Pilot | null {
  const params = new URLSearchParams(search);
  const one = (key: string) => {
    const values = params.getAll(key);
    return values.length === 1 ? values[0] : "";
  };
  const name = one("utm_campaign");
  const source = one("utm_source");
  if (!Object.hasOwn(pilots, name) || one("utm_medium") !== "cpc") return null;
  if (!(pilots[name as PilotName] as readonly string[]).includes(source)) return null;
  const content = one("utm_content");
  return { name: name as PilotName, source, content: contents.includes(content) ? content : "" };
}
// A campaign explains an enquiry for 24 hours after the visitor arrived, never longer.
const lifetime = 24 * 3600000;
export type DatedPilot = Pilot & { at: number };
export const current = (at: unknown, now: number) =>
  typeof at === "number" && at <= now && now - at < lifetime;
export const samePilot = (a: Pilot, b: Pilot | null) =>
  a.name === b?.name && a.source === b.source && a.content === b.content;
export function restorePilot(value: string | null, now: number): DatedPilot | null {
  if (!value) return null;
  try {
    const data = JSON.parse(value);
    if (!current(data.at, now)) return null;
    const params = new URLSearchParams({
      utm_campaign: data.name,
      utm_source: data.source,
      utm_medium: "cpc",
      utm_content: data.content,
    });
    const pilot = parsePilot(params.toString());
    return pilot && { ...pilot, at: data.at };
  } catch {
    return null;
  }
}
// Every part comes from the closed lists above. Reception reads this in Odoo.
export function pilotLabel({ name, source, content }: Pilot) {
  return "Origine déclarée par le lien publicitaire : " + [name, source, content].filter(Boolean).join(" / ");
}
export function labelledSummary(summary: string, label: string) {
  const value = [summary, label].filter(Boolean).join("\n\n");
  // The receiving application accepts summary up to 1500 characters.
  return value.length <= 1500 ? value : summary;
}
