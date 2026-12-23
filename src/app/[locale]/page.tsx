import { sites, type RouteProps } from "@/i18n/sites";
export async function generateMetadata({ params }: RouteProps) {
  return sites[(await params).locale].meta();
}
export default async function Route({ params }: RouteProps) {
  const { Home } = sites[(await params).locale];
  return <Home />;
}
