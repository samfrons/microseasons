import { areas, SCALES, usableShare, elevationAt, startupVoltage, daysToPlateau } from '@/lib/scales';
import { modelVoltage } from '@/lib/observatory';

describe('area grids', () => {
  for (const key of ['berlin', 'leipzig', 'kyoto'] as const) {
    const a = areas[key];
    it(`${key}: holds four square satellite looks and an elevation grid`, () => {
      expect(a.looks).toHaveLength(4);
      for (const l of a.looks) {
        expect(l.ndvi).toHaveLength(a.n * a.n);
        expect(l.rel).toHaveLength(a.n * a.n);
        for (const v of l.ndvi) expect(v).toBeGreaterThanOrEqual(-1), expect(v).toBeLessThanOrEqual(100);
      }
      expect(a.elev).toHaveLength(a.elevN * a.elevN);
      expect(a.km).toBeGreaterThan(10);
    });
  }
  it('shows cloud taking most of Kyoto in June and none of Berlin', () => {
    expect(usableShare(areas.kyoto.looks[1])).toBeLessThan(0.5);
    expect(usableShare(areas.berlin.looks[1])).toBe(1);
  });
  it('reads elevation between grid points and at the corners', () => {
    const a = areas.kyoto;
    expect(a.elevKm).toBeGreaterThan(a.km);
    expect(elevationAt(a, 0.5, 0.5)).toBeCloseTo((a.elev[31 * 64 + 31] + a.elev[31 * 64 + 32] + a.elev[32 * 64 + 31] + a.elev[32 * 64 + 32]) / 4, 0);
    const mid = elevationAt(a, 0.5, 0.5);
    expect(mid).toBeGreaterThan(Math.min(...a.elev) - 1);
    expect(mid).toBeLessThan(Math.max(...a.elev) + 1);
  });
  it('names what each scale is', () => {
    expect(SCALES.map((s) => s.kind)).toEqual(['Measured', 'Measured', 'Measured', 'Witnessed', 'Model', 'Illustration', 'Model', 'Illustration']);
  });
});

describe('startupVoltage', () => {
  it('stays at zero in frozen soil', () => {
    expect(startupVoltage(-2, 30)).toBe(0);
    expect(daysToPlateau(-2)).toBeNull();
  });
  it('rises day by day and never passes the plateau', () => {
    let last = 0;
    for (let d = 0; d <= 60; d++) {
      const v = startupVoltage(18, d);
      expect(v).toBeGreaterThanOrEqual(last);
      expect(v).toBeLessThanOrEqual(modelVoltage(18) + 1e-9);
      last = v;
    }
    expect(startupVoltage(25, 60)).toBeCloseTo(modelVoltage(25), 3);
  });
  it('starts more slowly in cold soil', () => {
    expect(daysToPlateau(8) as number).toBeGreaterThan((daysToPlateau(25) as number) * 2);
    expect(startupVoltage(daysToPlateau(20) === null ? 0 : 20, daysToPlateau(20) as number)).toBeCloseTo(0.9 * modelVoltage(20), 3);
  });
});
