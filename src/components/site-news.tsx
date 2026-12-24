"use client";
import { useEffect, useRef, useState } from "react";

type Announcement = {
  id: string;
  text: string;
  format: "popup" | "bandeau";
  start: number;
  end: number;
};
export function SiteNews({ locale }: { locale: string }) {
  const [news, set] = useState<Announcement | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const dismissed = useRef(false);
  const label = locale === "fr" ? "Information du club" : "Club notice";
  useEffect(() => {
    const raw = document.getElementById("site-news")?.dataset.news;
    if (!raw) return;
    const a: Announcement = JSON.parse(decodeURIComponent(raw));
    let timer: number;
    function check() {
      window.clearTimeout(timer);
      const now = Date.now();
      try {
        if (localStorage.getItem("usine-news") === a.id)
          dismissed.current = true;
      } catch {}
      if (dismissed.current || now >= a.end) {
        set(null);
        return;
      }
      set(now >= a.start ? a : null);
      timer = window.setTimeout(
        check,
        Math.min(86400000, (now < a.start ? a.start : a.end) - now),
      );
    }
    check();
    window.addEventListener("pageshow", check);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", check);
    };
  }, []);
  useEffect(() => {
    if (news?.format === "popup") dialog.current?.showModal();
  }, [news]);
  function close() {
    if (!news) return;
    dismissed.current = true;
    try {
      localStorage.setItem("usine-news", news.id);
    } catch {}
    dialog.current?.close();
    set(null);
  }
  const body = news && (
    <>
      <div>
        <strong>{label}</strong>
        <p>{news.text}</p>
      </div>
      <button
        type="button"
        onClick={close}
        aria-label={locale === "fr" ? "Fermer" : "Close"}
      >
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <path d="m5 5 14 14M19 5 5 19" />
        </svg>
      </button>
    </>
  );
  return (
    <>
      <span id="site-news" hidden suppressHydrationWarning />
      {news &&
        (news.format === "popup" ? (
          <dialog
            aria-label={label}
            ref={dialog}
            className="siteNews"
            onCancel={close}
          >
            {body}
          </dialog>
        ) : (
          <aside className="siteNews" aria-label={label}>
            {body}
          </aside>
        ))}
    </>
  );
}
