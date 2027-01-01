// Random per-tab identifier. It carries no device, member or advertising data.
export type Session = { id: string; start: number; last: number };
const idle = 30 * 60000;
const longest = 24 * 3600000;
const uuid7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// PostHog only accepts a UUIDv7 as $session_id. Browsers do not provide one.
export function uuidv7(now: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  bytes[0] = (bytes[0] & 0x0f) | 0x70;
  bytes[2] = (bytes[2] & 0x3f) | 0x80;
  const hex =
    now.toString(16).padStart(12, "0") +
    [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

// Continue the saved session, or start another after 30 idle minutes or 24 hours.
export function continueSession(saved: string | null, now: number): Session {
  try {
    const { id, start, last } = JSON.parse(saved || "null");
    if (
      typeof id === "string" && uuid7.test(id) &&
      Number.isFinite(start) && Number.isFinite(last) &&
      start <= last && last <= now &&
      now - last < idle && now - start < longest
    )
      return { id, start, last: now };
  } catch {}
  return { id: uuidv7(now), start: now, last: now };
}
