const categories: Record<string, string> = {
  Tous: "All",
  Force: "Strength",
  Mobilité: "Mobility",
  Danse: "Dance",
};

export function translator(locale: "fr" | "en") {
  const en = locale === "en";
  const t = (fr: string, english: string) => (en ? english : fr);
  const categoryName = (key: string) => (en ? (categories[key] ?? key) : key);
  return { locale, en, t, categoryName };
}
