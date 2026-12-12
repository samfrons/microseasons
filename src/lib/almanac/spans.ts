/**
 * The 72 windows a calendar is written for. They are the traditional
 * calendar's own dates (4 February first), so a calendar made for any place
 * lines up, span for span, with the Japanese entries and with the Berlin
 * reading elsewhere on the site. Each window runs until the next one starts.
 */
import { microseasons } from '@/data/microseasons';
import type { SpanInfo } from './types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/** Zero-based day of a 365-day year. 29 February counts as the 28th. */
export function dayOfYear(month: number, day: number): number {
  return MONTH_START[month - 1] + Math.min(day, month === 2 ? 28 : 31) - 1;
}

/** Month (1 to 12) and day for a zero-based day of the year. */
export function monthDay(doy: number): { month: number; day: number } {
  let m = 11;
  while (MONTH_START[m] > doy) m -= 1;
  return { month: m + 1, day: doy - MONTH_START[m] + 1 };
}

const STARTS = microseasons.map((m) => dayOfYear(m.startDate.month, m.startDate.day));

/** For each span, the days of the year it covers. */
export const SPAN_DAYS: number[][] = STARTS.map((start, i) => {
  const length = (STARTS[(i + 1) % 72] - start + 365) % 365;
  return Array.from({ length }, (_, k) => (start + k) % 365);
});

const DAY_TO_SPAN: number[] = (() => {
  const out = new Array<number>(365).fill(1);
  SPAN_DAYS.forEach((days, i) => days.forEach((d) => (out[d] = i + 1)));
  return out;
})();

/** The span (1 to 72) that holds a day of the year. */
export function spanOfDay(doy: number): number {
  return DAY_TO_SPAN[((doy % 365) + 365) % 365];
}

export function spanOfDate(month: number, day: number): number {
  return spanOfDay(dayOfYear(month, day));
}

/** "4–8 Feb", or "28 Feb – 4 Mar" when the span crosses a month. */
function label(days: number[]): string {
  const a = monthDay(days[0]);
  const b = monthDay(days[days.length - 1]);
  return a.month === b.month
    ? `${a.day}–${b.day} ${MONTHS[a.month - 1]}`
    : `${a.day} ${MONTHS[a.month - 1]} – ${b.day} ${MONTHS[b.month - 1]}`;
}

export const SPANS: SpanInfo[] = microseasons.map((m, i) => ({
  id: m.id,
  term: Math.floor(i / 3),
  dates: label(SPAN_DAYS[i]),
  fromMonth: m.startDate.month,
  fromDay: m.startDate.day,
  classic: m.nameEn,
}));

/** Spans from a to b inclusive, going forward round the year. */
export function spanRange(a: number, b: number): number[] {
  const out: number[] = [];
  for (let id = a; ; id = (id % 72) + 1) {
    out.push(id);
    if (id === b || out.length === 72) return out;
  }
}
