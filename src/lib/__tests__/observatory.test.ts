import { coverage, lookFor, modelVoltage, observatory, placeKeys, RELIABILITY, V_PLATEAU, voltageBand, type Look } from '@/lib/observatory';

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
  it('is zero in frozen ground and never above the plateau', () => {
    expect(modelVoltage(-4)).toBe(0);
    expect(V_PLATEAU).toBe(0.35);
    for (let t = 0; t <= 50; t += 1) expect(modelVoltage(t)).toBeLessThanOrEqual(V_PLATEAU);
  });
  it('reaches the plateau at the optimum and falls by a factor of 1.6 per 10 °C below it', () => {
    expect(modelVoltage(30)).toBeCloseTo(0.35, 3);
    expect(modelVoltage(20)).toBeCloseTo(0.35 / 1.6, 3);
    expect(modelVoltage(10)).toBeCloseTo(0.35 / 1.6 / 1.6, 3);
  });
  it('carries a range that contains the best guess and is the same every time', () => {
    const b = voltageBand(12);
    expect(b.p05).toBeLessThan(modelVoltage(12));
    expect(b.p95).toBeGreaterThan(modelVoltage(12));
    expect(voltageBand(12)).toEqual(b);
    expect(voltageBand(-2)).toEqual({ p05: 0, p50: 0, p95: 0 });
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
