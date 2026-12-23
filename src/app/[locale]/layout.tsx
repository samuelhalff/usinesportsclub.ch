import Shell from "../shell";
export { viewport } from "../shell";
export const dynamicParams = false;
export const generateStaticParams = () =>
  ["fr", "en"].map((locale) => ({ locale }));
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  return <Shell locale={(await params).locale}>{children}</Shell>;
}
