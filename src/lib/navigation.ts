import { path } from "@/lib/club";
import { get } from "@/lib/pages";
import { t } from "@/lib/locale";

function entry(id: string, label = get(id).name, anchor = "") {
  return { id, label, href: path(id) + (anchor ? "#" + anchor : "") };
}
function section(
  id: string,
  photo: string,
  links: ReturnType<typeof entry>[],
  label = get(id).name,
) {
  return { ...entry(id, label), photo, links };
}
export const navigation = [
  section("le-club", "comptoir", [
    entry("le-club", t("Découvrir le club", "Discover the club")),
    entry("le-club", t("Les espaces", "Spaces"), "espaces"),
    entry("equipe", t("Les coachs", "Our coaches")),
    entry("partenaires"),
    entry("agenda"),
    entry("journal"),
  ]),
  section("cours", "cycling", [
    entry("cours", t("Toutes les disciplines", "All classes")),
    entry("cours/reformer", "Pilates Reformer"),
    entry("contact", t("Essayer un cours", "Try a class"), "essai"),
  ]),
  section("coaching", "groupe", [
    entry("coaching", t("Les formats de coaching", "Training options")),
    entry("coaching/individuel"),
    entry("coaching/petit-groupe"),
    entry("coaching/running"),
    entry("coaching/bilan"),
  ]),
  section("bien-etre", "sauna", [
    entry("bien-etre", t("Le spa", "The spa")),
    entry("bien-etre", t("Sauna et hammam", "Sauna and steam room"), "spa"),
    entry("bien-etre", t("Tous les soins", "All treatments"), "soins"),
    entry("bien-etre/kobido"),
    entry("bien-etre/cupping"),
  ]),
  section("abonnements", "plateau", [
    entry("abonnements", t("Comparer les formules", "Compare memberships")),
    entry("abonnements", t("Avantages inclus", "What’s included"), "avantages"),
    entry("entreprises"),
    entry("location"),
  ]),
  section("planning", "", []),
];
export const practical = [
  entry("application", t("L’application", "The app")),
  entry("contact", t("Accès et horaires", "Getting here & hours")),
  entry("faq"),
];
export const legal = [entry("mentions-legales"), entry("conditions-generales")];
export type NavSection = (typeof navigation)[number];
export type NavEntry = (typeof practical)[number];
