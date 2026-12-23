// ─── GLOBE VIDEOS (homepage, 2nd section) ────────────────────────────────────
// The Earth at night (src/lib/nightGlobe.ts). Pointing at a hotspot — or tapping it, or one
// of the buttons above — turns the globe to that place, zooms in, and opens a
// card that plays its videos. The places come from src/lib/destinations.ts.
// ─────────────────────────────────────────────────────────────────────────────
"use client";

import SectionHeading from "@/components/SectionHeading";
import { trackFilm, type FilmMoment } from "@/lib/filmTracking";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  DESTINATIONS,
  GLOBE_OPEN_EVENT,
  GROUPS,
  parseGlobeHash,
  type Destination,
  type GlobeOpenDetail,
} from "@/lib/destinations";

const PI = Math.PI;

// How far the + / − buttons (and pinching) can zoom: never so small the
// globe is lost in the frame, never so close the map turns blurry.
const ZOOM_MIN = 0.9;
const ZOOM_MAX = 3;
const ZOOM_STEP = 1.3;
const clampZoom = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

// The globe's rotation that puts (lat, lng) at its centre, facing the viewer.
function anglesFor(lat: number, lng: number): [number, number] {
  return [PI - ((lng * PI) / 180 - PI / 2), (lat * PI) / 180];
}

// Where (lat, lng) ends up on the unit sphere for a given rotation: x right,
// y up, z towards the viewer (z <= 0 means it is on the far side).
function project(lat: number, lng: number, phi: number, theta: number) {
  const r = (lat * PI) / 180;
  const a = (lng * PI) / 180;
  const c = Math.cos(r);
  let x = c * Math.cos(a);
  let y = Math.sin(r);
  let z = -c * Math.sin(a);
  const cp = Math.cos(phi), sp = Math.sin(phi);
  [x, z] = [x * cp + z * sp, -x * sp + z * cp];
  const ct = Math.cos(theta), st = Math.sin(theta);
  [y, z] = [y * ct - z * st, y * st + z * ct];
  return { x, y, z };
}

// Shortest way round from one angle to another.
function nearestAngle(from: number, to: number) {
  let d = (to - from) % (2 * PI);
  if (d > PI) d -= 2 * PI;
  if (d < -PI) d += 2 * PI;
  return from + d;
}

type View = { phi: number; theta: number; scale: number; sx: number; sy: number };

// Start facing the middle of the places on the list, zoomed in just enough
// that all of them fit (a list of European cities gets a closer view than one
// that spans the world). Places marked outsideOpeningView don't count: the
// visitor finds those by turning the globe or from the tabs.
function homeView(): View {
  const places = DESTINATIONS.filter((d) => !d.outsideOpeningView);
  const n = Math.max(1, places.length);
  // Average on the sphere, so places either side of the date line still work.
  let X = 0, Y = 0, Z = 0;
  for (const d of places) {
    const la = (d.lat * PI) / 180, lo = (d.lng * PI) / 180;
    X += Math.cos(la) * Math.cos(lo);
    Y += Math.cos(la) * Math.sin(lo);
    Z += Math.sin(la);
  }
  const lat = (Math.atan2(Z / n, Math.hypot(X / n, Y / n)) * 180) / PI;
  const lng = (Math.atan2(Y / n, X / n) * 180) / PI;
  const [phi, theta] = anglesFor(lat, lng);
  // How far the furthest place is from the middle, as seen on screen.
  let spread = 0;
  for (const d of places) {
    const p = project(d.lat, d.lng, phi, theta);
    spread = Math.max(spread, Math.hypot(p.x, p.y));
  }
  const scale = Math.min(1.6, Math.max(1, 0.55 / Math.max(spread, 0.01)));
  return { phi, theta, scale, sx: 0, sy: 0 };
}
const HOME = homeView();

// The dots on the globe: one per country or stand-alone place, plus one per
// city of a country with several. The country's own dot (place: null) shows
// until the country is opened, then its cities take over.
type Spot = { group: number; place: number | null; name: string; lat: number; lng: number };
const SPOTS: Spot[] = GROUPS.flatMap((g, group) => {
  const cities = g.places.map((place) => ({ group, place, ...DESTINATIONS[place] }));
  if (cities.length === 1) return cities; // the dot carries the city's own name
  const mid = (k: "lat" | "lng") => cities.reduce((sum, c) => sum + c[k], 0) / cities.length;
  return [{ group, place: null, name: g.name, lat: mid("lat"), lng: mid("lng") }, ...cities];
});
const groupOf = (place: number) => GROUPS.findIndex((g) => g.places.includes(place));
const hasCities = (group: number | null) => group !== null && GROUPS[group]?.places.length > 1;

// Facing a country, as close as its cities all fit.
function countryView(group: number) {
  const { lat, lng } = SPOTS.find((s) => s.group === group && s.place === null)!;
  const [phi, theta] = anglesFor(lat, lng);
  const spread = Math.max(...GROUPS[group].places.map((i) => {
    const p = project(DESTINATIONS[i].lat, DESTINATIONS[i].lng, phi, theta);
    return Math.hypot(p.x, p.y);
  }));
  return { phi, theta, scale: Math.min(ZOOM_MAX, Math.max(1.6, 0.7 / Math.max(spread, 0.01))) };
}

// Where a label may sit, tried in order: level with its dot, then nudged up or
// down (px) when places are close together.
const LABEL_SPOTS = [0, -28, 28, -56, 56, -84, 84].flatMap((dy) =>
  (["right", "left"] as const).map((side) => ({ side, dy })),
);

// Pointing selects a place, but only when the mouse itself moved onto it:
// a hotspot gliding under a still cursor (the globe turning, the page
// scrolling) must not change what is playing. Touch selects by tapping.
function pointedAt(e: React.PointerEvent) {
  return e.pointerType === "mouse" && (e.movementX !== 0 || e.movementY !== 0);
}

export default function GlobeVideos() {
  const stageRef = useRef<HTMLDivElement>(null);
  // The open tab (position in GROUPS), for code outside React renders.
  const areaRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // Where each label sat last frame; it stays there while that spot is free,
  // so labels don't hop about as the globe sways.
  const spots = useRef<({ side: "right" | "left"; dy: number } | null)[]>([]);
  // Hovering selects only after the mouse rests on a place for a moment, so
  // sweeping across close-together places doesn't flick between them.
  const hoverTimer = useRef<number | undefined>(undefined);
  const hoverAt = (i: number) => {
    // Resting on the country that's already open mustn't close its film.
    if (SPOTS[i].place === null && SPOTS[i].group === areaRef.current) return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => pick(i), 220);
  };
  const hoverOut = () => window.clearTimeout(hoverTimer.current);
  // Close-together places have overlapping tap areas, so a tap or hover on
  // the globe goes to the place actually under the finger or pointer: a
  // name label it lands on, else the nearest dot.
  const placeAt = (x: number, y: number, fallback: number) => {
    let best = fallback, bestD = Infinity;
    hotRefs.current.forEach((el, i) => {
      if (!el || el.style.opacity === "0" || el.style.visibility === "hidden") return;
      const label = el.lastElementChild as HTMLElement | null;
      if (label && label.dataset.side !== "none") {
        const r = label.getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) { best = i; bestD = -1; return; }
      }
      if (bestD < 0) return;
      const dot = el.firstElementChild as HTMLElement | null;
      if (!dot) return;
      const r = dot.getBoundingClientRect();
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  };
  // The place whose films are open (position in DESTINATIONS), and the tab it
  // belongs to. A country with several cities can be open with no place chosen
  // yet: then the globe shows its cities.
  const [active, setActive] = useState<number | null>(null);
  const [area, setArea] = useState<number | null>(null);
  const [clip, setClip] = useState(0);
  // Videos wait for the play button; pressing it plays with sound, and the
  // speaker button mutes. Once playing, the next video of the same place
  // follows on its own; a new place starts paused again.
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  useEffect(() => { playingRef.current = playing; }, [playing]);
  // Scrolled on to another section: pause, so the sound doesn't follow. The
  // card stays open at the same spot, ready to play again.
  const isFull = useRef(false); // full screen covers the page: never pause there
  useEffect(() => {
    const stage = stageRef.current;
    if (!playing || !stage) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio < 0.35 && !isFull.current) setPlaying(false);
    }, { threshold: [0, 0.35] });
    io.observe(stage);
    return () => io.disconnect();
  }, [playing]);
  const [muted, setMuted] = useState(false);
  // The card takes each video's own shape (width ÷ height), read from the
  // video file itself, so nothing is cropped: wide for landscape, tall for
  // vertical phone videos.
  const [ratio, setRatio] = useState(16 / 10);
  // True while the clips are being swiped or are gliding into place
  // (reported by ClipCarousel); the rotate hints wait until it's false.
  const [moving, setMoving] = useState(false);
  // Full screen: the card grows to fill the screen (the same <video>, so it
  // keeps playing); the shrink button returns it to the card, still playing. Uses the browser's real full screen where it exists;
  // on iPhone, which only allows that for bare videos, it fills the window.
  const [full, setFull] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  // The shown clip's <video>, for the progress line (set by ClipPlayer).
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);
  // Phone layout (matches the CSS breakpoint): fixed-size card, rotate hint.
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const set = () => setPhone(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);

  // Another clip of the same place: it waits on its play button, nothing
  // starts by itself.
  // On desktop the card takes the video's shape. Sliding while it changes shape
  // overshoots and shows black, so then the card fades out, is rebuilt in the
  // new shape (`cuts`), and fades in.
  const [cuts, setCuts] = useState(0);
  const fadeOut = useRef<Animation | null>(null);
  const showClip = (n: number) => {
    setPlaying(false);
    const card = cardRef.current;
    const videos = active === null ? [] : DESTINATIONS[active].videos;
    const tall = (k: number) => (SHAPES.get(videos[k]?.poster ?? "") ?? 1) < 1;
    if (!card || phone || full || tall(clip) === tall(n)) { setClip(n); return; }
    fadeOut.current?.cancel();
    const out = card.animate({ opacity: [1, 0] }, { duration: 160, easing: "ease-out", fill: "forwards" });
    out.onfinish = () => { setClip(n); setCuts((c) => c + 1); };
    fadeOut.current = out;
  };
  // Fades the card in after such a cut, or when another place takes it over.
  const wasOpen = useRef(false);
  useLayoutEffect(() => {
    const open = active !== null, before = wasOpen.current;
    wasOpen.current = open;
    fadeOut.current?.cancel();
    fadeOut.current = null;
    // Opening and closing have their own animation; a phone's card never changes shape.
    if (!open || !before || window.matchMedia("(max-width: 767px)").matches) return;
    cardRef.current?.animate({ opacity: [0, 1] }, { duration: 320, easing: "ease-out" });
  }, [active, cuts]);

  // Animation state lives in refs so the frame loop never re-renders React.
  const view = useRef<View>({ ...HOME });
  const target = useRef<View>({ ...HOME });
  const activeRef = useRef<number | null>(null);
  const pointerInside = useRef(false);
  // Idle sway centre: starts at HOME, moves when the visitor drags the globe.
  const base = useRef(HOME.phi);
  const drag = useRef<{ x: number; y: number; phi: number; theta: number; moved: boolean } | null>(null);

  // Latest card shape, for aim() (which runs outside React renders).
  const ratioRef = useRef(ratio);

  // Turn and zoom the globe so place i sits clear of the video card.
  const aim = useCallback((i: number) => {
    const d = DESTINATIONS[i];
    const stage = stageRef.current;
    const w = stage?.clientWidth ?? 1000;
    const wide = w >= 768;
    const [phi, theta] = anglesFor(d.lat, d.lng);
    const g = groupOf(i);
    const scale = Math.max(wide ? 2.1 : 1.9, hasCities(g) ? countryView(g).scale : 0);
    // Phone: the card fills the whole stage whatever the video's shape, so
    // the globe just turns to the place behind it.
    openedAt.current = performance.now();
    target.current = {
      phi: nearestAngle(view.current.phi, phi),
      theta,
      scale,
      // Desktop: globe slides left, card sits on the right.
      sx: wide ? -w * 0.22 : 0,
      sy: 0,
    };
  }, []);

  const select = useCallback((i: number) => {
    if (activeRef.current === i) return;
    activeRef.current = i;
    areaRef.current = groupOf(i);
    setActive(i);
    setArea(groupOf(i));
    setClip(0);
    setPlaying(false);
    aim(i);
  }, [aim, setClip, setPlaying]);

  // Turn to a country and show its cities, with no film open.
  const aimCountry = useCallback((g: number) => {
    const v = countryView(g);
    target.current = { ...v, phi: nearestAngle(view.current.phi, v.phi), sx: 0, sy: 0 };
  }, []);
  const openGroup = useCallback((g: number) => {
    if (!hasCities(g)) { select(GROUPS[g].places[0]); return; }
    activeRef.current = null;
    areaRef.current = g;
    setActive(null);
    setArea(g);
    setPlaying(false);
    aimCountry(g);
  }, [aimCountry, select, setPlaying]);
  const pick = (s: number) => {
    const { place, group } = SPOTS[s];
    if (place === null) openGroup(group);
    else select(place);
  };

  // Sideways-scrolling place row: which ends have more tags hidden past them
  // (fades that side), and a one-time nudge the first time
  // the row comes into view so it's clear it can be swiped.
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const row = chipsRef.current;
    if (!row) return;
    const update = () => {
      const max = row.scrollWidth - row.clientWidth;
      setMore({ left: row.scrollLeft > 4, right: row.scrollLeft < max - 4 });
    };
    update();
    row.addEventListener("scroll", update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(row);

    let nudged = false;
    const timers: number[] = [];
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || nudged) return;
      nudged = true;
      seen.disconnect();
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || row.scrollWidth <= row.clientWidth || row.scrollLeft > 0) return;
      timers.push(window.setTimeout(() => row.scrollTo({ left: 56, behavior: "smooth" }), 600));
      timers.push(window.setTimeout(() => row.scrollTo({ left: 0, behavior: "smooth" }), 1300));
    }, { threshold: 1 });
    seen.observe(row);

    return () => {
      row.removeEventListener("scroll", update);
      resize.disconnect();
      seen.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);

  // The gold pill under the chosen place: slides to its tag's position.
  const [pill, setPill] = useState({ left: 0, width: 0, show: false });
  useEffect(() => {
    const row = chipsRef.current;
    if (!row) return;
    const place = () => {
      const chip = row.querySelector<HTMLElement>(`[data-chip="${area}"]`);
      if (chip) setPill({ left: chip.offsetLeft, width: chip.offsetWidth, show: true });
      else setPill((p) => ({ ...p, show: false }));
    };
    place();
    const resize = new ResizeObserver(place);
    resize.observe(row);
    return () => resize.disconnect();
  }, [area]);

  // Keep the chosen place's tag in view in the sideways-scrolling row.
  useEffect(() => {
    const row = chipsRef.current;
    const chip = row?.querySelector<HTMLElement>(`[data-chip="${area}"]`);
    if (!row || !chip) return;
    const left = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [area]);

  useEffect(() => {
    ratioRef.current = ratio;
  }, [ratio]);

  const exitFull = useCallback(() => {
    setFull(false);
    try { (screen.orientation as ScreenOrientation & { unlock?: () => void }).unlock?.(); } catch {}
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  const enterFull = useCallback(() => {
    setFull(true);
    const card = cardRef.current;
    if (card && document.fullscreenEnabled && !document.fullscreenElement) {
      card.requestFullscreen()
        .then(() => {
          // Android: turn a landscape video sideways by itself. (iPhone can't;
          // the hint on the card asks the visitor to turn the phone.)
          if (ratioRef.current > 1 && window.matchMedia("(max-width: 767px)").matches) {
            const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
            return o.lock?.("landscape");
          }
        })
        .catch(() => {});
    }
  }, []);

  // Leaving the browser's full screen (Esc, swipe, system button) shrinks the card too.
  useEffect(() => {
    const onChange = () => !document.fullscreenElement && setFull(false);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // No page scrolling behind the full-screen video, and on the way out put
  // the page back where it was, so the video card is right there again
  // (leaving the browser's full screen can jump the page to the top).
  useEffect(() => {
    if (!full) return;
    isFull.current = true;
    const y = window.scrollY;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
      const restore = () => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      restore();
      requestAnimationFrame(restore);
      setTimeout(restore, 250);
      // Only now does scrolling away count again (see the pause above).
      setTimeout(() => { isFull.current = !!document.querySelector(".globe-card.is-full"); }, 400);
    };
  }, [full]);

  const zoomBy = (f: number) => {
    target.current.scale = clampZoom(target.current.scale * f);
  };

  const close = useCallback(() => {
    setFull(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    // From a city's film back to its country's cities; from there (or from
    // any other place) back to the whole globe.
    if (activeRef.current !== null && hasCities(areaRef.current)) { openGroup(areaRef.current!); return; }
    activeRef.current = null;
    areaRef.current = null;
    setActive(null);
    setArea(null);
    setPlaying(false);
    target.current = { ...HOME, phi: nearestAngle(view.current.phi, base.current) };
  }, [openGroup, setPlaying]);

  // Build the globe only when its section is about to scroll into view: the
  // WebGL set-up is the heaviest work on the page, and most visitors land on
  // the hero first.
  const [near, setNear] = useState(false);
  // Fetch the cover pictures early too, each place's first one first, so a
  // card opens on a picture instead of black.
  const covers = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    if (!near || covers.current.length) return;
    const first = DESTINATIONS.map((d) => d.videos[0]?.poster);
    const rest = DESTINATIONS.flatMap((d) => d.videos.slice(1).map((v) => v.poster));
    for (const src of [...first, ...rest]) {
      if (!src) continue;
      const img = new Image();
      img.fetchPriority = first.includes(src) ? "auto" : "low";
      img.onload = () => SHAPES.set(src, img.naturalWidth / img.naturalHeight);
      img.src = src;
      covers.current.push(img);
    }
  }, [near]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setNear(true);
      io.disconnect();
    }, { rootMargin: "0px" });
    io.observe(stage);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage || !near) return;

    // The renderer and its map load only now, when the globe comes into
    // view, so nothing of it is downloaded while the page first loads.
    let cancelled = false;
    let teardown = () => {};
    import("@/lib/nightGlobe").then(({ createNightGlobe }) => {
      if (cancelled) return;

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      let w = stage.clientWidth;
      let h = stage.clientHeight;

      // Phones get the 2K map (52 KB), larger screens the 4K one (168 KB).
      const map = Math.max(w, h) < 900 ? "/earth-night-2k.webp" : "/earth-night-4k.webp";
      // Without WebGL2 the places still work, just over a plain background.
      const globe = createNightGlobe(canvas, map, dpr);
      const draw = () => globe?.render({ width: w, height: h, ...view.current });

      const resize = new ResizeObserver(() => {
        w = stage.clientWidth;
        h = stage.clientHeight;
        // Re-aim only: keep the clip and whether it's playing (phones resize
        // the page as the address bar hides).
        if (activeRef.current !== null) aim(activeRef.current);
        else if (areaRef.current !== null) aimCountry(areaRef.current);
      });
      resize.observe(stage);

      let visible = true;
      const seen = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
      seen.observe(stage);

      // Drag to turn the globe (mouse or finger); two fingers pinch to zoom.
      const touches = new Map<number, { x: number; y: number }>();
      let pinch: { dist: number; scale: number } | null = null;
      const spread = () => {
        const [a, b] = [...touches.values()];
        return Math.hypot(a.x - b.x, a.y - b.y);
      };
      const down = (e: PointerEvent) => {
        if ((e.target as HTMLElement).closest(".globe-hot, .globe-card, .globe-zoom, .globe-back")) return;
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (touches.size === 2) {
          drag.current = null;
          pinch = { dist: spread(), scale: target.current.scale };
          return;
        }
        drag.current = { x: e.clientX, y: e.clientY, phi: target.current.phi, theta: target.current.theta, moved: false };
      };
      const move = (e: PointerEvent) => {
        if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && touches.size === 2) {
          target.current.scale = clampZoom(pinch.scale * (spread() / Math.max(pinch.dist, 1)));
          return;
        }
        const d = drag.current;
        if (!d) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < 6) return;
        d.moved = true;
        const per = 1 / (0.8 * (Math.min(w, h) / 2) * view.current.scale);
        target.current.phi = d.phi + dx * per;
        target.current.theta = Math.max(-1.2, Math.min(1.2, d.theta + dy * per));
        // Looking around inside a country doesn't move where the globe rests.
        if (!hasCities(areaRef.current)) base.current = target.current.phi;
      };
      const up = (e: PointerEvent) => {
        touches.delete(e.pointerId);
        if (touches.size < 2) pinch = null;
        // Sway resumes from where the visitor left the globe.
        if (drag.current?.moved && !hasCities(areaRef.current)) base.current = target.current.phi - Math.sin(performance.now() / 6000) * 0.35;
        drag.current = null;
      };
      stage.addEventListener("pointerdown", down);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);

      let raf = 0;
      const frame = () => {
        raf = requestAnimationFrame(frame);
        if (!visible) return;
        // Once the globe has turned to the chosen place, stop drawing it while
        // the video plays (and on phones, where the card covers it, as soon as
        // the card is in): the video gets the whole machine and stays smooth.
        if (
          activeRef.current !== null &&
          performance.now() - openedAt.current > 1800 &&
          (w < 768 || (playingRef.current && !drag.current))
        ) return;
        const v = view.current, t = target.current;
        if (areaRef.current === null && !pointerInside.current && !drag.current && !reduced) {
          // Sway gently either side of the places instead of spinning away.
          t.phi = base.current + Math.sin(performance.now() / 6000) * 0.35;
        }
        const k = reduced ? 1 : 0.07;
        v.phi += (t.phi - v.phi) * k;
        v.theta += (t.theta - v.theta) * k;
        v.scale += (t.scale - v.scale) * k;
        v.sx += (t.sx - v.sx) * k;
        v.sy += (t.sy - v.sy) * k;

        draw();

        // Pin each hotspot to its spot on the globe. Each label takes the first
        // free spot: beside its dot, else nudged up or down with a thin line
        // back to the dot, so close-together places all keep their names.
        // The active place is placed first.
        const R = 0.8 * (Math.min(w, h) / 2) * v.scale;
        const cx = w / 2 + v.sx, cy = h / 2 + v.sy;
        const placed: [number, number, number, number][] = [];
        // Inside a country: only its cities. Otherwise one dot per country.
        const inside = hasCities(areaRef.current);
        const hidden = (s: Spot) => inside
          ? s.group !== areaRef.current || s.place === null
          : hasCities(s.group) && s.place !== null;
        const isActive = (i: number) => SPOTS[i].place !== null && SPOTS[i].place === activeRef.current;
        const pts = SPOTS.map((s) => {
          const p = project(s.lat, s.lng, v.phi, v.theta);
          return { x: cx + p.x * R, y: cy - p.y * R, z: hidden(s) ? -1 : p.z };
        });
        const order = SPOTS.map((s, i) => ({ i, p: project(s.lat, s.lng, v.phi, v.theta) }))
          // Fixed order (active first, then list order) so who gets the best
          // spot doesn't change from frame to frame.
          .sort((a, b) => (isActive(a.i) ? -1 : isActive(b.i) ? 1 : a.i - b.i));
        for (const { i, p } of order) {
          const el = hotRefs.current[i];
          if (!el) continue;
          const x = cx + p.x * R, y = cy - p.y * R;
          const shown = pts[i].z > 0.12 && x > -20 && x < w + 20 && y > -20 && y < h + 20;
          el.style.transform = `translate(${x}px, ${y}px)`;
          el.style.visibility = hidden(SPOTS[i]) ? "hidden" : "visible";
          el.style.opacity = shown ? "1" : "0";
          el.style.pointerEvents = shown ? "auto" : "none";
          const label = el.lastElementChild as HTMLElement | null;
          const line = label?.previousElementSibling as HTMLElement | null;
          if (!label || !line) continue;
          const lw = label.offsetWidth;
          // A label may not cover another label, nor another place's dot.
          const free = (r: number[]) =>
            !placed.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]) &&
            !pts.some((o, j) => j !== i && o.z > 0.12 && o.x + 8 > r[0] && o.x - 8 < r[2] && o.y + 8 > r[1] && o.y - 8 < r[3]);
          let spot: { side: "right" | "left"; dy: number; gap: number } | null = null;
          if (shown) {
            const prev = spots.current[i];
            const tries = LABEL_SPOTS.slice();
            if (prev) tries.unshift(prev);
            // First choice: a spot fully inside the frame. Only a place at the
            // very edge falls back to one that is partly cut off.
            for (const whole of [true, false]) {
              for (const { side, dy } of tries) {
                const gap = dy ? 26 : 14;
                const r: [number, number, number, number] = side === "right"
                  ? [x + gap, y + dy - 12, x + gap + lw, y + dy + 12]
                  : [x - gap - lw, y + dy - 12, x - gap, y + dy + 12];
                if (whole && (r[0] < 4 || r[2] > w - 4)) continue;
                if (free(r)) { spot = { side, dy, gap }; placed.push(r); break; }
              }
              if (spot) break;
            }
          }
          spots.current[i] = spot && { side: spot.side, dy: spot.dy };
          if (!spot) { label.dataset.side = "none"; line.style.opacity = "0"; continue; }
          label.dataset.side = spot.side;
          const dx = spot.side === "right" ? spot.gap : -spot.gap;
          label.style.setProperty("--dx", `${dx}px`);
          label.style.setProperty("--dy", `${spot.dy}px`);
          if (spot.dy) {
            // From the dot's edge to the label's near edge.
            const len = Math.hypot(dx, spot.dy) - 6;
            line.style.width = `${Math.max(0, len)}px`;
            line.style.transform = `rotate(${Math.atan2(spot.dy, dx)}rad) translateX(6px)`;
            line.style.opacity = "1";
          } else line.style.opacity = "0";
        }
      };
      raf = requestAnimationFrame(frame);


      teardown = () => {
        cancelAnimationFrame(raf);
        resize.disconnect();
        stage.removeEventListener("pointerdown", down);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        seen.disconnect();
        globe?.destroy();
      };
    });

    return () => {
      cancelled = true;
      teardown();
    };
  }, [aim, aimCountry, near]);

  // Opened from the site search: turn to the place, pick the clip, and play
  // it. Linked from another page (/#watch=france-2): same, but wait for the
  // visitor to press play, since browsers block sound without a tap.
  useEffect(() => {
    const open = ({ id, clip: n, play }: GlobeOpenDetail) => {
      // A country's id (…#watch=china) opens the country.
      const g = GROUPS.findIndex((x) => x.id === id);
      const i = DESTINATIONS.findIndex((d) => d.id === id || (!hasCities(g) && d === DESTINATIONS[GROUPS[g]?.places[0]]));
      if (i < 0 && g < 0) return;
      stageRef.current?.closest("section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (i < 0) { openGroup(g); return; }
      select(i);
      setClip(Math.min(Math.max(n, 0), DESTINATIONS[i].videos.length - 1));
      setCuts((c) => c + 1);
      setPlaying(play);
    };
    const onOpen = (e: Event) => open((e as CustomEvent<GlobeOpenDetail>).detail);
    window.addEventListener(GLOBE_OPEN_EVENT, onOpen);

    const fromHash = () => {
      const target = parseGlobeHash(window.location.hash);
      if (!target) return;
      history.replaceState(null, "", window.location.pathname + window.location.search);
      open({ ...target, play: false });
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => {
      window.removeEventListener(GLOBE_OPEN_EVENT, onOpen);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [openGroup, select]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (full) exitFull();
      else close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, exitFull, full]);

  const dest: Destination | null = active === null ? null : DESTINATIONS[active];

  return (
    <section className={`relative ${full ? "z-[90]" : "z-10"} py-12 md:py-16 scroll-mt-10 bg-midnight overflow-hidden`} id="globe-videos">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="text-center mb-10">
          <SectionHeading title="Travel Films">
            <span className="hidden md:inline">Point to a place on the globe to watch it on film</span>
            <span className="md:hidden">Tap a place on the globe to watch it on film</span>
          </SectionHeading>
        </div>

        {/* Places: one rounded track above the globe, like a segmented
            control: arrows at its ends step to the previous/next place, and
            a gold pill slides to the chosen one. Scrolls sideways when the
            names don't fit. */}
        <div className="globe-tabs mb-5">
          <button
            type="button"
            className="globe-tabs-arrow"
            onClick={() => openGroup(area === null ? GROUPS.length - 1 : Math.max(0, area - 1))}
            disabled={area === 0}
            aria-label="Previous place"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <div
            ref={chipsRef}
            className={`globe-chips flex-1 min-w-0 overflow-x-auto${more.left ? " more-left" : ""}${more.right ? " more-right" : ""}`}
          >
            <div className="relative flex w-max mx-auto">
              <span
                className="globe-tabs-pill"
                style={{ transform: `translateX(${pill.left}px)`, width: pill.width, opacity: pill.show ? 1 : 0 }}
                aria-hidden="true"
              />
              {GROUPS.map((g, i) => (
                <button
                  key={g.id}
                  type="button"
                  data-chip={i}
                  aria-pressed={area === i}
                  onPointerMove={(e) => pointedAt(e) && hoverAt(SPOTS.findIndex((s) => s.group === i))}
                  onPointerLeave={hoverOut}
                  onClick={() => { hoverOut(); openGroup(i); }}
                  className={`globe-tab${area === i ? " is-active" : ""}`}
                >
                  {g.name}
                  {g.films > 1 && <span className="globe-tab-count">×{g.films}</span>}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            className="globe-tabs-arrow"
            onClick={() => openGroup(area === null ? 0 : Math.min(GROUPS.length - 1, area + 1))}
            disabled={area === GROUPS.length - 1}
            aria-label="Next place"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>

        <div
          ref={stageRef}
          className="globe-stage relative h-[clamp(560px,72svh,760px)] md:h-[640px] rounded-3xl overflow-hidden border border-white/10 bg-[radial-gradient(ellipse_at_50%_55%,#17171b_0%,#0a0b0e_70%)]"
          onPointerEnter={(e) => e.pointerType === "mouse" && (pointerInside.current = true)}
          onPointerLeave={() => (pointerInside.current = false)}
        >
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none" aria-hidden="true" />

          <div className="globe-zoom" role="group" aria-label="Zoom">
            <button type="button" aria-label="Zoom in" onClick={() => zoomBy(ZOOM_STEP)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            </button>
            <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / ZOOM_STEP)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
            </button>
          </div>

          {hasCities(area) && active === null && (
            <button type="button" className="globe-back" onClick={close}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg>
              All places
            </button>
          )}

          {SPOTS.map((s, i) => (
            <button
              key={`${s.group}-${s.place}`}
              ref={(el) => { hotRefs.current[i] = el; }}
              type="button"
              aria-label={s.name}
              aria-pressed={s.place !== null && active === s.place}
              className={`globe-hot${s.place !== null && active === s.place ? " is-active" : ""}`}
              onPointerMove={(e) => pointedAt(e) && hoverAt(placeAt(e.clientX, e.clientY, i))}
              onPointerLeave={hoverOut}
              onClick={(e) => { hoverOut(); pick(e.detail ? placeAt(e.clientX, e.clientY, i) : i); }}
            >
              <span className="globe-hot-dot" />
              <span className="globe-hot-line" aria-hidden="true" />
              <span className="globe-hot-label">{s.name}</span>
            </button>
          ))}

          <div
            ref={cardRef}
            className={`globe-card${dest ? " is-open" : ""}${ratio < 1 ? " is-portrait" : ""}${full && dest ? " is-full" : ""}`}
            style={{ "--r": ratio } as React.CSSProperties}
            aria-hidden={!dest}
          >
            {dest && (
              <>
                <ClipCarousel
                  key={`${dest.id}-${cuts}`}
                  videos={dest.videos}
                  clip={clip}
                  setClip={showClip}
                  videoRef={videoRef}
                  muted={muted}
                  playing={playing}
                  onPlaying={setPlaying}
                  onShape={setRatio}
                  onMoving={setMoving}
                  onFilm={(moment, k) => trackFilm(moment, dest, k)}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent pointer-events-none" />
                {phone && ratio > 1 && !full && !moving && (
                  <button key={`hint-${dest.id}-${clip}`} type="button" className="globe-rotate-hint" onClick={enterFull}>
                    <RotatePhoneIcon />
                    <span>Tap for full screen, then rotate</span>
                  </button>
                )}
                {/* Already full screen, phone upright: just say to turn it.
                    Hidden by CSS once the phone is sideways. */}
                {phone && ratio > 1 && full && !moving && (
                  <div key={`note-${dest.id}-${clip}`} className="globe-rotate-hint is-note" role="note">
                    <RotatePhoneIcon />
                    <span>Rotate your phone to watch it larger</span>
                  </div>
                )}
                <div className="globe-card-foot">
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      {(dest.country ?? dest.subtitle) && <p className="text-xs text-gold-400">{dest.country ?? dest.subtitle}</p>}
                      <h3 className="text-2xl md:text-3xl font-light text-white leading-tight">
                        {dest.name}
                      </h3>
                      {dest.videos[clip]?.caption && (
                        <p className="text-xs text-neutral-300 mt-1">{dest.videos[clip].caption}</p>
                      )}
                    </div>
                    {dest.videos.length > 1 && (
                      <div className="flex shrink-0 -mr-2 -mb-2 pointer-events-auto">
                        {dest.videos.map((v, n) => (
                          <button
                            key={n}
                            type="button"
                            aria-label={`Video ${n + 1}${v.caption ? `: ${v.caption}` : ""}`}
                            aria-current={n === clip}
                            onClick={() => n !== clip && showClip(n)}
                            className="w-9 h-11 grid place-items-center"
                          >
                            <span className={`block h-2 rounded-full transition-all ${n === clip ? "w-6 bg-gold-400" : "w-2 bg-white/60"}`} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <SeekBar key={`${dest.id}-${clip}`} videoRef={videoRef} />
                </div>
                {full ? (
                  <div className="globe-full-bar">
                    <button type="button" className="globe-icon-btn" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Turn sound on" : "Mute"}>
                      {muted ? <MutedIcon /> : <SoundIcon />}
                    </button>
                    <button type="button" className="globe-icon-btn" onClick={exitFull} aria-label="Exit full screen">
                      <ShrinkIcon />
                    </button>
                  </div>
                ) : (
                  <div className="absolute top-3 right-3 flex gap-2">
                    <button type="button" className="globe-icon-btn" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Turn sound on" : "Mute"}>
                      {muted ? <MutedIcon /> : <SoundIcon />}
                    </button>
                    <button type="button" className="globe-icon-btn" onClick={enterFull} aria-label="Full screen">
                      <ExpandIcon />
                    </button>
                    <button type="button" className="globe-icon-btn" onClick={close} aria-label="Close">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" strokeWidth={2} strokeLinecap="round" /></svg>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

      </div>
    </section>
  );
}

// The clips of one place, side by side in a track. Gestures:
//   • swipe sideways: the track follows the finger with the next clip coming
//     in; let go past a fifth of the width (or flick) and it glides to it,
//     else springs back. The first and last clip stretch at the ends.
//   • pinch: zoom the playing clip 1-4x; drag to look around while zoomed;
//     double-tap zooms in or back out.
//   • tap: play/pause. A vertical swipe at normal size still scrolls the page.
const CLIP_ZOOM_MAX = 4;
// How a let-go swipe glides into place: unhurried, easing gently to a stop.
const GLIDE = "0.5s cubic-bezier(0.22, 1, 0.36, 1)";
// A little longer than GLIDE: when a clip counts as settled.
const SETTLE_MS = 560;

type Clip = { src?: string; poster?: string };
// Each video's shape (width ÷ height) by its cover, known once that has loaded,
// so the card can take the right shape straight away.
const SHAPES = new Map<string, number>();

function ClipCarousel({ videos, clip, setClip, videoRef, muted, playing, onPlaying, onShape, onMoving, onFilm }: {
  videos: Clip[]; clip: number; setClip: (n: number) => void;
  videoRef: React.RefObject<HTMLVideoElement | null>; muted: boolean;
  playing: boolean; onPlaying: (playing: boolean) => void; onShape: (ratio: number) => void;
  onMoving: (moving: boolean) => void;
  onFilm: (moment: FilmMoment, clip: number) => void;
}) {
  const n = videos.length;
  const boxRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [swiping, setSwiping] = useState(false);
  const [touching, setTouching] = useState(false);
  // Zoom/pan of the shown clip. Stored with the clip it belongs to, so a new
  // clip always starts unzoomed.
  const [zoom, setZoom] = useState({ clip, s: 1, x: 0, y: 0 });
  const view = zoom.clip === clip ? zoom : { clip, s: 1, x: 0, y: 0 };
  const setView = (v: { s: number; x: number; y: number }) => setZoom({ clip, ...v });
  const viewRef = useRef(view);
  useEffect(() => { viewRef.current = view; });

  // Put the track dx px away from the shown clip. Written straight to the
  // page rather than through React state, so it keeps up with the finger.
  // Clips dim and shrink slightly with their distance from the middle.
  const place = useCallback((dx: number, glide: boolean) => {
    const track = trackRef.current;
    if (!track) return;
    const w = track.clientWidth || 1;
    track.style.transition = glide ? `transform ${GLIDE}` : "none";
    track.style.transform = `translate3d(calc(${-clip * 100}% + ${dx}px), 0, 0)`;
    Array.from(track.children).forEach((el, k) => {
      const m = Math.min(1, Math.abs(k - clip + dx / w));
      const slide = el as HTMLElement;
      slide.style.transition = glide ? `opacity ${GLIDE}, transform ${GLIDE}` : "none";
      slide.style.opacity = String(1 - 0.45 * m);
      slide.style.transform = `scale(${1 - 0.05 * m})`;
    });
  }, [clip]);
  const placed = useRef(false);
  useLayoutEffect(() => {
    place(0, placed.current);
    placed.current = true;
  }, [place]);
  // How far the track is from rest right now (non-zero while gliding).
  const offset = () => {
    const track = trackRef.current;
    if (!track) return 0;
    return new DOMMatrix(getComputedStyle(track).transform).m41 + clip * track.clientWidth;
  };

  // "Moving": a finger is swiping, or the track is still gliding into place
  // after a swipe, a dot tap or the next clip starting. Hints over the card
  // wait until it's still.
  const [settledClip, setSettledClip] = useState(clip);
  useEffect(() => {
    const t = setTimeout(() => setSettledClip(clip), SETTLE_MS);
    return () => clearTimeout(t);
  }, [clip]);
  const moving = swiping || settledClip !== clip;
  useEffect(() => { onMoving(moving); }, [moving, onMoving]);
  const g = useRef({
    pts: new Map<number, { x: number; y: number }>(),
    start: { x: 0, y: 0 }, moved: false, swiping: false, captured: false,
    pinch: null as null | { d: number; s: number; mx: number; my: number; x: number; y: number },
    pan: null as null | { x: number; y: number; vx: number; vy: number },
    last: { x: 0, t: 0 }, vel: 0, lastTap: 0, base: 0,
  });

  const clampView = (s: number, x: number, y: number) => {
    const w = boxRef.current?.clientWidth ?? 0, h = boxRef.current?.clientHeight ?? 0;
    const mx = ((s - 1) * w) / 2, my = ((s - 1) * h) / 2;
    return { s, x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
  };
  // Capture only once a gesture has started, so taps still reach the buttons.
  const capture = (e: React.PointerEvent) => {
    if (g.current.captured) return;
    g.current.captured = true;
    for (const id of g.current.pts.keys()) {
      try { (e.currentTarget as HTMLElement).setPointerCapture(id); } catch { /* already gone */ }
    }
  };

  const down = (e: React.PointerEvent) => {
    const st = g.current;
    st.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setTouching(true);
    if (st.pts.size === 1) {
      st.start = { x: e.clientX, y: e.clientY };
      st.last = { x: e.clientX, t: performance.now() };
      st.vel = 0; st.moved = false; st.swiping = false; st.captured = false;
      // Caught mid-glide: carry on from where the track is, without a jump.
      st.base = offset();
      if (Math.abs(st.base) > 1) place(st.base, false);
      else st.base = 0;
      const v = viewRef.current;
      st.pan = v.s > 1 ? { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y } : null;
    } else if (st.pts.size === 2) {
      const [a, b] = [...st.pts.values()];
      const v = viewRef.current;
      st.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: v.s, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, x: v.x, y: v.y };
      st.moved = true; st.swiping = false; setSwiping(false); place(0, true);
      capture(e);
    }
  };
  const move = (e: React.PointerEvent) => {
    const st = g.current;
    if (!st.pts.has(e.pointerId)) return;
    st.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (st.pinch && st.pts.size >= 2) {
      const [a, b] = [...st.pts.values()];
      const p = st.pinch;
      const s = Math.max(1, Math.min(CLIP_ZOOM_MAX, (p.s * Math.hypot(a.x - b.x, a.y - b.y)) / p.d));
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      setView(clampView(s, p.x * (s / p.s) + (mx - p.mx), p.y * (s / p.s) + (my - p.my)));
      return;
    }
    const dx = e.clientX - st.start.x, dy = e.clientY - st.start.y;
    if (!st.moved && Math.hypot(dx, dy) > 8) st.moved = true;
    const now = performance.now();
    if (now > st.last.t) {
      st.vel = 0.7 * ((e.clientX - st.last.x) / (now - st.last.t)) + 0.3 * st.vel;
      st.last = { x: e.clientX, t: now };
    }
    if (st.pan) {
      if (st.moved) capture(e);
      setView(clampView(viewRef.current.s, st.pan.vx + (e.clientX - st.pan.x), st.pan.vy + (e.clientY - st.pan.y)));
    } else if (st.swiping || (st.moved && Math.abs(dx) > Math.abs(dy))) {
      if (!st.swiping) { st.swiping = true; setSwiping(true); capture(e); }
      // Past the first or last clip the track stretches instead of moving.
      const d = st.base + dx;
      const edge = (clip === 0 && d > 0) || (clip === n - 1 && d < 0);
      place(edge ? d * 0.3 : d, false);
    }
  };
  const up = (e: React.PointerEvent) => {
    const st = g.current;
    if (!st.pts.has(e.pointerId)) return;
    st.pts.delete(e.pointerId);
    if (st.pinch) {
      if (st.pts.size < 2) st.pinch = null;
      if (st.pts.size === 1) {
        const [rest] = [...st.pts.values()];
        const v = viewRef.current;
        st.pan = v.s > 1 ? { x: rest.x, y: rest.y, vx: v.x, vy: v.y } : null;
      }
      if (viewRef.current.s < 1.05) setView({ s: 1, x: 0, y: 0 });
      if (!st.pts.size) setTouching(false);
      return;
    }
    if (st.pts.size) return;
    setTouching(false);
    if (st.swiping) {
      setSwiping(false);
      // The browser took the gesture over (page scroll): back to rest.
      if (e.type !== "pointerup") { place(0, true); return; }
      const dx = e.clientX - st.start.x;
      const w = boxRef.current?.clientWidth ?? 300;
      const dir = dx < 0 ? 1 : -1;
      const far = Math.abs(dx) > w * 0.2;
      const flick = Math.abs(st.vel) > 0.45 && Math.sign(st.vel) === Math.sign(dx) && Math.abs(dx) > 24;
      const to = clip + dir;
      if ((far || flick) && to >= 0 && to < n) setClip(to); // glides there
      else place(0, true);
      return;
    }
    if (st.base) place(0, true);
    if (st.moved || e.type !== "pointerup") return;
    // A tap on a button (play, sound…) is that button's.
    if ((e.target as HTMLElement).closest("button")) return;
    const now = performance.now();
    if (now - st.lastTap < 300) {
      st.lastTap = 0;
      const box = boxRef.current?.getBoundingClientRect();
      if (viewRef.current.s > 1 || !box) setView({ s: 1, x: 0, y: 0 });
      else {
        const s = 2.5;
        const ox = e.clientX - (box.left + box.width / 2), oy = e.clientY - (box.top + box.height / 2);
        setView(clampView(s, -ox * (s - 1), -oy * (s - 1)));
      }
      onPlaying(!playing); // put back what the first tap toggled
      return;
    }
    st.lastTap = now;
    onPlaying(!playing);
  };

  return (
    <div
      ref={boxRef}
      className="absolute inset-0 overflow-hidden cursor-pointer select-none"
      style={{ touchAction: view.s > 1 ? "none" : "pan-y" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <div ref={trackRef} className="absolute inset-0 flex" style={{ willChange: "transform" }}>
        {videos.map((v, k) => (
          <div key={k} className="relative shrink-0 w-full h-full" style={{ willChange: "transform, opacity" }} inert={k !== clip}>
            <ClipPlayer
              src={v.src}
              poster={v.poster}
              active={k === clip}
              // The clip being left keeps its picture until it is out of sight.
              shown={k === clip || k === settledClip}
              // Load only once at rest: starting it mid-glide makes the swipe stutter.
              load={k === clip && k === settledClip}
              videoRef={videoRef}
              muted={muted}
              playing={playing}
              onPlaying={onPlaying}
              onShape={onShape}
              onFilm={(moment) => onFilm(moment, k)}
              view={k === clip ? view : UNZOOMED}
              smooth={!touching}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

const UNZOOMED = { s: 1, x: 0, y: 0 };

// One clip. Its cover picture is always there, on top of the video, and only
// fades once the video has a frame to show, so the card never goes black.
function ClipPlayer({ src, poster, active, shown, load, videoRef, muted, playing, onPlaying, onShape, onFilm, view, smooth }: {
  src?: string; poster?: string; active: boolean; shown: boolean;
  /** Load ahead of the tap, so play starts at once. */
  load: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  muted: boolean;
  playing: boolean; onPlaying: (playing: boolean) => void;
  onShape: (ratio: number) => void;
  /** It started, or reached its end: for the view counts. */
  onFilm: (moment: FilmMoment) => void;
  view: { s: number; x: number; y: number }; smooth: boolean;
}) {
  const [failed, setFailed] = useState(!src);
  const [started, setStarted] = useState(false);
  const [shape, setShape] = useState(() => SHAPES.get(poster ?? "") ?? 0);
  const ref = useRef<HTMLVideoElement>(null);
  const run = active && playing;
  const counted = useRef(false);
  useLayoutEffect(() => {
    if (active) videoRef.current = ref.current;
  }, [active, failed, videoRef]);
  // Set .muted directly: React doesn't reliably keep the attribute in sync.
  useEffect(() => {
    if (ref.current) ref.current.muted = muted;
  }, [muted]);
  useLayoutEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!run) return;
    let current = true;
    // A browser may refuse sound without a fresh tap (e.g. the next video
    // on an iPhone): fall back to showing the play button.
    v.play().catch(() => { if (current) onPlaying(false); });
    // Also runs when the clip is taken away (another place, card closed): on
    // an iPhone a removed video keeps sounding. A layout effect, so it stops
    // before it leaves the page.
    return () => { current = false; v.pause(); };
  }, [run, onPlaying]);
  // Once out of sight, rewind and put the cover back for the next visit.
  useEffect(() => {
    if (!shown) return;
    const v = ref.current;
    return () => {
      setStarted(false);
      counted.current = false;
      if (v && v.currentTime > 0) v.currentTime = 0;
    };
  }, [shown]);
  useLayoutEffect(() => {
    if (active && shape) onShape(shape);
  }, [active, shape, onShape]);
  if (failed) {
    return (
      <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_center,#1f1c14_0%,#0a0b0e_75%)]">
        <p className="text-sm text-neutral-400">Video coming soon</p>
      </div>
    );
  }
  return (
    <>
      <div
        className="absolute inset-0"
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`,
          transition: smooth ? "transform 0.25s ease" : "none",
        }}
      >
        <video
          ref={ref}
          className="absolute inset-0 w-full h-full object-contain"
          src={src}
          muted={muted}
          playsInline
          preload={load || run ? "auto" : "none"}
          // Hidden until it's wanted: while a slide glides, an iPhone draws a
          // loaded video over its own cover and play button.
          style={{ visibility: run || started ? "visible" : "hidden" }}
          // Reaching the end also fires "pause"; that is not the visitor pausing.
          onPause={(e) => active && !e.currentTarget.ended && onPlaying(false)}
          onPlay={() => active && onPlaying(true)}
          onTimeUpdate={(e) => {
            if (!run || started || e.currentTarget.currentTime <= 0) return;
            setStarted(true);
            if (!counted.current) onFilm("play");
            counted.current = true;
          }}
          // Finished: back to the cover and its play button.
          onEnded={(e) => {
            onFilm("complete");
            counted.current = false;
            e.currentTarget.currentTime = 0;
            setStarted(false);
            if (active) onPlaying(false);
          }}
          onLoadedMetadata={(e) => {
            const { videoWidth: w, videoHeight: h } = e.currentTarget;
            if (w && h) setShape(w / h);
          }}
          onError={() => { setFailed(true); if (active) onShape(16 / 10); }}
        />
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster}
            alt=""
            draggable={false}
            onLoad={(e) => setShape((r) => r || e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
            style={{ opacity: started ? 0 : 1, transition: started ? "opacity 0.25s ease" : "none", willChange: "opacity" }}
          />
        )}
      </div>
      {run && !started && <span className="globe-loading" aria-hidden="true" />}
      {!playing && (
        <button type="button" className="globe-play" onClick={() => onPlaying(true)} aria-label="Play video">
          {/* The triangle's own shape already sits optically centred in its box. */}
          <svg viewBox="0 0 24 24" className="w-7 h-7" fill="currentColor" aria-hidden="true">
            <path d="M8 5.5v13a1 1 0 001.5.86l10.5-6.5a1 1 0 000-1.72L9.5 4.64A1 1 0 008 5.5z" />
          </svg>
        </button>
      )}
    </>
  );
}

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

// Thin progress line at the foot of the card: shows how far the clip is and
// can be dragged (or moved with the arrow keys) to skip. Hidden until the clip
// has started. Written straight to the page, so it costs no React renders.
function SeekBar({ videoRef }: { videoRef: React.RefObject<HTMLVideoElement | null> }) {
  const barRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const dragging = useRef(false);
  // While dragging: where the finger is, which the video may still be catching up to.
  const wanted = useRef<number | null>(null);

  const show = useCallback(() => {
    const v = videoRef.current, bar = barRef.current;
    if (!v || !bar) return;
    const d = v.duration || 0;
    const t = wanted.current ?? v.currentTime;
    bar.parentElement?.classList.toggle("is-on", d > 0 && (t > 0 || dragging.current));
    bar.style.setProperty("--p", String(d ? Math.min(1, t / d) : 0));
    const text = `${clock(t)} / ${clock(d)}`;
    if (timeRef.current && timeRef.current.textContent !== text) {
      timeRef.current.textContent = text;
      bar.setAttribute("aria-valuemax", String(Math.round(d)));
      bar.setAttribute("aria-valuenow", String(Math.round(t)));
      bar.setAttribute("aria-valuetext", text);
    }
  }, [videoRef]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    let raf = 0;
    const tick = () => { show(); raf = v.paused ? 0 : requestAnimationFrame(tick); };
    const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
    // A drag asks for one position at a time; when the video gets there, go on
    // to wherever the finger is by now.
    const seeked = () => {
      const to = wanted.current;
      if (to !== null && Math.abs(v.currentTime - to) > 0.05) v.currentTime = to;
      else if (!dragging.current) wanted.current = null;
      show();
    };
    const events = ["timeupdate", "loadedmetadata", "ended"] as const;
    for (const e of events) v.addEventListener(e, show);
    v.addEventListener("play", start);
    v.addEventListener("seeked", seeked);
    if (!v.paused) start();
    show();
    return () => {
      cancelAnimationFrame(raf);
      for (const e of events) v.removeEventListener(e, show);
      v.removeEventListener("play", start);
      v.removeEventListener("seeked", seeked);
    };
  }, [show, videoRef]);

  const seek = (to: number) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    // Not quite to either end: 0 would hide the line, the end would finish the clip.
    wanted.current = Math.max(0.05, Math.min(v.duration - 0.25, to));
    if (!v.seeking) v.currentTime = wanted.current;
    show();
  };
  const seekTo = (e: React.PointerEvent) => {
    const r = barRef.current?.getBoundingClientRect();
    if (r) seek(((e.clientX - r.left) / r.width) * (videoRef.current?.duration ?? 0));
  };
  const drop = () => {
    dragging.current = false;
    barRef.current?.classList.remove("is-dragging");
    if (!videoRef.current?.seeking) wanted.current = null;
  };

  return (
    <div className="globe-seek">
      <div
        ref={barRef}
        className="globe-seek-bar"
        role="slider"
        tabIndex={0}
        aria-label="Video position"
        aria-valuemin={0}
        aria-valuemax={0}
        aria-valuenow={0}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.classList.add("is-dragging");
          seekTo(e);
        }}
        onPointerMove={(e) => dragging.current && seekTo(e)}
        onPointerUp={drop}
        onPointerCancel={drop}
        onKeyDown={(e) => {
          const step = e.key === "ArrowRight" ? 5 : e.key === "ArrowLeft" ? -5 : 0;
          if (!step) return;
          e.preventDefault();
          seek((videoRef.current?.currentTime ?? 0) + step);
        }}
      >
        <span className="globe-seek-line"><span /></span>
        <span className="globe-seek-knob" />
      </div>
      <span ref={timeRef} className="globe-seek-time" />
    </div>
  );
}

function MutedIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d="M11 5L6 9H3v6h3l5 4V5zM22 9l-6 6M16 9l6 6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SoundIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path d="M11 5L6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// The reverse of ExpandIcon: corners pointing in, to leave full screen.
function ShrinkIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RotatePhoneIcon() {
  return (
    <svg className="globe-rotate-icon w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <rect x="7" y="2.5" width="10" height="19" rx="2" strokeWidth={1.8} />
      <path d="M11 18.5h2" strokeWidth={1.8} strokeLinecap="round" />
    </svg>
  );
}
