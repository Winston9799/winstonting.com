// ─── VIDEO STRUCTURED DATA ───────────────────────────────────────────────────
// Tells search engines about every film on the globe (schema.org VideoObject):
// title, cover, length, place and file. Built from DESTINATIONS, so a new film
// is included automatically.
import { DESTINATIONS, globeVideoHref } from "@/lib/destinations";
import { SITE_URL } from "@/lib/seo";

export function videoSchema() {
  return DESTINATIONS.flatMap((d) =>
    d.videos.map((v, clip) => {
      // "Italy: Venice", but not "Istanbul: The cats of Istanbul".
      const name = !v.caption ? d.name : v.caption.includes(d.name) ? v.caption : `${d.name}: ${v.caption}`;
      return {
        "@type": "VideoObject",
        name,
        description: `${name}. A short travel film from Winston's Adventure.`,
        thumbnailUrl: v.poster ? `${SITE_URL}${v.poster}` : undefined,
        uploadDate: v.uploaded,
        duration: `PT${v.seconds}S`,
        contentUrl: `${SITE_URL}${v.src}`,
        url: `${SITE_URL}${globeVideoHref(d.id, clip)}`,
        contentLocation: { "@type": "Place", name: d.country ? `${d.name}, ${d.country}` : d.name },
        isFamilyFriendly: true,
      };
    }),
  );
}
