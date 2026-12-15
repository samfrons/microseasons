import { loadArea } from '@/lib/scales';
import { BASE, SEDIMENTS, bandLitres, strata, type Strata } from '@/lib/strata';

describe('contour base', () => {
  for (const place of ['berlin', 'leipzig', 'kyoto'] as const) {
    let s: Strata;
    beforeAll(async () => {
      await loadArea(place);
      s = strata(place);
    });
    it(`${place}: every band has a channel and the bands rise in order`, () => {
      expect(s.range).toHaveLength(SEDIMENTS.length);
      expect(s.band).toHaveLength(s.n * s.rows);
      s.share.forEach((x) => expect(x).toBeGreaterThan(0.02));
      for (let b = 1; b < s.range.length; b++) expect(s.range[b][0]).toBeGreaterThanOrEqual(s.range[b - 1][0]);
      expect(s.range[0][0]).toBeCloseTo(s.lo, 3);
    });
    it(`${place}: walls separate every pair of different bands`, () => {
      const { n, rows, band, wall } = s;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < n - 1; i++) {
          const k = j * n + i;
          if (!wall[k] && !wall[k + 1]) expect(band[k]).toBe(band[k + 1]);
          if (j < rows - 1 && !wall[k] && !wall[k + n]) expect(band[k]).toBe(band[k + n]);
        }
      for (let i = 0; i < n; i++) expect(wall[i] && wall[(rows - 1) * n + i]).toBeTruthy();
      for (let j = 0; j < rows; j++) expect(wall[j * n] && wall[j * n + n - 1]).toBeTruthy();
    });
    it(`${place}: the sediment fits in the base`, () => {
      const mud = s.share.reduce((t, _, b) => t + bandLitres(s, b).mud, 0);
      expect(mud).toBeGreaterThan(0.5);
      expect(mud).toBeLessThan((BASE.w * BASE.h * BASE.cavity) / 1e6);
    });
  }
});
