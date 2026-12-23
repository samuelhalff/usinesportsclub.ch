import { Home } from "@/components/sections";
import { Interior } from "@/components/interior";
import { get } from "@/lib/pages";
import { meta } from "@/lib/seo";
import { Home as EnglishHome } from "@/generated/en/components/sections";
import { Interior as EnglishInterior } from "@/generated/en/components/interior";
import { get as englishPage } from "@/i18n/pages.en";
import { meta as englishMeta } from "@/generated/en/lib/seo";
export const sites = {
  fr: { Home, Interior, get, meta },
  en: {
    Home: EnglishHome,
    Interior: EnglishInterior,
    get: englishPage,
    meta: englishMeta,
  },
};
export type RouteProps = {
  params: Promise<{ locale: keyof typeof sites; slug: string[] }>;
};
