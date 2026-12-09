import { BASE, DECADE_ROOT, climate, history, mean, moment, pictureFor, runningMean, seasonShift, tempSeries, theilSen, type PlaceHistory } from '@/lib/history';
import type { PlaceKey } from '@/lib/place';
import fs from 'fs';
import path from 'path';

const KEYS: PlaceKey[] = ['berlin', 'leipzig', 'kyoto'];

/** A made-up place: a sine year that is `warm` degrees warmer from 1991 on. */
function fake(warm: number): PlaceHistory {
  const from = 1950;
  const row = (y: number) => Array.from({ length: 72 }, (_, k) => 10 - 10 * Math.cos((2 * Math.PI * (k - 4)) / 72) + (y >= 1991 ? warm : 0));
  const temp = Array.from({ length: 2025 - from + 1 }, (_, i) => row(from + i));
  const blank = temp.map((r) => r.map(() => null));
  return { station: { id: 'x', name: 'x', km: 0 }, from, to: 2025, temp, rain: blank, snow: blank, soil: { from: 1981, temp: [] }, future: { from: 2000, to: 2044, models: 7, lo: [], mid: [], hi: [] }, green: { from: 2000, v: [] }, records: { from: 2008, n: [] }, pictures: [] };
}

describe('arithmetic', () => {
  it('means only what exists', () => {
    expect(mean([1, null, 3])).toBe(2);
    expect(mean([null])).toBeNull();
  });
  it('smooths and leaves gaps where too little is known', () => {
    expect(runningMean([1, 1, 1, 1, 1], 3)).toEqual([1, 1, 1, 1, 1]);
    expect(runningMean([null, null, null, 4], 3)[1]).toBeNull();
  });
  it('finds a trend that one wild year does not move', () => {
    const pts = Array.from({ length: 30 }, (_, i) => ({ x: 1990 + i, y: i === 12 ? 40 : 5 + 0.03 * i }));
    expect(theilSen(pts) as number).toBeCloseTo(0.03, 3);
    expect(theilSen(pts.slice(0, 5))).toBeNull();
  });
});

describe('season shift', () => {
  it('reads an earlier spring and a later autumn from uniform warming', () => {
    const h = fake(1.5);
    const spring = seasonShift(h, 16);
    const autumn = seasonShift(h, 52);
    expect(spring?.warming).toBeCloseTo(1.5); // 1996 to 2025 is wholly warm, 1961 to 1990 wholly not
    expect(spring?.days as number).toBeLessThan(-3);
    expect(autumn?.days as number).toBeGreaterThan(3);
  });
  it('declines to answer at the top and bottom of the year', () => {
    const h = fake(1.5);
    expect(seasonShift(h, 40)?.days).toBeNull();
    expect(seasonShift(h, 4)?.days).toBeNull();
  });
  it('is zero when nothing changed', () => {
    expect(seasonShift(fake(0), 16)?.days).toBeCloseTo(0);
  });
});

describe('the real records', () => {
  it('start when each instrument did', () => {
    expect(history.berlin.from).toBeLessThanOrEqual(1932);
    expect(history.leipzig.from).toBeLessThan(1900);
    expect(history.kyoto.from).toBeLessThanOrEqual(1952);
    for (const k of KEYS) {
      const h = history[k];
      expect(h.temp).toHaveLength(h.to - h.from + 1);
      expect(h.green.from).toBe(2000);
      expect(h.future.mid).toHaveLength(Math.max(0, h.future.to - h.future.from + 1));
      for (const row of h.temp) expect(row).toHaveLength(72);
    }
  });
  it('have a base period, a plausible year and a summer warmer than winter', () => {
    for (const k of KEYS) {
      const h = history[k];
      const winter = climate(h, 72) as number;
      const summer = climate(h, 35) as number;
      expect(summer - winter).toBeGreaterThan(12);
      expect(tempSeries(h, 35).filter((s) => s.v !== null).length).toBeGreaterThan(60);
    }
  });
  it('keep projections inside their own range and close to the station where they overlap', () => {
    for (const k of KEYS) {
      const h = history[k];
      for (let i = 0; i < h.future.mid.length; i++) for (let j = 0; j < 72; j++) {
        expect(h.future.lo[i][j]).toBeLessThanOrEqual(h.future.mid[i][j]);
        expect(h.future.hi[i][j]).toBeGreaterThanOrEqual(h.future.mid[i][j]);
      }
      if (!h.future.mid.length) continue;
      const y = 2005;
      const station = mean(Array.from({ length: 30 }, (_, i) => h.temp[1991 + i - h.from][34])) as number;
      expect(Math.abs(h.future.mid[y - h.future.from][34] - station)).toBeLessThan(1.5);
    }
  });
  it('describe a measured year, a projected year and a year before the satellites', () => {
    const h = history.berlin;
    const a = moment(h, 30, 2020);
    expect(a.kind).toBe('measured');
    expect(a.lo).toBeNull();
    expect(h.future.mid.length).toBeGreaterThan(0);
    const b = moment(h, 30, 2040);
    expect(b.kind).toBe('projected');
    expect(b.rain).toBeNull();
    expect(b.lo as number).toBeLessThanOrEqual(b.temp as number);
    const c = moment(h, 30, 1950);
    expect(c.green).toBeNull();
    expect(c.records).toBeNull();
    expect(c.soilT).toBeNull();
    expect(c.anomaly).toBeCloseTo((c.temp as number) - (climate(h, 30, BASE) as number));
  });
  it('have every decade picture on disk and none where none was taken', () => {
    for (const k of KEYS) {
      for (const p of history[k].pictures) expect(fs.existsSync(path.join(process.cwd(), 'public', DECADE_ROOT, p.file))).toBe(true);
      expect(pictureFor(history[k], 1960)).toBeNull();
      expect(pictureFor(history[k], 2040)).toBeNull();
      expect(pictureFor(history[k], 1996)).not.toBeNull();
    }
  });
});
