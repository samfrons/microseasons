/**
 * How far each of the 72 spans has moved between two periods of years.
 *
 * Two things are worked out per span. How much warmer or colder it is now.
 * And, from that, by how many days the temperature the span used to have now
 * comes earlier or later: if these days are 2 °C warmer than they were, and
 * the year at this point used to warm by 0.2 °C a day, the old temperature
 * now arrives about ten days sooner.
 *
 * Both curves are first averaged over five spans (about 25 days), because a
 * single five-day span over fifteen years is too few days to trust on its own.
 * Near midsummer and midwinter the year's curve is flat and "how many days"
 * has no answer, so none is given.
 *
 * A reading of a weather model on a coarse grid, not a measurement at a
 * station. Runs in the browser as well as on the server.
 */
import type { Past } from './types';
import type { Measures } from './units';

export interface Shift {
  /** °C; above zero means warmer now. */
  warming: number;
  /** Days the old temperature now comes earlier (below zero) or later (above zero); null where it cannot be said. */
  days: number | null;
}

/** Days from the middle of one span to the middle of the next. */
export const SPAN_LENGTH = 365 / 72;
/** Below this slope (°C a day) the year is too flat to turn a warming into days. */
const FLAT = 0.06;
/** A move longer than this is not believable from two fifteen-year periods. */
const TOO_FAR = 45;

const wrap = (i: number) => ((i % 72) + 72) % 72;

/** Each span averaged with the two before and the two after it, going round the year. */
export function smooth(v: number[]): number[] {
  return v.map((_, i) => [-2, -1, 0, 1, 2].reduce((sum, k) => sum + v[wrap(i + k)], 0) / 5);
}

/** One entry per span, in span order. */
export function shifts(past: Pick<Past, 'then' | 'now'>): Shift[] {
  const then = smooth(past.then);
  const now = smooth(past.now);
  return then.map((t, i) => {
    const warming = now[i] - t;
    // How fast the earlier year warmed or cooled here: the two spans after against the two before, three spans apart.
    const perDay = ((then[wrap(i + 1)] + then[wrap(i + 2)]) / 2 - (then[wrap(i - 1)] + then[wrap(i - 2)]) / 2) / (3 * SPAN_LENGTH);
    const days = Math.abs(perDay) < FLAT ? null : -warming / perDay;
    return { warming, days: days !== null && Math.abs(days) <= TOO_FAR ? days : null };
  });
}

export interface YearShift {
  /** Mean of the 72 spans, °C. */
  warming: number;
  /** Mean move, in days, over the spans where the year warms up (below zero: earlier). Null where the year has no such part. */
  warmUp: number | null;
  /** The same over the spans where the year cools down (above zero: later). */
  coolDown: number | null;
}

/** The whole year in three numbers. */
export function yearShift(past: Pick<Past, 'then' | 'now'>): YearShift {
  const all = shifts(past);
  const then = smooth(past.then);
  const rising = (i: number) => then[wrap(i + 1)] > then[wrap(i - 1)];
  const meanOf = (xs: number[]) => (xs.length >= 6 ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const days = (up: boolean) => meanOf(all.flatMap((s, i) => (s.days !== null && rising(i) === up ? [s.days] : [])));
  return { warming: all.reduce((a, s) => a + s.warming, 0) / 72, warmUp: days(true), coolDown: days(false) };
}

const years = (y: [number, number]) => `${y[0]}–${y[1]}`;

/** "About 1.5 °C warmer than in 1981–1995", in the place's own measures. */
export function warmingText(warming: number, past: Pick<Past, 'thenYears'>, m: Measures): string {
  // Half degrees Celsius, whole degrees Fahrenheit: finer than that the record cannot say.
  const step = m.units === 'us' ? Math.round(m.tempStep(warming)) : Math.round(warming * 2) / 2;
  if (step === 0) return `About as warm as in ${years(past.thenYears)}`;
  return `About ${Math.abs(step)} ${m.tempUnit} ${step > 0 ? 'warmer' : 'colder'} than in ${years(past.thenYears)}`;
}

/** "about 9 days earlier", or null when it is under three days or cannot be said. */
export function daysText(days: number | null): string | null {
  if (days === null || Math.abs(days) < 3) return null;
  return `about ${Math.round(Math.abs(days))} days ${days < 0 ? 'earlier' : 'later'}`;
}

/** The full sentence shown under an entry. */
export function shiftText(s: Shift, past: Pick<Past, 'thenYears'>, m: Measures): string {
  const moved = daysText(s.days);
  return `${warmingText(s.warming, past, m)}.${moved ? ` The temperature these days had then now comes ${moved}.` : ''}`;
}
