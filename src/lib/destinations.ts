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
//   3. Give it as many videos as you like; with more than one, the card plays
//      them in order and shows buttons to switch between them.
// ─────────────────────────────────────────────────────────────────────────────

export type DestinationVideo = {
  src: string;
  /** Still image shown while the video loads. */
  poster?: string;
  /** Short caption for this clip, e.g. "Gamla Stan at dusk". */
  caption?: string;
};

export type Destination = {
  /** Unique, lowercase; also the folder name under /public/videos/. */
  id: string;
  /** Name shown on the globe, the buttons and the card. */
  name: string;
  /** Small line above the title, e.g. the city or region. */
  subtitle?: string;
  lat: number;
  lng: number;
  videos: DestinationVideo[];
};

export const DESTINATIONS: Destination[] = [
  {
    id: "sweden",
    name: "Sweden",
    lat: 59.33,
    lng: 18.07,
    videos: [
      { src: "/videos/sweden/1.mp4", poster: "/videos/sweden/1.jpg", caption: "Northern lights" },
    ],
  },
  {
    id: "italy",
    name: "Italy",
    lat: 42.5,
    lng: 12.5,
    videos: [
      { src: "/videos/italy/1.mp4", poster: "/videos/italy/1.jpg", caption: "Venice" },
    ],
  },
  {
    id: "switzerland",
    name: "Switzerland",
    lat: 46.8,
    lng: 8.23,
    videos: [
      { src: "/videos/switzerland/1.mp4", poster: "/videos/switzerland/1.jpg", caption: "Iseltwald" },
      { src: "/videos/switzerland/2.mp4", poster: "/videos/switzerland/2.jpg", caption: "Matterhorn, Zermatt" },
    ],
  },
  {
    id: "france",
    name: "France",
    lat: 46.6,
    lng: 2.4,
    videos: [
      { src: "/videos/france/1.mp4", poster: "/videos/france/1.jpg", caption: "Mont-Saint-Michel" },
      { src: "/videos/france/2.mp4", poster: "/videos/france/2.jpg", caption: "Eiffel Tower by day, Paris" },
      { src: "/videos/france/3.mp4", poster: "/videos/france/3.jpg", caption: "Eiffel Tower by night, Paris" },
    ],
  },
  {
    id: "istanbul",
    name: "Istanbul",
    subtitle: "Türkiye",
    lat: 41.01,
    lng: 28.98,
    videos: [
      { src: "/videos/istanbul/1.mp4", poster: "/videos/istanbul/1.jpg", caption: "The cats of Istanbul" },
    ],
  },
];
