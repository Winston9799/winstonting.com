// ─── HERO BACKGROUND ──────────────────────────────────────────────────────────
// The only interactive part of the hero, so the rest of the homepage can stay
// server-rendered and the browser has less to hydrate.
// ─────────────────────────────────────────────────────────────────────────────
"use client";

import { useEffect, useRef, useState } from "react";

// Hero background: the still frame shows straight away (it's the page's
// largest element, so it decides how fast the page looks loaded); the video
// is fetched only once the page has finished loading, then fades in over it.
// Phones get a 720p cut (0.5 MB) instead of 1080p (2.2 MB); visitors with
// Data Saver or reduced motion keep the still frame.
const HERO_POSTER = "/hero-video-poster.webp"; // 1920x1080, 55 KB
const HERO_POSTER_MOBILE = "/hero-video-poster-mobile.webp"; // 720x1280 crop, 11 KB
export default function HeroBackground() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  // Start the hero's floating/glow animations once the page is idle.
  useEffect(() => {
    // On the hero section only, so the browser restyles just that part of the page.
    const go = () => ref.current?.closest("section")?.classList.add("hero-fx");
    const later = () => {
      if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 2500 });
      else setTimeout(go, 1200);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => window.removeEventListener("load", later);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    const start = () => {
      if (cancelled) return;
      v.src = window.innerWidth < 768 ? "/hero-video-720.mp4" : "/hero-video.mp4";
      v.play().catch(() => {});
    };
    const later = () => {
      if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 2500 });
      else setTimeout(start, 1200);
    };
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", later);
    };
  }, []);

  // The stills already have this brightness/contrast baked in, so only the
  // video needs a CSS filter (a filter on the full-screen image costs paint time).
  const look = "absolute inset-0 w-full h-full object-cover";
  const tone = "filter brightness-[0.92] contrast-[1.05]";
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {/* React moves these into <head>: each screen size preloads only its own still. */}
      <link rel="preload" as="image" href={HERO_POSTER_MOBILE} media="(max-width: 767px)" fetchPriority="high" />
      <link rel="preload" as="image" href={HERO_POSTER} media="(min-width: 768px)" fetchPriority="high" />
      <picture>
        <source media="(max-width: 767px)" srcSet={HERO_POSTER_MOBILE} />
        <img src={HERO_POSTER} alt="Northern lights over snow-capped mountains by the sea" fetchPriority="high" className={look} />
      </picture>
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        className={`${look} ${tone} transition-opacity duration-1000 ${playing ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}
