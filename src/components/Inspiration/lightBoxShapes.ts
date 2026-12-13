/**
 * The shapes of the light-box panel, shared by its two drawings: the flat one
 * (`LightBox.tsx`, used for the small boxes) and the 3D one (`LightBoxScene.tsx`).
 * Everything is in the units of a 360 x 400 window, y downwards, as SVG paths,
 * so both drawings cut the same boards, leaf, wing and steps for a season.
 */
export interface LightBoxSeason {
  id: number;
  name: string;
  dates: string;
  /** How many days the season lasts. */
  days: number;
  colour: string;
  deep: string;
  /** 0 thin and pale, 1 dense. */
  density: number;
  /** Share of the vessel the culture fills, about 0.72 to 0.96. */
  level: number;
  /** 0 still, 1 busy. */
  bubbles: number;
  words: string;
}


export const W = 360;
export const H = 400;
/** The layers are drawn 6% larger than the window on every side, so they can slide without showing an edge. */
export const BX = W * 0.06;
export const BY = H * 0.06;

/** The middle of the opening, and how far the boards stand in from the walls so the light shows round them. */
export const HOLE: [number, number] = [218, 186];
export const EDGE = 15;
export const PEGS = ['#ff5d73', '#ffb03b', '#2bb6a8'];

export type P = [number, number];

/** A small repeatable random source, so a season's box is the same on the server and in the browser. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a);
  const y = p(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

export const f = (n: number) => n.toFixed(1);

/** A smooth closed outline through the points. */
export function closed(pts: P[]): string {
  const n = pts.length;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d} Z`;
}

/** A board with an uneven hole: the same hole for a season at every scale `k`, so the three boards step back evenly. */
export function ring(seed: number, k: number): string {
  const r = rng(seed);
  const n = 10;
  const pts: P[] = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - 0.4;
    const j = 0.86 + r() * 0.26;
    return [HOLE[0] + Math.cos(a) * 100 * j * k, HOLE[1] + Math.sin(a) * 140 * j * k];
  });
  return `M${EDGE} ${EDGE} H${W - EDGE} V${H - EDGE} H${EDGE} Z ${closed(pts)}`;
}

// The leaf: a tall form leaning to the right, with a full belly on the left and a nearly straight right edge.
export const LEAF: P[] = [
  [84, 338], // base
  [28, 262],
  [88, 108],
  [194, 58], // tip
  [202, 150],
  [170, 292],
];
export const pt = (p: P) => `${f(p[0])} ${f(p[1])}`;
export const LEAF_D = `M${pt(LEAF[0])} C${pt(LEAF[1])} ${pt(LEAF[2])} ${pt(LEAF[3])} C${pt(LEAF[4])} ${pt(LEAF[5])} ${pt(LEAF[0])} Z`;
export const LEAF_TOP = LEAF[3][1];
export const LEAF_BASE = LEAF[0][1];

export const cubic = (a: P, b: P, c: P, d: P, t: number): P => {
  const u = 1 - t;
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
};

/** The pale wing behind the leaf: the same form, larger, with its left edge cut in scallops like the barbs of a feather. */
export function wing(scallops: number): string {
  const big = ([x, y]: P): P => [122 + (x - 122) * 1.34 - 8, 210 + (y - 210) * 1.32 - 4];
  const [b, c1, c2, t, c3, c4] = LEAF.map(big);
  const at = (i: number) => cubic(b, c1, c2, t, 0.06 + (0.9 * i) / scallops);
  let d = `M${pt(b)} L${pt(at(0))}`;
  for (let i = 0; i < scallops; i++) {
    const p = at(i);
    const q = at(i + 1);
    // Out from the edge and back to it, then a short cut inward before the next scallop.
    const nx = -(q[1] - p[1]);
    const ny = q[0] - p[0];
    const len = Math.hypot(nx, ny) || 1;
    const out: P = [(p[0] + q[0]) / 2 - (nx / len) * 15, (p[1] + q[1]) / 2 - (ny / len) * 15];
    d += ` Q${pt(out)} ${pt(q)}`;
    if (i < scallops - 1) d += ` l${f((nx / len) * 9)} ${f((ny / len) * 9)}`;
  }
  return `${d} L${pt(t)} C${pt(c3)} ${pt(c4)} ${pt(b)} Z`;
}

/**
 * The leaf as a stack of fins, base first: each a curved band from the right
 * edge down to the left, its end standing a little proud so the outline is
 * toothed. `edge` is the fin's upper edge, which catches the light.
 */
export function finStack(n: number): { d: string; edge: string; t: number }[] {
  const [b, c1, c2, tip, c3, c4] = LEAF;
  const tall = ((LEAF_BASE - LEAF_TOP) / n) * 1.6;
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.35) / n;
    const a = cubic(tip, c3, c4, b, 1 - t);
    const e0 = cubic(b, c1, c2, tip, Math.max(0.02, t - 0.11));
    const e: P = [e0[0] - 8, e0[1] + 5];
    const m: P = [(a[0] + e[0]) / 2 + 6, (a[1] + e[1]) / 2 - 17 - 6 * t];
    const k = 1 - 0.35 * t;
    const edge = `M${pt(a)} Q${pt(m)} ${pt(e)}`;
    return { d: `${edge} L${f(e[0] + 4)} ${f(e[1] + tall * 0.7 * k)} Q${f(m[0])} ${f(m[1] + tall * k)} ${f(a[0])} ${f(a[1] + tall * k)} Z`, edge, t };
  });
}

/** A step cut to the ground: the profile along the top, straight down to below the window. */
export function step(profile: number[], base: number, relief: number, bleed = true): { d: string; y: (x: number) => number } {
  const n = profile.length;
  // The flat drawing lets the step run past the window so it can slide; the 3D one ends it at the walls and the floor.
  const x0 = bleed ? -BX - 6 : 0;
  const span = bleed ? W + 2 * BX + 12 : W;
  const floor = bleed ? H + BY + 6 : H;
  const top = profile.map((v, i) => `${f(x0 + (i * span) / (n - 1))} ${f(base - v * relief)}`);
  const y = (x: number) => {
    const i = Math.max(0, Math.min(n - 1, Math.round(((x - x0) / span) * (n - 1))));
    return base - profile[i] * relief;
  };
  return { d: `M${top.join(' L')} L${f(x0 + span)} ${floor} L${f(x0)} ${floor} Z`, y };
}

/** Everything about one season's box that is worked out from its number: the cuts, the fins, the bubbles. */
export function boxShapes(id: number, bubbles: number, ridges: number[][], bleed = true) {
  const r = rng(id * 977 + 13);
  const scallops = 5 + Math.floor(r() * 3);
  const fins = finStack(10 + Math.floor(r() * 4));
  const back = step(ridges[1] ?? ridges[0], 334, 34, bleed);
  const front = step(ridges[3] ?? ridges[0], 366, 26, bleed);
  const air = Array.from({ length: Math.round(3 + bubbles * 14) }, () => ({ x: r(), y: r(), s: r(), t: r() }));
  const lamps = Array.from({ length: 7 }, () => ({ x: r(), y: r(), s: r() }));
  const comb = Array.from({ length: 9 }, () => 14 + r() * 30);
  return { rings: [0.68, 0.84, 1].map((k) => ring(id, k)), wing: wing(scallops), fins, back, front, air, lamps, comb };
}
