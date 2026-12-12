/** Small shared styles for the calendar-maker, built on the site's design values. */
import type { CSSProperties } from 'react';
import { FONT_MONO, INK, LINE, RADIUS } from '@/lib/design';
import type { SpanInfo } from '@/lib/almanac/types';

export const label: CSSProperties = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.6 };

/** A pill button tall enough to tap (44 px). */
export const button: CSSProperties = {
  ...label,
  fontSize: 12,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  minHeight: 44,
  padding: '0 20px',
  borderRadius: RADIUS.pill,
  border: `1px solid ${INK}`,
  background: 'transparent',
  color: INK,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

export const primary: CSSProperties = { ...button, background: INK, color: '#fff' };

export const field: CSSProperties = {
  width: '100%',
  minHeight: 48,
  padding: '0 16px',
  borderRadius: 12,
  border: `1px solid ${LINE}`,
  background: '#fff',
  color: INK,
  fontSize: 17,
  fontFamily: 'inherit',
};

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
/** Days from 4 February (the start of the cycle) to a date, 0 to 364. */
export const fromFeb4 = (month: number, day: number) => (MONTH_START[month - 1] + Math.min(day, month === 2 ? 28 : 31) - 1 - 34 + 365) % 365;

/** The span a date falls in: the last one that has begun, counting from 4 February. */
export function spanOn(spans: SpanInfo[], date: Date): number {
  const today = fromFeb4(date.getMonth() + 1, date.getDate());
  let best = spans[0];
  let bestStart = -1;
  for (const s of spans) {
    const start = fromFeb4(s.fromMonth, s.fromDay);
    if (start <= today && start > bestStart) {
      best = s;
      bestStart = start;
    }
  }
  return best.id;
}
