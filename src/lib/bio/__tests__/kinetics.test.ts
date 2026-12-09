import { coarsen, jensenRatio, monod, q10Factor, temperatureFactor } from '@/lib/bio/kinetics';

const c = { minC: 2, optC: 30, maxC: 45 };

describe('temperatureFactor (cardinal temperature model)', () => {
  it('is exactly 1 at the optimum and 0 at and beyond the outer cardinals', () => {
    expect(temperatureFactor(30, c)).toBeCloseTo(1, 12);
    expect(temperatureFactor(2, c)).toBe(0);
    expect(temperatureFactor(45, c)).toBe(0);
    expect(temperatureFactor(-5, c)).toBe(0);
    expect(temperatureFactor(60, c)).toBe(0);
  });
  it('rises to the optimum and falls after it, staying within 0 and 1', () => {
    let last = 0;
    for (let t = 2.5; t <= 30; t += 0.5) {
      const f = temperatureFactor(t, c);
      expect(f).toBeGreaterThanOrEqual(last);
      expect(f).toBeLessThanOrEqual(1);
      last = f;
    }
    for (let t = 30.5; t < 45; t += 0.5) {
      const f = temperatureFactor(t, c);
      expect(f).toBeLessThanOrEqual(last);
      last = f;
    }
  });
  it('matches the value worked by hand from the published equation', () => {
    // T = 16: (16-45)(16-2)^2 / ((30-2) * ((30-2)(16-30) - (30-45)(30+2-32))) = -5684 / -10976
    expect(temperatureFactor(16, c)).toBeCloseTo(5684 / 10976, 12);
  });
  it('returns 0 for cardinals that are out of order rather than a nonsense curve', () => {
    expect(temperatureFactor(20, { minC: 30, optC: 20, maxC: 40 })).toBe(0);
  });
});

describe('q10Factor', () => {
  it('halves per 10 °C below the reference and never exceeds 1', () => {
    expect(q10Factor(25)).toBe(1);
    expect(q10Factor(15)).toBeCloseTo(0.5, 12);
    expect(q10Factor(5)).toBeCloseTo(0.25, 12);
    expect(q10Factor(35)).toBe(1);
  });
});

describe('monod', () => {
  it('is half at the half-saturation constant and zero with no substrate', () => {
    expect(monod(3, 3)).toBe(0.5);
    expect(monod(0, 3)).toBe(0);
  });
});

describe('jensenRatio', () => {
  const f = (t: number) => temperatureFactor(t, c);
  it('is 1 when the temperature never changes', () => {
    expect(jensenRatio([12, 12, 12], f)).toBeCloseTo(1, 12);
  });
  it('is below 1 on the cold limb, where the curve bends upward: the mean sells a cold year short', () => {
    expect(jensenRatio([3, 5, 7, 9, 11], f)).toBeLessThan(1);
  });
  it('is above 1 around the optimum, where the curve bends downward: the mean flatters a warm year', () => {
    expect(jensenRatio([24, 27, 30, 33, 36], f)).toBeGreaterThan(1);
  });
  it('is null when the stepped response is zero', () => {
    expect(jensenRatio([-4, -2], f)).toBeNull();
  });
});

describe('coarsen', () => {
  it('turns 72 steps into 12 means of six', () => {
    const v = Array.from({ length: 72 }, (_, i) => i);
    const m = coarsen(v, 12);
    expect(m).toHaveLength(12);
    expect(m[0]).toBe(2.5);
    expect(m[11]).toBe(68.5);
  });
});
