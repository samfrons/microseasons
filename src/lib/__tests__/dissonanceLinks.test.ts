import { bySlug } from '@/lib/dissonance';
import { PLACE_VIEWS, makerHref, placeViewOf, recordsBehind } from '@/lib/dissonanceLinks';

describe('links between the research notes and the calendar maker', () => {
  it('names only records that exist, under the name on their own page', () => {
    const wrong = PLACE_VIEWS.filter((v) => bySlug(v.slug)?.name !== v.name).map((v) => v.slug);
    expect(wrong).toEqual([]);
  });

  it('gives a record one view at most', () => {
    const slugs = PLACE_VIEWS.map((v) => v.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('points only at parts the maker carries, and finds the way back from each', () => {
    for (const v of PLACE_VIEWS) {
      expect(makerHref(v.part)).toMatch(/^\/generate#(ties|moved|records)$/);
      expect(recordsBehind(v.part)).toContain(v);
      expect(placeViewOf(v.slug)).toBe(v);
    }
    expect(placeViewOf('no-such-record')).toBeUndefined();
  });

  it('says of every view what it cannot show', () => {
    // Each sets this project's modelled working beside someone else's finding: the limit has to be in the sentence.
    for (const v of PLACE_VIEWS) expect(v.text).toMatch(/cannot show|not the|does not show/);
  });
});
