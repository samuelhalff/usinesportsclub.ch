"use client";

import { useEffect, useState } from "react";
import { genevaDate, upcomingClosures } from "@/lib/calendar";
import { t, en } from "@/lib/locale";

export function LiveExceptions({
  initialDate,
  full,
  showHorizon,
}: {
  initialDate: string;
  full: boolean;
  showHorizon: boolean;
}) {
  const [today, setToday] = useState(initialDate);
  useEffect(() => {
    const refresh = () => setToday(genevaDate());
    refresh();
    // Update across Geneva midnight and when returning to a suspended tab.
    const interval = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const visible = upcomingClosures(today, full);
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
      {showHorizon && !full && visible.length < upcomingClosures(today, true).length && (
        <span>{t("Fermetures dans les 60 prochains jours", "Closures in the next 60 days")}</span>
      )}
      {visible.map(({ from, to }) => (
        <span key={from} data-closure-from={from}>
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
