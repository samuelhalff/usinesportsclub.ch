"use client";
import { useEffect } from "react";
export function PartnerFocus() {
  useEffect(() => {
    const open = () => {
      const panel = document.getElementById(location.hash.slice(1));
      if (
        panel instanceof HTMLDetailsElement &&
        panel.closest(".partnerDirectory")
      ) {
        panel.open = true;
        panel.scrollIntoView({ block: "start", behavior: "instant" });
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
