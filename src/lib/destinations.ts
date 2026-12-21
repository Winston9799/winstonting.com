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
  /** Chinese name, shown first. */
  name: string;
  /** English name. */
  nameEn: string;
  /** Small line above the title, e.g. the city or region. */
  subtitle?: string;
  lat: number;
  lng: number;
  videos: DestinationVideo[];
};

export const DESTINATIONS: Destination[] = [
  {
    id: "sweden",
    name: "瑞典",
    nameEn: "Sweden",
    subtitle: "Stockholm · 斯德哥尔摩",
    lat: 59.33,
    lng: 18.07,
    videos: [{ src: "/videos/sweden/1.mp4", poster: "/videos/sweden/1.jpg" }],
  },
  {
    id: "italy",
    name: "意大利",
    nameEn: "Italy",
    subtitle: "Italia",
    lat: 42.5,
    lng: 12.5,
    videos: [
      { src: "/videos/italy/1.mp4", poster: "/videos/italy/1.jpg", caption: "Venezia · 威尼斯" },
    ],
  },
  {
    id: "switzerland",
    name: "瑞士",
    nameEn: "Switzerland",
    subtitle: "Schweiz · Suisse",
    lat: 46.8,
    lng: 8.23,
    videos: [
      { src: "/videos/switzerland/1.mp4", poster: "/videos/switzerland/1.jpg", caption: "Iseltwald · 伊瑟尔特瓦尔德" },
    ],
  },
  {
    id: "france",
    name: "法国",
    nameEn: "France",
    lat: 46.6,
    lng: 2.4,
    videos: [
      { src: "/videos/france/1.mp4", poster: "/videos/france/1.jpg", caption: "Mont-Saint-Michel · 圣米歇尔山" },
    ],
  },
  {
    id: "istanbul",
    name: "伊斯坦布尔",
    nameEn: "Istanbul",
    subtitle: "Türkiye · 土耳其",
    lat: 41.01,
    lng: 28.98,
    videos: [{ src: "/videos/istanbul/1.mp4", poster: "/videos/istanbul/1.jpg" }],
  },
];
