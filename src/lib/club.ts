import { closedDays, closures } from "@/lib/calendar";
import { memberBooking } from "@infra/events.mjs";
import { routeFor } from "@/i18n/routes";
import { locale, t } from "./locale";
export const club = {
  name: "L’Usine",
  origin: "https://www.usinesportsclub.ch",
  street: "Rue Bovy-Lysberg 3–5",
  city: "1204 Genève",
  phone: "022 319 60 30",
  email: "reception@usinesportsclub.ch",
  appPrivacy: "https://app.usinesportsclub.ch/confidentialite",
  book: memberBooking,
  shop: "https://app.usinesportsclub.ch/compte/boutique?vue=abonnements",
  android:
    "https://play.google.com/store/apps/details?id=ch.usinesportsclub.app",
  app:
    "https://apps.apple.com/ch/app/lusine-sports-club/id6818196144?l=" + locale,
  insta: "https://www.instagram.com/lusinesportsclub_geneve/",
  spaWeek: ["07:30", "22:00"],
  closed: closedDays,
  closures,
  hours: [
    [
      t("Lundi au vendredi", "Monday to Friday"),
      "06:30",
      "22:30",
      "Monday Tuesday Wednesday Thursday Friday",
    ],
    [t("Samedi", "Saturday"), "09:00", "20:00", "Saturday"],
    [t("Dimanche", "Sunday"), "09:00", "18:00", "Sunday"],
  ],
};
export const internationalPhone = "+41 " + club.phone.slice(1);
export const tel = "tel:" + internationalPhone.replaceAll(" ", "");
export const write = (topic: string) =>
  "mailto:" +
  club.email +
  "?subject=" +
  encodeURIComponent(topic + " — " + club.name);
export const path = (slug = "", lang: "fr" | "en" = locale) =>
  "/" + lang + "/" + (slug ? routeFor(slug, lang) + "/" : "");
export const current = (slug: string) => club.origin + slug;
export const indexable = process.env.NEXT_PUBLIC_SITE_MODE === "official";
export const formsEnabled =
  process.env.NEXT_PUBLIC_SITE_MODE === "official" &&
  process.env.NEXT_PUBLIC_SITE_LEADS === "1"; // Activer uniquement avec la configuration serveur de production.

export const address = {
  "@type": "PostalAddress",
  streetAddress: club.street,
  addressLocality: "Genève",
  postalCode: "1204",
  addressCountry: "CH",
};
