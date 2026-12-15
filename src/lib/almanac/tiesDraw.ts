/**
 * The few sums the drawing of "what ties this place to others" needs in the
 * browser. Kept apart from the rest of the reckoning (ties.ts) so the page
 * does not have to download the calendar's tables to draw a map.
 */
import type { Tie } from './types';

const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const compass = (degrees: number) => POINTS[Math.round(degrees / 45) % 8];


/**
 * Cause and effect along one tie. The cause is that the weeks of the journey have changed by different amounts at
 * the two ends; the effect is the gap between them. It is counted in days where both ends have a turn of season
 * clear enough to date, and otherwise in °C. Days: negative is earlier.
 */
export interface Drift {
  by: 'days' | 'warming';
  here: number;
  there: number;
  /** How far apart the two ends now are: whole days, or tenths of a °C. */
  gap: number;
  /** Out of step: at least APART_DAYS days, or APART_WARMING °C, between the two ends. */
  apart: boolean;
  /** By days: is the season at the place now ahead of the far end's (it has moved earlier by more) or behind it? By warming: which end has warmed more. Null when there is no gap. */
  lead: 'here' | 'there' | null;
}
export const APART_DAYS = 5;
export const APART_WARMING = 0.5;
export function drift(t: Pick<Tie, 'here' | 'there'>): Drift | null {
  if (!t.here || !t.there) return null;
  if (t.here.days !== null && t.there.days !== null) {
    const gap = Math.abs(t.here.days - t.there.days);
    return { by: 'days', here: t.here.days, there: t.there.days, gap, apart: gap >= APART_DAYS, lead: gap === 0 ? null : t.here.days < t.there.days ? 'here' : 'there' };
  }
  const gap = Math.round(Math.abs(t.here.warming - t.there.warming) * 10) / 10;
  return { by: 'warming', here: t.here.warming, there: t.there.warming, gap, apart: gap >= APART_WARMING, lead: gap === 0 ? null : t.here.warming > t.there.warming ? 'here' : 'there' };
}

/** The kinds a reader can narrow the ties to: when the birds are at the place, and whether the two ends are out of step. */
export type TieKind = 'summer' | 'winter' | 'apart' | 'together';
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/**
 * Does a tie fit what the reader typed and picked? Every word typed must be found in the region's name, its compass
 * direction or one of its birds' names. Kinds of the same sort are alternatives (summer or winter); the two sorts
 * must both hold (summer and out of step). A tie whose weather could not be read is neither in nor out of step.
 */
export function tieMatches(t: Pick<Tie, 'region' | 'bearing' | 'season' | 'travellers' | 'here' | 'there'>, query: string, kinds: TieKind[]): boolean {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (words.length) {
    const text = plain([t.region, compass(t.bearing), ...t.travellers.flatMap((b) => [b.english ?? '', b.name])].join(' '));
    if (!words.every((w) => text.includes(w))) return false;
  }
  const when = kinds.filter((k) => k === 'summer' || k === 'winter');
  if (when.length === 1 && (when[0] === 'summer') !== (t.season === 'jun-aug')) return false;
  const step = kinds.filter((k) => k === 'apart' || k === 'together');
  if (step.length === 1) {
    const d = drift(t);
    if (!d || d.apart !== (step[0] === 'apart')) return false;
  }
  return true;
}

/** How unevenly the two ends of a tie have warmed, °C; null if either is unknown. */
export const uneven = (t: Pick<Tie, 'here' | 'there'>) => (t.here && t.there ? Math.round(Math.abs(t.here.warming - t.there.warming) * 10) / 10 : null);

/**
 * Where to put each tie's number on the rim of the map: at its own bearing,
 * moved apart where two would sit on top of each other.
 */
export function rimAngles(bearings: number[], gap = 14): number[] {
  const n = bearings.length;
  if (n < 2) return [...bearings];
  const order = bearings.map((b, i) => ({ b, i })).sort((a, b) => a.b - b.b);
  // Start just after the widest empty stretch of the rim, so no crowd of numbers straddles the starting point.
  let start = 0;
  let widest = -1;
  for (let k = 0; k < n; k += 1) {
    const between = (order[(k + 1) % n].b - order[k].b + 360) % 360;
    if (between > widest) {
      widest = between;
      start = (k + 1) % n;
    }
  }
  const seq = Array.from({ length: n }, (_, k) => order[(start + k) % n]);
  const true_ = seq.map((o) => (o.b < seq[0].b ? o.b + 360 : o.b));
  const out = [...true_];
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  for (let k = 0; k < n; ) {
    // A run of numbers that would touch is spread out evenly, then moved back so its middle stays where it was.
    let j = k;
    while (j + 1 < n && true_[j + 1] - out[j] < gap) {
      out[j + 1] = out[j] + gap;
      j += 1;
    }
    const shift = mean(out.slice(k, j + 1)) - mean(true_.slice(k, j + 1));
    for (let i = k; i <= j; i += 1) out[i] -= shift;
    k = j + 1;
  }
  const placed = new Array<number>(n);
  seq.forEach((o, k) => (placed[o.i] = ((out[k] % 360) + 360) % 360));
  return placed;
}

/**
 * The warming view is drawn in flat bands, one for each half degree, like the plates of an atlas: blue where the year
 * has cooled, pale either side of no change, then rose and crimson to a dark wine red. No orange, ochre or brown (the
 * owner does not want them, 2026-12-15). Blue against rose-red stays apart for readers who cannot tell red from
 * green, and each side runs from light to dark, so it reads without telling the hues apart at all.
 */
export const WARMING_STEP = 0.5;
/** The edges between bands, in °C. Below the first edge is band 0; at or above the last is the last band. */
export const WARMING_EDGES = [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3];
export const WARMING_COLOURS = ['#1f3f7d', '#4b7abb', '#a6c3ea', '#f2eef0', '#f8d2da', '#f3a0b3', '#e96887', '#d33962', '#a51847', '#620a2f'];
/** Which band a warming in °C falls in: 0 to WARMING_COLOURS.length - 1. */
export function warmingBand(c: number): number {
  let band = 0;
  while (band < WARMING_EDGES.length && c >= WARMING_EDGES[band]) band += 1;
  return band;
}

/**
 * The terrain view: the sea from a bright teal over the shallow shelves down to near black in the trenches, the land
 * from deep green lowland through light green to lavender and pink highlands and white peaks. No yellow, orange or
 * brown: under the shading they all turn muddy, and the owner does not want brown (2026-12-15). Heights in metres,
 * depths as heights below zero.
 */
const SEA: [number, string][] = [[0, '#44b8aa'], [200, '#1f8286'], [1000, '#155c69'], [3000, '#0d3746'], [5000, '#08222d'], [8000, '#030d12']];
const LAND: [number, string][] = [[0, '#0f6a43'], [200, '#1d9457'], [500, '#5fbd72'], [1000, '#93d08e'], [1500, '#b3c9e6'], [2000, '#c7b5ec'], [3000, '#e58fd0'], [4500, '#f7d3e8'], [6000, '#ffffff']];
/** Ice sheets and glaciers, whatever their height. */
export const ICE = '#e6f2f5';
/** A fine line is drawn where the ground crosses each of these heights. */
export const TERRAIN_LINES = [-6000, -5000, -4000, -3000, -2000, -1000, -200, 0, 200, 500, 1000, 2000, 3000, 4000, 5000];
export const rgbOf = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export function terrainColour(h: number): [number, number, number] {
  const stops = h < 0 ? SEA : LAND;
  const at = Math.abs(h);
  for (let i = 1; i < stops.length; i += 1) {
    if (at <= stops[i][0]) {
      const f = (at - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      const a = rgbOf(stops[i - 1][1]);
      const b = rgbOf(stops[i][1]);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    }
  }
  return rgbOf(stops[stops.length - 1][1]);
}
/** Which step of height the ground is on: the number of TERRAIN_LINES at or below it. */
export function terrainBand(h: number): number {
  let band = 0;
  while (band < TERRAIN_LINES.length && h >= TERRAIN_LINES[band]) band += 1;
  return band;
}

/**
 * Zooming and moving the map. A view is how far in the map is zoomed (k, 1 is the whole map) and how far it has
 * been moved (x, y), both as shares of the plate's width: a point at p on the map (0 to 1 across) is drawn at
 * 0.5 + (p - 0.5) × k + x. The map is round, so it can be moved only as far as keeps the round plate covered.
 */
export interface MapView {
  k: number;
  x: number;
  y: number;
}
export const WHOLE_MAP: MapView = { k: 1, x: 0, y: 0 };
/** As far in as the painted ground stays readable: the terrain is drawn from a world picture 900 points wide, and past about 3 times it turns blocky and the satellite picture blurs (looked at on a phone and a desk screen). */
export const MAX_ZOOM = 3;
/** Where a point of the map (shares of its width) is drawn on the plate in a given view. */
export const onPlate = (v: MapView, px: number, py: number): [number, number] => [0.5 + (px - 0.5) * v.k + v.x, 0.5 + (py - 0.5) * v.k + v.y];
/** Keeps the zoom between the whole map and MAX_ZOOM, and the map over the whole plate. */
export function clampView(v: MapView, max = MAX_ZOOM): MapView {
  const k = Math.min(max, Math.max(1, Number.isFinite(v.k) ? v.k : 1));
  // The zoomed map is a circle of radius k / 2; the plate, of radius 1 / 2, stays inside it while the centres are no further apart than (k - 1) / 2.
  const reach = (k - 1) / 2;
  const off = Math.hypot(v.x, v.y);
  if (off <= reach) return { k, x: v.x, y: v.y };
  if (reach === 0) return { k, x: 0, y: 0 };
  const f = reach / off;
  return { k, x: v.x * f, y: v.y * f };
}
/**
 * Zooms to k about a point of the plate (shares of its width), keeping the part of the map under it there. Given a
 * second point, the part of the map that was under the first is brought to the second: a pinch that also moves.
 */
export function zoomAbout(v: MapView, k: number, at: [number, number], to: [number, number] = at, max = MAX_ZOOM): MapView {
  const next = Math.min(max, Math.max(1, k));
  const f = next / v.k;
  return clampView({ k: next, x: to[0] - 0.5 - (at[0] - 0.5 - v.x) * f, y: to[1] - 0.5 - (at[1] - 0.5 - v.y) * f }, max);
}
/** Moves the map by a share of the plate's width, no further than keeps the plate covered. */
export const panBy = (v: MapView, dx: number, dy: number, max = MAX_ZOOM): MapView => clampView({ k: v.k, x: v.x + dx, y: v.y + dy }, max);
/** Has the reader zoomed or moved the map at all? */
export const isMoved = (v: MapView) => v.k > 1.001 || Math.abs(v.x) > 1e-4 || Math.abs(v.y) > 1e-4;
