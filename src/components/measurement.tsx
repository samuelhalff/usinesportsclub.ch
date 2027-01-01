"use client";
import { useEffect, useState } from "react";
import {
  action,
  allowed,
  choose,
  choices,
  enable,
  forgetMeasurement,
  globalPrivacyControl,
  measuring,
  preference,
  record,
  posthog,
  syncChoice,
} from "@/lib/measurement";
import { t } from "@/lib/locale";
import { path } from "@/lib/club";
export function Measurement() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!allowed()) return;
    if (globalPrivacyControl()) {
      forgetMeasurement();
      return;
    }
    setReady(true);
    const start = () => {
      const p = preference();
      setOpen(p === null);
      if (p) enable();
      else forgetMeasurement();
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start);
    function click(e: MouseEvent) {
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      if (!a || !a.href || e.defaultPrevented) return;
      const event = action(new URL(a.href));
      if (event)
        record(
          event,
          a.closest("footer")
            ? "footer"
            : a.closest("header,nav")
              ? "menu"
              : "body",
        );
    }
    const sync = () => {
      syncChoice();
      setOpen(preference() === null);
    };
    const onStorage = (e: StorageEvent) => {
      // A null key means the whole storage was cleared.
      if (e.key === null || choices.includes(e.key)) sync();
    };
    // A page restored by the Back button missed the storage events.
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted && measuring() && preference() !== true) sync();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onShow);
    document.addEventListener("click", click);
    return () => {
      window.removeEventListener("load", start);
      document.removeEventListener("click", click);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);
  if (!ready) return null;
  return (
    <>
      <button
        type="button"
        className="measureSettings"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {t("Mesure d’audience", "Analytics settings")}
      </button>
      {open && (
        <aside
          className="measureChoice"
          aria-label={t("Mesure d’audience", "Analytics settings")}
        >
          <p>
            {t(
              "Peut-on utiliser les cookies de Google Analytics pour mesurer les visites et les clics ?",
              "May we use Google Analytics cookies to measure visits and clicks?",
            )}{" "}
            {posthog &&
              t(
                "PostHog reçoit aussi ces événements.",
                "PostHog also receives these events.",
              )}{" "}
            {t(
              "Si vous venez d’une annonce et nous écrivez, son code de campagne sera joint à votre demande afin d’en mesurer les résultats.",
              "If you arrive from an ad and contact us, its campaign code will be added to your enquiry to measure its results.",
            )}{" "}
            <a href={path("mentions-legales") + "#analytics"}>
              {t("En savoir plus", "Learn more")}
            </a>
          </p>
          {[false, true].map((yes) => (
            <button
              key={String(yes)}
              type="button"
              onClick={() => {
                setOpen(false);
                choose(yes);
              }}
            >
              {yes ? t("Accepter", "Accept") : t("Refuser", "Decline")}
            </button>
          ))}
        </aside>
      )}
    </>
  );
}
