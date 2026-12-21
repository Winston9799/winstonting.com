// ─── SINGLE SOURCE OF TRUTH ──────────────────────────────────────────────────
// Edit here → updates BOTH the header mega-menu AND the footer sitemap.
// ─────────────────────────────────────────────────────────────────────────────

import { SHOW_TRIP_PAGES } from "./features";

export interface NavLink {
  label: string;
  href: string;
  desc?: string;
}

export interface NavColumn {
  heading?: string;
  links: NavLink[];
}

export interface NavItem {
  label: string;
  href?: string;
  columns?: NavColumn[];
}

const ALL_NAV: NavItem[] = [
  {
    label: "Home",
    href: "/",
  },
  {
    label: "Trip",
    columns: [
      {
        links: [
          { label: "Chengdu Sep 2026", href: "/trip/chengdu-sep-2026", desc: "Chengdu Explorer\u2019s Journey · 8 days, 7 nights" },
        ],
      },
    ],
  },
  {
    label: "Contact Me",
    href: "/contact",
  },
];

// The Trip menu only holds the Chengdu itinerary, so it goes while that is hidden.
export const NAV: NavItem[] = ALL_NAV.filter((item) => SHOW_TRIP_PAGES || item.label !== "Trip");
