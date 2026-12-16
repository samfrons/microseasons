/**
 * The eight views of the viewer in three tiers (macro, meso, micro), from an
 * 11 km square seen from orbit down to a few micrometres. Three are measured,
 * one is witnessed by people, two are models and two are illustrations until a
 * real cell is scanned and put under a microscope. Every view says which it is.
 */
import berlin from '@/data/observatory/scales/berlin.json';
import { modelVoltage, type PlaceKey } from '@/lib/observatory';

export interface AreaLook {
  date: string;
  /** Greenness (NDVI) times 100 per pixel, row by row from the north-west of the block. Below zero over open water. Where `rel` is -1 there is no value. */
  ndvi: number[];
  /** MOD13Q1 pixel reliability per pixel: -1 no data, 0 good, 1 marginal, 2 snow or ice, 3 cloud. */
  rel: number[];
}
export interface Area {
  /** Width of the square on the ground, km. North is up. */
  km: number;
  /** Rows of satellite pixels in the block. */
  n: number;
  /** Columns in the block: more than rows, because the columns lean and the block has to cover a north-up square. */
  cols: number;
  pixelM: number;
  /** Exact width of a pixel, m. */
  cellM: number;
  /**
   * How far the satellite's columns lean: metres east for every metre north.
   * NASA's grid is sinusoidal, so rows run east-west but columns lean by
   * longitude (in radians) times the sine of latitude: 0.19 in Berlin, 1.36 in Kyoto.
   */
  lean: number;
  /** Where the site is in the block: columns from its west edge, rows from its north edge. */
  siteCol: number;
  siteRow: number;
  looks: AreaLook[];
  /** True where more than a tenth of the square is open sea. Heights there are zero; the satellite product has no value over it. */
  sea?: boolean;
  elevN: number;
  /** Width of the elevation grid, km: slightly wider than the satellite square, same centre. */
  elevKm: number;
  /** Elevation in metres on an elevN by elevN grid. */
  elev: number[];
}

/**
 * The ground records are kept one file per place (28 to 48 kB compressed each).
 * Berlin's come with the page, because every page opens on Berlin. Another
 * place's are fetched when a reader chooses it: `usePlace` (in
 * components/Observatory) does that for a component that lets the reader pick
 * a place, and `loadArea` for anything else. This way a new place adds nothing
 * to what every reader downloads.
 */
const FILES: Record<PlaceKey, () => Promise<{ default: unknown }>> = {
  berlin: () => Promise.resolve({ default: berlin }),
  leipzig: () => import('@/data/observatory/scales/leipzig.json'),
  kyoto: () => import('@/data/observatory/scales/kyoto.json'),
  marl: () => import('@/data/observatory/scales/marl.json'),
  wainscott: () => import('@/data/observatory/scales/wainscott.json'),
};
const loaded: Partial<Record<PlaceKey, Area>> = { berlin: berlin as unknown as Area };
const loading: Partial<Record<PlaceKey, Promise<Area>>> = {};

/** Whether a place's ground records are in memory. */
export const areaLoaded = (place: PlaceKey): boolean => loaded[place] !== undefined;

/** Fetch a place's ground records, once. A failed fetch is tried again the next time it is asked for. */
export function loadArea(place: PlaceKey): Promise<Area> {
  const have = loaded[place];
  if (have) return Promise.resolve(have);
  return (loading[place] ??= FILES[place]().then(
    (file) => (loaded[place] = file.default as Area),
    (error) => {
      delete loading[place];
      throw error;
    },
  ));
}

/**
 * The ground records by place, in the order the places are kept. Reading a
 * place that has not been loaded is a mistake in the code, never a reason to
 * show another place's ground under its name, so it stops with an error.
 */
export const areas = {} as Record<PlaceKey, Area>;
for (const place of Object.keys(FILES) as PlaceKey[])
  Object.defineProperty(areas, place, {
    enumerable: true,
    get(): Area {
      const a = loaded[place];
      if (!a) throw new Error(`The ground records for ${place} are not loaded: call loadArea('${place}') or use usePlace before showing it.`);
      return a;
    },
  });

export type Provenance = 'Measured' | 'Witnessed' | 'Model' | 'Illustration';
export type Tier = 'Macro' | 'Meso' | 'Micro';
/** Macro is the square seen from orbit, meso the field and what lives on it, micro the inside of one cell. */
export const TIERS: Record<Tier, string> = { Macro: 'The square from orbit', Meso: 'The field and what lives on it', Micro: 'Inside one cell' };
export const SCALES = [
  { key: 'satellite', tier: 'Macro', name: 'Satellite', size: '11 KM', metres: 11400, kind: 'Measured' },
  { key: 'terrain', tier: 'Macro', name: 'Terrain', size: '11 KM', metres: 11400, kind: 'Measured' },
  { key: 'field', tier: 'Meso', name: 'The field', size: '1.2 KM', metres: 1200, kind: 'Measured' },
  { key: 'life', tier: 'Meso', name: 'Who was seen', size: 'WITHIN 3 KM', metres: 1, kind: 'Witnessed' },
  { key: 'soil', tier: 'Meso', name: 'Soil profile', size: '60 CM', metres: 0.6, kind: 'Model' },
  { key: 'tomography', tier: 'Micro', name: 'Tomography', size: '11 CM', metres: 0.11, kind: 'Illustration' },
  { key: 'kinetics', tier: 'Micro', name: 'Kinetics', size: '100 µm, 30 DAYS', metres: 1e-4, kind: 'Model' },
  { key: 'microscopy', tier: 'Micro', name: 'Microscopy', size: '50 TO 200 µm', metres: 5e-5, kind: 'Illustration' },
] as const satisfies readonly { key: string; tier: Tier; name: string; size: string; metres: number; kind: Provenance }[];
export type ScaleKey = (typeof SCALES)[number]['key'];

/** The satellite pixel under a point on the ground, given in metres east and north of the site; null outside the block. */
export function pixelAt(a: Area, east: number, north: number): number | null {
  const col = Math.floor(a.siteCol + (east - a.lean * north) / a.cellM);
  const row = Math.floor(a.siteRow - north / a.cellM);
  return col < 0 || col >= a.cols || row < 0 || row >= a.n ? null : row * a.cols + col;
}

/** A point of the block (columns from its west edge, rows from its north edge) on the ground: metres east and north of the site. */
export function groundAt(a: Area, col: number, row: number): [number, number] {
  const north = (a.siteRow - row) * a.cellM;
  return [(col - a.siteCol) * a.cellM + a.lean * north, north];
}

/** The four corners of the pixel the site lies in, on the ground: metres east and north of the site, from the north-west round by the east. */
export function sitePixel(a: Area): [number, number][] {
  const c = Math.floor(a.siteCol);
  const r = Math.floor(a.siteRow);
  return [groundAt(a, c, r), groundAt(a, c + 1, r), groundAt(a, c + 1, r + 1), groundAt(a, c, r + 1)];
}

/** The pixels whose centres lie inside the north-up square. */
export function inSquare(a: Area): number[] {
  const half = a.km * 500;
  const out: number[] = [];
  for (let r = 0; r < a.n; r++)
    for (let c = 0; c < a.cols; c++) {
      const [e, n] = groundAt(a, c + 0.5, r + 0.5);
      if (Math.abs(e) <= half && Math.abs(n) <= half) out.push(r * a.cols + c);
    }
  return out;
}

/** Share of the square's pixels in a look the satellite could use (reliability 0 or 1). */
export function usableShare(a: Area, look: AreaLook): number {
  const inside = inSquare(a);
  return inside.filter((k) => look.rel[k] === 0 || look.rel[k] === 1).length / inside.length;
}

/**
 * The same share counted over land only: pixels that have a value in at least
 * one look. The greenness product is made for land, so open sea is blank in
 * every look and would otherwise count as ground the satellite failed to see.
 */
export function usableLandShare(a: Area, look: AreaLook): number {
  const land = inSquare(a).filter((k) => a.looks.some((l) => l.rel[k] !== -1));
  return land.length ? land.filter((k) => look.rel[k] === 0 || look.rel[k] === 1).length / land.length : 0;
}

/** Elevation at a point of the square, u and v from 0 to 1 (north-west origin), bilinear. */
export function elevationAt(a: Area, u: number, v: number): number {
  const n = a.elevN;
  // The elevation grid covers a slightly wider square than the satellite one.
  const k = a.km / a.elevKm;
  u = 0.5 + (u - 0.5) * k;
  v = 0.5 + (v - 0.5) * k;
  const x = Math.max(0, Math.min(n - 1.001, u * (n - 1)));
  const y = Math.max(0, Math.min(n - 1.001, v * (n - 1)));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const e = (i: number, j: number) => a.elev[j * n + i];
  return e(x0, y0) * (1 - fx) * (1 - fy) + e(x0 + 1, y0) * fx * (1 - fy) + e(x0, y0 + 1) * (1 - fx) * fy + e(x0 + 1, y0 + 1) * fx * fy;
}

/** Start-up rate of the biofilm at 25 °C, per day. Assumed, not fitted. */
export const R25 = 0.5;
/** Voltage of a freshly filled cell as a share of its plateau. Assumed. */
export const V0_SHARE = 0.02;

/**
 * Voltage of a mud cell under its resistor over its first days at a steady soil
 * temperature: logistic colonisation of the anode, with the rate doubling per
 * 10 °C and the plateau from modelVoltage. A textbook-shaped model with
 * assumed parameters; no cell has been measured.
 */
export function startupVoltage(soilT: number, day: number): number {
  const vMax = modelVoltage(soilT);
  if (vMax <= 0) return 0;
  const r = R25 * Math.pow(2, (soilT - 25) / 10);
  const v0 = vMax * V0_SHARE;
  return vMax / (1 + ((vMax - v0) / v0) * Math.exp(-r * day));
}

/** Days until the cell reaches 90 % of its plateau, or null if it never starts. */
export function daysToPlateau(soilT: number): number | null {
  if (modelVoltage(soilT) <= 0) return null;
  const r = R25 * Math.pow(2, (soilT - 25) / 10);
  return Math.log(9 * (1 - V0_SHARE) / V0_SHARE) / r;
}

/**
 * Share of the anode the microbes have settled by a given day: the same
 * logistic curve as the voltage, read as colonisation. From the assumed start
 * (2 %) to 1; stays at the start in frozen ground.
 */
export function settledShare(soilT: number, day: number): number {
  const vMax = modelVoltage(soilT);
  return vMax <= 0 ? V0_SHARE : startupVoltage(soilT, day) / vMax;
}
