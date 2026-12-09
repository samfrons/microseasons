import { LEAF_KO, MIN_YEARS, airClimate, calendarAnalysis, closureRecord, cycleSoil, mudAnalysis, placeAnalysis, soilClimate, thinnestAirYears, trimmed, SOIL_EARLY, SOIL_LATE } from '../analysis';
import { observatory, placeKeys } from '../observatory';

describe('analysis inputs', () => {
  it.each(placeKeys)('has 72 soil temperatures for %s in the cycle and at both ends of the record', (key) => {
    expect(cycleSoil(key)).toHaveLength(72);
    for (const span of [SOIL_EARLY, SOIL_LATE]) {
      const c = soilClimate(key, span);
      expect(c).toHaveLength(72);
      expect(c.every((v) => v !== null && v > -15 && v < 40)).toBe(true);
    }
  });

  it.each(placeKeys)('builds an air climate for %s from at least the minimum of years', (key) => {
    const c = airClimate(key);
    expect(c).toHaveLength(72);
    expect(c.filter((v) => v !== null).length).toBeGreaterThan(60);
    expect(thinnestAirYears(key)).toBeLessThanOrEqual(30);
    if (thinnestAirYears(key) >= MIN_YEARS) expect(c.every((v) => v !== null)).toBe(true);
  });
});

describe('mudAnalysis', () => {
  it.each(placeKeys)('gives %s a cycle, two ends and a year-by-year record', (key) => {
    const m = mudAnalysis(key);
    expect(m.cycle.kos).toHaveLength(72);
    expect(m.cycle.mean.p05).toBeLessThan(m.cycle.mean.p95);
    expect(m.cycle.mean.p95).toBeLessThan(0.5);
    expect(m.years.length).toBeGreaterThan(40);
    expect(m.years[0].year).toBe(SOIL_EARLY[0]);
    for (const y of m.years) if (y.awake !== null) expect(y.awake).toBeLessThanOrEqual(72);
    expect(m.cycle.jensen.yearly).not.toBeNull();
    expect(Math.abs(m.cycle.jensen.yearly! - 1)).toBeLessThan(0.15);
  });

  it('keeps the warm place awake for longer than the cold ones', () => {
    expect(mudAnalysis('kyoto').cycle.awakeCentral).toBeGreaterThan(mudAnalysis('berlin').cycle.awakeCentral);
  });

  it('returns the same object for the same place', () => {
    expect(mudAnalysis('berlin')).toBe(mudAnalysis('berlin'));
  });
});

describe('calendarAnalysis', () => {
  it('is the same conditioned room wherever it stands', () => {
    const a = calendarAnalysis('berlin', 'gallery');
    const b = calendarAnalysis('kyoto', 'gallery');
    expect(a.power).toEqual(b.power);
  });

  it.each(placeKeys)('models an unheated hall at %s', (key) => {
    const h = calendarAnalysis(key, 'hall');
    expect(h.kos).toHaveLength(72);
    expect(h.power.p50).toBeGreaterThan(0);
    expect(h.power.p50).toBeLessThan(calendarAnalysis(key, 'gallery').power.p50);
  });
});

describe('closureRecord', () => {
  it('exists only for a place that is a closed mine', () => {
    for (const key of placeKeys) {
      const p = observatory.places[key];
      expect(closureRecord(key) === null).toBe(!(p.kind === 'mine' && p.closed));
    }
  });

  it('splits the Marl pixel at the year the pit closed', () => {
    const c = closureRecord('marl')!;
    expect(c.closedYear).toBe(2015);
    expect(c.years[0].year).toBe(2000);
    expect(c.years.filter((y) => y.ndvi !== null).length).toBeGreaterThan(20);
    for (const y of c.years) if (y.ndvi !== null) expect(y.ndvi).toBeGreaterThan(0), expect(y.ndvi).toBeLessThan(1);
    expect(c.before).not.toBeNull();
    expect(c.after).not.toBeNull();
    expect(LEAF_KO[0]).toBeLessThan(LEAF_KO[1]);
  });
});

describe('placeAnalysis', () => {
  it('trims what it sends to the page to four decimals', () => {
    expect(trimmed({ a: 0.123456, b: [1.000049, null], c: 'x' })).toEqual({ a: 0.1235, b: [1, null], c: 'x' });
    const json = JSON.stringify(placeAnalysis('marl'));
    expect(/\d\.\d{5,}/.test(json)).toBe(false);
    expect(json.length).toBeLessThan(40_000);
  });
});
