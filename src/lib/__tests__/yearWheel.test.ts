import { dayOfYear, seasonOf, wheelSegments, segmentIndexFor } from '../yearWheel';

describe('year wheel geometry', () => {
  const segs = wheelSegments();

  it('has one arc per kō', () => {
    expect(segs).toHaveLength(72);
  });

  it('counts days from 1 January', () => {
    expect(dayOfYear(1, 1)).toBe(0);
    expect(dayOfYear(2, 4)).toBe(34);
    expect(dayOfYear(12, 31)).toBe(364);
  });

  it('fills the circle with no gaps or overlaps', () => {
    const total = segs.reduce((s, x) => s + x.span, 0);
    expect(total).toBeCloseTo(360, 5);
    segs.forEach((s) => expect(s.span).toBeGreaterThan(0));
  });

  it('starts the year of kō at Risshun (4 Feb), about 34° round from the top', () => {
    expect(segs[0].id).toBe(1);
    expect(segs[0].start).toBeCloseTo((34 / 365) * 360, 5);
  });

  it('groups kō into four seasons of eighteen', () => {
    expect(seasonOf(1)).toBe('spring');
    expect(seasonOf(19)).toBe('summer');
    expect(seasonOf(37)).toBe('autumn');
    expect(seasonOf(72)).toBe('winter');
    (['spring', 'summer', 'autumn', 'winter'] as const).forEach((s) =>
      expect(segs.filter((x) => x.season === s)).toHaveLength(18)
    );
  });

  it('finds the kō for a date, including across new year', () => {
    expect(segs[segmentIndexFor(new Date(2026, 1, 4))].id).toBe(1);
    expect(segs[segmentIndexFor(new Date(2026, 0, 2))].season).toBe('winter');
    expect(segs[segmentIndexFor(new Date(2026, 11, 6))].id).toBe(
      segs.find((s) => s.start <= (339 / 365) * 360 && (339 / 365) * 360 < s.start + s.span)!.id
    );
  });
});
