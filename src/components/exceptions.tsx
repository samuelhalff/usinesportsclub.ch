import { club } from "@/lib/club";
import { t, en } from "@/lib/locale";
export function Exceptions({ full = false, showHorizon = true }: { full?: boolean; showHorizon?: boolean }) {
  const key = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });
  const today = key.format(new Date());
  const horizon = key.format(Date.now() + 60 * 86400000);
  const visible = club.closures.filter(
    ({ from, to }) => to >= today && (full || from <= horizon),
  );
  if (!visible.length) return null;
  const format = new Intl.DateTimeFormat(en ? "en-GB" : "fr-CH", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Zurich",
  });
  const day = (iso: string) =>
    format
      .format(new Date(iso + "T12:00:00Z"))
      .replace(/^1 /, en ? "1 " : "1er ");
  return (
    <div className="exceptions">
      {showHorizon && !full && visible.length < club.closures.filter(({ to }) => to >= today).length && (
        <span>{t("Fermetures dans les 60 prochains jours", "Closures in the next 60 days")}</span>
      )}
      {visible.map(({ from, to }) => (
        <span key={from}>
          {from === to
            ? t("Fermé le ", "Closed on ") + day(from)
            : t("Fermé du ", "Closed from ") +
              day(from) +
              t(" au ", " to ") +
              day(to) +
              t(" inclus", " inclusive")}
        </span>
      ))}
    </div>
  );
}
