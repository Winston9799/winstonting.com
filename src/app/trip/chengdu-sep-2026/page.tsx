// Thin server wrapper so this route can export page <Metadata> and JSON-LD —
// the actual itinerary UI lives in ../ChengduTrip.tsx, which needs
// "use client" for state.
import { SEO, toMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import ChengduTrip from "../ChengduTrip";
import { notFound } from "next/navigation";
import { SHOW_TRIP_PAGES } from "@/lib/features";

export const metadata = toMetadata(SEO.chengduTrip);

export default function ChengduTripPage() {
  // Hidden for now — see SHOW_TRIP_PAGES in src/lib/features.ts.
  if (!SHOW_TRIP_PAGES) notFound();
  return (
    <>
      <JsonLd data={SEO.chengduTrip.jsonLd} />
      <ChengduTrip />
    </>
  );
}
