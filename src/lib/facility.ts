// Total club floor area confirmed by management, 23 December 2026.
// The studio offered for hire has its own, smaller area.
export const areaM2 = 1150;
export const clubArea = (lang: "fr" | "en") =>
  areaM2.toLocaleString(lang === "fr" ? "fr-FR" : "en-GB") + "\u00a0m²";
