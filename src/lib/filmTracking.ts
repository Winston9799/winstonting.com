// ─── FILM TRACKING ────────────────────────────────────────────────────────────
// Tells Google Tag Manager when a film on the globe is watched. GTM forwards it
// to analytics (trigger: custom events film_play and film_complete), under the
// visitor's cookie choice like everything else there.
//   film_play      the film really started; pausing and resuming doesn't count
//                  again, playing it again after the end or after leaving does
//   film_complete  it reached the end
// ─────────────────────────────────────────────────────────────────────────────
import type { Destination } from "@/lib/destinations";

export type FilmMoment = "play" | "complete";

export function trackFilm(moment: FilmMoment, place: Destination, clip: number) {
  const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
  (w.dataLayer ??= []).push({
    event: `film_${moment}`,
    film_country: place.country ?? place.name,
    film_name: place.videos[clip]?.caption ?? `${place.name} ${clip + 1}`,
  });
}
