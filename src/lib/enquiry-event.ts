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

// A retry keeps the identifier of the first attempt: its answer may have been lost after
// the request was saved. It keeps the campaign only while that campaign is still valid,
// and never gains one. Only an enquiry first sent with consent is measured: accepting
// while it travels must not create a lead that reception sees without its campaign.
export type Attempt = { id: string; campaign: string; measured: boolean };
export function nextAttempt(
  previous: Attempt | undefined,
  now: { campaign: string; measured: boolean },
  newId: () => string,
): Attempt {
  if (!previous) return { id: newId(), campaign: now.measured ? now.campaign : "", measured: now.measured };
  // An expired attribution can still yield an unassigned lead, but a different
  // active campaign must never receive credit for the previous request.
  const measured = previous.measured && now.measured && (!now.campaign || previous.campaign === now.campaign);
  return { id: previous.id, campaign: measured ? now.campaign : "", measured };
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
