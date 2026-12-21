// ─── SEARCH INDEX ─────────────────────────────────────────────────────────────
// Static list of everything the header search box can jump to. Edit this file
// to add/remove/reword entries — nothing else needs to change.
// href entries like "/trip/chengdu-sep-2026#day-3" rely on each day card in
// ChengduTrip.tsx having a matching id="day-3" and the page reading that hash
// on load to scroll/select the right day (see ChengduTrip.tsx's useEffect).
import { SHOW_TRIP_PAGES } from "./features";

export interface SearchEntry {
  label: string;
  description: string;
  /** Extra terms to match against, not shown in the result. */
  keywords?: string[];
  href: string;
}

const ALL_ENTRIES: SearchEntry[] = [
  { label: "Home", description: "Winston's Adventure — homepage", href: "/" },
  { label: "Contact Me", description: "Get in touch with Winston", href: "/contact" },
  {
    label: "Chengdu Sep 2026",
    description: "Chengdu Explorer's Journey · 8 days, 7 nights · full itinerary",
    keywords: ["itinerary", "trip", "Chengdu", "Sichuan"],
    href: "/trip/chengdu-sep-2026",
  },
  {
    label: "Day 1 · Sep 17 · Arrive in Chengdu · First night lights",
    description: "Land and settle in · SQ842 arrival, check in at the Pagoda hotel, mushroom hotpot, Anshun Bridge and the Jinjiang River at night",
    keywords: ["flight", "hotel", "check-in", "hotpot", "bridge", "Jinjiang"],
    href: "/trip/chengdu-sep-2026#day-1",
  },
  {
    label: "Day 2 · Sep 18 · Panda Valley · Dujiangyan Irrigation System day trip",
    description: "A day with a private driver · Panda Valley, the Dujiangyan Irrigation System",
    keywords: ["panda", "Dujiangyan", "irrigation"],
    href: "/trip/chengdu-sep-2026#day-2",
  },
  {
    label: "Day 3 · Sep 19 · Wenshu Monastery · Kuanzhai Alley ear cleaning · Fuqin night market",
    description: "A slow day with old friends · Wenshu Monastery, a lotus tea garden, Mingting Restaurant, ear cleaning in Kuanzhai Alley, Fuqin night market",
    keywords: ["Wenshu", "Kuanzhai", "ear cleaning", "night market"],
    href: "/trip/chengdu-sep-2026#day-3",
  },
  {
    label: "Day 4 · Sep 20 · Tea in People's Park · Du Fu Thatched Cottage · Shu-style banquet",
    description: "A century-old teahouse and a closing banquet · Heming Teahouse in People's Park, Du Fu Thatched Cottage, Shu-style banquet dinner",
    keywords: ["teahouse", "Du Fu", "banquet"],
    href: "/trip/chengdu-sep-2026#day-4",
  },
  {
    label: "Day 5 · Sep 21 · Sanxingdui · Dongjiao Memory opera stage",
    description: "Across three thousand years, then opera at night · Sanxingdui Museum in Guanghan, an evening show at Dongjiao Memory",
    keywords: ["Sanxingdui", "Dongjiao Memory", "opera"],
    href: "/trip/chengdu-sep-2026#day-5",
  },
  {
    label: "Day 6 · Sep 22 · Leshan Giant Buddha · Huanglongxi Ancient Town day trip",
    description: "An easy day with a chartered car · Leshan Giant Buddha, Huanglongxi Ancient Town",
    keywords: ["Leshan", "Giant Buddha", "Huanglongxi", "ancient town"],
    href: "/trip/chengdu-sep-2026#day-6",
  },
  {
    label: "Day 7 · Sep 23 · Wuhou Shrine · Fangcao Street citywalk · Winston flies home",
    description: "Goodbyes and an early return · Wuhou Shrine, a walk along Fangcao Street, Winston flies SQ843 back to Singapore",
    keywords: ["Wuhou Shrine", "Fangcao Street", "citywalk", "return"],
    href: "/trip/chengdu-sep-2026#day-7",
  },
  {
    label: "Day 8 · Sep 24 · Sichuan souvenirs · Andy flies SQ843 to Singapore",
    description: "A free half day, heading home with full bags · free time, souvenir shopping, Andy's return",
    keywords: ["souvenirs", "gifts", "return", "shopping"],
    href: "/trip/chengdu-sep-2026#day-8",
  },
];

// Hidden pages stay out of the results (see SHOW_TRIP_PAGES in features.ts).
export const SEARCH_INDEX: SearchEntry[] = ALL_ENTRIES.filter(
  (e) => SHOW_TRIP_PAGES || !e.href.startsWith("/trip"),
);
