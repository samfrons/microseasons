/**
 * The eight views of the viewer in three tiers (macro, meso, micro), from an
 * 11 km square seen from orbit down to a few micrometres. Three are measured,
 * one is witnessed by people, two are models and two are illustrations until a
 * real cell is scanned and put under a microscope. Every view says which it is.
 */
import raw from '@/data/observatory/scales.json';
import { modelVoltage } from '@/lib/observatory';

export interface AreaLook {
  date: string;
  /** Greenness (NDVI) times 100 per pixel, row by row from the north-west; -1 where there is no value. */
  ndvi: number[];
  /** MOD13Q1 pixel reliability per pixel: -1 no data, 0 good, 1 marginal, 2 snow or ice, 3 cloud. */
  rel: number[];
}
export interface Area {
  /** Width of the square, km. */
  km: number;
  /** Pixels per side. */
  n: number;
  pixelM: number;
  looks: AreaLook[];
  elevN: number;
  /** Width of the elevation grid, km: slightly wider than the satellite square, same centre. */
  elevKm: number;
  /** Elevation in metres on an elevN by elevN grid. */
  elev: number[];
}
export const areas = raw as unknown as Record<'berlin' | 'leipzig' | 'kyoto', Area>;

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
  { key: 'tomography', tier: 'Micro', name: 'Tomography', size: '10 CM', metres: 0.1, kind: 'Illustration' },
  { key: 'kinetics', tier: 'Micro', name: 'Kinetics', size: '100 µm, 30 DAYS', metres: 1e-4, kind: 'Model' },
  { key: 'microscopy', tier: 'Micro', name: 'Microscopy', size: '50 µm', metres: 5e-5, kind: 'Illustration' },
] as const satisfies readonly { key: string; tier: Tier; name: string; size: string; metres: number; kind: Provenance }[];
export type ScaleKey = (typeof SCALES)[number]['key'];

/** Share of pixels in a look the satellite could use (reliability 0 or 1). */
export function usableShare(look: AreaLook): number {
  return look.rel.filter((r) => r === 0 || r === 1).length / look.rel.length;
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
