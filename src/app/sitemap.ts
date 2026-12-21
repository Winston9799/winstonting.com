// Served as /sitemap.xml — the pages search engines should find. Hidden pages
// (see src/lib/features.ts) are left out until they are switched back on.
import type { MetadataRoute } from "next";
import { SITE_URL, SEO } from "@/lib/seo";
import { SHOW_TRIP_PAGES } from "@/lib/features";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths: string[] = [SEO.home.path, SEO.contact.path];
  if (SHOW_TRIP_PAGES) paths.push(SEO.chengduTrip.path);
  return paths.map((path) => ({
    url: `${SITE_URL}${path === "/" ? "" : path}`,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));
}
