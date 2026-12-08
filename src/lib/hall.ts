/**
 * Layout and lighting rules for the walk-through hall: 72 glass panels hung
 * in a ring, a year you can walk around. Four arcs of 18, one per season,
 * with a gateway between seasons; panels alternate between two radii so a
 * person can pass between them.
 */
import { lookFor, type Place } from '@/lib/observatory';

export const HALL = {
  radius: 8,
  stagger: 0.5,
  /** Degrees of each quarter left open as a gateway (half on each side). */
  gateway: 12,
  panelW: 0.55,
  panelH: 0.86,
  panelD: 0.07,
  /** Height of a panel's centre: eye level. */
  eye: 1.55,
  ceiling: 7.5,
} as const;

export interface HallPanel {
  id: number;
  arc: number;
  x: number;
  z: number;
  /** Rotation about the vertical so the panel's front faces the centre. */
  rotY: number;
  angle: number;
}

export function hallLayout(): HallPanel[] {
  const span = 90 - HALL.gateway;
  return Array.from({ length: 72 }, (_, i) => {
    const arc = Math.floor(i / 18);
    const k = i % 18;
    const deg = arc * 90 + HALL.gateway / 2 + (k / 17) * span;
    const angle = (deg * Math.PI) / 180;
    const r = HALL.radius + (i % 2 ? HALL.stagger : -HALL.stagger);
    const x = r * Math.sin(angle);
    const z = -r * Math.cos(angle);
    return { id: i + 1, arc, x, z, rotY: Math.atan2(-x, -z), angle };
  });
}

export type LitMode = 'all' | 'seen' | 'yours';

/**
 * Backlight level per panel, 0 to 1. 'seen' lights a panel only if the
 * satellite got a usable look in that microseason; a look that met cloud or
 * snow leaves a faint glow; nothing leaves it dark.
 */
export function litLevels(place: Place, mode: LitMode, written: number[]): number[] {
  return place.spans.map((s) => {
    if (mode === 'all') return 1;
    if (mode === 'yours') return written.includes(s.id) ? 1 : 0.03;
    const l = lookFor(place.looks, s.from, s.to);
    return l.inSpan ? 1 : l.blocked ? 0.14 : 0.03;
  });
}
