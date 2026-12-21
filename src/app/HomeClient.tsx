// ─── HOMEPAGE CONTENT ─────────────────────────────────────────────────────────
// Dark/gold rebrand — Hero → Globe videos → About → Explore cards → Hotel showcase.
// ─────────────────────────────────────────────────────────────────────────────
"use client";

import { useState, useEffect, useRef } from "react";
import { preload } from "react-dom";
import GlobeVideos from "@/components/GlobeVideos";
import { SHOW_TRIP_PAGES } from "@/lib/features";

// Hero background: the still frame shows straight away (it's the page's
// largest element, so it decides how fast the page looks loaded); the video
// is fetched only once the page has finished loading, then fades in over it.
// Phones get a 720p cut (0.5 MB) instead of 1080p (2.2 MB); visitors with
// Data Saver or reduced motion keep the still frame.
const HERO_POSTER = "/hero-video-poster.webp";
function HeroBackground() {
  preload(HERO_POSTER, { as: "image", fetchPriority: "high" });
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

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

  const look = "absolute inset-0 w-full h-full object-cover filter brightness-[0.92] contrast-[1.05]";
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={HERO_POSTER} alt="Northern lights over snow-capped mountains by the sea" fetchPriority="high" className={look} />
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        className={`${look} transition-opacity duration-1000 ${playing ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}

function ArrowIcon() {
  return (
    <svg className="btn-icon w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d="M14 5l7 7m0 0l-7 7m7-7H3" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
    </svg>
  );
}

export default function HomeClient() {
  return (
    <div className="bg-midnight">
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="relative -mt-16 min-h-[92vh] flex items-center justify-center overflow-hidden" id="hero-trip">
        {/* Cinematic background layer */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <div className="relative w-full h-full animate-hero-bg origin-center transform-gpu">
            <HeroBackground />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/15 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-midnight/40 via-transparent to-midnight/85" />
          <div className="absolute bottom-1/3 left-1/2 -translate-x-1/2 w-[700px] h-[260px] bg-gold-500/15 rounded-full blur-[100px] animate-water-glow pointer-events-none" />
          <div className="dust-particle w-1.5 h-1.5 bg-gold-400/70 blur-[0.5px] top-[45%] left-[28%]" style={{ animationDelay: "0s" }} />
          <div className="dust-particle w-2 h-2 bg-gold-300/80 blur-[1px] top-[52%] left-[46%]" style={{ animationDelay: "2.3s" }} />
          <div className="dust-particle w-1 h-1 bg-gold-500/90 top-[58%] left-[64%]" style={{ animationDelay: "4.1s" }} />
          <div className="dust-particle w-1.5 h-1.5 bg-amber-200/60 blur-[0.5px] top-[48%] left-[78%]" style={{ animationDelay: "1.5s" }} />
        </div>

        <div className="relative z-10 max-w-7xl w-full mx-auto px-6 md:px-10 pt-32 pb-16 flex flex-col justify-center min-h-[75vh]">
          <div className="max-w-3xl space-y-6">
            <div className="space-y-6">
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold text-white tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
                Winston&rsquo;s Adventure
              </h1>
              <p className="text-lg sm:text-xl text-neutral-300 font-medium max-w-2xl leading-relaxed">
                Short films from the road, from Mont-Saint-Michel to Istanbul. Point to a place on the globe and travel along.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-8">
              {/* While the itinerary is hidden, the button leads to the globe instead. */}
              <a className="btn-luxury-cta px-8 py-3.5" href={SHOW_TRIP_PAGES ? "/trip/chengdu-sep-2026" : "#globe-videos"}>
                <span>{SHOW_TRIP_PAGES ? "View Itinerary" : "Explore"}</span>
                <ArrowIcon />
              </a>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-midnight to-transparent pointer-events-none" />
      </section>

      {/* ── GLOBE VIDEOS (places live in src/lib/destinations.ts) ─────────── */}
      <GlobeVideos />

      {/* ── ABOUT ─────────────────────────────────────────────────────────── */}
      <section className="relative z-10 py-20 bg-midnight" id="about">
        <div className="max-w-3xl mx-auto px-6 md:px-10">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight text-center bg-[linear-gradient(120deg,#fff_0%,#f3e7c4_25%,#f6be39_60%,#d4a017_90%)] bg-clip-text text-transparent">
            About Winston&rsquo;s Adventure
          </h2>
          <div className="mt-8 space-y-5 text-neutral-300 leading-relaxed">
            <p>
              Winston&rsquo;s Adventure is a personal collection of short travel films recorded on journeys through
              Europe and beyond. Each film captures a single, unhurried moment from a place: the tide around
              Mont-Saint-Michel, the Eiffel Tower by day and after dark, the lakeside pier at Iseltwald on Lake
              Brienz, the Matterhorn above Zermatt, the canals of Venice, the street cats of Istanbul and the
              northern lights over Sweden.
            </p>
            <p>
              The films are arranged on an interactive globe rather than in a list. Turning the globe and choosing
              a place brings up the films recorded there, so the collection can be explored the way a trip is
              planned: by place first. Some places hold more than one film, and new destinations are added as new
              journeys are made. Films play with sound and can be opened full screen; on a phone, landscape films
              look best with the phone turned sideways. On a computer, every place can also be found through the
              search at the top of the page, by country, city or landmark.
            </p>
            <p>
              Every clip is original footage, kept short and lightly edited so that the place itself stays in
              focus. The site is non-commercial, with no sponsors, partnerships or affiliate links, so nothing
              here is promotional: each place appears simply because it was worth filming. Questions about any of
              the places featured are welcome on Instagram.
            </p>
          </div>
        </div>
      </section>

      {/* ── EXPLORE ───────────────────────────────────────────────────────── */}
      <section className="relative z-10 py-24 bg-midnight overflow-hidden" id="explore-section">
        <div className="absolute top-12 left-1/3 w-96 h-96 bg-gold-500/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight bg-[linear-gradient(120deg,#fff_0%,#f3e7c4_25%,#f6be39_60%,#d4a017_90%)] bg-clip-text text-transparent">
              Journals & Exploration
            </h2>
            <p className="text-sm text-neutral-400 mt-3">
              Notes from the road, and the next journey worth looking forward to
            </p>
          </div>
          <div className={`grid grid-cols-1 gap-6 ${SHOW_TRIP_PAGES ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            {[
              {
                title: "Chengdu Explorer\u2019s Journey",
                desc: "8 days across Chengdu's best cultural and nature spots. Including ancient alleys, giant pandas, and culinary adventures.",
                href: "/trip/chengdu-sep-2026",
                cta: "View Trip",
                trip: true,
              },
              {
                title: "Travel Films",
                desc: "Short films from France, Switzerland, Italy, Sweden and Istanbul. Pick a place on the globe and press play.",
                href: "#globe-videos",
                cta: "Watch now",
                noMobileGold: true,
              },
              {
                title: "Contact Me",
                desc: "Questions about a place, travel tips, or just a hello. Say hi on Instagram.",
                href: "/contact",
                cta: "Reach out",
                noMobileGold: true,
              },
            ].filter((card) => SHOW_TRIP_PAGES || !card.trip).map((card) => (
              <article key={card.title}
                className="relative group rounded-2xl glass-card card-sweep p-8 transition-all duration-300 ease-out hover:shadow-2xl hover:shadow-gold-500/10 flex flex-col justify-between overflow-hidden">
                <div className="space-y-4">
                  <h3 className="text-2xl font-semibold text-neutral-100 group-hover:text-gold-300 transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-neutral-400 text-sm leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                <div className="pt-8">
                  <a className={`btn-luxury-cta px-6 py-2.5${card.noMobileGold ? " btn-dim-mobile" : ""}`} href={card.href}>
                    <span>{card.cta}</span>
                    <ArrowIcon />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── STAY SHOWCASE ─────────────────────────────────────────────────── */}
      <section className="relative py-40 md:py-56 min-h-[560px] flex items-center justify-center overflow-hidden" id="hotel-showcase">
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/stay-showcase/1.jpg"
            alt="Aerial view of a snow-covered coastal city at night"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover scale-105 filter blur-[2px] brightness-[0.55] contrast-[1.05]"
          />
          <div className="absolute inset-0 bg-midnight/35" />
        </div>

        <div className="relative z-10 max-w-7xl w-full mx-auto px-6 md:px-10 text-center">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight leading-tight bg-[linear-gradient(120deg,#fff_0%,#f3e7c4_25%,#f6be39_60%,#d4a017_90%)] bg-clip-text text-transparent">
            Where to Stay
          </h2>
          <p className="text-sm text-neutral-300 mt-2">
            On every trip, a place to stay chosen with care
          </p>
        </div>

        <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-midnight to-transparent pointer-events-none" />
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-midnight to-transparent pointer-events-none" />
      </section>
    </div>
  );
}
