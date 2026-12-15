'use client';

/**
 * The ground under the map of ties: the Earth as seen from above the place,
 * painted point by point from flat pictures of the whole world, on the site's
 * black plate. Three views: the terrain (land height and sea-floor depth in
 * colour, shaded, with lines of equal height), NASA's satellite picture, and
 * how much warmer each part of the world is than in 1981 to 1995, in flat
 * bands of half a degree. Each has the lines of latitude and longitude over it.
 *
 * It uses the same projection as the server's outline of the land
 * (src/lib/almanac/tiesMap.ts): a point at distance d and compass bearing b
 * from the place is drawn (d / reach) ^ power of the way to the edge, in
 * direction b. If the picture cannot be loaded or painted, nothing is drawn
 * and the plain outline behind stays in view.
 */
import { useEffect, useRef } from 'react';
import { ICE, WARMING_COLOURS, rgbOf, terrainBand, terrainColour, warmingBand } from '@/lib/almanac/tiesDraw';

export type Ground = 'terrain' | 'land' | 'warming';

export interface WarmingGrid {
  source: string;
  thenYears: [number, number];
  nowYears: [number, number];
  step: number;
  rows: number;
  cols: number;
  /** Tenths of a °C, rows from south to north, each from west to east. */
  values: number[];
}

/** NASA Blue Marble Next Generation, August 2004, with the sea floor: public domain. Read point by point, so it stays one plain file. */
const EARTH = '/images/maps/earth-2048.jpg';
/** Land height and sea-floor depth (NOAA ETOPO1, public domain) with an ice mask, packed by scripts/almanac/elevation.mjs. */
const HEIGHTS = '/images/maps/heights-900.webp';
const GRID = '/data/almanac/warming-grid.json';

interface Picture {
  data: Uint8ClampedArray;
  w: number;
  h: number;
}
const pictures = new Map<string, Promise<Picture>>();
function loadPicture(src: string): Promise<Picture> {
  let p = pictures.get(src);
  if (!p) {
    p = new Promise<Picture>((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          const ctx = c.getContext('2d', { willReadFrequently: true });
          if (!ctx) throw new Error('no canvas');
          ctx.drawImage(img, 0, 0);
          resolve({ data: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height });
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => reject(new Error('the picture did not load'));
      img.src = src;
    }).catch((e) => {
      pictures.delete(src);
      throw e;
    });
    pictures.set(src, p);
  }
  return p;
}

let grid: Promise<WarmingGrid> | null = null;
/** Fetches what a ground is painted from ahead of the switch to it, when a reader points at its button, so the switch is at once. */
export function warmGround(ground: Ground): void {
  loadPicture(ground === 'land' ? EARTH : HEIGHTS).catch(() => undefined);
}

export function loadWarming(): Promise<WarmingGrid> {
  grid ??= fetch(GRID)
    .then((r) => (r.ok ? (r.json() as Promise<WarmingGrid>) : Promise.reject(new Error('no grid'))))
    .catch((e) => {
      grid = null;
      throw e;
    });
  return grid;
}

interface Under {
  lat: Float32Array;
  lon: Float32Array;
  /** How far out from the centre, 0 to 1; NaN outside the plate. */
  rho: Float32Array;
}

/** For every point of a square of `n` pixels, the latitude and longitude under it. */
function groundUnder(n: number, centre: { latitude: number; longitude: number }, reachKm: number, power: number): Under {
  const lat = new Float32Array(n * n);
  const lon = new Float32Array(n * n);
  const rhos = new Float32Array(n * n);
  const reach = reachKm / 6371;
  const p1 = (centre.latitude * Math.PI) / 180;
  const l1 = (centre.longitude * Math.PI) / 180;
  const sin1 = Math.sin(p1);
  const cos1 = Math.cos(p1);
  const r = n / 2;
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const i = y * n + x;
      const dx = (x + 0.5 - r) / r;
      const dy = (y + 0.5 - r) / r;
      const rho = Math.hypot(dx, dy);
      if (rho > 1) {
        rhos[i] = NaN;
        continue;
      }
      rhos[i] = rho;
      const c = reach * rho ** (1 / power);
      const bearing = Math.atan2(dx, -dy);
      const sinC = Math.sin(c);
      const cosC = Math.cos(c);
      const sin2 = sin1 * cosC + cos1 * sinC * Math.cos(bearing);
      lat[i] = Math.asin(Math.max(-1, Math.min(1, sin2)));
      lon[i] = l1 + Math.atan2(Math.sin(bearing) * sinC * cos1, cosC - sin1 * sin2);
    }
  }
  return { lat, lon, rho: rhos };
}

/** Reads a flat picture of the world at a latitude and longitude (radians), blending the four pixels round the point, into `rgb`. */
function pictureAt(pic: Picture, lat: number, lon: number, rgb: Float32Array) {
  const { data, w, h } = pic;
  let u = ((((lon / (2 * Math.PI) + 0.5) % 1) + 1) % 1) * w - 0.5;
  if (u < 0) u += w;
  const v = Math.max(0, Math.min(h - 1.001, (0.5 - lat / Math.PI) * h - 0.5));
  const x0 = Math.floor(u) % w;
  const x1 = (x0 + 1) % w;
  const y0 = Math.floor(v);
  const fx = u - Math.floor(u);
  const fy = v - y0;
  const a = (y0 * w + x0) * 4;
  const b = (y0 * w + x1) * 4;
  const c = ((y0 + 1) * w + x0) * 4;
  const d = ((y0 + 1) * w + x1) * 4;
  for (let k = 0; k < 3; k += 1) rgb[k] = (data[a + k] * (1 - fx) + data[b + k] * fx) * (1 - fy) + (data[c + k] * (1 - fx) + data[d + k] * fx) * fy;
}

/** The rim is softened over a pixel or so, so the plate has a clean edge. */
const edge = (rho: number, r: number) => Math.min(1, ((1 - rho) * r) / 1.25);
const smooth = (lo: number, hi: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
/** A packed height (0 to 255, see scripts/almanac/elevation.mjs) back to metres. */
const metres = (v: number) => Math.sign(v - 128) * ((v - 128) / 127) ** 2 * 9000;

/**
 * The heights under every point of the plate, and the light on them: the sun is put in the north-west, as on a
 * printed map, so slopes facing it are lit and slopes facing away are in shade. `lit` is about -1 to 1.
 */
function relief(g: Under, dem: Picture, n: number): { h: Float32Array; ice: Float32Array; lit: Float32Array } {
  const h = new Float32Array(n * n);
  const ice = new Float32Array(n * n);
  const lit = new Float32Array(n * n);
  const rgb = new Float32Array(3);
  for (let i = 0; i < g.rho.length; i += 1) {
    if (Number.isNaN(g.rho[i])) {
      h[i] = NaN;
      continue;
    }
    pictureAt(dem, g.lat[i], g.lon[i], rgb);
    h[i] = metres(rgb[0]);
    ice[i] = rgb[1] / 255;
  }
  // A finer plate has less ground to a pixel, so the same slope shows as a smaller step.
  const land = (1500 * 600) / n;
  const sea = (3800 * 600) / n;
  for (let y = 1; y < n - 1; y += 1) {
    for (let x = 1; x < n - 1; x += 1) {
      const i = y * n + x;
      const a = h[i - n - 1];
      const b = h[i + n + 1];
      if (Number.isNaN(h[i]) || Number.isNaN(a) || Number.isNaN(b)) continue;
      lit[i] = Math.tanh((b - a) / (h[i] < 0 ? sea : land));
    }
  }
  return { h, ice, lit };
}

/** Land and sea floor in colour by height, shaded, with a fine line at each step of height and the ice sheets as ice. */
function paintTerrain(out: Uint8ClampedArray, g: Under, dem: Picture, n: number) {
  const { h, ice, lit } = relief(g, dem, n);
  const frost = rgbOf(ICE);
  const NONE = -1;
  const band = new Int8Array(n * n).fill(NONE);
  for (let i = 0; i < g.rho.length; i += 1) {
    const rho = g.rho[i];
    if (Number.isNaN(rho)) continue;
    const c = terrainColour(h[i]);
    const k = h[i] > 0 ? ice[i] : 0;
    const shade = 1 + (h[i] < 0 ? 0.5 : 0.42) * lit[i];
    band[i] = terrainBand(h[i]);
    const o = i * 4;
    out[o] = (c[0] + (frost[0] - c[0]) * k) * shade;
    out[o + 1] = (c[1] + (frost[1] - c[1]) * k) * shade;
    out[o + 2] = (c[2] + (frost[2] - c[2]) * k) * shade;
    out[o + 3] = 255 * edge(rho, n / 2);
  }
  // The lines of equal height: dark on the land, a pale teal on the sea floor, darkest at the coast.
  for (let y = 0; y < n - 1; y += 1) {
    for (let x = 0; x < n - 1; x += 1) {
      const i = y * n + x;
      const b = band[i];
      if (b === NONE) continue;
      const right = band[i + 1];
      const below = band[i + n];
      if (!((right !== NONE && right !== b) || (below !== NONE && below !== b))) continue;
      const o = i * 4;
      const coast = h[i] < 0 !== h[i + 1] < 0 || h[i] < 0 !== h[i + n] < 0;
      if (coast) {
        out[o] *= 0.35;
        out[o + 1] *= 0.35;
        out[o + 2] *= 0.35;
      } else if (h[i] < 0) {
        out[o] += (120 - out[o]) * 0.2;
        out[o + 1] += (220 - out[o + 1]) * 0.2;
        out[o + 2] += (208 - out[o + 2]) * 0.2;
      } else {
        out[o] *= 0.74;
        out[o + 1] *= 0.74;
        out[o + 2] *= 0.74;
      }
    }
  }
}

/** The satellite picture in its own colours, the sea sunk a little toward black so the plate keeps its dark ground. */
function paintLand(out: Uint8ClampedArray, g: Under, pic: Picture, n: number) {
  const rgb = new Float32Array(3);
  for (let i = 0; i < g.rho.length; i += 1) {
    const rho = g.rho[i];
    if (Number.isNaN(rho)) continue;
    pictureAt(pic, g.lat[i], g.lon[i], rgb);
    const light = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    const sea = smooth(-4, 16, rgb[2] - Math.max(rgb[0], rgb[1]));
    // On land the colours are made a little fuller; at sea everything is dimmed.
    const full = 1 + 0.25 * (1 - sea);
    const dim = 1.06 - 0.34 * sea;
    const o = i * 4;
    out[o] = (light + (rgb[0] - light) * full) * dim;
    out[o + 1] = (light + (rgb[1] - light) * full) * dim;
    out[o + 2] = (light + (rgb[2] - light) * full) * dim;
    out[o + 3] = 255 * edge(rho, n / 2);
  }
}

/**
 * The grid is read every 10 degrees. Blending straight between those points leaves diamond shapes, so it is first
 * drawn out to one value a degree along smooth curves through the points (Catmull-Rom), once, and that is what the
 * map reads. No detail is added: the curves pass through the same values.
 */
interface Fine {
  values: Float32Array;
  rows: number;
  cols: number;
}
const fineOf = new WeakMap<WarmingGrid, Fine>();
function refine(grid: WarmingGrid): Fine {
  const had = fineOf.get(grid);
  if (had) return had;
  const { step, rows, cols, values } = grid;
  const R = 180;
  const C = 360;
  const out = new Float32Array(R * C);
  const w = (t: number): [number, number, number, number] => [(-t + 2 * t * t - t * t * t) / 2, (2 - 5 * t * t + 3 * t * t * t) / 2, (t + 4 * t * t - 3 * t * t * t) / 2, (-t * t + t * t * t) / 2];
  for (let Y = 0; Y < R; Y += 1) {
    const v = (Y + 0.5) / step - 0.5;
    const y0 = Math.floor(v);
    const wy = w(v - y0);
    for (let X = 0; X < C; X += 1) {
      const u = (X + 0.5) / step - 0.5;
      const x0 = Math.floor(u);
      const wx = w(u - x0);
      let sum = 0;
      for (let j = 0; j < 4; j += 1) {
        const y = Math.max(0, Math.min(rows - 1, y0 - 1 + j));
        for (let i = 0; i < 4; i += 1) sum += wy[j] * wx[i] * values[y * cols + ((((x0 - 1 + i) % cols) + cols) % cols)];
      }
      out[Y * C + X] = sum / 10;
    }
  }
  const fine = { values: out, rows: R, cols: C };
  fineOf.set(grid, fine);
  return fine;
}

/**
 * Warming in flat bands of half a degree with a fine line between them, and, when the heights are to hand, the
 * mountains shaded faintly through the colour. The shading is slight and local, so a band still reads as one colour.
 */
function paintWarming(out: Uint8ClampedArray, g: Under, grid: WarmingGrid, dem: Picture | null, n: number) {
  const { values, rows, cols } = refine(grid);
  const colours = WARMING_COLOURS.map(rgbOf);
  const shape = dem ? relief(g, dem, n) : null;
  const NONE = -1;
  const band = new Int8Array(n * n).fill(NONE);
  const deg = 180 / Math.PI;
  for (let i = 0; i < g.rho.length; i += 1) {
    const rho = g.rho[i];
    if (Number.isNaN(rho)) continue;
    const v = Math.max(0, Math.min(rows - 1.001, g.lat[i] * deg + 90 - 0.5));
    const u = ((((g.lon[i] * deg + 180 - 0.5) % cols) + cols) % cols);
    const y0 = Math.floor(v);
    const x0 = Math.floor(u) % cols;
    const x1 = (x0 + 1) % cols;
    const fx = u - Math.floor(u);
    const fy = v - y0;
    const t = (values[y0 * cols + x0] * (1 - fx) + values[y0 * cols + x1] * fx) * (1 - fy) + (values[(y0 + 1) * cols + x0] * (1 - fx) + values[(y0 + 1) * cols + x1] * fx) * fy;
    const b = warmingBand(t);
    band[i] = b;
    const shade = shape ? (shape.h[i] < 0 ? 0.94 + 0.05 * shape.lit[i] : 1 + 0.17 * shape.lit[i]) : 1;
    const o = i * 4;
    out[o] = colours[b][0] * shade;
    out[o + 1] = colours[b][1] * shade;
    out[o + 2] = colours[b][2] * shade;
    out[o + 3] = 255 * edge(rho, n / 2);
  }
  // A fine darker line where one band meets the next.
  for (let y = 0; y < n - 1; y += 1) {
    for (let x = 0; x < n - 1; x += 1) {
      const i = y * n + x;
      const b = band[i];
      if (b === NONE) continue;
      const right = band[i + 1];
      const below = band[i + n];
      if ((right !== NONE && right !== b) || (below !== NONE && below !== b)) {
        const o = i * 4;
        out[o] *= 0.72;
        out[o + 1] *= 0.72;
        out[o + 2] *= 0.72;
      }
    }
  }
}

/** The lines of latitude and longitude, drawn faintly over whatever is on the plate: lighter on a dark ground, darker on a pale one. */
function paintGraticule(out: Uint8ClampedArray, g: Under, n: number, every: number, pale: boolean) {
  const deg = 180 / Math.PI;
  const cell = new Int16Array(n * n).fill(-1);
  for (let i = 0; i < g.rho.length; i += 1) {
    if (Number.isNaN(g.rho[i])) continue;
    const lon = ((((g.lon[i] * deg + 180) % 360) + 360) % 360);
    cell[i] = Math.floor((g.lat[i] * deg + 90) / every) * 100 + Math.floor(lon / every);
  }
  const to = pale ? 0 : 255;
  const by = pale ? 0.16 : 0.2;
  for (let y = 0; y < n - 1; y += 1) {
    for (let x = 0; x < n - 1; x += 1) {
      const i = y * n + x;
      const c = cell[i];
      if (c < 0) continue;
      const right = cell[i + 1];
      const below = cell[i + n];
      if ((right >= 0 && right !== c) || (below >= 0 && below !== c)) {
        const o = i * 4;
        out[o] += (to - out[o]) * by;
        out[o + 1] += (to - out[o + 1]) * by;
        out[o + 2] += (to - out[o + 2]) * by;
      }
    }
  }
}

export function EarthDisc({
  centre,
  reachKm,
  power,
  ground,
  onPainted,
}: {
  centre: { latitude: number; longitude: number };
  reachKm: number;
  power: number;
  ground: Ground;
  /** Told which ground is now on show, or null if it could not be painted. */
  onPainted: (ground: Ground | null) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const under = useRef<{ key: string; g: Under } | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let live = true;
    let width = 0;
    let first = true;
    const paint = async () => {
      try {
        const pic = ground === 'land' ? await loadPicture(EARTH) : null;
        const dem = ground === 'terrain' ? await loadPicture(HEIGHTS) : ground === 'warming' ? await loadPicture(HEIGHTS).catch(() => null) : null;
        const warming = ground === 'warming' ? await loadWarming() : null;
        if (!live || !el.clientWidth) return;
        // Sharp on a phone's dense screen, but never more than about a million points to work out.
        const n = Math.min(1100, Math.round(el.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
        const key = `${n} ${centre.latitude} ${centre.longitude} ${reachKm} ${power}`;
        if (under.current?.key !== key) under.current = { key, g: groundUnder(n, centre, reachKm, power) };
        const g = under.current.g;
        const ctx = el.getContext('2d');
        if (!ctx) throw new Error('no canvas');
        const image = ctx.createImageData(n, n);
        if (warming) paintWarming(image.data, g, warming, dem, n);
        else if (dem) paintTerrain(image.data, g, dem, n);
        else paintLand(image.data, g, pic as Picture, n);
        // A line every 15 degrees on a map of half the world, closer on a map of one region.
        paintGraticule(image.data, g, n, reachKm > 6000 ? 15 : reachKm > 3000 ? 10 : 5, ground === 'warming');
        el.width = n;
        el.height = n;
        ctx.putImageData(image, 0, 0);
        width = el.clientWidth;
        // The new ground comes up softly, unless the reader has asked for no motion.
        if (first && el.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
        first = false;
        onPainted(ground);
      } catch {
        if (live) onPainted(null);
      }
    };
    paint();
    // Painted again if the map changes size (a phone turned round, a window dragged), not on every small wobble.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - width) < 24) return;
      clearTimeout(timer);
      timer = setTimeout(paint, 200);
    }) : null;
    ro?.observe(el);
    return () => {
      live = false;
      clearTimeout(timer);
      ro?.disconnect();
    };
  }, [centre.latitude, centre.longitude, reachKm, power, ground, onPainted]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" style={{ borderRadius: '50%' }} />;
}
