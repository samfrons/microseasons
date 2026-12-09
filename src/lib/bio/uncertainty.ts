/**
 * Carrying a range through a model instead of a single number.
 *
 * Every uncertain input is a prior: a distribution with a stated source and a
 * stated kind of evidence. The model is run many times, each time with one
 * draw from every prior, and the outputs are reported as the 5th, 50th and
 * 95th percentile. A rank correlation between each input and an output says
 * which unknown matters most, which is the order in which to go and measure.
 *
 * The approach and the vocabulary follow the Aftermine digital twin
 * (aftermine `public/seam-lib/twin-uncertainty.js` and `twin-priors.js`).
 * This is a smaller implementation written for this project: independent
 * priors, plain Monte Carlo, a seeded generator so that the page and the
 * tests print the same numbers every time.
 */

/** How well a number is known. The order is from strongest to weakest. */
export type Evidence = 'measured' | 'literature' | 'vendor' | 'design' | 'assumed';

export type Dist =
  | { kind: 'point'; value: number }
  | { kind: 'uniform'; lo: number; hi: number }
  /** A smooth bump between lo and hi with its peak at mode (beta-PERT, shape 4). */
  | { kind: 'pert'; lo: number; mode: number; hi: number };

export interface Prior {
  id: string;
  label: string;
  unit: string;
  dist: Dist;
  evidence: Evidence;
  /** Where the range comes from, in words a reader can check. */
  basis: string;
  /** Keys into the reference list on the methodology page. */
  refs: string[];
}

/** A repeatable stream of numbers in [0, 1) from a text seed. */
export function makeRng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(rng: () => number): number {
  let u = 0;
  while (u === 0) u = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

/** Gamma(shape, 1), Marsaglia and Tsang (2000); shape >= 1 is all PERT needs. */
function gamma(shape: number, rng: () => number): number {
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    const x = normal(rng);
    const v = Math.pow(1 + c * x, 3);
    if (v <= 0) continue;
    const u = rng();
    if (Math.log(u === 0 ? Number.MIN_VALUE : u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}

export function sample(d: Dist, rng: () => number): number {
  if (d.kind === 'point') return d.value;
  if (d.kind === 'uniform') return d.lo + (d.hi - d.lo) * rng();
  const range = d.hi - d.lo;
  if (range <= 0) return d.mode;
  const a = 1 + (4 * (d.mode - d.lo)) / range;
  const b = 1 + (4 * (d.hi - d.mode)) / range;
  const x = gamma(a, rng);
  const y = gamma(b, rng);
  return d.lo + (range * x) / (x + y);
}

/** The value a prior is centred on, used where one number has to stand for it. */
export function central(d: Dist): number {
  if (d.kind === 'point') return d.value;
  if (d.kind === 'uniform') return (d.lo + d.hi) / 2;
  return d.mode;
}

export function bounds(d: Dist): [number, number] {
  return d.kind === 'point' ? [d.value, d.value] : [d.lo, d.hi];
}

/** Linear-interpolated quantile of an ascending array. */
export function quantile(sorted: number[], p: number): number {
  if (!sorted.length) return NaN;
  const i = (sorted.length - 1) * p;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
}

export interface Band {
  p05: number;
  p50: number;
  p95: number;
}

export function band(values: number[]): Band {
  const s = [...values].sort((a, b) => a - b);
  return { p05: quantile(s, 0.05), p50: quantile(s, 0.5), p95: quantile(s, 0.95) };
}

function ranks(v: number[]): number[] {
  const order = v.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const r = new Array<number>(v.length);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
    for (let k = i; k <= j; k++) r[order[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}

/** Spearman rank correlation, with ties given their average rank. 0 when either side does not vary. */
export function spearman(x: number[], y: number[]): number {
  const a = ranks(x);
  const b = ranks(y);
  const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  for (let i = 0; i < n; i++) {
    sab += (a[i] - ma) * (b[i] - mb);
    saa += (a[i] - ma) ** 2;
    sbb += (b[i] - mb) ** 2;
  }
  return saa === 0 || sbb === 0 ? 0 : sab / Math.sqrt(saa * sbb);
}

export type Draw = Record<string, number>;

export interface Run<O extends string> {
  n: number;
  seed: string;
  /** One array of n values per prior id. */
  inputs: Record<string, number[]>;
  /** One array of n values per output. */
  outputs: Record<O, number[]>;
}

/** Run `model` n times, each on one independent draw from every prior. */
export function monteCarlo<O extends string>(priors: Prior[], model: (draw: Draw) => Record<O, number>, opts: { n?: number; seed?: string } = {}): Run<O> {
  const n = opts.n ?? 2000;
  const seed = opts.seed ?? 'microseasons-v1';
  const rng = makeRng(seed);
  const inputs: Record<string, number[]> = Object.fromEntries(priors.map((p) => [p.id, []]));
  const outputs = {} as Record<O, number[]>;
  for (let i = 0; i < n; i++) {
    const draw: Draw = {};
    for (const p of priors) {
      draw[p.id] = sample(p.dist, rng);
      inputs[p.id].push(draw[p.id]);
    }
    const out = model(draw);
    for (const k of Object.keys(out) as O[]) (outputs[k] ??= []).push(out[k]);
  }
  return { n, seed, inputs, outputs };
}

export interface Driver {
  id: string;
  /** Spearman rank correlation between this input and the output, -1 to 1. */
  rho: number;
}

/** The inputs ranked by how strongly the output follows them. Fixed inputs are left out. */
export function drivers<O extends string>(run: Run<O>, output: O): Driver[] {
  return Object.entries(run.inputs)
    .filter(([, v]) => v.some((x) => x !== v[0]))
    .map(([id, v]) => ({ id, rho: spearman(v, run.outputs[output]) }))
    .sort((a, b) => Math.abs(b.rho) - Math.abs(a.rho));
}

/** The draw of every prior at its central value: the model's single 'best guess' run. */
export function centralDraw(priors: Prior[]): Draw {
  return Object.fromEntries(priors.map((p) => [p.id, central(p.dist)]));
}
