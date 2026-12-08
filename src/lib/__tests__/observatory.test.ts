import { coverage, lookFor, modelVoltage, observatory, placeKeys, RELIABILITY, type Look } from '@/lib/observatory';

const looks: Look[] = [
  { window: '2025-02-02', day: '2025-02-03', ndvi: 0.55, reliability: 0 },
  { window: '2025-02-18', day: '2025-03-03', ndvi: 0.51, reliability: 1 },
  { window: '2025-03-06', day: '2025-03-10', ndvi: 0.2, reliability: 3 },
  { window: '2025-03-22', day: null, ndvi: null, reliability: -1 },
];

describe('lookFor', () => {
  it('finds a usable look whose day falls inside the span', () => {
    const r = lookFor(looks, '2025-03-01', '2025-03-05');
    expect(r.inSpan?.day).toBe('2025-03-03');
    expect(r.blocked).toBeNull();
  });

  it('reports no look, and the nearest usable one with its distance in days', () => {
    const r = lookFor(looks, '2025-02-09', '2025-02-13');
    expect(r.inSpan).toBeNull();
    expect(r.nearest?.look.day).toBe('2025-02-03');
    expect(r.nearest?.days).toBe(-6);
  });

  it('does not count a cloudy look as seeing the ground, but names it', () => {
    const r = lookFor(looks, '2025-03-08', '2025-03-12');
    expect(r.inSpan).toBeNull();
    expect(r.blocked?.reliability).toBe(3);
    expect(RELIABILITY[3]).toMatch(/cloud/i);
  });
});

describe('modelVoltage', () => {
  it('is zero in frozen ground and never above the assumed plateau', () => {
    expect(modelVoltage(-4)).toBe(0);
    expect(modelVoltage(40)).toBeLessThanOrEqual(0.35);
  });
  it('halves for every 10 degrees below 25', () => {
    expect(modelVoltage(15)).toBeCloseTo(0.175, 3);
  });
});

describe('the shipped data', () => {
  it('holds 72 spans per place, in order, each with model values', () => {
    for (const key of placeKeys) {
      const p = observatory.places[key];
      expect(p.spans).toHaveLength(72);
      expect(p.spans.map((s) => s.id)).toEqual(Array.from({ length: 72 }, (_, i) => i + 1));
      for (const s of p.spans) expect(typeof s.tMean).toBe('number');
    }
  });
  it('counts fewer usable satellite looks than microseasons', () => {
    for (const key of placeKeys) {
      const c = coverage(observatory.places[key]);
      expect(c).toBeGreaterThan(0);
      expect(c).toBeLessThan(72);
    }
  });
});
