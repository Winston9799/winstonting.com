// ─── SEARCH MODAL ─────────────────────────────────────────────────────────────
// Simple client-side filter — no backend, no external search service. Opened
// and closed by SiteHeader. Two kinds of result:
//   • Pages, from SEARCH_INDEX (src/lib/searchIndex.ts)
//   • Videos, one per clip in DESTINATIONS (src/lib/destinations.ts), matched
//     on the place's name, subtitle and keywords, plus the clip's own caption
//     and keywords. Picking
//     one turns the homepage globe to the place and plays the clip.
// ─────────────────────────────────────────────────────────────────────────────
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SEARCH_INDEX, type SearchEntry } from "@/lib/searchIndex";
import { DESTINATIONS, globeVideoHref, openGlobeVideo } from "@/lib/destinations";

type VideoResult = {
  key: string;
  id: string;
  clip: number;
  title: string;
  place: string;
  poster?: string;
  terms: string[];
};

const VIDEOS: VideoResult[] = DESTINATIONS.flatMap((d) =>
  d.videos.map((v, clip) => ({
    key: `${d.id}-${clip}`,
    id: d.id,
    clip,
    title: v.caption || d.name,
    place: [d.name, d.country ?? d.subtitle].filter(Boolean).join(" · "),
    poster: v.poster,
    terms: [d.name, d.country ?? "", d.subtitle ?? "", v.caption ?? "", ...(d.keywords ?? []), ...(v.keywords ?? [])],
  })),
);

const has = (text: string, q: string) => text.toLowerCase().includes(q);

function pageMatches(q: string, e: SearchEntry) {
  return has(e.label, q) || has(e.description, q) || !!e.keywords?.some((k) => has(k, q));
}

export default function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (open) {
      // The header mounts this only while open, so the query starts empty.
      // Focus after the modal has actually mounted/painted.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();
  const pages = useMemo(() => (q ? SEARCH_INDEX.filter((e) => pageMatches(q, e)) : SEARCH_INDEX), [q]);
  const videos = useMemo(() => (q ? VIDEOS.filter((v) => v.terms.some((t) => has(t, q))) : VIDEOS), [q]);

  if (!open) return null;

  function playVideo(e: React.MouseEvent, v: VideoResult) {
    e.preventDefault();
    onClose();
    if (pathname === "/") openGlobeVideo(v.id, v.clip);
    else router.push(globeVideoHref(v.id, v.clip));
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center pt-24 px-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-full max-w-xl rounded-2xl bg-surface border border-white/10 shadow-2xl shadow-black/80 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.08]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-neutral-400 shrink-0" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search countries, places, videos…"
            aria-label="Search the site"
            className="flex-1 bg-transparent text-white placeholder:text-neutral-500 text-base sm:text-sm outline-none"
          />
          <button
            aria-label="Close search"
            onClick={onClose}
            className="text-neutral-500 hover:text-white transition-colors"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18" /><path d="M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto py-2">
          {pages.length === 0 && videos.length === 0 && (
            <p className="px-5 py-6 text-sm text-neutral-500 text-center">No results for &ldquo;{query}&rdquo;</p>
          )}

          {videos.length > 0 && (
            <>
              <p className="px-5 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Videos</p>
              {videos.map((v) => (
                <a
                  key={v.key}
                  href={globeVideoHref(v.id, v.clip)}
                  onClick={(e) => playVideo(e, v)}
                  className="group flex items-center gap-4 px-5 py-2.5 hover:bg-white/5 transition-colors"
                >
                  <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-black/40 border border-white/10">
                    {v.poster && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={v.poster} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10 transition-colors">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="#f6be39" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-white truncate">{v.title}</span>
                    <span className="block text-xs text-neutral-400 mt-0.5 truncate">{v.place} · Watch on the globe</span>
                  </span>
                </a>
              ))}
            </>
          )}

          {pages.length > 0 && (
            <>
              <p className="px-5 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Pages</p>
              {pages.map((entry) => (
                <a
                  key={entry.href}
                  href={entry.href}
                  onClick={onClose}
                  className="block px-5 py-3 hover:bg-white/5 transition-colors"
                >
                  <div className="text-sm font-medium text-white">{entry.label}</div>
                  <div className="text-xs text-neutral-400 mt-0.5">{entry.description}</div>
                </a>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
