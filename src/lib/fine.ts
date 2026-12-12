/**
 * The finer satellite (Sentinel-2, 10 m) over each site: its passes and the
 * clear-day pictures kept in the prototype. Kept apart from the soil map and
 * the sightings in place.ts, so code that needs only the satellite does not
 * carry those files too.
 */
import s2 from '@/data/observatory/sentinel.json';
import type { PlaceKey } from '@/lib/observatory';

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
