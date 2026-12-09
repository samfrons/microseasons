/**
 * Three more ways of knowing each place, between the coarse satellite and the
 * cell: a finer satellite (Sentinel-2, 10 m), a soil map (SoilGrids, 250 m)
 * and what people recorded there (iNaturalist). Each is a different kind of
 * knowledge and is labelled as such where it is shown.
 */
import s2 from '@/data/observatory/sentinel.json';
import soilRaw from '@/data/observatory/soil.json';
import seenRaw from '@/data/observatory/witnessed.json';

import type { PlaceKey } from '@/lib/observatory';

export type { PlaceKey };

/** One pass of Sentinel-2 over the site box. */
export interface FineLook {
  day: string;
  /** Cloud over the whole 110 km scene, %. */
  sceneCloud: number;
  /** Share of the site box the scene classification calls clear, 0 to 1. */
  clear: number | null;
  /** Mean greenness of the box, only where at least 70 % of it was clear. */
  ndvi: number | null;
}
export interface Picture {
  day: string;
  sceneCloud: number;
  wide: string;
  near: string;
}
interface Fine {
  boxM: number;
  wideKm: number;
  nearKm: number;
  looks: FineLook[];
  pictures: Picture[];
}
export const fine = (s2 as unknown as { places: Record<PlaceKey, Fine> }).places;
export const PICTURE_ROOT = '/images/observatory/s2/';

/** Passes between two dates, inclusive. */
export function fineLooks(place: PlaceKey, from: string, to: string): FineLook[] {
  return fine[place].looks.filter((l) => l.day >= from && l.day <= to);
}

/** What the finer satellite made of a set of passes. */
export function fineSummary(looks: FineLook[]): { passes: number; clear: number; ndvi: number | null } {
  const ok = looks.filter((l) => l.ndvi !== null);
  return { passes: looks.length, clear: ok.length, ndvi: ok.length ? ok.reduce((a, l) => a + (l.ndvi as number), 0) / ok.length : null };
}

/** In how many of the given spans the finer satellite got at least one clear look. */
export function fineSeen(place: PlaceKey, spans: { from: string; to: string }[]): number {
  return spans.filter((s) => fineSummary(fineLooks(place, s.from, s.to)).clear > 0).length;
}

/** The stored picture closest in time to a day. */
export function pictureNear(place: PlaceKey, day: string): { picture: Picture; index: number } {
  const t = Date.parse(day);
  const ps = fine[place].pictures;
  let index = 0;
  ps.forEach((p, i) => {
    if (Math.abs(Date.parse(p.day) - t) < Math.abs(Date.parse(ps[index].day) - t)) index = i;
  });
  return { picture: ps[index], index };
}

/** A mapped soil property at one depth: the prediction and its 5 % to 95 % range. */
export interface SoilDepth {
  label: string;
  mean: number | null;
  lo: number | null;
  hi: number | null;
}
export const SOIL_PROPS = {
  sand: { label: 'Sand', unit: '%', max: 100 },
  silt: { label: 'Silt', unit: '%', max: 100 },
  clay: { label: 'Clay', unit: '%', max: 100 },
  soc: { label: 'Organic carbon', unit: 'g/kg', max: 400 },
  phh2o: { label: 'pH', unit: '', max: 10 },
  bdod: { label: 'Density', unit: 'kg/dm³', max: 2 },
} as const;
export type SoilProp = keyof typeof SOIL_PROPS;
export const soil = (soilRaw as unknown as { places: Record<PlaceKey, { cellM: number; layers: Record<SoilProp, { unit: string; depths: SoilDepth[] }> }> }).places;

/** How wide the 5 % to 95 % range is compared with the prediction itself. Above 1 the map barely knows. */
export function soilSpread(d: SoilDepth): number | null {
  return d.mean && d.lo !== null && d.hi !== null ? (d.hi - d.lo) / d.mean : null;
}

/** A photograph someone took there and licensed for reuse. */
export interface Photo {
  url: string;
  credit: string;
  licence: string;
  page: string;
  name: string;
  common: string | null;
  group: string | null;
  on: string;
}
export interface Witnessed {
  id: number;
  /** Distinct species recorded in these days. */
  species: number;
  observations: number;
  groups: Record<string, number>;
  top: { name: string; common: string | null; group: string | null; count: number; id: number }[];
  photos: Photo[];
}
export const witnessed = (seenRaw as unknown as { places: Record<PlaceKey, { radiusKm: number; spans: Witnessed[] }> }).places;

export const witnessedIn = (place: PlaceKey, ko: number): Witnessed => witnessed[place].spans[ko - 1];

/** The nearest microseason, going round the year in both directions, with a reusable photograph. */
export function photoNear(place: PlaceKey, ko: number): { photo: Photo; ko: number } | null {
  const spans = witnessed[place].spans;
  const n = spans.length;
  for (let d = 0; d <= n / 2; d++) {
    for (const k of d === 0 ? [ko] : [ko + d, ko - d]) {
      const id = ((((k - 1) % n) + n) % n) + 1;
      const s = spans[id - 1];
      if (s.photos.length) return { photo: s.photos[0], ko: id };
    }
  }
  return null;
}
