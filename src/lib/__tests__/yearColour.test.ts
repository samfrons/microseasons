import { PAGE_STOPS, yearColour, yearRgb } from '@/lib/yearColour';

describe('the colour of the year', () => {
  it('meets its stops and closes the year', () => {
    expect(yearRgb(0)).toEqual([0xe6, 0xee, 0xf1]);
    expect(yearRgb(33)).toEqual([0x37, 0x75, 0x4a]);
    expect(yearRgb(72)).toEqual(yearRgb(0));
    expect(PAGE_STOPS[0][1]).toBe(PAGE_STOPS[PAGE_STOPS.length - 1][1]);
  });
  it('gives every microseason a colour', () => {
    for (let ko = 1; ko <= 72; ko++) expect(yearColour(ko)).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
    expect(yearColour(10, 0.5)).toMatch(/^rgba\(.*0\.5\)$/);
  });
});
