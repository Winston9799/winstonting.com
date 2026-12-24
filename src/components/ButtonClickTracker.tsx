// ─── BUTTON CLICK TRACKER ─────────────────────────────────────────────────────
// One delegated click listener for the whole site instead of an onClick on
// every CTA — new .a-cta / .btn-luxury-cta buttons get tracked automatically,
// no per-button wiring needed. Each click pushes a dataLayer event whose NAME
// is derived from that button's own text (e.g. "View Itinerary" ->
// "button_view_itinerary"), not a single generic event name — so GTM can
// trigger on a pattern like "button_.*" and GA4 reports show one event per
// button. GA4 event names must be ASCII letters/numbers/underscores, so
// anything else in a label is dropped.
//
// Links to Instagram push "instagram_click" instead, with link_location saying
// which one was used (the link's data-link-location: about, contact, footer).
"use client";

import { useEffect } from "react";

const TRACKED_SELECTOR = ".a-cta, .btn-luxury-cta";
const INSTAGRAM_SELECTOR = 'a[href*="instagram.com/"]';
// GA4's own event-name length cap.
const GA4_EVENT_NAME_MAX = 40;

declare global {
  interface Window {
    dataLayer: Record<string, unknown>[];
  }
}

function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return slug || "unnamed";
}

function toEventName(buttonName: string): string {
  let name = `button_${slugify(buttonName)}`;
  if (name.length > GA4_EVENT_NAME_MAX) {
    name = name.slice(0, GA4_EVENT_NAME_MAX).replace(/_+$/, "");
  }
  return name;
}

export default function ButtonClickTracker() {
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const instagram = (e.target as HTMLElement)?.closest<HTMLElement>(INSTAGRAM_SELECTOR);
      if (instagram) {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "instagram_click",
          link_location: instagram.dataset.linkLocation ?? "other",
        });
        return;
      }

      const target = (e.target as HTMLElement)?.closest<HTMLElement>(TRACKED_SELECTOR);
      if (!target) return;

      const buttonName = target.textContent?.trim() || "(unnamed button)";
      const buttonHref = target instanceof HTMLAnchorElement ? target.href : undefined;

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: toEventName(buttonName),
        button_name: buttonName,
        button_href: buttonHref,
        page_path: window.location.pathname,
      });
    }

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return null;
}
