// Closed vocabularies. Nothing typed by a visitor can reach analytics through them.
const leadTypes = {
  contact: "general",
  visite: "visit",
  essai: "trial",
  tarifs: "membership",
  reformer: "reformer",
  entreprises: "corporate",
  location: "venue",
  partenariat: "partnership",
} as const;
export type LeadType =
  | (typeof leadTypes)[keyof typeof leadTypes]
  | "coaching"
  | "class"
  | "other";
export function leadType(topic: string): LeadType {
  if (Object.hasOwn(leadTypes, topic)) return leadTypes[topic as keyof typeof leadTypes];
  if (/^coaching(\/|$)/.test(topic)) return "coaching";
  if (/^cours(\/|$)/.test(topic)) return "class";
  return "other";
}

export type ErrorReason =
  | "conflict"
  | "invalid"
  | "rate_limited"
  | "unavailable"
  | "rejected"
  | "timeout"
  | "network";
export function statusReason(status: number): ErrorReason {
  if (status === 409) return "conflict";
  if (status === 422) return "invalid";
  if (status === 429) return "rate_limited";
  return status >= 500 ? "unavailable" : "rejected";
}
export function failureReason(error: unknown): ErrorReason {
  return error instanceof Error && error.name === "TimeoutError" ? "timeout" : "network";
}
