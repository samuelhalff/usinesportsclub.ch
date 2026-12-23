import { routeFor, idFor } from "@/i18n/routes";
import { sites, type RouteProps } from "@/i18n/sites";
import { pages } from "@/lib/pages";
export const dynamicParams = false;
export const generateStaticParams = ({
  params,
}: {
  params: { locale: string };
}) => pages.map((p) => ({ slug: routeFor(p.slug, params.locale).split("/") }));
export async function generateMetadata({ params }: RouteProps) {
  const { locale, slug } = await params;
  const { meta, get } = sites[locale];
  return meta(get(idFor(slug.join("/"), locale)));
}
export default async function Route({ params }: RouteProps) {
  const { locale, slug } = await params;
  const { Interior, get } = sites[locale];
  return <Interior p={get(idFor(slug.join("/"), locale))} />;
}
