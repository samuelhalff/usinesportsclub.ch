import { t } from "@/lib/locale";
import { terms } from "@infra/prices.mjs";
import { windows } from "@/lib/off-peak";

// Catalogue du club, lecture MCP le 23 décembre 2026. Pas de montants ni de données membres.
const labels = windows.map(([from, to]) =>
  t(`de ${from} à ${to}`, `${from}–${to}`),
);
export const flexible = t("Sans engagement", "No minimum term");
function options(family: "FP" | "OP") {
  const keys = family === "FP" ? [...terms.FP, "open"] : terms.OP;
  return {
    family,
    keys,
    lengths: keys.map((key) => {
      if (key === "open") return flexible;
      if (key === "w1") return t("1 semaine", "1 week");
      const n = Number(key.slice(1));
      return t(`${n} mois`, `${n} month${n === 1 ? "" : "s"}`);
    }),
  };
}
const weekends = t(
  ". Le week-end, aux heures d’ouverture du club.",
  ". All opening hours at weekends.",
);
export const memberships = [
  {
    title: "Full Peak",
    tag: t("Toute la journée", "All day"),
    hours:
      t(
        "Du lundi au vendredi, de 06:30 à 22:30",
        "Monday to Friday, 06:30–22:30",
      ) + weekends,
    ...options("FP"),
  },
  {
    title: "Off Peak",
    tag: t("En dehors des heures de pointe", "Outside peak hours"),
    hours:
      t("En semaine, ", "Weekdays, ") +
      labels.slice(0, -1).join(", ") +
      t(" et ", " and ") +
      labels.at(-1) +
      t(". Pour le week-end, confirmez votre accès avec la réception.", ". Confirm weekend access with reception."),
    ...options("OP"),
  },
];
