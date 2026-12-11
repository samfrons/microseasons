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

/**
 * Two ways to hang the same 72 so the 24 solar terms show. In both, `arc` is
 * the solar term (0 to 23) and each term holds three microseasons.
 *  - rings: three concentric circles of 24. A term is one spoke, its three
 *    microseasons inner, middle, outer. Panels face the centre.
 *  - serpentine: one walk through all 72 in order, four lanes joined by
 *    half-turns, 24 rows of three. Panels face the walker.
 */
export const HALL_LAYOUTS = ['rings', 'serpentine'] as const;
export type HallLayout = (typeof HALL_LAYOUTS)[number];
export const RING_RADII = [5, 7, 9] as const;
const SERP = { lanes: [-5.4, -1.8, 1.8, 5.4], half: 5.2, turn: 1.8, across: 0.95 } as const;

/** The centreline of the serpentine walk, as closely spaced points. */
export function serpentinePath(): { x: number; z: number }[] {
  const pts: { x: number; z: number }[] = [];
  SERP.lanes.forEach((x, j) => {
    const down = j % 2 === 0;
    const z0 = down ? SERP.half : -SERP.half;
    const z1 = -z0;
    for (let i = 0; i <= 60; i++) pts.push({ x, z: z0 + ((z1 - z0) * i) / 60 });
    if (j < SERP.lanes.length - 1) {
      const cx = x + SERP.turn;
      for (let i = 1; i < 30; i++) {
        const a = (Math.PI * i) / 30;
        pts.push({ x: cx - SERP.turn * Math.cos(a), z: z1 + (down ? -1 : 1) * SERP.turn * Math.sin(a) });
      }
    }
  });
  return pts;
}

export function hallLayoutFor(kind: HallLayout): HallPanel[] {
  if (kind === 'rings') {
    return Array.from({ length: 72 }, (_, i) => {
      const arc = Math.floor(i / 3);
      const angle = (arc * Math.PI) / 12;
      const r = RING_RADII[i % 3];
      const x = r * Math.sin(angle);
      const z = -r * Math.cos(angle);
      return { id: i + 1, arc, x, z, rotY: Math.atan2(-x, -z), angle };
    });
  }
  const pts = serpentinePath();
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const total = cum[cum.length - 1];
  const out: HallPanel[] = [];
  for (let k = 0; k < 24; k++) {
    const i = Math.max(1, cum.findIndex((c) => c >= (total * (k + 0.5)) / 24));
    const p = pts[i];
    const q = pts[i - 1];
    const m = Math.hypot(p.x - q.x, p.z - q.z);
    // Tangent along the walk; the panel's front looks back down it.
    const tx = (p.x - q.x) / m;
    const tz = (p.z - q.z) / m;
    const rotY = Math.atan2(-tx, -tz);
    for (let s = 0; s < 3; s++) {
      const lat = ((k % 2 ? 2 - s : s) - 1) * SERP.across;
      out.push({ id: k * 3 + s + 1, arc: k, x: p.x - tz * lat, z: p.z + tx * lat, rotY, angle: rotY });
    }
  }
  return out;
}

/** How far from the centre the outermost panel hangs, in metres. */
export function hallExtent(kind: HallLayout): number {
  return Math.max(...hallLayoutFor(kind).map((p) => Math.hypot(p.x, p.z)));
}
