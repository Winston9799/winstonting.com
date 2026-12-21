// ─── PER-PAGE SEO ────────────────────────────────────────────────────────────
// Single place to edit each page's title, description, keywords, canonical
// URL, and JSON-LD structured data. Add a new entry here for any new page,
// then have that page's `metadata` export read it (see how contact/page.tsx,
// trip/chengdu-sep-2026/page.tsx, and page.tsx do it) and render <JsonLd
// data={SEO.<key>.jsonLd} /> somewhere in its JSX.
//
// Every field below is optional — leave any of them out (or delete a whole
// line) and that piece just falls back cleanly instead of breaking anything:
// title/description fall back to the site-wide default in layout.tsx,
// keywords/canonical/jsonLd are simply omitted from the page if left blank.
//
// The site is open to search engines (see layout.tsx's `robots`), so these
// titles and descriptions are what shows up in search results.
// ─────────────────────────────────────────────────────────────────────────────

import type { Metadata } from "next";

export const SITE_URL = "https://www.winstonting.com";
export const SITE_NAME = "Winston's Adventure";
/** Link-preview card for every page (1200×630, in /public). */
export const OG_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "Winston's Adventure — travel films from the road",
};

export interface PageSeo {
  title?: string;
  /** Use the title exactly as written, without " | Winston's Adventure". */
  absoluteTitle?: boolean;
  description?: string;
  keywords?: string[];
  /** Path only, e.g. "/" or "/contact" — SITE_URL is prepended for you. */
  path?: string;
  jsonLd?: Record<string, unknown>;
}

export const SEO = {
  home: {
    title: "Winston's Adventure | Personal Website",
    absoluteTitle: true,
    description:
      "Winston's travel films from the road — point to a place on an interactive globe and watch short videos from France, Italy, Switzerland, Sweden and Istanbul.",
    keywords: ["Winston travels", "travel videos", "travel films", "travel blog", "Europe travel", "Mont-Saint-Michel"],
    path: "/",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Winston's Adventure",
      url: SITE_URL,
      description: "Travel films and notes from the road.",
    },
  },

  contact: {
    title: "Contact Me",
    description: "Get in touch with Winston on Instagram — questions about a place, travel tips, or just to say hi.",
    keywords: ["contact Winston", "Winston Instagram", "travel tips"],
    path: "/contact",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      name: "Contact Me",
      url: `${SITE_URL}/contact`,
    },
  },

  chengduTrip: {
    title: "Chengdu Sep 2026",
    description: "Chengdu Explorer's Journey · 8 days, 7 nights · September 2026 — a day-by-day itinerary covering pandas, temples, food, and culture in Chengdu, China.",
    keywords: ["Chengdu itinerary", "Chengdu travel guide", "8 day Chengdu trip", "September 2026 Chengdu"],
    path: "/trip/chengdu-sep-2026",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "TouristTrip",
      name: "Chengdu Explorer's Journey",
      description: "8-day, 7-night itinerary through Chengdu, China: pandas, temples, food, and culture.",
      url: `${SITE_URL}/trip/chengdu-sep-2026`,
      provider: { "@type": "Person", name: "Winston" },
    },
  },
} as const satisfies Record<string, PageSeo>;

// ── Next.js <Metadata> builder ────────────────────────────────────────────────
// Converts one SEO entry into the shape app/**/page.tsx's `metadata` export
// wants — keeps that conversion logic in one place instead of repeating it
// per page. Leaving title/description undefined lets Next inherit the
// site-wide default from layout.tsx instead of rendering something blank;
// leaving keywords/path empty just omits that tag rather than rendering an
// empty or incorrect one.
//
// Open Graph / Twitter: every page shares the same card image (OG_IMAGE); the
// title, description and URL here make each page's link preview its own.
export function toMetadata(page: PageSeo): Metadata {
  const fullTitle = page.title
    ? page.absoluteTitle ? page.title : `${page.title} | ${SITE_NAME}`
    : SITE_NAME;
  const url = page.path ? `${SITE_URL}${page.path}` : undefined;
  return {
    title: page.title ? (page.absoluteTitle ? { absolute: page.title } : page.title) : undefined,
    description: page.description || undefined,
    keywords: page.keywords?.length ? page.keywords : undefined,
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      title: fullTitle,
      description: page.description || undefined,
      url,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: page.description || undefined,
      images: [OG_IMAGE],
    },
  };
}
