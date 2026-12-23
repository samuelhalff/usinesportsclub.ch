"use client";
import { useEffect, useRef, useState } from "react";
import { t } from "@/lib/locale";

export function Film({ film = "club" }: { film?: "club" | "event" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const manual = useRef<boolean | null>(null);
  function start(video: HTMLVideoElement) {
    if (!video.hasAttribute("src")) {
      const size = matchMedia("(max-width: 700px)").matches ? "small" : "wide";
      video.src = "/films/" + film + "-" + size + ".mp4";
    }
    video.muted = true;
    void video.play().catch(() => setPlaying(false));
  }
  useEffect(() => {
    const video = ref.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    const limited =
      connection?.saveData || connection?.effectiveType?.includes("2g");
    let visible = false;
    const sync = () => {
      if (
        visible &&
        !document.hidden &&
        (manual.current ?? (!limited && !reduced.matches))
      )
        start(video);
      else video.pause();
    };
    const preference = () => {
      manual.current = null;
      sync();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.25;
        sync();
      },
      { threshold: [0, 0.25] },
    );
    const ready = () => observer.observe(video);
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready, { once: true });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", preference);
    return () => {
      observer.disconnect();
      window.removeEventListener("load", ready);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", preference);
      video.pause();
    };
  }, [film]);
  if (failed) return null;
  return (
    <>
      <video
        aria-hidden="true"
        className="ambient"
        ref={ref}
        muted
        playsInline
        loop
        preload="none"
        disablePictureInPicture
        onPlaying={(e) => {
          e.currentTarget.classList.add("ready");
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      <button
        className="motionToggle"
        type="button"
        aria-label={
          playing
            ? t("Mettre la vidéo en pause", "Pause video")
            : t("Lire la vidéo", "Play video")
        }
        onClick={() => {
          const video = ref.current!;
          manual.current = video.paused;
          if (video.paused) start(video);
          else video.pause();
        }}
      >
        <svg
          width="18"
          height="18"
          fill="currentColor"
          aria-hidden="true"
          viewBox="0 0 18 18"
        >
          <path
            d={playing ? "M4 3h3v12H4zM11 3h3v12h-3z" : "M5 2l11 7-11 7z"}
          />
        </svg>
      </button>
    </>
  );
}
