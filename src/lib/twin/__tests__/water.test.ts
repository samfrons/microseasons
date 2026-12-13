import { LEVEL_MAX, LEVEL_MIN, dayLength, waterFor } from '../water';

const all = Array.from({ length: 72 }, (_, i) => waterFor(i + 1));
const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
// Microseason 1 starts on 4 February: 61 to 72 run from early December to early February, 28 to 39 from late June to late August.
const winter = all.slice(60, 72);
const summer = all.slice(27, 39);

describe('waterFor', () => {
  it('gives one result for each of the 72 microseasons', () => {
    expect(all).toHaveLength(72);
    for (const w of all) {
      expect(w.colour).toMatch(/^#[0-9a-f]{6}$/i);
      expect(w.deep).toMatch(/^#[0-9a-f]{6}$/i);
      expect(w.words.length).toBeGreaterThan(3);
    }
  });

  it('keeps every value in range', () => {
    for (const w of all) {
      for (const v of [w.density, w.bubbles]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
      expect(w.level).toBeGreaterThanOrEqual(LEVEL_MIN);
      expect(w.level).toBeLessThanOrEqual(LEVEL_MAX);
    }
  });

  it('uses the full spread of the year', () => {
    expect(Math.min(...all.map((w) => w.density))).toBe(0);
    expect(Math.max(...all.map((w) => w.density))).toBe(1);
    expect(Math.max(...all.map((w) => w.bubbles))).toBe(1);
    expect(Math.min(...all.map((w) => w.level))).toBeCloseTo(LEVEL_MIN, 3);
    expect(Math.max(...all.map((w) => w.level))).toBeCloseTo(LEVEL_MAX, 3);
  });

  it('is thinner and stiller in winter than in summer', () => {
    expect(mean(winter.map((w) => w.density))).toBeLessThan(mean(summer.map((w) => w.density)) - 0.4);
    expect(mean(winter.map((w) => w.bubbles))).toBeLessThan(mean(summer.map((w) => w.bubbles)) - 0.4);
  });

  it('has no bubbles when the mean air temperature is at or below freezing', () => {
    for (const w of all) if (w.basis.airC <= 0) expect(w.bubbles).toBe(0);
    expect(all.filter((w) => w.bubbles === 0).length).toBeGreaterThan(3);
  });

  it('gives at least 30 visibly different panels', () => {
    const q = (x: number) => Math.round(x * 10);
    const looks = new Set(all.map((w) => `${w.colour}|${q(w.density)}|${q((w.level - LEVEL_MIN) / (LEVEL_MAX - LEVEL_MIN))}|${q(w.bubbles)}`));
    expect(looks.size).toBeGreaterThanOrEqual(30);
  });

  it('is the same every time', () => {
    expect(Array.from({ length: 72 }, (_, i) => waterFor(i + 1))).toEqual(all);
  });

  it('refuses a microseason outside 1 to 72', () => {
    expect(() => waterFor(0)).toThrow(RangeError);
    expect(() => waterFor(73)).toThrow(RangeError);
  });
});

describe('dayLength', () => {
  it('gives Berlin about 7.6 hours at midwinter and 16.8 at midsummer', () => {
    expect(dayLength('2025-12-21', 52.47)).toBeCloseTo(7.6, 0);
    expect(dayLength('2025-06-21', 52.47)).toBeCloseTo(16.8, 0);
  });
});
