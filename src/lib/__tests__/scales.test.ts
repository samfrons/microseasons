import { areas, areaLoaded, loadArea, SCALES, usableShare, usableLandShare, elevationAt, startupVoltage, daysToPlateau, pixelAt, groundAt, sitePixel, inSquare, settledShare } from '@/lib/scales';
import { modelVoltage, placeKeys } from '@/lib/observatory';

describe('ground records, one file per place', () => {
  it('has Berlin from the start and the others only once they are fetched', async () => {
    expect(areaLoaded('berlin')).toBe(true);
    expect(areas.berlin.km).toBeGreaterThan(10);
    expect(areaLoaded('marl')).toBe(false);
    expect(() => areas.marl).toThrow(/not loaded/);
    const marl = await loadArea('marl');
    expect(areaLoaded('marl')).toBe(true);
    expect(areas.marl).toBe(marl);
    // The order of the places does not depend on which were fetched first.
    expect(Object.keys(areas)).toEqual([...placeKeys]);
  });
});

describe('area grids', () => {
  beforeAll(() => Promise.all(placeKeys.map(loadArea)));
  for (const key of ['berlin', 'leipzig', 'kyoto'] as const) {
    it(`${key}: holds four satellite looks and an elevation grid`, () => {
      const a = areas[key];
      expect(a.looks).toHaveLength(4);
      for (const l of a.looks) {
        expect(l.ndvi).toHaveLength(a.n * a.cols);
        expect(l.rel).toHaveLength(a.n * a.cols);
        for (const v of l.ndvi) expect(v).toBeGreaterThanOrEqual(-100), expect(v).toBeLessThanOrEqual(100);
      }
      expect(a.elev).toHaveLength(a.elevN * a.elevN);
      expect(a.km).toBeGreaterThan(10);
    });
  }
  it('shows cloud taking most of Kyoto in June and none of Berlin', () => {
    expect(usableShare(areas.kyoto, areas.kyoto.looks[1])).toBeLessThan(0.5);
    expect(usableShare(areas.berlin, areas.berlin.looks[1])).toBe(1);
  });
  it('reads elevation between grid points and at the corners', () => {
    const a = areas.kyoto;
    expect(a.elevKm).toBeGreaterThan(a.km);
    const n = a.elevN;
    const h = n / 2;
    expect(elevationAt(a, 0.5, 0.5)).toBeCloseTo((a.elev[(h - 1) * n + h - 1] + a.elev[(h - 1) * n + h] + a.elev[h * n + h - 1] + a.elev[h * n + h]) / 4, 0);
    const mid = elevationAt(a, 0.5, 0.5);
    expect(mid).toBeGreaterThan(Math.min(...a.elev) - 1);
    expect(mid).toBeLessThan(Math.max(...a.elev) + 1);
  });
  it('puts the satellite pixels where they lie on the ground', () => {
    for (const key of ['berlin', 'leipzig', 'kyoto', 'marl'] as const) {
      const a = areas[key];
      // The site is in the middle pixel of the block, and the block covers the whole north-up square.
      expect(pixelAt(a, 0, 0)).toBe(Math.floor(a.n / 2) * a.cols + Math.floor(a.cols / 2));
      const half = a.km * 500 - 1;
      for (const [e, n] of [[-half, half], [half, half], [half, -half], [-half, -half]]) expect(pixelAt(a, e, n)).not.toBeNull();
      // Rows run east-west; columns lean east going north, by the longitude times the sine of the latitude.
      const [e0, n0] = groundAt(a, 10, 10);
      const [e1, n1] = groundAt(a, 11, 10);
      const [e2, n2] = groundAt(a, 10, 9);
      expect(n1).toBeCloseTo(n0, 6);
      expect(e1 - e0).toBeCloseTo(a.cellM, 6);
      expect(n2 - n0).toBeCloseTo(a.cellM, 6);
      expect((e2 - e0) / a.cellM).toBeCloseTo(a.lean, 6);
      expect(sitePixel(a)).toHaveLength(4);
      // As many pixels as fit the square by area, whatever their lean.
      const fit = ((a.km * 1000) / a.cellM) ** 2;
      expect(inSquare(a).length).toBeGreaterThan(fit * 0.97);
      expect(inSquare(a).length).toBeLessThan(fit * 1.03);
    }
    // 13.4 degrees east at 52.5 north leans about 10 degrees; 135.8 east at 35 north about 54.
    expect((Math.atan(areas.berlin.lean) * 180) / Math.PI).toBeCloseTo(10.5, 0);
    expect((Math.atan(areas.kyoto.lean) * 180) / Math.PI).toBeCloseTo(53.7, 0);
  });
  it('reads colonisation off the start-up curve', () => {
    expect(settledShare(-2, 30)).toBeCloseTo(0.02, 6);
    expect(settledShare(25, 0)).toBeCloseTo(0.02, 6);
    expect(settledShare(25, 30)).toBeGreaterThan(0.99);
    expect(settledShare(10, 14)).toBeLessThan(settledShare(25, 14));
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

  it('knows the sea at Wainscott: flat at zero, blank to the satellite, and left out of the share of land seen', () => {
    const a = areas.wainscott;
    expect(a.sea).toBe(true);
    expect(Math.min(...a.elev)).toBe(0);
    expect(a.lean).toBeLessThan(0);
    for (const look of a.looks) {
      expect(usableShare(a, look)).toBeLessThan(0.7);
      expect(usableLandShare(a, look)).toBeGreaterThan(0.85);
    }
    for (const k of ['berlin', 'leipzig', 'kyoto', 'marl'] as const) expect(areas[k].sea).toBeUndefined();
  });
});
