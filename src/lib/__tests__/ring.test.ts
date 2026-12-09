import { density, ringPanels, pictureFiles } from '@/lib/ring';

describe('ring panels', () => {
  for (const place of ['berlin', 'leipzig', 'kyoto'] as const) {
    it(`${place}: 72 panels, each with a picture and a bounded density`, () => {
      const ps = ringPanels(place);
      expect(ps).toHaveLength(72);
      const files = pictureFiles(place);
      for (const p of ps) {
        expect(p.picture).toBeGreaterThanOrEqual(0);
        expect(p.picture).toBeLessThan(files.length);
        expect(p.green).toBeGreaterThanOrEqual(0);
        expect(p.green).toBeLessThanOrEqual(1);
        expect(p.clear).toBeLessThanOrEqual(p.passes);
        if (p.ndvi !== null) expect(p.greenMeasured).toBe(true);
        if (p.clear === 0) expect(p.ndvi).toBeNull();
      }
    });
  }
  it('maps greenness to density monotonically', () => {
    expect(density(0.05)).toBe(0);
    expect(density(0.45)).toBeCloseTo(0.5);
    expect(density(0.95)).toBe(1);
  });
});
