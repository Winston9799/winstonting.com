// ─── GLOBE DESTINATIONS ───────────────────────────────────────────────────────
// Everything the homepage globe shows comes from this list: every entry becomes
// a hotspot on the globe and a button under it, in this order.
//
// To add a place (a country such as Japan, or a city such as Istanbul):
//   1. Put its videos in /public/videos/<id>/ (1.mp4, 2.mp4, …). Short muted
//      loops work best: 720p, 10–20 s, H.264 MP4, ideally under 10 MB each.
//      A poster (/public/videos/<id>/1.jpg) shows while a video loads.
//   2. Add an entry below. lat/lng is where the hotspot sits: the capital or
//      the place the videos were shot (look it up on Google Maps: right-click,
//      the first line is "lat, lng").
//      Every video needs `uploaded` (today's date) and `seconds` (its length):
//      search engines read them.
//   3. Give it as many videos as you like; with more than one, the card plays
//      them in order and shows buttons to switch between them.
//   4. A city such as Beijing or Chengdu: one entry per city, each with
//      country: "China". Every city has its own tab and dot; the country shows
//      as a small line on the film. (To put a country's cities behind one tab
//      instead, see ONE_TAB_COUNTRIES at the end of this file.)
//   5. Optional: keywords — other words people might type in the site search
//      to find it (cities, landmarks, other spellings). Every video is in the
//      search automatically. A video can carry its own keywords too (a town or
//      landmark only that clip shows), so a search finds just that clip.
// ─────────────────────────────────────────────────────────────────────────────

export type DestinationVideo = {
  src: string;
  /** Still image shown while the video loads. */
  poster?: string;
  /** When it went on the site, and its length: for search engines (videoSchema.ts). */
  uploaded: string;
  seconds: number;
  /** Short caption for this clip, ending in the year: "Gamla Stan at dusk, 2024". */
  caption?: string;
  /** Search words for this clip only (the place's keywords cover all its clips). */
  keywords?: string[];
};

export type Destination = {
  /** Unique, lowercase; also the folder name under /public/videos/. */
  id: string;
  /** Name shown on the globe, the buttons and the card. */
  name: string;
  /** The country a city is in: small line above its name (see step 4 above). */
  country?: string;
  /** Small line above the title, e.g. the city or region. */
  subtitle?: string;
  lat: number;
  lng: number;
  /** The globe opens on the other places (Europe); this one is found by turning it. */
  outsideOpeningView?: boolean;
  /** Extra words the site search matches, e.g. cities and landmarks. */
  keywords?: string[];
  videos: DestinationVideo[];
};

// ─── Opening a video from elsewhere (e.g. the site search) ──────────────────
// On the homepage, openGlobeVideo() tells the globe to turn to the place and
// play the clip. From any other page, link to globeVideoHref() instead: the
// globe reads the #watch=… hash when the homepage loads.
export const GLOBE_OPEN_EVENT = "globe:open";
export type GlobeOpenDetail = { id: string; clip: number; play: boolean };

export function globeVideoHref(id: string, clip = 0) {
  return `/#watch=${id}-${clip + 1}`;
}

/** Parses "#watch=france-2" → { id: "france", clip: 1 }. */
export function parseGlobeHash(hash: string): { id: string; clip: number } | null {
  const m = /^#watch=([a-z0-9-]+?)(?:-(\d+))?$/.exec(hash);
  return m ? { id: m[1], clip: m[2] ? Number(m[2]) - 1 : 0 } : null;
}

export function openGlobeVideo(id: string, clip = 0, play = true) {
  window.dispatchEvent(
    new CustomEvent<GlobeOpenDetail>(GLOBE_OPEN_EVENT, { detail: { id, clip, play } }),
  );
}

export const DESTINATIONS: Destination[] = [
  {
    id: "sweden",
    name: "Sweden",
    lat: 59.33,
    lng: 18.07,
    keywords: ["aurora", "Scandinavia", "Nordic", "Europe"],
    videos: [
      { src: "/videos/sweden/1.mp4", poster: "/videos/sweden/1.jpg", uploaded: "2026-12-21T13:42:24Z", seconds: 25, caption: "Northern lights, 2024" },
    ],
  },
  {
    id: "italy",
    name: "Italy",
    // Northern Italy, among its films (Venice, Cinque Terre, Pisa), and clear
    // of Vatican City in Rome.
    lat: 44.3,
    lng: 11.0,
    keywords: ["Italia", "Europe"],
    videos: [
      { src: "/videos/italy/1.mp4", poster: "/videos/italy/1.jpg", uploaded: "2026-12-21T13:27:51Z", seconds: 59, caption: "Venice, 2026", keywords: ["Venezia", "gondola"] },
      {
        src: "/videos/italy/2.mp4",
        poster: "/videos/italy/2.jpg",
        uploaded: "2026-12-22T00:30:23Z", seconds: 58,
        caption: "Cinque Terre, 2026",
        keywords: ["Manarola", "Vernazza", "Riomaggiore", "Liguria"],
      },
      {
        src: "/videos/italy/3.mp4",
        poster: "/videos/italy/3.jpg",
        uploaded: "2026-12-22T00:30:23Z", seconds: 59,
        caption: "Leaning Tower and Cathedral, Pisa, 2026",
        keywords: ["Tuscany", "Toscana", "Piazza dei Miracoli"],
      },
    ],
  },
  {
    id: "vatican",
    name: "Vatican City",
    lat: 41.9022,
    lng: 12.4539,
    keywords: ["Vatican", "St. Peter's Basilica", "Saint Peter", "Rome", "Roma", "Swiss Guard", "Europe"],
    videos: [
      { src: "/videos/vatican/1.mp4", poster: "/videos/vatican/1.jpg", uploaded: "2026-12-22T00:30:23Z", seconds: 35, caption: "St. Peter's Basilica, 2026" },
    ],
  },
  {
    id: "switzerland",
    name: "Switzerland",
    lat: 46.8,
    lng: 8.23,
    keywords: ["Swiss", "Alps", "Europe"],
    videos: [
      { src: "/videos/switzerland/2.mp4", poster: "/videos/switzerland/2.jpg", uploaded: "2026-12-21T13:34:35Z", seconds: 59, caption: "Matterhorn, Zermatt, 2026" },
      {
        src: "/videos/switzerland/1.mp4",
        poster: "/videos/switzerland/1.jpg",
        uploaded: "2026-12-21T13:27:51Z", seconds: 49,
        caption: "Iseltwald, 2026",
        keywords: ["Interlaken", "Lake Brienz"],
      },
    ],
  },
  {
    id: "france",
    name: "France",
    lat: 46.6,
    lng: 2.4,
    keywords: ["Europe"],
    videos: [
      { src: "/videos/france/1.mp4", poster: "/videos/france/1.jpg", uploaded: "2026-12-21T13:13:23Z", seconds: 45, caption: "Mont-Saint-Michel, 2026", keywords: ["Normandy"] },
      { src: "/videos/france/2.mp4", poster: "/videos/france/2.jpg", uploaded: "2026-12-21T13:42:24Z", seconds: 31, caption: "Eiffel Tower by day, Paris, 2026" },
      { src: "/videos/france/3.mp4", poster: "/videos/france/3.jpg", uploaded: "2026-12-21T13:42:24Z", seconds: 29, caption: "Eiffel Tower by night, Paris, 2026" },
    ],
  },
  {
    id: "istanbul",
    name: "Istanbul",
    subtitle: "Türkiye",
    lat: 41.01,
    lng: 28.98,
    keywords: ["Turkey", "Turkiye", "cats", "Bosphorus"],
    videos: [
      { src: "/videos/istanbul/1.mp4", poster: "/videos/istanbul/1.jpg", uploaded: "2026-12-21T13:38:37Z", seconds: 50, caption: "The cats of Istanbul, 2026" },
    ],
  },
  {
    id: "beijing",
    name: "Beijing",
    country: "China",
    lat: 39.92,
    lng: 116.4,
    outsideOpeningView: true,
    keywords: ["Peking", "Asia"],
    videos: [
      { src: "/videos/beijing/1.mp4", poster: "/videos/beijing/1.jpg", uploaded: "2026-12-23T15:00:00Z", seconds: 73, caption: "Gubei Water Town, 2025", keywords: ["Gubei", "Gubeikou", "Miyun", "water town"] },
      { src: "/videos/beijing/2.mp4", poster: "/videos/beijing/2.jpg", uploaded: "2026-12-23T15:00:00Z", seconds: 87, caption: "The Forbidden City, 2025", keywords: ["Forbidden City", "Palace Museum", "Gugong", "Jingshan"] },
    ],
  },
  {
    id: "chengdu",
    name: "Chengdu",
    country: "China",
    lat: 30.67,
    lng: 104.07,
    outsideOpeningView: true,
    keywords: ["Sichuan", "Asia"],
    videos: [
      { src: "/videos/chengdu/1.mp4", poster: "/videos/chengdu/1.jpg", uploaded: "2026-12-24T03:00:00Z", seconds: 37, caption: "Panda Valley, 2026", keywords: ["panda", "giant panda", "red panda", "Dujiangyan"] },
    ],
  },
  {
    id: "hongkong",
    name: "Hong Kong",
    lat: 22.3,
    lng: 114.17,
    outsideOpeningView: true,
    keywords: ["HK", "Asia"],
    videos: [
      { src: "/videos/hongkong/1.mp4", poster: "/videos/hongkong/1.jpg", uploaded: "2026-12-24T13:00:00Z", seconds: 33, caption: "Harbour and city lights, 2025", keywords: ["Victoria Harbour", "Kowloon", "tram", "skyline", "night"] },
    ],
  },
  {
    id: "taiwan",
    name: "Taiwan",
    lat: 25.05,
    lng: 121.55,
    outsideOpeningView: true,
    keywords: ["Taipei", "Asia"],
    videos: [
      { src: "/videos/taiwan/1.mp4", poster: "/videos/taiwan/1.jpg", uploaded: "2026-12-24T15:30:00Z", seconds: 60, caption: "Shifen Waterfall and Jiufen, 2024", keywords: ["Taipei 101", "lanterns", "tea house"] },
    ],
  },
  {
    id: "kyoto",
    name: "Kyoto",
    country: "Japan",
    lat: 35.01,
    lng: 135.77,
    outsideOpeningView: true,
    keywords: ["Asia"],
    videos: [
      { src: "/videos/kyoto/1.mp4", poster: "/videos/kyoto/1.jpg", uploaded: "2026-12-26T04:00:00Z", seconds: 63, caption: "Autumn in Kyoto and Nara, 2023", keywords: ["Arashiyama", "bamboo", "Fushimi Inari", "torii", "Todaiji", "deer", "maple", "autumn leaves"] },
    ],
  },
  {
    id: "singapore",
    name: "Singapore",
    lat: 1.29,
    lng: 103.85,
    outsideOpeningView: true,
    keywords: ["Asia", "Southeast Asia", "fireworks", "Chinese New Year", "Lunar New Year", "CNY"],
    videos: [
      { src: "/videos/singapore/1.mp4", poster: "/videos/singapore/1.jpg", uploaded: "2026-12-22T16:05:28Z", seconds: 26, caption: "Lunar New Year fireworks, 2026" },
    ],
  },
];

// ─── TABS ────────────────────────────────────────────────────────────────────
// One per place, in list order. The cities of a country named here share one
// tab instead: it zooms the globe in to the country, with a dot per city to
// choose from. Meant for when a country has so many that the row gets too long.
const ONE_TAB_COUNTRIES: string[] = [];

// `places` are positions in DESTINATIONS; `films` counts them all.
export type DestinationGroup = { id: string; name: string; places: number[]; films: number };

export const GROUPS: DestinationGroup[] = [];
DESTINATIONS.forEach((d, i) => {
  const shared = d.country && ONE_TAB_COUNTRIES.includes(d.country) ? d.country : null;
  const id = shared ? shared.toLowerCase().replace(/[^a-z0-9]+/g, "-") : d.id;
  let g = GROUPS.find((x) => x.id === id);
  if (!g) GROUPS.push((g = { id, name: shared ?? d.name, places: [], films: 0 }));
  g.places.push(i);
  g.films += d.videos.length;
});
