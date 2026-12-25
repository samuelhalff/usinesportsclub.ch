// Plages par défaut de l’application. Seule l’application décide des droits individuels.
// The club brochure sets the defaults. An individual contract can differ.
export const weekendAccess = en => en
  ? "The club brochure lists all opening hours at weekends and on Geneva public holidays. Check your contract with reception."
  : "La plaquette du club prévoit l’accès aux heures d’ouverture le week-end et les jours fériés genevois. Vérifiez votre contrat avec la réception.";
export const offPeakWindows = [
  ["06:30", "12:00"],
  ["14:00", "17:30"],
  ["20:30", "22:30"],
];
// Version 1. No estimates, payment plans, user-specific prices or free-text fields.
export const terms = {
  FP: ["m12", "m6", "m3", "m1", "w1"],
  OP: ["m12", "m6", "m3", "m1"],
};
// updated is the UTC snapshot time at the app, not the last price change.
export const maxAgeMs = 600000;
export function validateRates(data, now) {
  if (
    !data ||
    data.version !== 1 ||
    data.currency !== "CHF" ||
    typeof data.updated !== "string" ||
    !Array.isArray(data.offers) ||
    data.offers.length !== terms.FP.length + terms.OP.length
  )
    throw Error("Invalid catalogue");
  const age = now - Date.parse(data.updated);
  if (!(age >= 0 && age < maxAgeMs)) throw Error("Expired catalogue");
  const seen = new Set();
  const offers = data.offers.map(({ family, unit, duration, cents }) => {
    if (
      (family !== "FP" && family !== "OP") ||
      (unit !== "week" && unit !== "month") ||
      !Number.isInteger(duration) ||
      !Number.isSafeInteger(cents) ||
      cents <= 0 ||
      cents > 10000000
    )
      throw Error("Invalid offer");
    const key = unit[0] + duration;
    if (!terms[family].includes(key) || seen.has(family + key))
      throw Error("Unexpected duration");
    seen.add(family + key);
    return { family, unit, duration, cents };
  });
  return {
    version: 1,
    currency: "CHF",
    updated: new Date(Date.parse(data.updated)).toISOString(),
    offers,
  };
}

export function priceReader(request = fetch, clock = Date.now) {
  let active,
    retry = 0,
    latest = 0;
  async function update() {
    const response = await request(
      "https://app.usinesportsclub.ch/api/public/tarifs",
      {
        credentials: "omit",
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(2500),
      },
    );
    if (!response.ok) throw Error("Catalogue unavailable");
    const data = validateRates(await response.json(), clock());
    const stamp = Date.parse(data.updated);
    if (stamp < latest) throw Error("Older catalogue");
    latest = stamp;
    return data;
  }
  return async () => {
    if (!active || clock() >= retry) {
      retry = Infinity;
      active = update()
        .then((data) => {
          retry = Math.min(
            clock() + 120000,
            Date.parse(data.updated) + maxAgeMs,
          );
          return data;
        })
        .catch(() => {
          retry = clock() + 60000;
          throw Error("No verified prices");
        });
    }
    return validateRates(await active, clock());
  };
}
