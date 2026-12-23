import Shell from "../shell";
export { viewport } from "../shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell locale="fr">{children}</Shell>;
}
