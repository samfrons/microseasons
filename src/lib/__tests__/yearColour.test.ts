import { YEAR_STOPS, yearColour, yearRgb } from '@/lib/yearColour';

describe('the colour of the year', () => {
  it('meets its stops and closes the year', () => {
    expect(yearRgb(0)).toEqual([0xb9, 0xc6, 0xcb]);
    expect(yearRgb(29)).toEqual([0x4f, 0x8f, 0x58]);
    expect(yearRgb(72)).toEqual(yearRgb(0));
    expect(YEAR_STOPS[0][1]).toBe(YEAR_STOPS[YEAR_STOPS.length - 1][1]);
  });
  it('gives every microseason a colour', () => {
    for (let ko = 1; ko <= 72; ko++) expect(yearColour(ko)).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
    expect(yearColour(10, 0.5)).toMatch(/^rgba\(.*0\.5\)$/);
  });
});
