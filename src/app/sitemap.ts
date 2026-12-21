// Served as /sitemap.xml — the pages search engines should find. Hidden pages
// (see src/lib/features.ts) are left out until they are switched back on.
// <lastmod> is when the page's content last changed, worked out from the git
// history before each build by scripts/lastmod.mjs.
import type { MetadataRoute } from "next";
import { SITE_URL, SEO } from "@/lib/seo";
import { SHOW_TRIP_PAGES } from "@/lib/features";
import LASTMOD from "@/lib/lastmod.json";

const lastmod = LASTMOD as Record<string, string | null>;

export default function sitemap(): MetadataRoute.Sitemap {
  const paths: string[] = [SEO.home.path, SEO.contact.path];
  if (SHOW_TRIP_PAGES) paths.push(SEO.chengduTrip.path);
  return paths.map((path) => ({
    url: `${SITE_URL}${path === "/" ? "/" : path}`,
    ...(lastmod[path] ? { lastModified: lastmod[path]! } : {}),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));
}
