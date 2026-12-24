"use client";
import { useEffect, useRef, useState } from "react";

type Announcement = {
  id: string;
  event?: string;
  text: string;
  format: "popup" | "bandeau";
  start: number;
  end: number;
};
export function SiteNews({ locale }: { locale: string }) {
  const [news, set] = useState<Announcement | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ pointer: number; y: number } | null>(null);
  const dismissed = useRef(new Set<string>());
  const refresh = useRef<() => void>(() => {});
  const label = locale === "fr" ? "Information du club" : "Club notice";
  useEffect(() => {
    const raw = document.getElementById("site-news")?.dataset.news;
    if (!raw) return;
    const notices: Announcement[] = JSON.parse(decodeURIComponent(raw));
    let timer: number;
    function check() {
      window.clearTimeout(timer);
      const now = Date.now();
      const a = notices.find((item) => {
        if (item.end <= now || dismissed.current.has(item.id)) return false;
        try {
          return (
            localStorage.getItem("usine-news-" + item.id) !== "closed" &&
            localStorage.getItem("usine-news") !== item.id
          );
        } catch {
          return true;
        }
      });
      if (!a) {
        set(null);
        return;
      }
      set(now >= a.start ? a : null);
      timer = window.setTimeout(
        check,
        Math.min(86400000, (now < a.start ? a.start : a.end) - now),
      );
    }
    refresh.current = check;
    window.addEventListener("storage", check);
    check();
    window.addEventListener("pageshow", check);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("storage", check);
    };
  }, []);
  useEffect(() => {
    if (news?.format === "popup" && dialog.current) {
      dialog.current.showModal();
      dialog.current.focus({ preventScroll: true });
    }
  }, [news]);
  function close() {
    if (!news) return;
    dismissed.current.add(news.id);
    try {
      localStorage.setItem("usine-news-" + news.id, "closed");
    } catch {}
    dialog.current?.close();
    refresh.current();
  }
  function resetDrag() {
    drag.current = null;
    dialog.current?.style.removeProperty("--pull");
  }
  const body = news && (
    <>
      <div>
        <strong>{label}</strong>
        <p>{news.text}</p>
        {news.event && (
          <a
            className={news.format === "popup" ? "cta" : "line"}
            href={
              (locale === "fr" ? "/fr/agenda/" : "/en/events/") +
              "#" +
              news.event
            }
            onClick={close}
          >
            {locale === "fr" ? "Voir l’événement" : "View event"}
          </a>
        )}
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
            onClick={(e) => {
              if (e.target !== e.currentTarget) return;
              const rect = e.currentTarget.getBoundingClientRect();
              if (
                e.clientY < rect.top ||
                e.clientX < rect.left ||
                e.clientX > rect.right
              )
                close();
            }}
          >
            <div
              className="newsGrip"
              aria-hidden="true"
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { pointer: e.pointerId, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (drag.current?.pointer !== e.pointerId) return;
                dialog.current?.style.setProperty(
                  "--pull",
                  Math.max(0, e.clientY - drag.current.y) + "px",
                );
              }}
              onPointerUp={(e) => {
                if (drag.current?.pointer !== e.pointerId) return;
                if (e.clientY - drag.current.y >= 56) close();
                resetDrag();
              }}
              onLostPointerCapture={resetDrag}
            />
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
