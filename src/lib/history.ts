/**
 * The same five days, every year. For each place and microseason: what a
 * weather station measured as far back as it goes, what satellites saw since
 * 1985 and 2000, what people recorded since 2008, and what seven climate
 * models project to the 2040s. Different records start in different years;
 * where one has nothing, the value is null and the page says so.
 */
import raw from '@/data/observatory/history.json';
import type { PlaceKey } from '@/lib/place';
import { KO_DAYS } from '@/lib/seasons';

type Grid = (number | null)[][];
export interface DecadePicture {
  target: number;
  day: string;
  platform: string;
  sceneCloud: number;
  file: string;
}
export interface PlaceHistory {
  station: { id: string; name: string; km: number };
  /** First and last cycle year of the station record. A cycle year Y runs from 4 February Y to 3 February Y+1. */
  from: number;
  to: number;
  /** Mean of daily maximum and minimum, °C, [year][microseason]. */
  temp: Grid;
  /** Rain and melted snow, mm. */
  rain: Grid;
  /** Snow lying on the ground, cm, mean of the days. */
  snow: Grid;
  /** Top-layer soil temperature from a reanalysis, °C. */
  soil: { from: number; temp: Grid };
  /** Range across climate models of the 11-year mean temperature, shifted to the station. */
  future: { from: number; to: number; models: number; lo: number[][]; mid: number[][]; hi: number[][] };
  /** Site-pixel greenness times 100; -1 where the satellite looked and the ground was hidden; null where no look fell in the days. */
  green: { from: number; v: Grid };
  /** iNaturalist records within 3 km. */
  records: { from: number; n: number[][] };
  pictures: DecadePicture[];
}
export const history = (raw as unknown as { places: Record<PlaceKey, PlaceHistory> }).places;
export const DECADE_ROOT = '/images/observatory/decades/';
/** The thirty years everything is compared with. */
export const BASE: [number, number] = [1961, 1990];
export const RECENT: [number, number] = [1996, 2025];
/** Days from the middle of one microseason to the middle of the next. Lives in the light seasons module so pages that need only this number do not carry the whole record. */
export { KO_DAYS };

const cell = (g: Grid | number[][], from: number, year: number, ko: number): number | null => g[year - from]?.[ko - 1] ?? null;

/** Mean of the values that exist, or null. */
export function mean(v: (number | null)[]): number | null {
  const ok = v.filter((x): x is number => x !== null);
  return ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null;
}

/** One microseason's station temperature for every year of the record. */
export function tempSeries(h: PlaceHistory, ko: number): { year: number; v: number | null }[] {
  return h.temp.map((row, i) => ({ year: h.from + i, v: row[ko - 1] }));
}

/** Mean temperature of a microseason over a span of years, from the station. */
export function climate(h: PlaceHistory, ko: number, span: [number, number] = BASE): number | null {
  const v: (number | null)[] = [];
  for (let y = span[0]; y <= span[1]; y++) v.push(cell(h.temp, h.from, y, ko));
  return v.filter((x) => x !== null).length >= 20 ? mean(v) : null;
}

/** Centred running mean; null where fewer than half the window has values. */
export function runningMean(v: (number | null)[], window = 11): (number | null)[] {
  const half = Math.floor(window / 2);
  return v.map((_, i) => {
    const w = v.slice(Math.max(0, i - half), i + half + 1).filter((x): x is number => x !== null);
    return w.length > half ? w.reduce((a, b) => a + b, 0) / w.length : null;
  });
}

/** Robust trend (Theil-Sen): the median of the slopes between every pair of points. Units of y per unit of x. */
export function theilSen(points: { x: number; y: number | null }[]): number | null {
  const p = points.filter((q): q is { x: number; y: number } => q.y !== null);
  if (p.length < 10) return null;
  const slopes: number[] = [];
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[j].x !== p[i].x) slopes.push((p[j].y - p[i].y) / (p[j].x - p[i].x));
  slopes.sort((a, b) => a - b);
  const m = slopes.length >> 1;
  return slopes.length % 2 ? slopes[m] : (slopes[m - 1] + slopes[m]) / 2;
}

/**
 * How far the season has moved. If these five days are now warmer than in the
 * base period, the old warmth arrives earlier in spring and leaves later in
 * autumn: days = -(warming) / (how fast the base-period year warms or cools at
 * this point). Null near midsummer and midwinter, where the year's curve is
 * flat and the question has no answer. An interpretation, not a measurement.
 */
export function seasonShift(h: PlaceHistory, ko: number): { warming: number; days: number | null } | null {
  const b = climate(h, ko, BASE);
  const r = climate(h, ko, RECENT);
  if (b === null || r === null) return null;
  const wrap = (k: number) => ((k - 1 + 72) % 72) + 1;
  const before = mean([climate(h, wrap(ko - 2), BASE), climate(h, wrap(ko - 1), BASE)]);
  const after = mean([climate(h, wrap(ko + 1), BASE), climate(h, wrap(ko + 2), BASE)]);
  if (before === null || after === null) return { warming: r - b, days: null };
  const perDay = (after - before) / (3 * KO_DAYS);
  return { warming: r - b, days: Math.abs(perDay) < 0.06 ? null : -(r - b) / perDay };
}

/** The decade picture closest to a year, if one lies within three years of it. */
export function pictureFor(h: PlaceHistory, year: number): DecadePicture | null {
  let best: DecadePicture | null = null;
  for (const p of h.pictures) if (!best || Math.abs(+p.day.slice(0, 4) - year) < Math.abs(+best.day.slice(0, 4) - year)) best = p;
  return best && Math.abs(+best.day.slice(0, 4) - year) <= 3 ? best : null;
}

export interface Moment {
  year: number;
  /** Station temperature, or the middle of the models after the record ends. */
  temp: number | null;
  kind: 'measured' | 'projected' | 'none';
  lo: number | null;
  hi: number | null;
  /** Against the 1961 to 1990 mean of the same microseason. */
  anomaly: number | null;
  rain: number | null;
  snow: number | null;
  soilT: number | null;
  /** 0 to 1, or 'hidden' where the satellite looked and saw cloud or snow, or null where it has no look. */
  green: number | 'hidden' | null;
  records: number | null;
}

/** Everything known about one microseason of one year. */
export function moment(h: PlaceHistory, ko: number, year: number): Moment {
  const base = climate(h, ko);
  const measured = year <= h.to ? cell(h.temp, h.from, year, ko) : null;
  const f = h.future;
  const projected = year > h.to && year >= f.from && year <= f.to;
  const temp = projected ? cell(f.mid, f.from, year, ko) : measured;
  const g = cell(h.green.v, h.green.from, year, ko);
  return {
    year,
    temp,
    kind: projected ? 'projected' : measured !== null ? 'measured' : 'none',
    lo: projected ? cell(f.lo, f.from, year, ko) : null,
    hi: projected ? cell(f.hi, f.from, year, ko) : null,
    anomaly: temp !== null && base !== null ? temp - base : null,
    rain: year <= h.to ? cell(h.rain, h.from, year, ko) : null,
    snow: year <= h.to ? cell(h.snow, h.from, year, ko) : null,
    soilT: cell(h.soil.temp, h.soil.from, year, ko),
    green: g === null ? null : g < 0 ? 'hidden' : g / 100,
    records: year >= h.records.from && year <= h.to ? cell(h.records.n, h.records.from, year, ko) : null,
  };
}
