/**
 * Long records, and what can honestly be read from them about a season
 * centuries ago.
 *
 * Kyoto: the day cherry came into full flower, from diaries and chronicles
 * since 812 (Aono & Kazui 2008; Aono & Saito 2010). One sign, one day a year.
 *
 * Berlin and Leipzig: blackthorn's first flowers, reported by volunteers of
 * the German weather service within 40 km, and the monthly temperature of
 * Central Europe since 1500 rebuilt from documents (Dobrovolny et al. 2010).
 * Before the volunteers, the flowering day is INFERRED from the temperature
 * by a straight-line fit over the years both exist. That is a regional,
 * monthly estimate with a wide margin: never a date anyone observed.
 */
import raw from '@/data/observatory/deeptime.json';
import { microseasons } from '@/data/microseasons';
import { KO_DAYS } from '@/lib/seasons';
import type { PlaceKey } from '@/lib/place';

/** The places that have a long record of one seasonal sign. Marl, the mine site, and Wainscott have none yet. */
export type DeepPlace = Exclude<PlaceKey, 'marl' | 'wainscott'>;

interface Thorn {
  from: number;
  to: number;
  radiusKm: number;
  doy: (number | null)[];
  n: number[];
}
const data = raw as unknown as {
  cherry: [number, number, number | null][];
  ceu: { from: number; to: number; anom: (number | null)[][]; se: (number | null)[][] };
  blackthorn: Record<'berlin' | 'leipzig', Thorn>;
};
export const CEU = data.ceu;
export const blackthorn = data.blackthorn;
const cherryByYear = new Map(data.cherry.map(([y, d, s]) => [y, { doy: d, source: s }]));
export const CHERRY: [number, number] = [data.cherry[0][0], data.cherry[data.cherry.length - 1][0]];
export const CHERRY_YEARS = data.cherry.map((c) => c[0]);

const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export const doyOf = (month: number, day: number) => CUM[month - 1] + day;
const STARTS = microseasons.map((m) => doyOf(m.startDate.month, m.startDate.day));

/** The microseason a day of the year falls in, 1 to 72. */
export function koOfDoy(doy: number): number {
  const d = ((Math.round(doy) - 1 + 365) % 365) + 1;
  // The season with the latest start on or before the day; early January belongs to the one begun in late December.
  let best = -1;
  let last = 0;
  for (let i = 0; i < 72; i++) {
    if (STARTS[i] > STARTS[last]) last = i;
    if (STARTS[i] <= d && (best < 0 || STARTS[i] > STARTS[best])) best = i;
  }
  return (best < 0 ? last : best) + 1;
}
/** Month, 0 to 11, of the middle day of a microseason. */
export function monthOfKo(ko: number): number {
  const mid = ((STARTS[ko - 1] + 2 - 1) % 365) + 1;
  let m = 0;
  while (m < 11 && CUM[m + 1] < mid) m++;
  return m;
}
/** "14 April" for a day of the year. */
export function dateOfDoy(doy: number): string {
  const d = Math.max(1, Math.min(365, Math.round(doy)));
  let m = 0;
  while (m < 11 && CUM[m + 1] < d) m++;
  return `${d - CUM[m]} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m]}`;
}

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const k = (s.length - 1) / 2;
  return (s[Math.floor(k)] + s[Math.ceil(k)]) / 2;
};
const sd = (v: number[]) => {
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, v.length - 1));
};

/** Central Europe's temperature in one month of one year, against 1901 to 2000. */
export function ceuAt(year: number, month: number): { anom: number; se: number | null; kind: 'documents' | 'instruments' } | null {
  const a = CEU.anom[year - CEU.from]?.[month];
  if (a === null || a === undefined) return null;
  const se = CEU.se[year - CEU.from][month];
  return { anom: a, se, kind: se === null ? 'instruments' : 'documents' };
}

export interface Sign {
  /** What is watched. */
  name: string;
  /** observed: a record of that year. window: the middle of the records within fifteen years. inferred: from temperature. */
  kind: 'observed' | 'window' | 'inferred' | 'none';
  doy: number | null;
  /** About two thirds of cases fall within this many days either side. */
  spread: number | null;
  ko: number | null;
  /** The same sign in recent decades. */
  now: { doy: number; ko: number; span: [number, number] };
  /** Days later (+) or earlier (-) than now. */
  days: number | null;
  /** Records behind the figure. */
  n: number;
  note: string;
}

const yearsIn = (from: number, to: number, get: (y: number) => number | null | undefined) => {
  const out: number[] = [];
  for (let y = from; y <= to; y++) {
    const v = get(y);
    if (v !== null && v !== undefined) out.push(v);
  }
  return out;
};

const CHERRY_NOW_SPAN: [number, number] = [1981, 2010];
const cherryNow = median(yearsIn(...CHERRY_NOW_SPAN, (y) => cherryByYear.get(y)?.doy));

function cherrySign(year: number): Sign {
  const now = { doy: cherryNow, ko: koOfDoy(cherryNow), span: CHERRY_NOW_SPAN };
  const base = { name: 'Cherry in full flower', now };
  const rec = cherryByYear.get(year);
  const near = yearsIn(year - 15, year + 15, (y) => cherryByYear.get(y)?.doy);
  if (rec)
    return { ...base, kind: 'observed', doy: rec.doy, spread: null, ko: koOfDoy(rec.doy), days: rec.doy - cherryNow, n: 1, note: rec.source === 11 ? 'Estimated in the source from a record of wisteria.' : 'From a diary or chronicle of that year.' };
  if (year >= CHERRY[0] - 15 && year <= CHERRY[1] && near.length >= 5) {
    const m = median(near);
    return { ...base, kind: 'window', doy: m, spread: sd(near), ko: koOfDoy(m), days: m - cherryNow, n: near.length, note: `No record survives for ${year}. Middle of the ${near.length} records within fifteen years.` };
  }
  return { ...base, kind: 'none', doy: null, spread: null, ko: null, days: null, n: near.length, note: year > CHERRY[1] ? `This series ends in ${CHERRY[1]}.` : 'Too few records near this year to say.' };
}

/** Mean February to April anomaly of Central Europe, and its standard error where it is a reconstruction. */
function spring(year: number): { x: number; se: number } | null {
  const m = [1, 2, 3].map((k) => ceuAt(year, k));
  if (m.some((v) => v === null)) return null;
  // Errors of neighbouring months are not independent: the mean of the three is used, not a smaller figure.
  return { x: m.reduce((a, v) => a + v!.anom, 0) / 3, se: m.reduce((a, v) => a + (v!.se ?? 0), 0) / 3 };
}

export interface Fit {
  slope: number;
  intercept: number;
  resid: number;
  r2: number;
  n: number;
  span: [number, number];
  /** Range of spring temperatures the fit was made over. */
  x: [number, number];
}
const fits = new Map<string, Fit>();
/** Blackthorn's flowering day against spring temperature, over the years both exist. */
export function thornFit(place: 'berlin' | 'leipzig'): Fit {
  const hit = fits.get(place);
  if (hit) return hit;
  const t = blackthorn[place];
  const pts: [number, number][] = [];
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let y = t.from; y <= Math.min(t.to, CEU.to); y++) {
    const d = t.doy[y - t.from];
    const s = spring(y);
    if (d === null || !s) continue;
    pts.push([s.x, d]);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const n = pts.length;
  const mx = pts.reduce((a, p) => a + p[0], 0) / n;
  const my = pts.reduce((a, p) => a + p[1], 0) / n;
  const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  const sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0);
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const sse = pts.reduce((a, p) => a + (p[1] - intercept - slope * p[0]) ** 2, 0);
  const sst = pts.reduce((a, p) => a + (p[1] - my) ** 2, 0);
  const xs = pts.map((p) => p[0]);
  const fit: Fit = { slope, intercept, resid: Math.sqrt(sse / (n - 2)), r2: 1 - sse / sst, n, span: [y0, y1], x: [Math.min(...xs), Math.max(...xs)] };
  fits.set(place, fit);
  return fit;
}

const THORN_NOW_SPAN: [number, number] = [1991, 2020];
function thornSign(place: 'berlin' | 'leipzig', year: number): Sign {
  const t = blackthorn[place];
  const nowDoy = median(yearsIn(...THORN_NOW_SPAN, (y) => t.doy[y - t.from]));
  const now = { doy: nowDoy, ko: koOfDoy(nowDoy), span: THORN_NOW_SPAN };
  const base = { name: 'Blackthorn begins to flower', now };
  const rec = t.doy[year - t.from];
  if (rec !== null && rec !== undefined) {
    const n = t.n[year - t.from];
    return { ...base, kind: 'observed', doy: rec, spread: null, ko: koOfDoy(rec), days: rec - nowDoy, n, note: `Middle of ${n} volunteer ${n === 1 ? 'report' : 'reports'} within ${t.radiusKm} km.` };
  }
  const s = spring(year);
  if (s) {
    const f = thornFit(place);
    const doy = f.intercept + f.slope * s.x;
    return {
      ...base,
      kind: 'inferred',
      doy,
      spread: Math.sqrt(f.resid ** 2 + (f.slope * s.se) ** 2),
      ko: koOfDoy(doy),
      days: doy - nowDoy,
      n: f.n,
      note: `Nobody recorded this. Worked out from the February to April temperature of Central Europe, using how blackthorn followed it in ${f.n} years between ${f.span[0]} and ${f.span[1]}. Regional, not this city.${s.x < f.x[0] || s.x > f.x[1] ? ' This spring was outside anything in those years, so the line is stretched past what it was fitted on.' : ''}`,
    };
  }
  return { ...base, kind: 'none', doy: null, spread: null, ko: null, days: null, n: 0, note: year < CEU.from ? `Nothing reaches back before ${CEU.from} here.` : 'No report and no temperature series for this year.' };
}

/** The one seasonal sign each place has a long record of, in one year. */
export const signFor = (place: DeepPlace, year: number): Sign => (place === 'kyoto' ? cherrySign(year) : thornSign(place, year));

/** Days as five-day seasons, to one decimal. */
export const asSeasons = (days: number) => days / KO_DAYS;

export interface Lane {
  key: 'sign' | 'documents' | 'station' | 'reports' | 'satellite' | 'people' | 'models';
  label: string;
  from: number;
  to: number;
  /** Broken by gaps: drawn dashed. */
  broken?: boolean;
}
