/**
 * How far the signs of the year have moved, and by how much they differ.
 *
 * Everything here is worked out from records the Observatory already holds:
 * the Kyoto cherry diaries, the German blackthorn reports, the weather
 * stations beside each site and what people recorded around them. Each
 * comparison names its own two spans of years, because the records do not
 * cover the same years and none is stretched to fit another.
 *
 * Two different things are measured and kept apart:
 *  - a SIGN somebody saw (a tree in flower): the middle day of the reports in
 *    one span of years against the middle day in another;
 *  - the WARMTH of a stretch of the year, from a station: how many days
 *    earlier or later the old temperature now arrives. That is a reading of
 *    the thermometer, not a thing anyone watched happen.
 */
import raw from '@/data/observatory/deeptime.json';
import { blackthorn, koOfDoy } from '@/lib/deeptime';
import { BASE, RECENT, climate, history, seasonShift, type PlaceHistory } from '@/lib/history';
import { KO_DAYS } from '@/lib/seasons';
import { witnessed } from '@/lib/place';
import type { PlaceKey } from '@/lib/observatory';

export type Span = [number, number];

/** Every Kyoto cherry record: year and day of the year it came into full flower. */
export const CHERRY_POINTS: [number, number][] = (raw as unknown as { cherry: [number, number, number | null][] }).cherry.map(([y, d]) => [y, d]);

export const median = (v: number[]): number => {
  const s = [...v].sort((a, b) => a - b);
  const k = (s.length - 1) / 2;
  return (s[Math.floor(k)] + s[Math.ceil(k)]) / 2;
};

export interface SpanMiddle {
  span: Span;
  /** Middle day of the year of the records in the span. */
  doy: number;
  ko: number;
  /** Years in the span that have a record. */
  n: number;
}

/** The middle day of the records in a span of years, or null when fewer than `min` years have one. */
export function middle(points: [number, number | null][], span: Span, min = 10): SpanMiddle | null {
  const v = points.filter(([y, d]) => y >= span[0] && y <= span[1] && d !== null).map(([, d]) => d as number);
  if (v.length < min) return null;
  const doy = median(v);
  return { span, doy, ko: koOfDoy(doy), n: v.length };
}

export interface SignDrift {
  key: string;
  place: string;
  sign: string;
  /** Who made the record. */
  by: string;
  then: SpanMiddle;
  now: SpanMiddle;
  /** Days later (+) or earlier (-) now than then. */
  days: number;
}

/** How far one watched sign has moved between two spans of years. Null when either span is too thin. */
export function signDrift(
  meta: { key: string; place: string; sign: string; by: string },
  points: [number, number | null][],
  thenSpan: Span,
  nowSpan: Span,
  min = 10
): SignDrift | null {
  const then = middle(points, thenSpan, min);
  const now = middle(points, nowSpan, min);
  if (!then || !now) return null;
  return { ...meta, then, now, days: now.doy - then.doy };
}

/** Days written as five-day seasons. */
export const inSeasons = (days: number) => days / KO_DAYS;

export const CHERRY_THEN: Span = [1501, 1800];
export const CHERRY_NOW: Span = [1981, 2010];
export const THORN_THEN: Span = [1961, 1990];
export const THORN_NOW: Span = [1991, 2020];

export const cherryDrift = () =>
  signDrift({ key: 'kyoto-cherry', place: 'Kyoto', sign: 'Cherry in full flower', by: 'Court diaries and chronicles, then the weather service' }, CHERRY_POINTS, CHERRY_THEN, CHERRY_NOW);

export function thornDrift(place: 'berlin' | 'leipzig'): SignDrift | null {
  const t = blackthorn[place];
  const points = t.doy.map((d, i) => [t.from + i, d] as [number, number | null]);
  return signDrift(
    { key: `${place}-blackthorn`, place: place === 'berlin' ? 'Berlin' : 'Leipzig', sign: 'Blackthorn begins to flower', by: `Volunteers of the German weather service within ${t.radiusKm} km` },
    points,
    THORN_THEN,
    THORN_NOW
  );
}

/** A running middle of the cherry record: for each year, the middle of the records within `half` years either side. */
export function cherryRunning(half = 15, min = 8): { year: number; doy: number }[] {
  const out: { year: number; doy: number }[] = [];
  const first = CHERRY_POINTS[0][0];
  const last = CHERRY_POINTS[CHERRY_POINTS.length - 1][0];
  for (let y = first; y <= last; y++) {
    const v = CHERRY_POINTS.filter(([yy]) => Math.abs(yy - y) <= half).map(([, d]) => d);
    if (v.length >= min) out.push({ year: y, doy: median(v) });
  }
  return out;
}

/** For each of the 72 microseasons: how many days its 1961–1990 warmth has moved by 1996–2025. Null where it cannot be said. */
export function warmthShifts(h: PlaceHistory): (number | null)[] {
  return Array.from({ length: 72 }, (_, i) => seasonShift(h, i + 1)?.days ?? null);
}

/** Microseasons 1 to 18 run from 4 February to early May; 37 to 54 from early August to early November. */
export const SPRING: Span = [1, 18];
export const AUTUMN: Span = [37, 54];

export interface WarmthDrift {
  place: string;
  station: string;
  /** Mean shift over the stretch, days; negative is earlier. */
  days: number;
  /** Microseasons of the stretch that have an answer. */
  n: number;
}

/** The mean shift of a stretch of the year at one station. Null when under half the stretch has an answer. */
export function warmthDrift(key: PlaceKey, name: string, stretch: Span): WarmthDrift | null {
  const h = history[key];
  const v = warmthShifts(h)
    .slice(stretch[0] - 1, stretch[1])
    .filter((x): x is number => x !== null);
  if (v.length < (stretch[1] - stretch[0] + 1) / 2) return null;
  return { place: name, station: h.station.name, days: v.reduce((a, b) => a + b, 0) / v.length, n: v.length };
}

export interface FrostSeasons {
  /** Microseasons whose mean temperature was below freezing in each span. */
  then: number[];
  now: number[];
}

/** The five-day seasons that average below freezing, in 1961–1990 and in 1996–2025. Null when a station cannot fill both spans. */
export function frostSeasons(key: PlaceKey): FrostSeasons | null {
  const h = history[key];
  const pick = (span: Span) => {
    const out: number[] = [];
    for (let ko = 1; ko <= 72; ko++) {
      const c = climate(h, ko, span);
      if (c === null) return null;
      if (c < 0) out.push(ko);
    }
    return out;
  };
  const then = pick(BASE);
  const now = pick(RECENT);
  return then && now ? { then, now } : null;
}

export const LIFE_GROUPS = [
  { key: 'Plantae', label: 'Plants' },
  { key: 'Insecta', label: 'Insects' },
  { key: 'Aves', label: 'Birds' },
  { key: 'Fungi', label: 'Fungi' },
  { key: 'Amphibia', label: 'Frogs, toads and newts' },
] as const;

export interface LifeRow {
  label: string;
  /** Records in each of the 72 microseasons. */
  counts: number[];
  total: number;
  /** Microseasons with at least one record. */
  seasons: number;
  /** The microseason with the most records. */
  peak: number;
}

/** What people recorded around a site, by kind of living thing, across the 72 microseasons of one year. */
export function lifeCalendar(key: PlaceKey): LifeRow[] {
  const spans = witnessed[key].spans as unknown as { groups: Record<string, number> }[];
  return LIFE_GROUPS.map((g) => {
    const counts = spans.map((s) => s.groups[g.key] ?? 0);
    const total = counts.reduce((a, b) => a + b, 0);
    return { label: g.label, counts, total, seasons: counts.filter((c) => c > 0).length, peak: counts.indexOf(Math.max(...counts)) + 1 };
  });
}
