/**
 * How the water in each of the 72 panels looks: a DESIGN RULE, not a
 * measurement. It takes one year of records for the Berlin site (4 Feb 2025 to
 * 3 Feb 2026, the observatory's Open-Meteo spans) and turns them into how
 * cloudy, how full and how busy each panel's culture is drawn. Nothing here
 * has been grown or measured.
 *
 *  - colour and deep: the organism `succession.ts` names for the panel.
 *  - density (how cloudy and saturated): air temperature and day length
 *    together, the two things that let a culture grow.
 *  - level (how full the window is): rain in the fifteen days up to the end
 *    of the span, topping the window up; dry spells let it sink.
 *  - bubbles (oxygen from photosynthesis): warmth times estimated hours of
 *    sun; none when the span's mean air temperature is at or below freezing.
 *
 * Every input is scaled against the same year's own lowest and highest, so
 * the full spread is used.
 */
// The records themselves, not '@/lib/observatory', which also runs the mud-cell model on load.
import raw from '@/data/observatory/data.json';
import type { Place, Span } from '@/lib/observatory';
import { succession } from '@/lib/succession';

export interface WaterBasis {
  /** Mean air temperature over the span, °C. */
  airC: number;
  /** Day length at the span's middle day, hours (from latitude and date). */
  daylightH: number;
  /** Mean cloud cover over the span, %. */
  cloudPct: number;
  /** Estimated hours of sun a day: day length less three quarters of the cloud. */
  sunH: number;
  /** Rain and melted snow over the span, mm. */
  rainMm: number;
  /** Rain over the fifteen days up to the end of the span, mm. */
  rain15Mm: number;
}

export interface Water {
  /** The culture where light comes through (hex). */
  colour: string;
  /** The culture where it is dense, near the mud (hex). */
  deep: string;
  /** How cloudy and saturated, 0 (thin, pale) to 1 (dense). */
  density: number;
  /** How full the window is, as a share of its height: about 0.72 to 0.96. */
  level: number;
  /** How many bubbles rise, and how fast, 0 (still) to 1 (busy). */
  bubbles: number;
  /** A short plain description. */
  words: string;
  basis: WaterBasis;
}

export const WATER_SOURCE = {
  place: 'Berlin',
  from: '4 Feb 2025',
  to: '3 Feb 2026',
} as const;

export const LEVEL_MIN = 0.72;
export const LEVEL_MAX = 0.96;

const DAY = 86_400_000;

/** Day length in hours at a latitude on a day (standard declination formula). */
export function dayLength(iso: string, lat: number): number {
  const t = Date.parse(`${iso}T12:00:00Z`);
  const y = new Date(t).getUTCFullYear();
  const doy = (t - Date.UTC(y, 0, 0)) / DAY;
  const dec = ((23.44 * Math.PI) / 180) * Math.sin((2 * Math.PI * (284 + doy)) / 365);
  const c = -Math.tan((lat * Math.PI) / 180) * Math.tan(dec);
  return (24 / Math.PI) * Math.acos(Math.max(-1, Math.min(1, c)));
}

const middle = (s: Span) => new Date((Date.parse(s.from) + Date.parse(s.to)) / 2).toISOString().slice(0, 10);

function scaler(xs: number[]): (x: number) => number {
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  return (x) => (hi > lo ? (x - lo) / (hi - lo) : 0);
}

const round = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

function describe(density: number, level: number, bubbles: number): string {
  const body = density < 0.2 ? 'pale' : density < 0.42 ? 'thin' : density < 0.62 ? 'clouding' : density < 0.82 ? 'green and thick' : 'dense';
  const fill = level < 0.79 ? 'low' : level > 0.89 ? 'full' : '';
  const life = bubbles === 0 ? 'still' : bubbles < 0.2 ? 'nearly still' : bubbles < 0.45 ? 'a few bubbles' : bubbles < 0.75 ? 'bubbling' : 'busy with bubbles';
  const parts = [body, fill, life].filter(Boolean);
  return parts.length === 3 ? `${parts[0]}, ${parts[1]} and ${parts[2]}` : `${parts[0]} and ${parts[1]}`;
}

function build(): Water[] {
  const place = (raw as unknown as { places: { berlin: Place } }).places.berlin;
  const spans = place.spans;
  const n = spans.length;
  const basis: WaterBasis[] = spans.map((s, i) => {
    const daylightH = dayLength(middle(s), place.lat);
    const prev = (k: number) => spans[(i - k + n) % n].precip;
    return {
      airC: s.tMean,
      daylightH: round(daylightH),
      cloudPct: s.cloud,
      sunH: round(daylightH * (1 - (0.75 * s.cloud) / 100)),
      rainMm: s.precip,
      rain15Mm: round(prev(0) + prev(1) + prev(2)),
    };
  });
  const air = scaler(basis.map((b) => b.airC));
  const day = scaler(basis.map((b) => b.daylightH));
  const sun = scaler(basis.map((b) => b.sunH));
  // Square root, so a cloudburst does not flatten every other span.
  const wet = scaler(basis.map((b) => Math.sqrt(b.rain15Mm)));

  const growth = basis.map((b) => 0.55 * air(b.airC) + 0.45 * day(b.daylightH));
  const g = scaler(growth);
  const breath = basis.map((b) => (b.airC <= 0 ? 0 : air(b.airC) ** 1.2 * (0.35 + 0.65 * sun(b.sunH))));
  const top = Math.max(...breath);

  return basis.map((b, i) => {
    const s = succession[i];
    const density = round(g(growth[i]), 3);
    const level = round(LEVEL_MIN + (LEVEL_MAX - LEVEL_MIN) * wet(Math.sqrt(b.rain15Mm)), 3);
    const bubbles = round(top > 0 ? breath[i] / top : 0, 3);
    return { colour: s.organism.bright, deep: s.organism.deep, density, level, bubbles, words: describe(density, level, bubbles), basis: b };
  });
}

let table: Water[] | null = null;

/** The water drawn in the panel for microseason `ko`, 1 to 72 (1 starts on 4 February). */
export function waterFor(ko: number): Water {
  if (!Number.isInteger(ko) || ko < 1 || ko > 72) throw new RangeError(`microseason ${ko} is not between 1 and 72`);
  table ??= build();
  return table[ko - 1];
}
