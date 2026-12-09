import { CEU, CHERRY, asSeasons, blackthorn, ceuAt, dateOfDoy, koOfDoy, monthOfKo, signFor, thornFit } from '@/lib/deeptime';
import { microseasons } from '@/data/microseasons';

describe('long records', () => {
  it('places days in their microseason', () => {
    expect(koOfDoy(35)).toBe(1); // 4 February
    expect(koOfDoy(34)).toBe(72);
    expect(koOfDoy(1)).toBeGreaterThanOrEqual(65);
    for (const m of microseasons) {
      const d = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m.startDate.month - 1] + m.startDate.day;
      expect(koOfDoy(d)).toBe(m.id);
      expect(koOfDoy(d + 2)).toBe(m.id);
    }
    expect(monthOfKo(1)).toBe(1);
    expect(dateOfDoy(105)).toBe('15 April');
  });

  it('reads the Kyoto cherry record', () => {
    expect(CHERRY[0]).toBe(812);
    const s = signFor('kyoto', 812);
    expect(s.kind).toBe('observed');
    expect(s.doy).toBe(92);
    expect(s.now.doy).toBeGreaterThan(90);
    expect(s.now.doy).toBeLessThan(105);
    // A year with no diary falls back on its neighbours and says so.
    const gap = [1700, 1701, 1702, 1703, 1704, 1705, 1706, 1707].map((y) => signFor('kyoto', y)).find((x) => x.kind !== 'observed');
    if (gap) expect(['window', 'none']).toContain(gap.kind);
    expect(signFor('kyoto', 2020).kind).toBe('none');
    expect(signFor('kyoto', 700).kind).toBe('none');
  });

  it('never calls an inferred blackthorn date observed', () => {
    for (const place of ['berlin', 'leipzig'] as const) {
      const f = thornFit(place);
      expect(f.n).toBeGreaterThan(30);
      expect(f.slope).toBeLessThan(0); // warmer springs, earlier flowers
      expect(f.slope).toBeGreaterThan(-15);
      const old = signFor(place, 1700);
      expect(old.kind).toBe('inferred');
      expect(old.spread!).toBeGreaterThanOrEqual(f.resid);
      expect(old.doy!).toBeGreaterThan(60);
      expect(old.doy!).toBeLessThan(160);
      expect(signFor(place, 1400).kind).toBe('none');
      const y = blackthorn[place].from + blackthorn[place].doy.findIndex((d) => d !== null);
      expect(signFor(place, y).kind).toBe('observed');
    }
  });

  it('keeps the reconstruction apart from the instruments', () => {
    expect(ceuAt(1600, 3)!.kind).toBe('documents');
    expect(ceuAt(1600, 3)!.se).toBeGreaterThan(0);
    expect(ceuAt(1950, 3)!.kind).toBe('instruments');
    expect(ceuAt(CEU.to + 1, 3)).toBeNull();
    expect(asSeasons(10)).toBeCloseTo(1.97, 1);
  });
});
