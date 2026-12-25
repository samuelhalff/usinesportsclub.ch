"use client";
import { en } from "@/lib/locale";
import { path } from "@/lib/club";
export function Language({ slug }: { slug: string }) {
  const other = en ? "fr" : "en";
  const href = path(slug, other);
  return (
    <a
      className="language"
      href={href}
      hrefLang={other + "-CH"}
      lang={other}
      aria-label={
        en ? "FR · Voir cette page en français" : "EN · View this page in English"
      }
      onClick={(e) => {
        e.currentTarget.href = href + location.search + location.hash;
      }}
    >
      {other.toUpperCase()}
    </a>
  );
}
