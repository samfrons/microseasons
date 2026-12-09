import { band, central, centralDraw, drivers, makeRng, monteCarlo, quantile, sample, spearman, type Prior } from '@/lib/bio/uncertainty';

const prior = (id: string, dist: Prior['dist']): Prior => ({ id, label: id, unit: '', dist, evidence: 'assumed', basis: '', refs: [] });

describe('makeRng', () => {
  it('repeats exactly for the same seed and differs for another', () => {
    const a = makeRng('x');
    const b = makeRng('x');
    const c = makeRng('y');
    const va = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(va);
    expect([c(), c(), c()]).not.toEqual(va);
    for (const v of va) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('sample', () => {
  const rng = makeRng('sample');
  it('keeps PERT draws inside their bounds with the mean near (lo + 4 mode + hi) / 6', () => {
    const d = { kind: 'pert', lo: 2, mode: 5, hi: 14 } as const;
    const v = Array.from({ length: 20000 }, () => sample(d, rng));
    expect(Math.min(...v)).toBeGreaterThanOrEqual(2);
    expect(Math.max(...v)).toBeLessThanOrEqual(14);
    expect(v.reduce((a, b) => a + b, 0) / v.length).toBeCloseTo((2 + 20 + 14) / 6, 1);
  });
  it('spreads uniform draws evenly', () => {
    const v = Array.from({ length: 20000 }, () => sample({ kind: 'uniform', lo: 10, hi: 20 }, rng));
    expect(v.reduce((a, b) => a + b, 0) / v.length).toBeCloseTo(15, 1);
  });
  it('returns a point as itself', () => {
    expect(sample({ kind: 'point', value: 7 }, rng)).toBe(7);
    expect(central({ kind: 'point', value: 7 })).toBe(7);
  });
});

describe('quantile and band', () => {
  it('interpolates between neighbours', () => {
    expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([10, 20], 0.05)).toBeCloseTo(10.5, 12);
  });
  it('orders its three percentiles', () => {
    const b = band([5, 1, 4, 2, 3]);
    expect(b.p05).toBeLessThan(b.p50);
    expect(b.p50).toBeLessThan(b.p95);
  });
});

describe('spearman', () => {
  it('is 1 for any rising relation, -1 for a falling one, 0 for a constant', () => {
    expect(spearman([1, 2, 3, 4], [1, 8, 27, 64])).toBeCloseTo(1, 12);
    expect(spearman([1, 2, 3, 4], [9, 7, 3, 1])).toBeCloseTo(-1, 12);
    expect(spearman([1, 2, 3, 4], [5, 5, 5, 5])).toBe(0);
  });
  it('gives ties their average rank', () => {
    expect(spearman([1, 1, 2, 2], [1, 1, 2, 2])).toBeCloseTo(1, 12);
  });
});

describe('monteCarlo', () => {
  const priors = [prior('a', { kind: 'uniform', lo: 0, hi: 10 }), prior('b', { kind: 'uniform', lo: 0, hi: 1 }), prior('k', { kind: 'point', value: 2 })];
  const model = (d: Record<string, number>) => ({ y: d.a * d.k + d.b });
  it('is repeatable and returns one value per run for every input and output', () => {
    const r1 = monteCarlo(priors, model, { n: 500, seed: 's' });
    const r2 = monteCarlo(priors, model, { n: 500, seed: 's' });
    expect(r1.outputs.y).toEqual(r2.outputs.y);
    expect(r1.outputs.y).toHaveLength(500);
    expect(r1.inputs.a).toHaveLength(500);
  });
  it('ranks the input that matters first and leaves fixed inputs out', () => {
    const d = drivers(monteCarlo(priors, model, { n: 1000, seed: 's' }), 'y');
    expect(d.map((x) => x.id)).toEqual(['a', 'b']);
    expect(d[0].rho).toBeGreaterThan(0.95);
  });
  it('centralDraw runs the model at every mode', () => {
    expect(model(centralDraw(priors)).y).toBe(10.5);
  });
});
