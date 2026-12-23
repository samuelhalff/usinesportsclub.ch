import { path } from "@/lib/club";
export default function Missing() {
  return (
    <main id="decouvrir" className="row">
      <h1>Page introuvable</h1>
      <a className="line" href={path()}>
        Retour à l’accueil
      </a>
    </main>
  );
}
