import { notFound, redirect } from "next/navigation";
import { SHOW_TRIP_PAGES } from "@/lib/features";

// /trip has no index of its own yet — send visitors straight to the one
// itinerary that exists. Add a real listing here if a second trip is added.
export default function TripPage() {
  if (!SHOW_TRIP_PAGES) notFound();
  redirect("/trip/chengdu-sep-2026");
}
