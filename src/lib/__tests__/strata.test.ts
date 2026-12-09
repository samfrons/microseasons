import { SEDIMENTS, SIDE, TABLE, bandLitres, cellsFor, sectionKg, strata } from '@/lib/strata';

describe('contour table', () => {
  for (const place of ['berlin', 'leipzig', 'kyoto'] as const) {
    const s = strata(place, cellsFor('beside'));
    it(`${place}: every band has a channel and the bands rise in order`, () => {
      expect(s.range).toHaveLength(SEDIMENTS.length);
      s.share.forEach((x) => expect(x).toBeGreaterThan(0.03));
      for (let b = 1; b < s.range.length; b++) expect(s.range[b][0]).toBeGreaterThanOrEqual(s.range[b - 1][0]);
      expect(s.range[0][0]).toBeCloseTo(s.lo, 3);
    });
    it(`${place}: walls separate every pair of different bands`, () => {
      const { n, band, wall } = s;
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n - 1; i++) {
          const k = j * n + i;
          if (!wall[k] && !wall[k + 1]) expect(band[k]).toBe(band[k + 1]);
          if (j < n - 1 && !wall[k] && !wall[k + n]) expect(band[k]).toBe(band[k + n]);
        }
      for (let i = 0; i < n; i++) expect(wall[i] && wall[(n - 1) * n + i] && wall[i * n] && wall[i * n + n - 1]).toBeTruthy();
    });
    it(`${place}: volumes fit the table`, () => {
      for (const pair of ['below', 'beside'] as const) {
        const g = strata(place, cellsFor(pair));
        const side = SIDE[pair];
        const mud = g.share.reduce((t, _, b) => t + bandLitres(g, b, side).mud, 0);
        expect(mud).toBeGreaterThan(1);
        expect(mud).toBeLessThan((side * side * TABLE.cavity) / 1e6);
        expect(sectionKg(g, side)).toBeGreaterThan(10);
        expect(sectionKg(g, side)).toBeLessThan(70);
      }
    });
  }
});
