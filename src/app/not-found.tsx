// Shown for any address that doesn't exist: the globe, with "You are here" in
// the middle of the Atlantic. The picture is one still frame of the night globe
// (public/globe-atlantic.webp), so the page stays light.
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page doesn't exist.",
  // Next.js adds its own noindex to 404s; this replaces the site-wide "index".
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <section className="relative overflow-hidden bg-midnight min-h-[max(620px,calc(100svh-64px))]">
      {/* Globe: its width sets everything's place, so the dot stays at sea. */}
      <div className="absolute top-2 left-1/2 -translate-x-1/2 w-[560px] md:w-[900px] aspect-square" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/globe-atlantic.webp" alt="" width={1400} height={1400} className="w-full h-full" />
      </div>
      <div className="absolute inset-x-0 bottom-0 top-[42%] bg-gradient-to-b from-transparent via-midnight/90 via-50% to-midnight pointer-events-none" />
      <div className="absolute left-1/2 top-[245px] md:top-[330px]" aria-hidden="true">
        <span className="lost-dot" />
        <span className="absolute left-6 top-0 -translate-y-1/2 whitespace-nowrap rounded-full border border-gold-400/50 bg-midnight/80 px-3 py-1 text-[13px] text-white">
          You are here
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-12 md:bottom-16 px-6 text-center">
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight leading-tight">
          <span className="bg-[linear-gradient(120deg,#fff_0%,#f3e7c4_25%,#f6be39_60%,#d4a017_90%)] bg-clip-text text-transparent">
            Lost at sea
          </span>
        </h1>
        <p className="text-base md:text-lg text-neutral-300 text-balance mt-3 mb-7">
          This page doesn&rsquo;t exist, but plenty of places do.
        </p>
        {/* A plain link: a full load, so the homepage scrolls to the globe itself. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="btn-luxury-cta btn-gold" href="/#globe-videos">
          <span>Back to the globe</span>
          <svg className="btn-icon w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>
    </section>
  );
}
