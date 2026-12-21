// Served as /robots.txt — lets every crawler in, keeps them out of the hidden
// trip pages and Next.js internals that aren't pages, and points them at the
// sitemap. Page assets under /_next/static stay crawlable so Google can render
// the site.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { SHOW_TRIP_PAGES } from "@/lib/features";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", ...(SHOW_TRIP_PAGES ? [] : ["/trip"])],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
