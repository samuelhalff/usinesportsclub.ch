"use client";
import { Select } from "@/components/ui/select";
import { t } from "@/lib/locale";
import { useState, useEffect } from "react";
export function Theme() {
  const [mode, setMode] = useState("auto");
  useEffect(() => {
    function sync() {
      setMode(document.documentElement.dataset.theme || "auto");
    }
    sync();
    const update = (e: StorageEvent) => {
      if (e.key === "usine-theme" || !e.key) {
        document.documentElement.dataset.theme =
          e.newValue === "dark" || e.newValue === "light" ? e.newValue : "auto";
        sync();
      }
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
  return (
    <Select
      className="themeChoice"
      label={t("Apparence du site", "Site appearance")}
      icon={
        <svg
          aria-hidden="true"
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
        >
          {mode === "dark" ? (
            <path d="M20.6 14a9 9 0 1 1-10.7-10.6A8.5 8.5 0 0 0 20.6 14Z" />
          ) : mode === "light" ? (
            <>
              <circle cx="12" cy="12" r="4.6" />
              <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5m0-15.6-1.5 1.5M5.7 18.3l-1.5 1.5" />
            </>
          ) : (
            <>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" />
            </>
          )}
        </svg>
      }
      value={mode}
      onValueChange={(choice) => {
        document.documentElement.dataset.theme = choice;
        setMode(choice);
        try {
          localStorage.setItem("usine-theme", choice);
        } catch {
          /* session only */
        }
      }}
      options={[
        { value: "auto", label: t("Automatique", "Automatic") },
        { value: "light", label: t("Clair", "Light") },
        { value: "dark", label: t("Sombre", "Dark") },
      ]}
    />
  );
}
