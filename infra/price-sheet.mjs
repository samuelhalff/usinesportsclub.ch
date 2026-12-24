import { maxAgeMs, validateRates, terms, offPeakWindows } from "./prices.mjs";

export const joiningFee = 99;
const money = (cents, en) =>
  new Intl.NumberFormat(en ? "en-CH" : "fr-CH").format(cents / 100) + " CHF";

// Only validated integers, enum values and our own labels reach the markup.
export function priceSheet(rates, en, service) {
  const order = (o) => terms[o.family].indexOf(o.unit[0] + o.duration);
  const sorted = [...rates.offers].sort((a,b) => a.family.localeCompare(b.family) || order(a) - order(b));
  const windows = offPeakWindows.map(pair => pair.join("–")).join(", ");
  const offers = sorted.map(({ family, unit, duration, cents }) => {
    const plan = family === "FP" ? "Full Peak" : "Off Peak";
    const term =
      duration +
      " " +
      (unit === "week"
        ? en
          ? "week"
          : "semaine"
        : en
          ? duration === 1
            ? "month"
            : "months"
          : "mois");
    return {
      "@type": "Offer",
      name: plan + " · " + term,
      price: (cents / 100).toFixed(2),
      priceCurrency: "CHF",
      description: (en
        ? `Upfront price. A CHF ${joiningFee} joining fee applies to new members. `
        : `Prix en un paiement. Ajouter ${joiningFee} CHF à la première inscription. `) +
        (family === "FP"
          ? (en ? "Access during club opening hours." : "Accès aux heures d’ouverture du club.")
          : (en ? `Weekdays: ${windows}. Confirm weekend access with reception.`
                : `En semaine : ${windows}. Accès du week-end à confirmer avec la réception.`)),
      url: service.split("#")[0],
    };
  });
  // Both plans include m12 in the validated catalogue, in no guaranteed order.

  const annual = ["FP", "OP"].map((family) => {
    const rate = rates.offers.find(
      (o) => o.family === family && o.unit === "month" && o.duration === 12,
    );
    const name = family === "FP" ? "Full Peak" : "Off Peak";
    return `<div>${name}<strong>${money(rate.cents, en)}</strong><span>${en ? "With joining fee" : "Avec inscription"}<br>${money(rate.cents + joiningFee * 100, en)}</span></div>`;
  });
  const table =
    '<div class="annualRates"><p>' +
    (en ? "12 months · paid upfront" : "12 mois · en un paiement") +
    "</p>" + annual.join("") + "</div>" +
    '<details class="rateSheet"><summary>' +
    (en ? "Compare all upfront prices" : "Comparer les tarifs en un paiement") +
    "</summary><table><caption>" +
    (en
      ? "Total for the term, excluding joining fees"
      : "Total pour la durée, hors frais d’inscription") +
    "</caption><tbody>" +
    offers
      .map(
        (o) =>
          '<tr><th scope="row">' +
          o.name +
          "</th><td>" +
          money(Math.round(Number(o.price) * 100), en) +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></details>";
  return {
    table,
    graph: {
      "@context": "https://schema.org",
      "@type": "Service",
      "@id": service,
      offers,
    },
  };
}
export function renderRates(html, data, now) {
  const nodes = JSON.parse(
    html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1],
  )["@graph"];
  const id = nodes.find((n) => n["@type"] === "Service")["@id"];
  const rates = validateRates(data, now);
  const remaining = maxAgeMs - (now - Date.parse(rates.updated));
  const { table, graph } = priceSheet(
    rates,
    html.includes('<html lang="en-CH"'),
    id,
  );
  const en = html.includes('<html lang="en-CH"');
  return html
    .replace(/(<div [^>]*data-plan="(FP|OP)">)[^<]*(<\/div>)/g, (_, open, family, close) => {
      const rate = rates.offers.find(o => o.family === family && o.unit === "month" && o.duration === 12);
      return open + money(rate.cents, en) + (en ? " paid upfront" : " en une fois") + close;
    })
    .replace(
      '<div class="initialRates"></div>',
      () => `<div class="initialRates" data-ttl="${remaining}">${table}</div>`,
    )
    .replace(
      "</head>",
      () =>
        '<script type="application/ld+json" id="rate-data">' +
        JSON.stringify(graph).replaceAll("<", "\\u003c") +
        "</script></head>",
    );
}
