// ─── GLOBE VIDEOS (homepage, 2nd section) ────────────────────────────────────
// A gold dot-matrix globe (cobe). Pointing at a hotspot — or tapping it, or one
// of the buttons below — turns the globe to that place, zooms in, and opens a
// card that plays its videos. The places come from src/lib/destinations.ts.
// ─────────────────────────────────────────────────────────────────────────────
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import createGlobe from "cobe";
import { DESTINATIONS, type Destination } from "@/lib/destinations";

const PI = Math.PI;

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
// that spans the world).
function homeView(): View {
  const n = Math.max(1, DESTINATIONS.length);
  // Average on the sphere, so places either side of the date line still work.
  let X = 0, Y = 0, Z = 0;
  for (const d of DESTINATIONS) {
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
  for (const d of DESTINATIONS) {
    const p = project(d.lat, d.lng, phi, theta);
    spread = Math.max(spread, Math.hypot(p.x, p.y));
  }
  const scale = Math.min(1.6, Math.max(1, 0.55 / Math.max(spread, 0.01)));
  return { phi, theta, scale, sx: 0, sy: 0 };
}
const HOME = homeView();

// Pointing selects a place, but only when the mouse itself moved onto it:
// a hotspot gliding under a still cursor (the globe turning, the page
// scrolling) must not change what is playing. Touch selects by tapping.
function pointedAt(e: React.PointerEvent) {
  return e.pointerType === "mouse" && (e.movementX !== 0 || e.movementY !== 0);
}

export default function GlobeVideos() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [clip, setClip] = useState(0);
  const [muted, setMuted] = useState(true);
  // The card takes each video's own shape (width ÷ height), read from the
  // video file itself, so nothing is cropped: wide for landscape, tall for
  // vertical phone videos.
  const [ratio, setRatio] = useState(16 / 10);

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
    const h = stage?.clientHeight ?? 600;
    const wide = w >= 768;
    const [phi, theta] = anglesFor(d.lat, d.lng);
    const scale = wide ? 2.1 : 1.9;
    // Phone: the card sits along the bottom, so tilt the globe until the place
    // is in the middle of the space above it. (Shifting a tall canvas up with
    // cobe's offset leaves a black box, so tilt instead.)
    const R = 0.8 * (Math.min(w, h) / 2) * scale;
    const cardH = (w - 24) / Math.max(ratioRef.current, 0.8) + 12;
    const above = (h - cardH) / 2; // where the place should land, from the top
    const lift = wide ? 0 : Math.asin(Math.max(0, Math.min(0.9, (h / 2 - above) / R)));
    target.current = {
      phi: nearestAngle(view.current.phi, phi),
      theta: theta - lift,
      scale,
      // Desktop: globe slides left, card sits on the right.
      sx: wide ? -w * 0.22 : 0,
      sy: 0,
    };
  }, []);

  const select = useCallback((i: number) => {
    if (activeRef.current === i) return;
    activeRef.current = i;
    setActive(i);
    setClip(0);
    aim(i);
  }, [aim]);

  // A video of a different shape changes the card's height: re-aim.
  useEffect(() => {
    ratioRef.current = ratio;
    if (activeRef.current !== null) aim(activeRef.current);
  }, [ratio, aim]);

  const close = useCallback(() => {
    activeRef.current = null;
    setActive(null);
    target.current = { ...HOME, phi: nearestAngle(view.current.phi, base.current) };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = stage.clientWidth;
    let h = stage.clientHeight;

    const globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: w,
      height: h,
      phi: view.current.phi,
      theta: view.current.theta,
      dark: 1,
      diffuse: 1.25,
      mapSamples: 16000,
      mapBrightness: 6.5,
      baseColor: [0.24, 0.21, 0.16],
      markerColor: [0.96, 0.75, 0.22],
      glowColor: [0.55, 0.42, 0.14],
      markers: [],
    });

    const resize = new ResizeObserver(() => {
      w = stage.clientWidth;
      h = stage.clientHeight;
      globe.update({ width: w, height: h });
      if (activeRef.current !== null) {
        const i = activeRef.current;
        activeRef.current = null;
        select(i);
      }
    });
    resize.observe(stage);

    let visible = true;
    const seen = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    seen.observe(stage);

    // Drag to turn the globe (mouse or finger).
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest(".globe-hot, .globe-card")) return;
      drag.current = { x: e.clientX, y: e.clientY, phi: target.current.phi, theta: target.current.theta, moved: false };
    };
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 6) return;
      d.moved = true;
      const per = 1 / (0.8 * (Math.min(w, h) / 2) * view.current.scale);
      target.current.phi = d.phi + dx * per;
      target.current.theta = Math.max(-1.2, Math.min(1.2, d.theta + dy * per));
      base.current = target.current.phi;
    };
    const up = () => {
      // Sway resumes from where the visitor left the globe.
      if (drag.current?.moved) base.current = target.current.phi - Math.sin(performance.now() / 6000) * 0.35;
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
      const v = view.current, t = target.current;
      if (activeRef.current === null && !pointerInside.current && !drag.current && !reduced) {
        // Sway gently either side of the places instead of spinning away.
        t.phi = base.current + Math.sin(performance.now() / 6000) * 0.35;
      }
      const k = reduced ? 1 : 0.07;
      v.phi += (t.phi - v.phi) * k;
      v.theta += (t.theta - v.theta) * k;
      v.scale += (t.scale - v.scale) * k;
      v.sx += (t.sx - v.sx) * k;
      v.sy += (t.sy - v.sy) * k;

      globe.update({
        phi: v.phi,
        theta: v.theta,
        scale: v.scale,
        // cobe moves the globe by offset × scale / 2 (CSS px).
        offset: [(2 * v.sx) / v.scale, (2 * v.sy) / v.scale],
      });

      // Pin each hotspot to its spot on the globe; hide labels that would
      // overlap one already placed (the active one is placed first).
      const R = 0.8 * (Math.min(w, h) / 2) * v.scale;
      const cx = w / 2 + v.sx, cy = h / 2 + v.sy;
      const placed: [number, number, number, number][] = [];
      const pts = DESTINATIONS.map((d) => {
        const p = project(d.lat, d.lng, v.phi, v.theta);
        return { x: cx + p.x * R, y: cy - p.y * R, z: p.z };
      });
      const order = DESTINATIONS.map((d, i) => ({ i, p: project(d.lat, d.lng, v.phi, v.theta) }))
        .sort((a, b) => (a.i === activeRef.current ? -1 : b.i === activeRef.current ? 1 : b.p.z - a.p.z));
      for (const { i, p } of order) {
        const el = hotRefs.current[i];
        if (!el) continue;
        const x = cx + p.x * R, y = cy - p.y * R;
        const shown = p.z > 0.12 && x > -20 && x < w + 20 && y > -20 && y < h + 20;
        el.style.transform = `translate(${x}px, ${y}px)`;
        el.style.opacity = shown ? "1" : "0";
        el.style.pointerEvents = shown ? "auto" : "none";
        const label = el.lastElementChild as HTMLElement | null;
        if (!label) continue;
        const lw = label.offsetWidth;
        const right: [number, number, number, number] = [x + 14, y - 12, x + 14 + lw, y + 12];
        const left: [number, number, number, number] = [x - 14 - lw, y - 12, x - 14, y + 12];
        // A label may not cover another label, nor another place's dot.
        const free = (r: number[]) =>
          !placed.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]) &&
          !pts.some((o, j) => j !== i && o.z > 0.12 && o.x + 8 > r[0] && o.x - 8 < r[2] && o.y + 8 > r[1] && o.y - 8 < r[3]);
        if (shown && free(right)) { label.dataset.side = "right"; placed.push(right); }
        else if (shown && free(left)) { label.dataset.side = "left"; placed.push(left); }
        else label.dataset.side = "none";
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      stage.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      seen.disconnect();
      globe.destroy();
    };
  }, [select]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const dest: Destination | null = active === null ? null : DESTINATIONS[active];

  return (
    <section className="relative z-10 py-24 bg-midnight overflow-hidden" id="globe-videos">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight bg-[linear-gradient(120deg,#fff_0%,#f3e7c4_25%,#f6be39_60%,#d4a017_90%)] bg-clip-text text-transparent">
            影像足迹
          </h2>
          <p className="text-sm text-neutral-400 mt-3">
            <span className="hidden md:inline">把鼠标移到地球上的地点，看看那里的风景</span>
            <span className="md:hidden">点一下地球上的地点，看看那里的风景</span>
          </p>
        </div>

        <div
          ref={stageRef}
          className="globe-stage relative h-[560px] md:h-[640px] rounded-3xl overflow-hidden border border-white/10 bg-[radial-gradient(ellipse_at_50%_55%,#17171b_0%,#0a0b0e_70%)]"
          onPointerEnter={(e) => e.pointerType === "mouse" && (pointerInside.current = true)}
          onPointerLeave={() => (pointerInside.current = false)}
        >
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-pan-y" aria-hidden="true" />

          {DESTINATIONS.map((d, i) => (
            <button
              key={d.id}
              ref={(el) => { hotRefs.current[i] = el; }}
              type="button"
              aria-label={`${d.name} ${d.nameEn}`}
              aria-pressed={active === i}
              className={`globe-hot${active === i ? " is-active" : ""}`}
              onPointerMove={(e) => pointedAt(e) && select(i)}
              onClick={() => select(i)}
            >
              <span className="globe-hot-dot" />
              <span className="globe-hot-label">{d.name}</span>
            </button>
          ))}

          <div
            className={`globe-card${dest ? " is-open" : ""}${ratio < 1 ? " is-portrait" : ""}`}
            style={{
              "--r": ratio,
              // On phones a tall video would hide the globe: show at most 4:5.
              "--rm": Math.max(ratio, 0.8),
            } as React.CSSProperties}
            aria-hidden={!dest}
          >
            {dest && (
              <>
                <ClipPlayer
                  key={`${dest.id}-${clip}`}
                  src={dest.videos[clip]?.src}
                  poster={dest.videos[clip]?.poster}
                  loop={dest.videos.length === 1}
                  muted={muted}
                  onEnded={() => setClip((c) => (c + 1) % dest.videos.length)}
                  onShape={setRatio}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent pointer-events-none" />
                <div className="absolute left-5 right-5 bottom-4 flex items-end justify-between gap-4">
                  <div>
                    {dest.subtitle && <p className="text-xs text-gold-400">{dest.subtitle}</p>}
                    <h3 className="text-2xl md:text-3xl font-light text-white leading-tight">
                      {dest.name} <span className="text-neutral-300">{dest.nameEn}</span>
                    </h3>
                    {dest.videos[clip]?.caption && (
                      <p className="text-xs text-neutral-300 mt-1">{dest.videos[clip].caption}</p>
                    )}
                  </div>
                  {dest.videos.length > 1 && (
                    <div className="flex gap-1.5 shrink-0 pb-1">
                      {dest.videos.map((_, n) => (
                        <button
                          key={n}
                          type="button"
                          aria-label={`第 ${n + 1} 段视频`}
                          onClick={() => setClip(n)}
                          className="w-7 h-7 grid place-items-center"
                        >
                          <span className={`block h-1.5 rounded-full transition-all ${n === clip ? "w-5 bg-gold-400" : "w-1.5 bg-white/50"}`} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="absolute top-3 right-3 flex gap-2">
                  <button type="button" className="globe-icon-btn" onClick={() => setMuted((m) => !m)} aria-label={muted ? "打开声音" : "静音"}>
                    {muted ? <MutedIcon /> : <SoundIcon />}
                  </button>
                  <button type="button" className="globe-icon-btn" onClick={close} aria-label="关闭">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" strokeWidth={2} strokeLinecap="round" /></svg>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mt-5">
          {DESTINATIONS.map((d, i) => (
            <button
              key={d.id}
              type="button"
              onPointerMove={(e) => pointedAt(e) && select(i)}
              onClick={() => select(i)}
              className={`min-h-[44px] px-4 rounded-full border text-sm transition-colors ${
                active === i
                  ? "border-gold-400 text-gold-300 bg-gold-500/10"
                  : "border-white/10 text-neutral-300 bg-white/[0.03] hover:border-gold-400/60 hover:text-gold-300"
              }`}
            >
              {d.name} <span className="text-neutral-500">{d.nameEn}</span>
              {d.videos.length > 1 && <span className="ml-1.5 text-xs text-gold-400/80">×{d.videos.length}</span>}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function ClipPlayer({ src, poster, loop, muted, onEnded, onShape }: {
  src?: string; poster?: string; loop: boolean; muted: boolean; onEnded: () => void;
  onShape: (ratio: number) => void;
}) {
  const [failed, setFailed] = useState(!src);
  const ref = useRef<HTMLVideoElement>(null);
  // Set .muted directly: React doesn't reliably keep the attribute in sync,
  // and browsers only autoplay muted video.
  useEffect(() => {
    if (ref.current) ref.current.muted = muted;
  }, [muted]);
  if (failed) {
    return (
      <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_center,#1f1c14_0%,#0a0b0e_75%)]">
        <p className="text-sm text-neutral-400">视频即将上线</p>
      </div>
    );
  }
  return (
    <video
      ref={ref}
      className="absolute inset-0 w-full h-full object-cover"
      src={src}
      poster={poster}
      autoPlay
      muted={muted}
      loop={loop}
      playsInline
      preload="auto"
      onEnded={onEnded}
      onLoadedMetadata={(e) => {
        const { videoWidth: w, videoHeight: h } = e.currentTarget;
        if (w && h) onShape(w / h);
      }}
      onError={() => { setFailed(true); onShape(16 / 10); }}
    />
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
