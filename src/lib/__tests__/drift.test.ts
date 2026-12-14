import { AUTUMN, CHERRY_POINTS, SPRING, cherryDrift, cherryRunning, frostSeasons, inSeasons, lifeCalendar, median, middle, signDrift, thornDrift, warmthDrift, warmthShifts } from '@/lib/drift';
import { history } from '@/lib/history';

const meta = { key: 't', place: 'Nowhere', sign: 'A made-up sign', by: 'A test' };
const years = (from: number, to: number, doy: number | null) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, doy] as [number, number | null]);

describe('how far a sign has moved', () => {
  it('finds the middle of a span and refuses a thin one', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(middle(years(1900, 1929, 100), [1900, 1929])).toMatchObject({ doy: 100, n: 30 });
    expect(middle(years(1900, 1905, 100), [1900, 1929])).toBeNull();
    // Years without a record are left out, never counted as a day.
    expect(middle([...years(1900, 1919, null), ...years(1920, 1929, 90)], [1900, 1929])).toMatchObject({ doy: 90, n: 10 });
  });

  it('says earlier, later and unchanged', () => {
    const pts = [...years(1900, 1929, 110), ...years(1970, 1999, 95)];
    expect(signDrift(meta, pts, [1900, 1929], [1970, 1999])!.days).toBe(-15);
    expect(signDrift(meta, pts, [1970, 1999], [1900, 1929])!.days).toBe(15);
    expect(signDrift(meta, pts, [1900, 1929], [1900, 1929])!.days).toBe(0);
    expect(signDrift(meta, pts, [1900, 1929], [1940, 1969])).toBeNull();
    expect(inSeasons(-15)).toBeCloseTo(-2.96, 1);
  });

  it('reads the real records', () => {
    const c = cherryDrift()!;
    expect(CHERRY_POINTS[0][0]).toBe(812);
    expect(c.then.n).toBeGreaterThan(200);
    expect(c.days).toBeLessThan(-5);
    expect(c.now.ko).toBeLessThan(c.then.ko);
    for (const p of ['berlin', 'leipzig'] as const) expect(thornDrift(p)!.days).toBeLessThan(-7);
    const run = cherryRunning();
    expect(run.length).toBeGreaterThan(900);
    expect(run.every((r) => r.doy > 80 && r.doy < 130)).toBe(true);
  });

  it('gives no warmth answer where a station cannot fill both spans', () => {
    expect(warmthShifts(history.berlin)).toHaveLength(72);
    expect(warmthDrift('berlin', 'Berlin', SPRING)!.days).toBeLessThan(0);
    expect(warmthDrift('berlin', 'Berlin', AUTUMN)!.days).toBeGreaterThan(0);
    expect(warmthDrift('marl', 'Marl', SPRING)).toBeNull();
    expect(frostSeasons('marl')).toBeNull();
    const f = frostSeasons('berlin')!;
    expect(f.then.length).toBeGreaterThan(f.now.length);
  });

  it('lays out what people recorded across the 72 seasons', () => {
    const rows = lifeCalendar('berlin');
    expect(rows).toHaveLength(5);
    for (const r of rows) {
      expect(r.counts).toHaveLength(72);
      expect(r.total).toBe(r.counts.reduce((a, b) => a + b, 0));
      expect(r.peak).toBeGreaterThanOrEqual(1);
    }
  });
});
