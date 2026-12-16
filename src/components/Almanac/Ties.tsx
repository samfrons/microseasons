'use client';

/**
 * "What ties this place to others": a map centred on the place, with a line
 * to each region where the birds that are here for half the year are recorded
 * in the other half. The thicker the line, the more of those birds; beside
 * the map, how the weeks of the journey have changed at both ends.
 *
 * The map is true in distance and direction from the place and is drawn on
 * the server (src/lib/almanac/tiesMap.ts); this file only lays lines and
 * numbers over it.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { APART_DAYS, APART_WARMING, ICE, MAX_ZOOM, WARMING_COLOURS, WARMING_STEP, WHOLE_MAP, compass, drift, isMoved, onPlate, panBy, rimAngles, terrainColour, tieMatches, zoomAbout, type Drift, type MapView, type TieKind } from '@/lib/almanac/tiesDraw';
import type { EndChange, Tie } from '@/lib/almanac/types';
import { measures, type Measures, type Units } from '@/lib/almanac/units';
import { ACID, INK, INK_2, LINE, SOFT } from '@/lib/design';
import { useMakerStore } from '@/store/useMakerStore';
import { EarthDisc, loadWarming, warmGround, type Ground, type WarmingGrid } from './EarthDisc';
import { ResearchLinks } from './ResearchLinks';
import { button, label } from './ui';

/**
 * The map is drawn in the site's own terms: a black plate, the one acid accent for the lines, thin outlines, no glow
 * and no shadow. When the birds are here is told by shape: a solid line and a round number for June to August, a
 * dotted line and a square number for December to February. The acid accent means one thing everywhere, on the map,
 * in the numbers and in the list: the two ends of that tie are out of step. A tie in step is white.
 */
/** The plate takes this share of its square; the rest is the ring of compass ticks and numbers round it. */
const PLATE = 0.88;
const VIEW: Record<Ground, string> = { terrain: 'Terrain', land: 'Satellite', warming: 'Warming' };
/** The heights shown in the key of the terrain view, deep sea to high peaks, in metres. */
const KEY_HEIGHTS = [-6000, -3500, -1500, -500, -60, 60, 350, 750, 1500, 2500, 3600, 5200];
/**
 * The section's motion, all of it small and all of it off for a reader who has asked for none: beads that move along
 * each line toward the place, the way the birds come (the same speed on every line); lines that grow out from the
 * place when the map first comes into view; rows that settle in when the list is narrowed; the bar of a gap that
 * opens when its row is reached; a sweep round the plate while the records are fetched; a pill that gives when pressed.
 */
const MOTION = `
@keyframes ties-flow { to { stroke-dashoffset: var(--ties-period); } }
.ties-flow { animation: ties-flow var(--ties-time) linear infinite; }
@keyframes ties-grow { from { transform: scale(0); } }
.ties-grow { animation: ties-grow 700ms cubic-bezier(0.2, 0.7, 0.2, 1) backwards; }
@keyframes ties-in { from { opacity: 0; transform: translateY(6px); } }
.ties-in { animation: ties-in 260ms ease-out backwards; }
@keyframes ties-fade { from { opacity: 0; } }
.ties-tip { animation: ties-fade 140ms ease-out backwards; }
@keyframes ties-sweep { to { transform: rotate(360deg); } }
.ties-sweep { animation: ties-sweep 3.2s linear infinite; }
.ties-bar { transition: transform 600ms cubic-bezier(0.2, 0.7, 0.2, 1) 120ms; }
.ties-press { transition: background 150ms, transform 120ms; }
.ties-press:active { transform: scale(0.97); }
.ties-press[aria-disabled='true'] { opacity: 0.35; cursor: default; }
[data-ties-drag], [data-ties-drag] * { cursor: grabbing !important; }
@media (prefers-reduced-motion: reduce) {
  .ties-flow, .ties-grow, .ties-in, .ties-tip, .ties-sweep { animation: none; }
  .ties-bar, .ties-press { transition: none; }
  /* The fades written on the elements themselves (rim numbers, dimming) too: nothing eases for a reader who asked for less motion. */
  section[aria-labelledby="ties"] * { transition: none !important; }
}
`;
/** Two columns from 1024 px: the map, and the list beside it. The waiting state uses the same, so nothing jumps. */
const COLUMNS = 'mt-8 grid min-w-0 grid-cols-1 items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]';
const calmly = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const HERE_WHEN: Record<Tie['season'], string> = { 'jun-aug': 'June to August', 'dec-feb': 'December to February' };
const THERE_WHEN: Record<Tie['season'], string> = { 'jun-aug': 'December to February', 'dec-feb': 'June to August' };
/**
 * Zooming and moving the map. Every part of the drawing that sits on the map (the painted ground, the land, the
 * rings, the lines, their ends and the names on them) follows the same view; the compass ticks and the numbers stay
 * on the rim. While the map is dragged or pinched the view is written straight onto those parts, once a frame,
 * without redrawing the section.
 */
/** How far a press may move before it counts as a drag and no longer picks a line: pixels, for a mouse and for a finger. */
const STILL = { mouse: 4, touch: 8 };
/** One press of the + or − button zooms by this much; a double click by twice as much. */
const ZOOM_STEP = 1.5;
/** The zoomed map in the drawing's own measure: about the middle, scaled, then moved. Nothing at the whole map. */
const zoomed = (v: MapView, size: number) => (isMoved(v) ? `translate(${size / 2 + v.x * size} ${size / 2 + v.y * size}) scale(${v.k}) translate(${-size / 2} ${-size / 2})` : undefined);
/** Where the name at the far end of a tie goes, and whether it is shown: not when its end has been moved off the plate. */
const tipAt = (v: MapView, x: number, y: number) => {
  const [px, py] = onPlate(v, x, y);
  const left = 50 + (px - 0.5) * 100 * PLATE;
  const top = 50 + (py - 0.5) * 100 * PLATE;
  return { left: `${left}%`, top: `${top}%`, transform: `translate(${-left}%, ${py > 0.5 ? 'calc(-100% - 14px)' : '14px'})`, visibility: Math.hypot(px - 0.5, py - 0.5) > 0.5 ? 'hidden' : 'visible' } as const;
};
const JOURNEY_WHEN: Record<Tie['season'], string> = { 'jun-aug': 'March to May', 'dec-feb': 'September to November' };

const signed = (c: number, m: Measures) => {
  const shown = Math.abs(m.tempStep(c));
  return `${shown === 0 ? '' : c > 0 ? '+' : '−'}${shown.toFixed(1)} ${m.tempUnit}`;
};
const moved = (days: number | null) => (days === null ? 'too even a year to date' : Math.abs(days) < 3 ? 'no earlier or later' : `${Math.abs(days)} days ${days < 0 ? 'earlier' : 'later'}`);
const far = (km: number, m: Measures) => `${(Math.round(m.distance(km) / 50) * 50).toLocaleString('en')} ${m.distanceUnit}`;
const birdName = (t: { english: string | null; name: string }) => t.english ?? t.name;

/** The number that stands for a tie on the map and in the list: round for birds here in June to August, square for the others; acid where the two ends are out of step. */
function Badge({ n, season, apart, dim }: { n?: number; season: Tie['season']; apart?: boolean; dim?: boolean }) {
  const small = n === undefined;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center tabular-nums ${small ? 'h-3 w-3' : 'h-6 w-6'}`}
      style={{ ...label, fontSize: 11, lineHeight: 1, background: apart ? ACID : '#fff', color: INK, border: `1px solid ${INK}`, borderRadius: season === 'jun-aug' ? 999 : small ? 2 : 4, opacity: dim ? 0.25 : 1, transition: 'opacity 150ms' }}
    >
      {n}
    </span>
  );
}

function End({ where, change, m }: { where: string; change: EndChange | null; m: Measures }) {
  return (
    <div className="min-w-0" style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 8, padding: '8px 10px' }}>
      <p className="[overflow-wrap:anywhere]" style={{ ...label, fontSize: 10, margin: 0, color: INK_2 }}>{where}</p>
      {change ? (
        <p className="tabular-nums" style={{ margin: '2px 0 0', fontSize: 15, lineHeight: 1.35, color: INK }}>
          {signed(change.warming, m)} <span style={{ color: INK_2 }}>· {moved(change.days)}</span>
        </p>
      ) : (
        <p style={{ margin: '2px 0 0', fontSize: 14, color: INK_2 }}>not read</p>
      )}
    </div>
  );
}

/**
 * How far each end of a tie has moved, on one scale shared by every tie in the list: a ring for the far end, a dot
 * for the place, and a bar between them that is the gap. Where the two sit on each other, nothing has come apart.
 * The same figures are in words in the two cells under it, so this is hidden from screen readers.
 */
function Moves({ d, lo, hi, step }: { d: Drift; lo: number; hi: number; step: number }) {
  // The bar of the gap opens from the far end toward the place when the row is reached.
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || !('IntersectionObserver' in window)) return setSeen(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const at = (v: number) => ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * 100;
  const here = at(d.here);
  const there = at(d.there);
  const ticks = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
  const edge = (pct: number) => (pct < 14 ? 'translateX(0)' : pct > 86 ? 'translateX(-100%)' : 'translateX(-50%)');
  const tag = { ...label, fontSize: 9, lineHeight: 1, position: 'absolute', whiteSpace: 'nowrap' } as const;
  return (
    <div ref={box} aria-hidden className="min-w-0" style={{ margin: '8px 8px 0' }}>
      <div className="relative" style={{ height: 52 }}>
        <span style={{ ...tag, top: 0, left: `${here}%`, transform: edge(here), color: INK }}>Here</span>
        <span style={{ ...tag, bottom: 0, left: `${there}%`, transform: edge(there), color: INK_2 }}>There</span>
        <div className="absolute" style={{ left: 0, right: 0, top: 26, height: 1, background: INK_2 }} />
        {ticks.map((v) => (
          <div key={v} className="absolute" style={{ left: `${at(v)}%`, top: Math.abs(v) < 1e-9 ? 17 : 23, width: 1, height: Math.abs(v) < 1e-9 ? 19 : 7, background: Math.abs(v) < 1e-9 ? INK : INK_2 }} />
        ))}
        <div className="ties-bar absolute" style={{ left: `${Math.min(here, there)}%`, width: `${Math.abs(here - there)}%`, top: 22, height: 9, background: d.apart ? ACID : SOFT, boxShadow: `inset 0 0 0 1px ${INK}`, transform: seen ? undefined : 'scaleX(0)', transformOrigin: there <= here ? 'left' : 'right' }} />
        <div className="absolute" style={{ left: `${there}%`, top: 26, width: 17, height: 17, transform: 'translate(-50%, -50%)', borderRadius: 999, background: '#fff', border: `1.5px solid ${INK}` }} />
        <div className="absolute" style={{ left: `${here}%`, top: 26, width: 9, height: 9, transform: 'translate(-50%, -50%)', borderRadius: 999, background: INK }} />
      </div>
    </div>
  );
}

/** One step of the chain from link to cause to effect, on a rail that joins the three. */
function Step({ name, basis, last, lit, children }: { name: string; basis: string; last?: boolean; lit?: boolean; children: ReactNode }) {
  return (
    <li className="relative min-w-0" style={{ paddingLeft: 22, paddingBottom: last ? 0 : 14 }}>
      {!last && <span aria-hidden className="absolute" style={{ left: 5, top: 12, bottom: -4, width: 1, background: INK }} />}
      <span aria-hidden className="absolute" style={{ left: 0, top: 2, width: 11, height: 11, borderRadius: 999, background: lit ? ACID : '#fff', border: `1px solid ${INK}` }} />
      <p style={{ ...label, fontSize: 10, margin: 0, color: INK }}>
        {name} <span style={{ color: INK_2 }}>· {basis}</span>
      </p>
      {children}
    </li>
  );
}

const KINDS: [TieKind, string][] = [
  ['summer', 'Here Jun–Aug'],
  ['winter', 'Here Dec–Feb'],
  ['apart', 'Out of step'],
  ['together', 'In step'],
];

export function Ties({ placeName, units }: { placeName: string; units: Units }) {
  const ties = useMakerStore((s) => s.ties);
  const loadTies = useMakerStore((s) => s.loadTies);
  // The tie under the pointer or the keyboard, and the one a reader has picked by pressing it: picked, it stays lit.
  const [hover, setHover] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const active = hover ?? picked;
  // Lines grow out from the place once the map has come into view.
  const [seen, setSeen] = useState(false);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  /** Where to bring the reader after a press: to a row of the list, or back up to the map. */
  const jump = useRef<{ to: 'row' | 'map'; i: number } | null>(null);
  // What the map is painted on: the satellite picture, or how much each part of the world has warmed.
  const [ground, setGround] = useState<Ground>('terrain');
  // Which of the two is actually on show; null until one is painted, and the plain outline stays in view till then.
  const [painted, setPainted] = useState<Ground | null>(null);
  const onPainted = useCallback((g: Ground | null) => setPainted(g), []);
  // How far the map is zoomed and moved. Kept out of React's state so a drag does not redraw the section; only
  // whether it is zoomed at all (for the buttons) is state.
  const view = useRef<MapView>(WHOLE_MAP);
  const [moved, setMoved] = useState(false);
  const [atMost, setAtMost] = useState(false);
  const disc = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const labelsOn = useRef<HTMLDivElement>(null);
  const tipEl = useRef<HTMLSpanElement>(null);
  const zoomIn = useRef<HTMLButtonElement>(null);
  const views = useRef<(SVGGElement | null)[]>([]);
  const zooms = useRef<(SVGGElement | null)[]>([]);
  const hairs = useRef<(SVGLineElement | null)[]>([]);
  /** What a frame needs to know of the drawing: its size, each tie's far end, and the end of the tie that is named. */
  const geo = useRef<{ size: number; ends: [number, number][]; tip: [number, number] | null } | null>(null);
  const frame = useRef(0);
  const glide = useRef(0);
  /** The fingers or the mouse on the map, where each began and is now, the view when the gesture began, and whether it has moved far enough to be a drag. */
  const touch = useRef<{ at: Map<number, [number, number]>; from: Map<number, [number, number]>; start: MapView; box: DOMRect | null; dragged: boolean; kind: string }>({ at: new Map(), from: new Map(), start: WHOLE_MAP, box: null, dragged: false, kind: 'mouse' });
  /** Writes a view onto every part of the map that follows it. */
  const paint = useCallback((v: MapView) => {
    const g = geo.current;
    if (!g) return;
    const on = isMoved(v);
    const move = zoomed(v, g.size);
    for (const el of zooms.current) {
      if (!el) continue;
      if (move) el.setAttribute('transform', move);
      else el.removeAttribute('transform');
    }
    for (const el of views.current) {
      if (!el) continue;
      if (on) el.setAttribute('clip-path', 'url(#ties-view)');
      else el.removeAttribute('clip-path');
    }
    hairs.current.forEach((el, i) => {
      const end = g.ends[i];
      if (!el || !end) return;
      const [x, y] = onPlate(v, end[0], end[1]);
      el.setAttribute('x1', String(x * g.size));
      el.setAttribute('y1', String(y * g.size));
    });
    if (stage.current) stage.current.style.transform = on ? `translate(${v.x * 100}%, ${v.y * 100}%) scale(${v.k})` : '';
    if (labelsOn.current) {
      labelsOn.current.style.setProperty('--k', String(v.k));
      labelsOn.current.style.setProperty('--tx', String(v.x * 100));
      labelsOn.current.style.setProperty('--ty', String(v.y * 100));
      labelsOn.current.style.clipPath = on ? 'circle(50%)' : '';
    }
    if (tipEl.current && g.tip) Object.assign(tipEl.current.style, tipAt(v, g.tip[0], g.tip[1]));
    if (plate.current) {
      plate.current.style.touchAction = on ? 'none' : 'pan-y';
      plate.current.style.cursor = on ? 'grab' : '';
    }
    setMoved(on);
    setAtMost(v.k >= MAX_ZOOM - 1e-3);
  }, []);
  /** Shows a view at the next frame; many calls within one frame draw once. */
  const show = useCallback((v: MapView) => {
    view.current = v;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      paint(view.current);
    });
  }, [paint]);
  /** Moves to a view over a fifth of a second, or at once for a reader who has asked for no motion. */
  const glideTo = useCallback((to: MapView) => {
    cancelAnimationFrame(glide.current);
    const from = view.current;
    if (calmly()) return show(to);
    const t0 = performance.now();
    const step = (now: number) => {
      const f = Math.min(1, (now - t0) / 220);
      const e = 1 - (1 - f) ** 3;
      // The zoom is eased by ratio, so each step in looks the same size.
      const k = from.k * (to.k / from.k) ** e;
      view.current = { k, x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
      paint(view.current);
      if (f < 1) glide.current = requestAnimationFrame(step);
    };
    glide.current = requestAnimationFrame(step);
  }, [paint, show]);
  /** A point on the screen as a share of the plate's width, from its top left. */
  const onDisc = (x: number, y: number, box: DOMRect | null = disc.current?.getBoundingClientRect() ?? null): [number, number] => (box ? [(x - box.left) / box.width, (y - box.top) / box.height] : [0.5, 0.5]);
  // On wide screens the map stays in view while the list beside it is read: pinned under the menu bar, or higher
  // in a short window so that the whole plate still shows. Its key and notes come into view at the end of the list.
  const figure = useRef<HTMLElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const [pinTop, setPinTop] = useState(96);
  const shown = ties !== undefined && ties !== null && ties.ties.length > 0;
  useEffect(() => {
    const el = figure.current;
    if (!el) return;
    const place = () => {
      const foot = plate.current ? plate.current.offsetTop + plate.current.offsetHeight : el.offsetHeight;
      setPinTop(Math.min(96, window.innerHeight - foot - 16));
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(el);
    window.addEventListener('resize', place);
    return () => {
      watch.disconnect();
      window.removeEventListener('resize', place);
    };
  }, [shown]);
  useEffect(() => {
    setPicked(null);
    setHover(null);
    // A new place starts with the whole map.
    cancelAnimationFrame(glide.current);
    view.current = WHOLE_MAP;
    paint(WHOLE_MAP);
    const el = plate.current;
    if (!shown || !el) return setSeen(false);
    if (!('IntersectionObserver' in window)) return setSeen(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [shown, ties, paint]);
  // Zooming with the wheel is for Ctrl or Cmd and a wheel, or a pinch on a trackpad (which arrives as a wheel with
  // Ctrl held). A plain wheel is left alone, so the page scrolls past the map as it always has. Two fingers on the
  // map never scroll the page; nor does one once the map is zoomed.
  useEffect(() => {
    const el = plate.current;
    if (!shown || !el) return;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      cancelAnimationFrame(glide.current);
      const dy = Math.max(-60, Math.min(60, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY));
      const q = onDisc(e.clientX, e.clientY);
      show(zoomAbout(view.current, view.current.k * Math.exp(-dy * 0.01), q));
    };
    const fingers = (e: TouchEvent) => {
      if (e.touches.length > 1 || isMoved(view.current)) e.preventDefault();
    };
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('touchmove', fingers, { passive: false });
    return () => {
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('touchmove', fingers);
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(glide.current);
      frame.current = 0;
    };
    // onDisc reads only refs, so it need not be listed.
  }, [shown, show]);
  // After a press, bring its row (or the map) into view if it is not already; runs once the list has been redrawn.
  useEffect(() => {
    const j = jump.current;
    if (!j) return;
    jump.current = null;
    const el = j.to === 'row' ? rows.current[j.i] : plate.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top >= 96 && r.bottom <= window.innerHeight) return;
    // Beside the map (two columns) a row is moved no further than it must be, so the map stays pinned next to it;
    // under the map (one column) it is brought to the top.
    const beside = window.matchMedia('(min-width: 1024px)').matches;
    el.scrollIntoView({ block: j.to === 'map' ? 'center' : beside ? 'nearest' : 'start', behavior: calmly() ? 'auto' : 'smooth' });
  });
  const [grid, setGrid] = useState<WarmingGrid | null>(null);
  // What the reader has typed to find a region or a bird, and the kinds they have narrowed the ties to.
  const [query, setQuery] = useState('');
  const [kinds, setKinds] = useState<TieKind[]>([]);
  useEffect(() => loadTies(), [loadTies]);
  useEffect(() => {
    // Ten kilobytes: fetched with the section, so the switch to "Warming" is immediate, and hidden if it is missing.
    loadWarming().then(setGrid, () => setGrid(null));
  }, []);
  const m = measures(units);

  const heading = (
    <>
      <p style={{ ...label, margin: 0, color: INK_2 }}>Elsewhere</p>
      <h3 id="ties" className="scroll-mt-28 text-[clamp(1.6rem,3.6vw,2.6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: '8px 0 0', maxWidth: '22ch' }}>
        What ties this place to others
      </h3>
    </>
  );

  if (ties === undefined) {
    return (
      <section className="min-w-0" aria-labelledby="ties">
        <style>{MOTION}</style>
        {heading}
        <p role="status" style={{ margin: '14px 0 0', fontSize: 17, lineHeight: 1.55, color: INK_2, maxWidth: '66ch' }}>
          Finding the birds that are here for only half the year, and where the same species are recorded in the other half. About fifteen seconds the first time for a place, at once after that.
        </p>
        {/* The plate stands ready, with a hand sweeping round it, where the map will be; the list's place is held beside it. */}
        <div aria-hidden className={COLUMNS}>
          <div className="relative mx-auto w-full" style={{ maxWidth: 560, aspectRatio: '1 / 1' }}>
            <svg viewBox="0 0 100 100" className="block h-full w-full">
              <circle cx="50" cy="50" r={50 * PLATE} fill={INK} />
              {[0.3, 0.55, 0.8].map((r) => (
                <circle key={r} cx="50" cy="50" r={50 * PLATE * r} fill="none" stroke="#fff" strokeWidth={1} strokeDasharray="1 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={0.4} />
              ))}
              <line className="ties-sweep" x1="50" y1="50" x2="50" y2={50 - 50 * PLATE} stroke={ACID} strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ transformOrigin: '50px 50px' }} />
              <line x1="50" y1="50" x2="50" y2="50.01" stroke={ACID} strokeWidth={18} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              <line x1="50" y1="50" x2="50" y2="50.01" stroke={INK} strokeWidth={12} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              <line x1="50" y1="50" x2="50" y2="50.01" stroke={ACID} strokeWidth={5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <div className="min-w-0">
            {[0, 1, 2].map((i) => (
              <div key={i} className="ms-wait" style={{ borderTop: `1px solid ${LINE}`, padding: '16px 0' }}>
                <div style={{ height: 22, width: `${46 - i * 8}%`, borderRadius: 4, background: SOFT }} />
                <div style={{ height: 12, width: '88%', borderRadius: 4, background: SOFT, marginTop: 14 }} />
                <div style={{ height: 12, width: '64%', borderRadius: 4, background: SOFT, marginTop: 8 }} />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }
  if (ties === null || ties.ties.length === 0) {
    return (
      <section className="min-w-0" aria-labelledby="ties">
        {heading}
        <p style={{ margin: '16px 0 16px', fontSize: 16, lineHeight: 1.5, color: INK_2, maxWidth: '60ch' }}>
          {ties === null
            ? 'The bird records could not be read just now.'
            : `The records cannot say where ${placeName} is tied to: ${ties.found} kinds of bird are recorded here in one half of the year only, but none of those followed is clearly recorded somewhere else in the other half. That happens where few people record birds, near the equator where many birds stay all year, and where the birds go to places nobody records them, such as the Arctic or the open sea.`}
        </p>
        {ties === null && (
          <button type="button" style={button} onClick={() => loadTies(true)}>Try again</button>
        )}
      </section>
    );
  }

  const { size, reachKm, land, power, centre } = ties.map;
  const onLand = painted === 'land';
  const onWarming = painted === 'warming';
  // On the black plate the lines are the acid accent with a black edge; over the pale warming bands they are ink with a pale edge.
  const ink = onWarming ? INK : ACID;
  const under = onWarming ? SOFT : INK;
  // A tie in step is drawn white with an ink edge on every ground, so it holds over the pale warming bands too.
  const calm = '#fff';
  /** How far the dots of a line are apart, and so how long one step of their travel takes: 14 pixels a second on every line. */
  const flow = (period: number) => ({ '--ties-period': `${period}px`, '--ties-time': `${(period / 14).toFixed(2)}s` }) as CSSProperties;
  const onTerrain = painted === 'terrain';
  // Heights in the key: metres, or feet for a reader who has chosen miles.
  const tall = (metres: number) => (m.distanceUnit === 'mi' ? `${(Math.round((metres * 3.281) / 500) * 500).toLocaleString('en')} ft` : `${metres.toLocaleString('en')} m`);
  const c = size / 2;
  /** How far from the centre a distance is drawn, as a share of the map's radius. */
  const out = (km: number) => (km / reachKm) ** power;
  const most = Math.max(...ties.ties.map((t) => t.weight));
  const rim = rimAngles(ties.ties.map((t) => t.bearing));
  const ringStep = reachKm > 6000 ? 2000 : reachKm > 3000 ? 1000 : 500;
  const rings = Array.from({ length: Math.floor((reachKm - 1) / ringStep) }, (_, i) => (i + 1) * ringStep);
  const summer = ties.ties.some((t) => t.season === 'jun-aug');
  const winter = ties.ties.some((t) => t.season === 'dec-feb');
  // Cause and effect for each tie, and which ties fit what the reader has asked for.
  const drifts = ties.ties.map(drift);
  const fits = ties.ties.map((t) => tieMatches(t, query, kinds));
  const narrowed = query.trim() !== '' || kinds.length > 0;
  const fitting = fits.filter(Boolean).length;
  const apartCount = drifts.filter((d) => d?.apart).length;
  const known = drifts.some((d) => d !== null);
  const widestBy = (by: Drift['by']) => drifts.reduce<number>((best, d, i) => (d?.by === by && d.apart && (best < 0 || d.gap > drifts[best]!.gap) ? i : best), -1);
  const widest = widestBy('days') >= 0 ? widestBy('days') : widestBy('warming');
  const count = (kind: TieKind) => ties.ties.filter((t) => tieMatches(t, '', [kind])).length;
  // One scale for every tie's little chart, so a long bar in one row means more than a short bar in another.
  const allDays = drifts.flatMap((d) => (d?.by === 'days' ? [d.here, d.there] : []));
  const dayReach = Math.max(10, Math.ceil(Math.max(0, ...allDays.map(Math.abs)) / 5) * 5);
  const allWarming = drifts.flatMap((d) => (d?.by === 'warming' ? [d.here, d.there] : []));
  const warmLo = Math.min(0, Math.floor(Math.min(0, ...allWarming) * 2) / 2);
  const warmHi = Math.max(1, Math.ceil(Math.max(0, ...allWarming) * 2) / 2);
  const temp = (c: number) => `${m.tempStep(c).toFixed(1)} ${m.tempUnit}`;
  /** The status of a tie in a few words, and the effect in a sentence or two. */
  const status = (d: Drift | null) => (!d ? 'Not read' : !d.apart ? 'In step' : d.by === 'days' ? `Out of step · ${d.gap} days` : `Out of step · ${temp(d.gap)}`);
  const effect = (d: Drift | null, region: string) => {
    if (!d) return 'Not worked out: the weather at one end could not be read just now.';
    if (d.by === 'days') {
      if (d.gap === 0) return 'No gap. The season has moved by the same amount at both ends, so the journey still fits.';
      if (!d.apart) return `Little. The two ends are ${d.gap} ${d.gap === 1 ? 'day' : 'days'} apart, under the ${APART_DAYS} days counted here as out of step.`;
      return d.lead === 'here'
        ? `The season at ${placeName} now runs ${d.gap} days ahead of the one in ${region}. A bird that still sets out by ${region}’s calendar reaches ${placeName} about ${d.gap} days behind the season it used to meet.`
        : `The season in ${region} now runs ${d.gap} days ahead of the one at ${placeName}. A bird that still sets out by ${region}’s calendar reaches ${placeName} about ${d.gap} days ahead of the season it used to meet.`;
    }
    if (!d.apart) return `Little. The two ends have warmed within ${temp(d.gap)} of each other.`;
    return `The weeks of the journey have warmed ${temp(d.gap)} more ${d.lead === 'here' ? `at ${placeName}` : `in ${region}`} than at the other end. One end has no turn of season clear enough to date, so the gap cannot be put in days.`;
  };
  /** A press on a tie, on the map or in the list: light it and keep it lit; a second press lets it go. */
  const pick = (i: number, to?: 'row' | 'map') => {
    if (to === undefined) return setPicked(picked === i ? null : i);
    if (!fits[i]) {
      setQuery('');
      setKinds([]);
    }
    setPicked(i);
    jump.current = { to, i };
  };
  /** Hover is for a mouse only: on a touch screen it would stay stuck on the last thing touched. */
  const over = (i: number | null) => (e: PointerEvent<Element>) => e.pointerType === 'mouse' && !touch.current.dragged && setHover(i);
  // Names offered as the reader types in the search box: every region, and every bird of the ties.
  const names = [...new Set(ties.ties.flatMap((t) => [t.region, ...t.travellers.map(birdName)]))].sort((a, b) => a.localeCompare(b));
  const tip = active === null ? null : ties.ties[active];
  geo.current = { size, ends: ties.ties.map((t) => [t.x, t.y]), tip: tip ? [tip.x, tip.y] : null };
  const v = view.current;
  const move = zoomed(v, size);
  const clip = isMoved(v) ? 'url(#ties-view)' : undefined;
  /** A gesture begins again from where it is whenever a finger is put down or lifted, so going from two fingers to one does not jump. */
  const begin = () => {
    const g = touch.current;
    g.from = new Map(g.at);
    g.start = view.current;
    g.box = disc.current?.getBoundingClientRect() ?? null;
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.pointerType === 'mouse' && e.button !== 0) || (e.target as Element).closest('button')) return;
    const g = touch.current;
    if (g.at.size === 0) {
      // A press must begin on the round plate, not in the ring of ticks round it.
      const [qx, qy] = onDisc(e.clientX, e.clientY);
      if (Math.hypot(qx - 0.5, qy - 0.5) > 0.5) return;
      g.dragged = false;
      g.kind = e.pointerType;
    }
    cancelAnimationFrame(glide.current);
    g.at.set(e.pointerId, [e.clientX, e.clientY]);
    begin();
  };
  const move_ = (e: PointerEvent<HTMLDivElement>) => {
    const g = touch.current;
    if (!g.at.has(e.pointerId) || !g.box) return;
    g.at.set(e.pointerId, [e.clientX, e.clientY]);
    const ids = [...g.from.keys()].filter((id) => g.at.has(id)).slice(0, 2);
    if (ids.length === 2) {
      const [a0, b0] = ids.map((id) => g.from.get(id)!);
      const [a1, b1] = ids.map((id) => g.at.get(id)!);
      const d0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]);
      if (d0 < 1) return;
      g.dragged = true;
      const mid = (a: [number, number], b: [number, number]) => onDisc((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, g.box);
      show(zoomAbout(g.start, (g.start.k * Math.hypot(b1[0] - a1[0], b1[1] - a1[1])) / d0, mid(a0, b0), mid(a1, b1)));
      return;
    }
    const from = g.from.get(e.pointerId);
    if (!from) return;
    const dx = e.clientX - from[0];
    const dy = e.clientY - from[1];
    if (!g.dragged) {
      if (Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? STILL.mouse : STILL.touch)) return;
      g.dragged = true;
      setHover(null);
      // Held from here, so the drag goes on when the pointer leaves the plate.
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // A pointer that has already gone cannot be held; the drag simply ends with it.
      }
      if (isMoved(g.start)) e.currentTarget.setAttribute('data-ties-drag', '');
    }
    show(panBy(g.start, dx / g.box.width, dy / g.box.height));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const g = touch.current;
    if (!g.at.delete(e.pointerId)) return;
    if (g.at.size) begin();
    else e.currentTarget.removeAttribute('data-ties-drag');
  };
  const zoomBy = (f: number, at: [number, number] = [0.5, 0.5]) => glideTo(zoomAbout(view.current, view.current.k * f, at));
  const period = ties.thenYears && ties.nowYears ? `${ties.nowYears[0]}–${ties.nowYears[1]} against ${ties.thenYears[0]}–${ties.thenYears[1]}` : null;

  return (
    <section className="min-w-0" aria-labelledby="ties">
      <style>{MOTION}</style>
      {heading}
      <p style={{ margin: '14px 0 0', fontSize: 17, lineHeight: 1.55, maxWidth: '66ch' }}>
        {ties.found} kinds of bird are recorded around {placeName} in one half of the year and hardly at all in the other. In that other half, the same species are recorded in the regions below.
        {known && (apartCount === 0
          ? ` None of the ${ties.ties.length} lines is out of step by the measure used here.`
          : ` Of the ${ties.ties.length} lines, ${apartCount} ${apartCount === 1 ? 'is' : 'are'} out of step${widest < 0 ? '.' : drifts[widest]!.by === 'days' ? `: the widest, to ${ties.ties[widest].region}, by ${drifts[widest]!.gap} days.` : `: the weeks of the journey have warmed ${temp(drifts[widest]!.gap)} more at one end of the line to ${ties.ties[widest].region} than at the other.`}`)}
      </p>

      {/* How to read every line below: three steps, each marked with where it comes from. */}
      <ol className="mt-6 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3" style={{ listStyle: 'none', padding: 0 }}>
        {([
          ['Link', 'recorded', 'The same kinds of bird are here for half the year and there for the other half.'],
          ['Cause', 'modelled', 'The weeks of their journey have warmed, and so moved, by different amounts at the two ends.'],
          ['Effect', 'worked out from the two', 'The two calendars drift apart. A bird that keeps to one arrives out of step with the other.'],
        ] as const).map(([name, basis, text], i) => (
          <li key={name} className="min-w-0" style={{ border: `1px solid ${INK}`, borderRadius: 16, padding: '14px 16px', background: i === 2 ? ACID : '#fff' }}>
            <p className="flex items-baseline justify-between gap-2" style={{ ...label, fontSize: 10, margin: 0, color: INK }}>
              <span>{i + 1} · {name} <span style={{ color: i === 2 ? INK : INK_2 }}>· {basis}</span></span>
              {i < 2 && <span aria-hidden><span className="hidden sm:inline">→</span><span className="sm:hidden">↓</span></span>}
            </p>
            <p style={{ margin: '6px 0 0', fontSize: 15, lineHeight: 1.4 }}>{text}</p>
          </li>
        ))}
      </ol>
      <ResearchLinks part="ties" lead="The map stops at the two calendars drifting apart. What follows for the birds and their food has been studied in single woods, and is in the research notes, with how firm each step is:" />

      <div className={COLUMNS}>
        <figure ref={figure} className="m-0 min-w-0 lg:sticky" style={{ top: pinTop }}>
          <div className="mb-4 flex min-w-0 flex-wrap items-center gap-2" role="group" aria-label="What the map is drawn on">
            {(grid ? (['terrain', 'land', 'warming'] as Ground[]) : (['terrain', 'land'] as Ground[])).map((g) => (
              <button key={g} type="button" aria-pressed={ground === g} onClick={() => setGround(g)} onPointerEnter={() => warmGround(g)} onFocus={() => warmGround(g)} className="ties-press" style={{ ...button, padding: '0 16px', background: ground === g ? ACID : 'transparent' }}>
                {VIEW[g]}
              </button>
            ))}
          </div>
          {/* How to read the lines, above the map so it is in view with it while the list is read. */}
          <ul className="mb-2 flex min-w-0 flex-col gap-y-2" style={{ listStyle: 'none', padding: 0, fontSize: 13, lineHeight: 1.4, color: INK }}>
            {summer && (
              <li className="flex items-center gap-2">
                <svg width="44" height="18" aria-hidden className="shrink-0"><rect width="44" height="18" rx="9" fill={INK} /><line x1="10" y1="9" x2="34" y2="9" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></svg>
                <Badge season="jun-aug" />
                Solid line, round number: here June to August, there December to February
              </li>
            )}
            {winter && (
              <li className="flex items-center gap-2">
                <svg width="44" height="18" aria-hidden className="shrink-0"><rect width="44" height="18" rx="9" fill={INK} /><line x1="10" y1="9" x2="34" y2="9" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.01 8" /></svg>
                <Badge season="dec-feb" />
                Dotted line, square number: here December to February, there June to August
              </li>
            )}
            {known && (
              <li className="flex items-center gap-2">
                <svg width="44" height="18" aria-hidden className="shrink-0"><rect width="44" height="18" rx="9" fill={INK} /><line x1="10" y1="9" x2="34" y2="9" stroke={ACID} strokeWidth="4" strokeLinecap="round" /></svg>
                <Badge season="jun-aug" apart />
                Yellow: the two ends are out of step{onWarming ? ' (drawn in black over the warming colours)' : ''}. White: in step, or not read
              </li>
            )}
          </ul>
          <div
            ref={plate}
            className="relative mx-auto w-full select-none"
            style={{ maxWidth: 560, aspectRatio: '1 / 1', touchAction: isMoved(v) ? 'none' : 'pan-y', cursor: isMoved(v) ? 'grab' : undefined }}
            onPointerDown={down}
            onPointerMove={move_}
            onPointerUp={up}
            onPointerCancel={up}
            onClickCapture={(e) => {
              // The end of a drag is not a press on a line.
              if (!touch.current.dragged) return;
              e.stopPropagation();
              e.preventDefault();
            }}
            onDoubleClick={(e) => {
              if ((e.target as Element).closest('button')) return;
              zoomBy(ZOOM_STEP * ZOOM_STEP, onDisc(e.clientX, e.clientY));
            }}
          >
            {/* The plate: black until (or unless) the Earth is painted on it. The painted ground zooms with the rest, cut to the round plate. */}
            <div ref={disc} className="absolute" style={{ inset: `${((1 - PLATE) / 2) * 100}%`, clipPath: 'circle(50%)' }}>
              <div aria-hidden className="absolute inset-0" style={{ borderRadius: '50%', background: INK }} />
              <div ref={stage} className="absolute inset-0" style={{ transform: isMoved(v) ? `translate(${v.x * 100}%, ${v.y * 100}%) scale(${v.k})` : undefined, transformOrigin: '50% 50%' }}>
                <EarthDisc centre={centre ?? { latitude: 0, longitude: 0 }} reachKm={reachKm} power={power} ground={ground} onPainted={onPainted} />
              </div>
            </div>
            <svg viewBox={`0 0 ${size} ${size}`} className="relative block h-full w-full" role="img" aria-label={`A map centred on ${placeName}, with lines to ${ties.ties.map((t) => t.region).join(', ')}. The list beside it gives the same in words.`}>
              <defs>
                <clipPath id="ties-clip">
                  <circle cx={c} cy={c} r={c} />
                </clipPath>
                {/* The round plate itself, which nothing zoomed may cross. Only used when zoomed: at the whole map an end dot near the edge may stand a little over it. */}
                <clipPath id="ties-view">
                  <circle cx={c} cy={c} r={c} />
                </clipPath>
              </defs>
              {/* Round the plate, a compass ring: a tick every ten degrees, longer at the quarters, a mark at north. */}
              <g aria-hidden>
                {Array.from({ length: 36 }, (_, i) => {
                  const a = (i * 10 * Math.PI) / 180;
                  const r0 = c * PLATE + 7;
                  const r1 = r0 + (i % 9 === 0 ? 12 : 5);
                  return <line key={i} x1={c + Math.sin(a) * r0} y1={c - Math.cos(a) * r0} x2={c + Math.sin(a) * r1} y2={c - Math.cos(a) * r1} stroke={INK} strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={i % 9 === 0 ? 1 : 0.45} />;
                })}
                <path d={`M ${c} ${c - c * PLATE - 7} l -6 -13 h 12 z`} fill={INK} />
              </g>
              {/* Everything on the plate is in the map's own measure, shrunk to the plate. Widths stay in screen pixels, the same on a phone as on a desk. */}
              <g transform={`translate(${c} ${c}) scale(${PLATE}) translate(${-c} ${-c})`}>
                <g ref={(el) => { views.current[0] = el; }} clipPath={clip}>
                <g ref={(el) => { zooms.current[0] = el; }} transform={move}>
                <g clipPath="url(#ties-clip)">
                  {/* Until the Earth is painted (or if it cannot be), the plain shape of the land. Over the warming bands, the coasts only. */}
                  {(painted === null || onWarming) && <path d={land} fill={onWarming ? 'none' : '#3a3a3a'} stroke={onWarming ? INK : 'none'} strokeWidth={0.75} vectorEffect="non-scaling-stroke" opacity={onWarming ? 0.6 : 1} />}
                  {rings.map((km) => (
                    <circle key={km} cx={c} cy={c} r={out(km) * c} fill="none" stroke={onWarming ? INK : '#fff'} strokeWidth={1} strokeDasharray="1 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={0.45} />
                  ))}
                </g>
                </g>
                </g>
                <circle cx={c} cy={c} r={c} fill="none" stroke={INK} strokeWidth={1} vectorEffect="non-scaling-stroke" />
                <g ref={(el) => { views.current[1] = el; }} clipPath={clip}>
                {ties.ties.map((t, i) => {
                  const a = ((rim[i] - 90) * Math.PI) / 180;
                  const dim = active !== null && active !== i;
                  const w = 2 + 5 * (t.weight / most);
                  const dots = t.season === 'dec-feb' ? `0.01 ${w + 5}` : undefined;
                  const x = t.x * size;
                  const y = t.y * size;
                  // The accent for a tie whose two ends are out of step, the quiet tone for the rest.
                  const apart = drifts[i]?.apart;
                  const tone = apart ? ink : calm;
                  const edge = apart ? under : INK;
                  return (
                    <g
                      key={`${t.code}${t.season}`}
                      opacity={!fits[i] ? 0.1 : dim ? 0.25 : 1}
                      className={seen ? 'ties-grow' : undefined}
                      style={{ transition: 'opacity 180ms', cursor: 'pointer', transformOrigin: `${c}px ${c}px`, transform: seen ? undefined : 'scale(0)', animationDelay: `${i * 90}ms` }}
                      onPointerEnter={over(i)}
                      onPointerLeave={over(null)}
                      onClick={() => pick(i, 'row')}
                    >
                      {/* A hairline from the region's position out to its number on the rim. The number stays on the rim when the map is zoomed, so the hairline is drawn afresh from wherever the end has moved to: it always joins the two, and where the end is off the plate it points the way. */}
                      <line ref={(el) => { hairs.current[i] = el; }} x1={onPlate(v, t.x, t.y)[0] * size} y1={onPlate(v, t.x, t.y)[1] * size} x2={c + Math.cos(a) * c} y2={c + Math.sin(a) * c} stroke={tone} strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.75} />
                      <g ref={(el) => { zooms.current[i + 2] = el; }} transform={move}>
                      {/* A wide unseen line under the tie, so it is easy to point at or press. */}
                      <line x1={c} y1={c} x2={x} y2={y} stroke="transparent" strokeWidth={26} strokeLinecap="round" vectorEffect="non-scaling-stroke" pointerEvents="stroke" />
                      {/* The tie itself, with a thin edge in the plate's own tone so it reads over ice and over dark red alike. */}
                      <line x1={c} y1={c} x2={x} y2={y} stroke={edge} strokeWidth={w + 2} strokeLinecap="round" strokeDasharray={dots} vectorEffect="non-scaling-stroke" className={dots ? 'ties-flow' : undefined} style={flow(w + 5)} />
                      <line x1={c} y1={c} x2={x} y2={y} stroke={tone} strokeWidth={w} strokeLinecap="round" strokeDasharray={dots} vectorEffect="non-scaling-stroke" className={dots ? 'ties-flow' : undefined} style={flow(w + 5)} />
                      {/* On a solid line, beads in the other tone travel toward the place. A dotted line's own dots travel. */}
                      {!dots && <line x1={c} y1={c} x2={x} y2={y} stroke={edge} strokeWidth={Math.max(1.5, w * 0.42)} strokeLinecap="round" strokeDasharray="0.01 20" vectorEffect="non-scaling-stroke" className="ties-flow" style={flow(20)} />}
                      {/* The far end: a dot drawn as a very short round-ended line, so it too keeps its size on a phone. */}
                      <line x1={x} y1={y} x2={x} y2={y + 0.01} stroke={edge} strokeWidth={13} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                      <line x1={x} y1={y} x2={x} y2={y + 0.01} stroke={tone} strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                      </g>
                    </g>
                  );
                })}
                {/* The place itself: a ring with a dot in it. */}
                <g ref={(el) => { zooms.current[1] = el; }} transform={move}>
                <line x1={c} y1={c} x2={c} y2={c + 0.01} stroke={under} strokeWidth={22} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <line x1={c} y1={c} x2={c} y2={c + 0.01} stroke={ink} strokeWidth={18} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <line x1={c} y1={c} x2={c} y2={c + 0.01} stroke={under} strokeWidth={12} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <line x1={c} y1={c} x2={c} y2={c + 0.01} stroke={ink} strokeWidth={5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </g>
                </g>
              </g>
            </svg>
            {/* Numbers and labels are laid over the drawing as text, so they keep their size on a phone. */}
            {ties.ties.map((t, i) => {
              const a = ((rim[i] - 90) * Math.PI) / 180;
              // A press on a number goes to its row. For the pointer only: the list gives the same to a keyboard and a screen reader.
              return (
                <button
                  key={`${t.code}${t.season}`}
                  type="button"
                  tabIndex={-1}
                  aria-hidden
                  className="absolute flex items-center justify-center"
                  style={{ left: `${50 + Math.cos(a) * 50 * PLATE}%`, top: `${50 + Math.sin(a) * 50 * PLATE}%`, width: 44, height: 44, transform: 'translate(-50%, -50%)', background: 'none', border: 0, padding: 0, cursor: 'pointer', opacity: seen ? 1 : 0, transition: `opacity 300ms ${seen ? 350 + i * 90 : 0}ms` }}
                  onPointerEnter={over(i)}
                  onPointerLeave={over(null)}
                  onClick={() => pick(i, 'row')}
                >
                  <Badge n={i + 1} season={t.season} apart={drifts[i]?.apart} dim={!fits[i] || (active !== null && active !== i)} />
                </button>
              );
            })}
            {/* The tie being pointed at or picked, named at its far end, on the side toward the place. It is moved along by its own width as the end nears either edge, so it always stays on the plate. */}
            {tip && active !== null && (
              <span
                key={active}
                ref={tipEl}
                aria-hidden
                className="ties-tip pointer-events-none absolute tabular-nums"
                style={{
                  ...label,
                  fontSize: 10,
                  ...tipAt(v, tip.x, tip.y),
                  maxWidth: '94%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  background: drifts[active]?.apart ? ACID : '#fff',
                  color: INK,
                  border: `1px solid ${INK}`,
                  borderRadius: 999,
                  padding: '3px 10px',
                  zIndex: 2,
                }}
              >
                {tip.region} · {status(drifts[active])}
              </span>
            )}
            {/* The place's name and the distances, laid on the round plate and moved with the map (by the --k, --tx and --ty the zoom writes here), cut to the plate when zoomed. */}
            <div
              ref={labelsOn}
              aria-hidden
              className="pointer-events-none absolute"
              style={{ inset: `${((1 - PLATE) / 2) * 100}%`, clipPath: isMoved(v) ? 'circle(50%)' : undefined, '--k': v.k, '--tx': v.x * 100, '--ty': v.y * 100 } as CSSProperties}
            >
            <span className="absolute" style={{ ...label, fontSize: 10, left: 'calc(50% + var(--tx, 0) * 1%)', top: 'calc(50% + var(--ty, 0) * 1%)', transform: 'translate(16px, -50%)', background: INK, color: '#fff', border: '1px solid rgba(255,255,255,0.55)', borderRadius: 999, padding: '2px 9px', whiteSpace: 'nowrap' }}>
              {placeName}
            </span>
            {rings.filter((_, i, all) => all.length <= 4 || i % 2 === 1).map((km) => (
              <span key={km} className="absolute tabular-nums" style={{ ...label, fontSize: 9, left: `calc(50% + ${out(km) * 50 * Math.SQRT1_2}% * var(--k, 1) + var(--tx, 0) * 1%)`, top: `calc(50% + ${out(km) * 50 * Math.SQRT1_2}% * var(--k, 1) + var(--ty, 0) * 1%)`, transform: 'translate(-50%, -50%)', background: INK, color: '#fff', borderRadius: 999, padding: '0 6px', whiteSpace: 'nowrap' }}>
                {far(km, m)}
              </span>
            ))}
            </div>
          </div>
          {/* Under the plate: how to use it, and the zoom buttons, clear of the disc and the numbers on its rim. */}
          <div className="mx-auto flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2" style={{ maxWidth: 560, marginTop: 6 }}>
            <p aria-hidden className="min-w-0 flex-1" style={{ ...label, fontSize: 10, color: INK_2, margin: 0, minWidth: '12rem' }}>
              Drag to move. Pinch, or hold Ctrl and scroll, to zoom. Press a line or a number to find it in the list
            </p>
            <div role="group" aria-label="Zoom the map" className="ml-auto flex shrink-0 items-center gap-2">
              {moved && (
                <button
                  type="button"
                  className="ties-press"
                  style={{ ...button, fontSize: 11, padding: '0 14px' }}
                  aria-label="Show the whole map again"
                  onClick={() => {
                    glideTo(WHOLE_MAP);
                    // The button goes once the map is whole, so the keyboard is moved on to the next one.
                    zoomIn.current?.focus();
                  }}
                >
                  Reset
                </button>
              )}
              <button type="button" className="ties-press" aria-label="Zoom out" aria-disabled={!moved} onClick={() => moved && zoomBy(1 / ZOOM_STEP)} style={{ ...button, width: 44, padding: 0, fontSize: 18 }}>
                −
              </button>
              <button ref={zoomIn} type="button" className="ties-press" aria-label="Zoom in" aria-disabled={atMost} onClick={() => !atMost && zoomBy(ZOOM_STEP)} style={{ ...button, width: 44, padding: 0, fontSize: 18 }}>
                +
              </button>
            </div>
          </div>
          {onTerrain && (
            <div className="mx-auto mt-4 min-w-0" style={{ maxWidth: 560 }}>
              <p style={{ ...label, fontSize: 10, margin: '0 0 6px', color: INK_2 }}>Depth of the sea floor, height of the land</p>
              <div aria-hidden className="flex" style={{ gap: 2 }}>
                {KEY_HEIGHTS.map((h) => (
                  <span key={h} className="min-w-0 flex-1" style={{ height: 14, borderRadius: 4, background: `rgb(${terrainColour(h).map(Math.round).join(',')})` }} />
                ))}
                <span className="min-w-0 flex-1" style={{ height: 14, borderRadius: 4, background: ICE, boxShadow: `inset 0 0 0 1px ${LINE}` }} />
              </div>
              <div aria-hidden className="relative h-5 tabular-nums" style={{ ...label, fontSize: 9, color: INK_2 }}>
                <span className="absolute" style={{ left: 0, top: 4, whiteSpace: 'nowrap' }}>−{tall(6000)}</span>
                <span className="absolute" style={{ left: `${(5 / 13) * 100}%`, transform: 'translateX(-50%)', top: 4, whiteSpace: 'nowrap' }}>Coast</span>
                <span className="absolute" style={{ right: 0, top: 4, whiteSpace: 'nowrap' }}>{tall(5000)} · Ice</span>
              </div>
            </div>
          )}
          {onWarming && grid && (
            <div className="mx-auto mt-4 min-w-0" style={{ maxWidth: 560 }}>
              <p style={{ ...label, fontSize: 10, margin: '0 0 6px', color: INK_2 }}>
                The whole year, {grid.nowYears[0]}–{grid.nowYears[1]} against {grid.thenYears[0]}–{grid.thenYears[1]}
              </p>
              {/* The key is a row of cells, like the strip of 72 seasons: one cell for each band on the map. */}
              <div aria-hidden className="flex" style={{ gap: 2 }}>
                {WARMING_COLOURS.map((colour) => (
                  <span key={colour} className="min-w-0 flex-1" style={{ height: 14, borderRadius: 4, background: colour }} />
                ))}
              </div>
              <div aria-hidden className="relative h-5 tabular-nums" style={{ ...label, fontSize: 9, color: INK_2 }}>
                {[-1, 0, 1, 2, 3].map((v, i) => (
                  <span key={v} className="absolute" style={{ left: `${10 + i * 20}%`, transform: 'translateX(-50%)', top: 4, whiteSpace: 'nowrap' }}>
                    {v > 0 ? '+' : v < 0 ? '−' : ''}{Math.abs(m.tempStep(v))} {m.tempUnit}
                  </span>
                ))}
              </div>
            </div>
          )}
          <figcaption style={{ margin: '14px 0 0', fontSize: 13, lineHeight: 1.5, color: INK_2, maxWidth: '62ch' }}>
            {placeName} is at the centre and north is up. Every direction from it is true{power === 1 ? ', and every distance too' : '; near ground is drawn larger than far ground so the near regions can be told apart, and the dotted rings give the distance'}. The thicker the line, the more of its half-year birds are recorded at the far end.
            {onTerrain && ' Ground: land height and sea-floor depth from NOAA’s ETOPO1, lit from the north-west, with a fine line at each step of height; the ice from NASA’s satellite picture.'}
            {onLand && ' Ground: NASA’s Blue Marble satellite picture of August 2004.'}
          </figcaption>
          {onWarming && grid && (
            <p style={{ margin: '8px 0 0', fontSize: 13, lineHeight: 1.5, color: INK_2, maxWidth: '62ch' }}>
              Colour: how much warmer the whole year has become, in bands of {m.tempStep(WARMING_STEP).toFixed(1)} {m.tempUnit}, from blue (cooler) through pale (no change) to dark crimson. Modelled, not measured: NASA&rsquo;s weather model read at points {grid.step}° apart (about {far(grid.step * 111, m)}) and drawn smoothly between them, so it shows broad regions, not towns. It is least sure over sea ice and the polar ice sheets, where the model&rsquo;s own record is patchy.
            </p>
          )}
        </figure>

        <div className="min-w-0">
        {/* Find a tie by a region or a bird, or narrow the ties to one kind. The map fades the ones that do not fit. */}
        <div className="min-w-0" style={{ marginBottom: 16 }}>
          <label htmlFor="ties-find" className="block" style={{ ...label, fontSize: 10, color: INK_2, marginBottom: 6 }}>Find a region or a bird, or narrow by kind</label>
          <input
            id="ties-find"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`${ties.ties[0].region}, ${birdName(ties.ties[0].travellers[0])}, ${compass(ties.ties[0].bearing)}…`}
            autoComplete="off"
            list="ties-names"
            className="block w-full min-w-0"
            style={{ height: 44, borderRadius: 999, border: `1px solid ${INK}`, padding: '0 18px', fontSize: 16, background: '#fff', color: INK }}
          />
          <datalist id="ties-names">
            {names.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2" role="group" aria-label="Narrow the ties by kind">
            {KINDS.filter(([kind]) => count(kind) > 0).map(([kind, name]) => {
              const on = kinds.includes(kind);
              return (
                <button key={kind} type="button" aria-pressed={on} onClick={() => setKinds(on ? kinds.filter((k) => k !== kind) : [...kinds, kind])} className="ties-press tabular-nums" style={{ ...button, fontSize: 11, padding: '0 14px', background: on ? ACID : 'transparent' }}>
                  {name} · {count(kind)}
                </button>
              );
            })}
            {narrowed && (
              <button type="button" onClick={() => { setQuery(''); setKinds([]); }} style={{ ...button, fontSize: 11, padding: '0 10px', border: 0, textDecoration: 'underline', textUnderlineOffset: 4 }}>
                Clear
              </button>
            )}
          </div>
          <p role="status" className="tabular-nums" style={{ ...label, fontSize: 10, color: INK_2, margin: '10px 0 0' }}>
            {narrowed ? `Showing ${fitting} of ${ties.ties.length} ties` : `${ties.ties.length} ${ties.ties.length === 1 ? 'tie' : 'ties'}, the one with most birds first`}
          </p>
        </div>
        {!known && (
          <p role="status" style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.5, color: INK_2, maxWidth: '58ch' }}>
            The weather model is not answering just now, so the cause and the effect are left out. The links themselves do not depend on it.
          </p>
        )}
        {narrowed && fitting === 0 && (
          <p style={{ margin: 0, padding: '16px 0', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, fontSize: 15, lineHeight: 1.5, color: INK_2 }}>
            No tie fits that. Try a region, a bird or a direction, or clear what is picked.
          </p>
        )}
        <ol className="m-0 min-w-0" style={{ listStyle: 'none', padding: 0, borderBottom: fitting ? `1px solid ${LINE}` : undefined }}>
          {ties.ties.map((t, i) => {
            if (!fits[i]) return null;
            const shown = t.travellers.slice(0, 4).map(birdName);
            const more = t.travellers.length - shown.length;
            const d = drifts[i];
            return (
              <li
                key={`${t.code}${t.season}`}
                ref={(el) => { rows.current[i] = el; }}
                tabIndex={0}
                aria-current={picked === i ? 'true' : undefined}
                onPointerEnter={over(i)}
                onPointerLeave={over(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={(e) => {
                  // A press anywhere on the row picks it, unless it was a press on a button in it or the end of selecting some text.
                  if ((e.target as HTMLElement).closest('button, a') || window.getSelection()?.toString()) return;
                  pick(i);
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    pick(i);
                  }
                  // Up and down move along the list.
                  const next = e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.key === 'ArrowUp' ? e.currentTarget.previousElementSibling : null;
                  if (next instanceof HTMLElement) {
                    e.preventDefault();
                    next.focus();
                  }
                }}
                className="ties-in grid min-w-0 scroll-mt-24 grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-4"
                style={{ borderTop: `1px solid ${LINE}`, background: active === i ? SOFT : undefined, boxShadow: picked === i ? `inset 3px 0 0 ${INK}` : undefined, paddingLeft: 10, paddingRight: 10, marginLeft: -10, marginRight: -10, transition: 'background 150ms', outlineOffset: 2, cursor: 'pointer', animationDelay: `${Math.min(i, 6) * 40}ms` }}
              >
                <span className="pt-0.5"><Badge n={i + 1} season={t.season} apart={d?.apart} /></span>
                <div className="min-w-0">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <h4 className="min-w-0 [overflow-wrap:anywhere]" style={{ fontWeight: 400, fontSize: 'clamp(1.15rem, 2vw, 1.4rem)', letterSpacing: '-0.02em', lineHeight: 1.2, margin: 0 }}>
                      {t.region}
                      <span className="tabular-nums" style={{ ...label, color: INK_2, marginLeft: 10, whiteSpace: 'nowrap' }}>
                        {/* An arrow in the tie's own direction, north up as on the map. */}
                        <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden style={{ display: 'inline-block', verticalAlign: '-1px', marginRight: 5, transform: `rotate(${Math.round(t.bearing)}deg)` }}>
                          <path d="M7 12.5V1.5M3 5.5l4-4 4 4" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        {far(t.km, m)} {compass(t.bearing)}
                      </span>
                    </h4>
                    <span className="tabular-nums" style={{ ...label, fontSize: 10, padding: '3px 10px', borderRadius: 999, border: `1px solid ${d ? INK : LINE}`, background: d?.apart ? ACID : 'transparent', color: d ? INK : INK_2, whiteSpace: 'nowrap' }}>
                      {status(d)}
                    </span>
                  </div>
                  <ol className="min-w-0" style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
                    <Step name="Link" basis="recorded" last={!t.here && !t.there}>
                      <p className="[overflow-wrap:anywhere]" style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.5, maxWidth: '58ch' }}>
                        {shown.join(', ')}{more > 0 ? ` and ${more} more` : ''}: here {HERE_WHEN[t.season]}, recorded there {THERE_WHEN[t.season]}.
                      </p>
                    </Step>
                    {(t.here || t.there) && (
                      <>
                        <Step name="Cause" basis="modelled">
                          <p style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.5, maxWidth: '58ch' }}>
                            The weeks of the journey here, {JOURNEY_WHEN[t.season]}, {!d ? 'have changed at the end that could be read' : d.gap === 0 ? 'have changed alike at the two ends' : 'have not changed alike at the two ends'}.
                          </p>
                          {d && (d.by === 'days' ? <Moves d={d} lo={-dayReach} hi={dayReach} step={5} /> : <Moves d={d} lo={warmLo} hi={warmHi} step={0.5} />)}
                          {d && (
                            <p aria-hidden className="relative tabular-nums" style={{ ...label, fontSize: 9, lineHeight: 1, height: 10, color: INK_2, margin: '4px 8px 10px' }}>
                              {(d.by === 'days' || warmLo < 0) && <span className="absolute" style={{ left: 0 }}>{d.by === 'days' ? `← ${dayReach} days earlier` : signed(warmLo, m)}</span>}
                              <span className="absolute" style={{ left: `${d.by === 'days' ? 50 : (-warmLo / (warmHi - warmLo)) * 100}%`, transform: d.by === 'warming' && warmLo === 0 ? undefined : 'translateX(-50%)', color: INK }}>{d.by === 'warming' && warmLo === 0 ? 'No change' : '0'}</span>
                              <span className="absolute" style={{ right: 0 }}>{d.by === 'days' ? `${dayReach} days later →` : signed(warmHi, m)}</span>
                            </p>
                          )}
                          <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2" style={{ marginTop: d ? 0 : 8 }}>
                            <End where={`Here, at ${placeName}`} change={t.here} m={m} />
                            <End where={`There, in ${t.region}`} change={t.there} m={m} />
                          </div>
                        </Step>
                        <Step name="Effect" basis="worked out from the two" last lit={d?.apart}>
                          <p style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.5, maxWidth: '58ch' }}>{effect(d, t.region)}</p>
                        </Step>
                      </>
                    )}
                  </ol>
                  {/* Below 1024 px the map is above the list, out of view: one press goes back up to it with this tie lit. */}
                  <div className="lg:hidden">
                    <button type="button" className="ties-press" onClick={() => pick(i, 'map')} style={{ ...button, fontSize: 11, padding: '0 14px', marginTop: 12 }}>
                      Show on the map ↑
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        </div>
      </div>

      <p style={{ margin: '20px 0 0', fontSize: 15, lineHeight: 1.55, maxWidth: '72ch' }}>
        <strong style={{ fontWeight: 500 }}>Recorded, then modelled.</strong> A line means the same species is recorded at both ends at opposite times of year, the far end being nearer to where it is then summer, within {ties.band}° of longitude either side. It does not follow single birds, a species found worldwide may be different birds at each end, and countries with many birdwatchers stand out. The figures are how the weather model&rsquo;s temperature has changed in those weeks{period ? ` (${period})` : ''}, not the birds&rsquo; own dates. Out of step means the two ends now differ by at least {APART_DAYS} days, or by {m.tempStep(APART_WARMING).toFixed(1)} {m.tempUnit} where the days cannot be worked out; the effect is what would follow if the birds still kept to the far end&rsquo;s calendar, which these records cannot show. Whether any of them has kept pace, and what follows for the insects and plants they feed on, is not in these records.{' '}
        <Link href="/observatory" className="underline underline-offset-4" style={{ color: INK }}>
          The Observatory follows that for four places
        </Link>
        .
      </p>
    </section>
  );
}
