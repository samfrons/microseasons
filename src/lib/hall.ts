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

/** What the culture in the upper part of a panel looks like. */
export const ALGAE_STYLES = ['frozen', 'rain', 'bloom', 'filaments', 'cells', 'snow'] as const;
/** How the mud in the lower part is drawn. */
export const MUD_STYLES = ['galleries', 'cracked', 'dormant', 'braided'] as const;
export type AlgaeStyle = (typeof ALGAE_STYLES)[number];
export type MudStyle = (typeof MUD_STYLES)[number];

export interface PanelRecipe {
  id: number;
  algae: AlgaeStyle;
  mud: MudStyle;
  /** Share of the glass taken by mud, 0.22 to 0.62: more mud when the ground is bare. */
  horizon: number;
  /** Lean of the mud line, -1 to 1: rises to the right while the days warm. */
  tilt: number;
  /** Unevenness of the mud line, 0.25 to 1: rougher after rain. */
  rough: number;
  /** Culture density, 0.12 to 1, from the nearest usable satellite greenness. */
  density: number;
  /** How far the panel returns to full colour and contrast, 0 to 1: the warm, green part of the year. */
  vivid: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * One composition per microseason, set by that place's modelled weather and
 * the satellite's greenness for those days. A design rule, not a measurement:
 * it decides how a panel is drawn, not what a real culture would do.
 */
export function panelRecipes(place: Place): PanelRecipe[] {
  const looks = place.looks.filter((l) => l.ndvi !== null && l.reliability !== null && l.reliability <= 1);
  const n = place.spans.length;
  return place.spans.map((s, i) => {
    const l = lookFor(place.looks, s.from, s.to);
    const ndvi = l.inSpan?.ndvi ?? l.nearest?.look.ndvi ?? looks[0]?.ndvi ?? 0.5;
    const density = clamp(((ndvi ?? 0.5) - 0.2) / 0.65, 0.12, 1);
    const algae: AlgaeStyle =
      s.snow >= 0.5 ? 'snow'
      : s.tMean < 1.5 ? 'frozen'
      : s.precip >= 12 ? 'rain'
      : s.tMean >= 16 && s.cloud < 62 ? 'bloom'
      : s.cloud >= 68 ? 'cells'
      : 'filaments';
    const mud: MudStyle =
      s.soilT <= 2 ? 'dormant'
      : s.soilM < 0.17 ? 'cracked'
      : s.soilM >= 0.29 ? 'braided'
      : 'galleries';
    const prev = place.spans[(i + n - 1) % n];
    const next = place.spans[(i + 1) % n];
    return {
      id: s.id,
      algae,
      mud,
      horizon: 0.62 - 0.4 * density,
      tilt: clamp((next.tMean - prev.tMean) / 6, -1, 1),
      rough: clamp(0.25 + s.precip / 24, 0.25, 1),
      density,
      vivid: clamp((s.tMean - 6) / 9, 0, 1) * (0.45 + 0.55 * density),
    };
  });
}

const ALGAE_WORDS: Record<AlgaeStyle, string> = {
  frozen: 'A culture locked under cracked ice',
  rain: 'A culture streaked by rain',
  bloom: 'A dense summer bloom',
  filaments: 'Hanging filaments of algae',
  cells: 'Round colonies under heavy cloud',
  snow: 'A milky culture with snow falling through it',
};
const MUD_WORDS: Record<MudStyle, string> = {
  galleries: 'mud run through with galleries',
  cracked: 'dry mud cracked into plates',
  dormant: 'cold mud, contour lines only',
  braided: 'wet mud cut by braided channels',
};

export function describeRecipe(r: PanelRecipe): string {
  return `${ALGAE_WORDS[r.algae]} over ${MUD_WORDS[r.mud]}. The same cell in every panel: anode in the mud, cathode in the culture.`;
}
