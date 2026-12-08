/**
 * Geometry for the year wheel: the 72 kō laid round a circle by their real
 * start dates, 1 January at the top, clockwise. Each kō runs until the next
 * one begins, so the arcs always close the circle even where the almanac
 * dates leave a day between seasons.
 */
import { microseasons, type Microseason } from '@/data/microseasons';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface WheelSegment {
  id: number;
  nameJa: string;
  nameEn: string;
  season: Season;
  /** Degrees clockwise from the top. */
  start: number;
  span: number;
}

const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

/** Zero-based day of a non-leap year. */
export function dayOfYear(month: number, day: number): number {
  return MONTH_START[month - 1] + day - 1;
}

export function seasonOf(id: number): Season {
  if (id <= 18) return 'spring';
  if (id <= 36) return 'summer';
  if (id <= 54) return 'autumn';
  return 'winter';
}

const toAngle = (d: number) => (d / 365) * 360;

export function wheelSegments(data: Microseason[] = microseasons): WheelSegment[] {
  const starts = data.map((m) => toAngle(dayOfYear(m.startDate.month, m.startDate.day)));
  return data.map((m, i) => {
    const start = starts[i];
    const next = starts[(i + 1) % data.length];
    return {
      id: m.id,
      nameJa: m.nameJa,
      nameEn: m.nameEn,
      season: seasonOf(m.id),
      start,
      span: (next - start + 360) % 360,
    };
  });
}

export function segmentIndexFor(date: Date, segs: WheelSegment[] = wheelSegments()): number {
  const month = date.getMonth() + 1;
  const day = Math.min(date.getDate(), month === 2 ? 28 : 31);
  const a = toAngle(dayOfYear(month, day));
  const i = segs.findIndex((s) => (a - s.start + 360) % 360 < s.span);
  return i === -1 ? 0 : i;
}

/** A point on the circle, for SVG paths. */
export function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

/** An annular sector from r0 to r1 between two angles. */
export function arcPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  const large = a1 - a0 > 180 ? 1 : 0;
  const [x0, y0] = polar(cx, cy, r1, a0);
  const [x1, y1] = polar(cx, cy, r1, a1);
  const [x2, y2] = polar(cx, cy, r0, a1);
  const [x3, y3] = polar(cx, cy, r0, a0);
  const f = (n: number) => n.toFixed(2);
  return `M${f(x0)} ${f(y0)}A${r1} ${r1} 0 ${large} 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${r0} ${r0} 0 ${large} 0 ${f(x3)} ${f(y3)}Z`;
}
