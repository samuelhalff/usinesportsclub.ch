import routes from "../src/i18n/routes.json" with { type: "json" };
export const link = (lang, id = "") =>
  "/" + lang + "/" + (id ? (lang === "en" ? routes[id] : id) + "/" : "");
