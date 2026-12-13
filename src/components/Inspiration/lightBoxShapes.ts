/**
 * The light-box panel's data and cuts: what a season hands the box, and the
 * outlines along which the ground is cut into layers of wood.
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
  /** Share of the glass the culture fills, about 0.72 to 0.96. */
  level: number;
  /** 0 still, 1 busy. */
  bubbles: number;
  words: string;
}

/** The height of the ground on a square grid of `n` by `n` points, north-west first, each 0 (lowest) to 1 (highest). */
export interface Ground {
  n: number;
  h: number[];
}

/** The window of the box, in the units the cuts are drawn in (y downwards). */
export const W = 360;
export const H = 400;

export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a);
  const y = p(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** The height below which the given share of the ground lies. */
export function heightAt(ground: Ground, share: number): number {
  const sorted = [...ground.h].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(share * (sorted.length - 1))))];
}

type P = [number, number];

/**
 * The outline of all ground at or above height `t`, as one SVG path of closed
 * loops (islands and the holes in them alike; fill it with the even-odd rule).
 * The grid is walked square by square; where the height crosses `t` between
 * two neighbouring points the outline passes between them, nearer the one
 * closer to `t`. Outside the grid counts as low, so every loop closes. The
 * loops are then rounded, as a cutter rounds a corner. `inset` keeps the cut
 * clear of the walls of the box. With `outside` above every height the loops
 * are instead the outlines of the low ground, closed just inside the walls.
 */
export function contourPath(ground: Ground, t: number, inset = 5, outside = -1): string {
  const { n, h } = ground;
  const N = n + 2;
  const v = (i: number, j: number) => (i <= 0 || j <= 0 || i >= N - 1 || j >= N - 1 ? outside : h[(j - 1) * n + (i - 1)]);
  const at = new Map<string, P>();
  const link = new Map<string, string[]>();
  const join = (a: string, b: string) => {
    link.set(a, [...(link.get(a) ?? []), b]);
    link.set(b, [...(link.get(b) ?? []), a]);
  };
  const cross = (a: number, b: number) => (t - a) / (b - a);
  for (let j = 0; j < N - 1; j++) {
    for (let i = 0; i < N - 1; i++) {
      const a = v(i, j);
      const b = v(i + 1, j);
      const c = v(i + 1, j + 1);
      const d = v(i, j + 1);
      const kind = (a >= t ? 1 : 0) | (b >= t ? 2 : 0) | (c >= t ? 4 : 0) | (d >= t ? 8 : 0);
      if (kind === 0 || kind === 15) continue;
      // The four sides of this square, named so the neighbouring square finds the same point.
      const T = `h${i},${j}`;
      const R = `v${i + 1},${j}`;
      const B = `h${i},${j + 1}`;
      const L = `v${i},${j}`;
      if ((a >= t) !== (b >= t)) at.set(T, [i + cross(a, b), j]);
      if ((b >= t) !== (c >= t)) at.set(R, [i + 1, j + cross(b, c)]);
      if ((d >= t) !== (c >= t)) at.set(B, [i + cross(d, c), j + 1]);
      if ((a >= t) !== (d >= t)) at.set(L, [i, j + cross(a, d)]);
      const pairs: [string, string][] =
        kind === 1 || kind === 14 ? [[L, T]] : kind === 2 || kind === 13 ? [[T, R]] : kind === 3 || kind === 12 ? [[L, R]] : kind === 4 || kind === 11 ? [[R, B]] : kind === 6 || kind === 9 ? [[T, B]] : kind === 7 || kind === 8 ? [[L, B]] : kind === 5 ? [[L, T], [R, B]] : [[T, R], [B, L]];
      pairs.forEach(([p, q]) => join(p, q));
    }
  }
  const place = ([gi, gj]: P): P => {
    const u = Math.min(1, Math.max(0, (gi - 1) / (n - 1)));
    const w = Math.min(1, Math.max(0, (gj - 1) / (n - 1)));
    return [inset + u * (W - 2 * inset), inset + w * (H - 2 * inset)];
  };
  const seen = new Set<string>();
  let d = '';
  for (const start of at.keys()) {
    if (seen.has(start)) continue;
    let loop: P[] = [];
    let prev = '';
    let key = start;
    while (key && !seen.has(key)) {
      seen.add(key);
      loop.push(place(at.get(key) as P));
      const next = (link.get(key) ?? []).find((k) => k !== prev && !seen.has(k));
      prev = key;
      key = next ?? '';
    }
    if (loop.length < 14) continue;
    // Round the corners twice: each corner is cut a quarter of the way along both of its sides.
    for (let pass = 0; pass < 2; pass++) {
      const out: P[] = [];
      for (let k = 0; k < loop.length; k++) {
        const p = loop[k];
        const q = loop[(k + 1) % loop.length];
        out.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]);
      }
      loop = out;
    }
    d += `M${loop.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`;
  }
  return d;
}

/**
 * One board of the box: a full sheet with the ground below height `t` cut out
 * of it, so the sheet keeps a rim all round and any higher ground standing in
 * a hollow. One SVG path; fill it with the even-odd rule.
 */
export function boardPath(ground: Ground, t: number, inset = 10): string {
  return `M0 0H${W}V${H}H0Z${contourPath(ground, t, inset, 2)}`;
}

/** The middle of the widest stretch of low ground, kept away from the walls: where the deepest opening is. */
export function lowPoint(ground: Ground, inset = 10): [number, number] {
  const { n, h } = ground;
  const r = Math.max(1, Math.round(n / 9));
  let best = Infinity;
  let at: [number, number] = [Math.floor(n / 2), Math.floor(n / 2)];
  for (let j = Math.round(n * 0.3); j < n * 0.7; j++) {
    for (let i = Math.round(n * 0.27); i < n * 0.73; i++) {
      let sum = 0;
      let count = 0;
      for (let dj = -r; dj <= r; dj++) {
        for (let di = -r; di <= r; di++) {
          const x = i + di;
          const y = j + dj;
          if (x < 0 || y < 0 || x >= n || y >= n) continue;
          sum += h[y * n + x];
          count++;
        }
      }
      if (sum / count < best) {
        best = sum / count;
        at = [i, j];
      }
    }
  }
  return [inset + (at[0] / (n - 1)) * (W - 2 * inset), inset + (at[1] / (n - 1)) * (H - 2 * inset)];
}
