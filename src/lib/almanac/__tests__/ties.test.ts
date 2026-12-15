/**
 * @jest-environment node
 */
import { MAX_ZOOM, TERRAIN_LINES, WARMING_COLOURS, WARMING_EDGES, WHOLE_MAP, clampView, drift, isMoved, onPlate, panBy, terrainBand, terrainColour, tieMatches, warmingBand, zoomAbout } from '../tiesDraw';
import { BAND, MIN_BIRDS, MIN_HERE, band, bearing, changeOver, compass, distanceKm, followsSummer, median, oneSeasonOnly, regionsOf, rimAngles, uneven, type Count, type Followed } from '../ties';

const bird = (name: string, count: number): Count => ({ name, english: name, count });

describe('birds that are here for half the year', () => {
  it('keeps those recorded in one season and all but absent in the other, the most recorded first', () => {
    const summer = [bird('Swift', 90), bird('Blackbird', 300), bird('Swallow', 150), bird('Stray', MIN_HERE - 1), bird('Chiffchaff', 100)];
    const winter = [bird('Blackbird', 280), bird('Chiffchaff', 5), bird('Swift', 0)];
    expect(oneSeasonOnly(summer, winter).map((b) => b.name)).toEqual(['Swallow', 'Chiffchaff', 'Swift']);
  });

  it('searches a strip of longitudes either side, kept on the map', () => {
    expect(band(13.4)).toEqual([13 - BAND, 13 + BAND]);
    expect(band(170)).toEqual([110, 180]);
    expect(band(-150)).toEqual([-180, -90]);
  });
});

describe('the regions they point to', () => {
  const followed = (over: Partial<Followed> & { name: string }): Followed => ({ bird: bird(over.name, 100), season: 'jun-aug', total: 1000, countries: [], sameSeason: [], ...over });

  it('adds up shares, so a bird spread over many countries counts for no more than one found in one', () => {
    const r = regionsOf(
      [
        followed({ name: 'Shrike', countries: [{ code: 'ZA', count: 800 }, { code: 'NA', count: 50 }] }),
        followed({ name: 'Flycatcher', countries: [{ code: 'ZA', count: 600 }, { code: 'KE', count: 200 }] }),
        followed({ name: 'Wheatear', countries: [{ code: 'KE', count: 400 }] }),
      ],
      'DE',
    );
    expect(r.map((x) => x.code)).toEqual(['ZA', 'KE']);
    expect(r[0].weight).toBeCloseTo(1.4);
    expect(r[0].travellers.map((t) => t.name)).toEqual(['Shrike', 'Flycatcher']);
    // Namibia holds 5 % of one bird: too little to count.
    expect(r.some((x) => x.code === 'NA')).toBe(false);
  });

  it(`needs ${MIN_BIRDS} birds for a region, and never ties a place to its own country`, () => {
    const r = regionsOf(
      [
        followed({ name: 'Stray', countries: [{ code: 'BR', count: 900 }] }),
        followed({ name: 'A', countries: [{ code: 'DE', count: 500 }, { code: 'ES', count: 500 }] }),
        followed({ name: 'B', countries: [{ code: 'DE', count: 500 }, { code: 'ES', count: 500 }] }),
      ],
      'DE',
    );
    expect(r.map((x) => x.code)).toEqual(['ES']);
  });

  it('leaves out a bird that is recorded there just as much in the season it is here', () => {
    const resident = followed({ name: 'Babbler', countries: [{ code: 'TH', count: 500 }], sameSeason: [{ code: 'TH', count: 450 }] });
    const migrant = followed({ name: 'Shrike', countries: [{ code: 'TH', count: 500 }], sameSeason: [{ code: 'TH', count: 20 }] });
    const other = followed({ name: 'Warbler', countries: [{ code: 'TH', count: 500 }], sameSeason: [] });
    expect(regionsOf([resident, migrant, other], 'SG')[0].travellers.map((t) => t.name).sort()).toEqual(['Shrike', 'Warbler']);
  });

  it('measures that against all bird records there, because birdwatchers have seasons too', () => {
    // Three times as many records of everything in the other season: a bird with three times as many is no traveller.
    const allBirds = { 'dec-feb': { TH: 3_000_000 }, 'jun-aug': { TH: 1_000_000 } };
    const resident = followed({ name: 'Babbler', countries: [{ code: 'TH', count: 600 }], sameSeason: [{ code: 'TH', count: 200 }] });
    const a = followed({ name: 'Shrike', countries: [{ code: 'TH', count: 600 }], sameSeason: [{ code: 'TH', count: 10 }] });
    const b = followed({ name: 'Warbler', countries: [{ code: 'TH', count: 600 }], sameSeason: [{ code: 'TH', count: 10 }] });
    expect(regionsOf([resident, a, b], 'SG')[0].travellers).toHaveLength(3);
    expect(regionsOf([resident, a, b], 'SG', allBirds)[0].travellers.map((t) => t.name).sort()).toEqual(['Shrike', 'Warbler']);
  });
});

describe('which way a seasonal bird goes', () => {
  it('follows the summer, north or south of the equator', () => {
    // Berlin's swallows are in South Africa in December; its bramblings are in Finland in June.
    expect(followsSummer('jun-aug', 52, -26)).toBe(true);
    expect(followsSummer('dec-feb', 52, 62)).toBe(true);
    // Cape Town's waders are in Sweden in June.
    expect(followsSummer('dec-feb', -34, 59)).toBe(true);
    // A forest bird seen in Singapore in June and in India in December has not flown north for the winter.
    expect(followsSummer('jun-aug', 1, 26)).toBe(false);
  });
});

describe('where and how far', () => {
  const berlin = { latitude: 52.47, longitude: 13.4 };
  it('gives distance and direction over the ground', () => {
    const pretoria = { latitude: -25.5, longitude: 28.25 };
    expect(distanceKm(berlin, pretoria)).toBeGreaterThan(8700);
    expect(distanceKm(berlin, pretoria)).toBeLessThan(9000);
    expect(compass(bearing(berlin, pretoria))).toBe('south');
    expect(compass(bearing(berlin, { latitude: 61, longitude: 25 }))).toBe('north-east');
    expect(compass(359)).toBe('north');
    expect(median([5, 1, 9])).toBe(5);
    expect(median([1, 3])).toBe(2);
  });

  it('moves the numbers on the rim apart without changing their order', () => {
    const placed = rimAngles([231, 233, 28, 167]);
    expect(Math.abs(placed[1] - placed[0])).toBeGreaterThanOrEqual(13.9);
    expect(placed[0]).toBeLessThan(placed[1]);
    expect(placed[2]).toBeCloseTo(28);
    expect(placed[3]).toBeCloseTo(167);
  });

  it('spreads a crowd of numbers that all lie the same way, also across north', () => {
    const placed = rimAngles([358, 356, 356, 352, 343, 224]);
    const crowd = placed.slice(0, 5).map((a) => (a > 180 ? a - 360 : a)).sort((a, b) => a - b);
    for (let i = 1; i < crowd.length; i += 1) expect(crowd[i] - crowd[i - 1]).toBeGreaterThanOrEqual(13.9);
    // The crowd stays centred on where it was, and the one far from it does not move.
    expect((crowd[0] + crowd[4]) / 2).toBeCloseTo(-7, 0);
    expect(placed[5]).toBeCloseTo(224);
  });
});

describe('how the weeks of a journey have changed', () => {
  // A northern year, 1.5 °C warmer all through: spring comes earlier.
  const then = Array.from({ length: 72 }, (_, i) => 10 - 10 * Math.cos((2 * Math.PI * (i + 3)) / 72));
  const warmer = { then, now: then.map((t) => t + 1.5) };

  it('averages the spans that start in those months', () => {
    const spring = changeOver(warmer, [3, 4, 5]);
    expect(spring.warming).toBeCloseTo(1.5, 1);
    expect(spring.days).toBeLessThan(-5);
    expect(changeOver(warmer, [9, 10, 11]).days).toBeGreaterThan(5);
  });

  it('gives no days where the year is too even, and says how unevenly two ends have warmed', () => {
    const flat = { then: Array(72).fill(26), now: Array(72).fill(26.4) };
    const there = changeOver(flat, [3, 4, 5]);
    expect(there).toEqual({ warming: 0.4, days: null });
    expect(uneven({ here: changeOver(warmer, [3, 4, 5]), there })).toBeCloseTo(1.1, 1);
    expect(uneven({ here: null, there })).toBeNull();
  });
});

describe('the bands of the warming view', () => {
  // How light a colour looks, 0 (black) to 1 (white).
  const light = (hex: string) => (0.2126 * parseInt(hex.slice(1, 3), 16) + 0.7152 * parseInt(hex.slice(3, 5), 16) + 0.0722 * parseInt(hex.slice(5, 7), 16)) / 255;

  it('puts each warming in the band between its two edges', () => {
    expect(WARMING_COLOURS).toHaveLength(WARMING_EDGES.length + 1);
    expect(warmingBand(-9)).toBe(0);
    expect(warmingBand(-1)).toBe(1);
    expect(warmingBand(-0.01)).toBe(2);
    expect(warmingBand(0)).toBe(3);
    expect(warmingBand(0.6)).toBe(4);
    expect(warmingBand(2.99)).toBe(8);
    expect(warmingBand(3)).toBe(9);
    expect(warmingBand(9)).toBe(9);
  });

  it('is palest at no change and darkens steadily either way, so it reads without telling hues apart', () => {
    const zero = warmingBand(0);
    for (let i = zero + 1; i < WARMING_COLOURS.length; i += 1) expect(light(WARMING_COLOURS[i])).toBeLessThan(light(WARMING_COLOURS[i - 1]));
    for (let i = zero - 1; i >= 0; i -= 1) expect(light(WARMING_COLOURS[i])).toBeLessThan(light(WARMING_COLOURS[i + 1]));
  });
});

describe('the colours of the terrain view', () => {
  const light = ([r, g, b]: number[]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  it('darkens the sea with depth and tells sea from land at the coast', () => {
    const depths = [-10, -200, -1000, -3000, -5000, -8000].map((h) => light(terrainColour(h)));
    for (let i = 1; i < depths.length; i += 1) expect(depths[i]).toBeLessThan(depths[i - 1]);
    const [, , seaBlue] = terrainColour(-1);
    const [, , landBlue] = terrainColour(1);
    expect(seaBlue).toBeGreaterThan(landBlue + 60);
    expect(terrainColour(9000)).toEqual([255, 255, 255]);
  });

  it('counts the steps of height, with the coast as one of them', () => {
    expect(terrainBand(-9000)).toBe(0);
    expect(terrainBand(-1)).toBe(TERRAIN_LINES.indexOf(0));
    expect(terrainBand(0)).toBe(TERRAIN_LINES.indexOf(0) + 1);
    expect(terrainBand(9000)).toBe(TERRAIN_LINES.length);
  });
});

describe('cause and effect along a tie', () => {
  const end = (warming: number, days: number | null) => ({ warming, days });

  it('counts the gap in days where both ends can be dated, and says which end runs ahead', () => {
    // Spring 8 days earlier here, 3 days later there: 11 days apart, and the place is the one ahead.
    expect(drift({ here: end(1.3, -8), there: end(0.3, 3) })).toEqual({ by: 'days', here: -8, there: 3, gap: 11, apart: true, lead: 'here' });
    expect(drift({ here: end(1.6, 10), there: end(1.9, 10) })).toMatchObject({ by: 'days', gap: 0, apart: false, lead: null });
    expect(drift({ here: end(1, 2), there: end(1, -2) })).toMatchObject({ gap: 4, apart: false, lead: 'there' });
  });

  it('falls back to the warming where one end has no season clear enough to date', () => {
    expect(drift({ here: end(1.3, -8), there: end(0.7, null) })).toEqual({ by: 'warming', here: 1.3, there: 0.7, gap: 0.6, apart: true, lead: 'here' });
    expect(drift({ here: end(0.4, null), there: end(0.7, null) })).toMatchObject({ by: 'warming', gap: 0.3, apart: false, lead: 'there' });
  });

  it('says nothing where the weather at an end could not be read', () => {
    expect(drift({ here: null, there: end(1, 1) })).toBeNull();
  });
});

describe('narrowing the ties to what a reader asks for', () => {
  const bird = (english: string | null, name: string) => ({ english, name, here: 10, share: 0.5 });
  const spain = { region: 'Spain', bearing: 225, season: 'jun-aug' as const, travellers: [bird('Osprey', 'Pandion haliaetus'), bird(null, 'Motacilla alba')], here: { warming: 1.3, days: -8 }, there: { warming: 1, days: -8 } };
  const finland = { region: 'Finland', bearing: 45, season: 'dec-feb' as const, travellers: [bird('Brambling', 'Fringilla montifringilla')], here: { warming: 1.6, days: 10 }, there: { warming: 0.2, days: -2 } };
  const unread = { ...spain, region: 'Côte d’Ivoire', here: null, there: null };

  it('finds a tie by its region, its direction or a bird, in any case and without accents', () => {
    expect(tieMatches(spain, 'SPAIN', [])).toBe(true);
    expect(tieMatches(spain, 'osprey', [])).toBe(true);
    expect(tieMatches(spain, 'motacilla', [])).toBe(true);
    expect(tieMatches(spain, 'south-west', [])).toBe(true);
    expect(tieMatches(spain, 'spain osprey', [])).toBe(true);
    expect(tieMatches(spain, 'spain brambling', [])).toBe(false);
    expect(tieMatches(unread, 'cote', [])).toBe(true);
    expect(tieMatches(spain, '   ', [])).toBe(true);
  });

  it('narrows by when the birds are here and by whether the ends are out of step', () => {
    expect(tieMatches(spain, '', ['summer'])).toBe(true);
    expect(tieMatches(spain, '', ['winter'])).toBe(false);
    expect(tieMatches(spain, '', ['summer', 'winter'])).toBe(true);
    expect(tieMatches(finland, '', ['apart'])).toBe(true);
    expect(tieMatches(spain, '', ['apart'])).toBe(false);
    expect(tieMatches(spain, '', ['together'])).toBe(true);
    expect(tieMatches(finland, '', ['winter', 'together'])).toBe(false);
    expect(tieMatches(finland, 'brambling', ['winter', 'apart'])).toBe(true);
  });

  it('counts a tie whose weather was not read as neither in nor out of step', () => {
    expect(tieMatches(unread, '', ['apart'])).toBe(false);
    expect(tieMatches(unread, '', ['together'])).toBe(false);
    expect(tieMatches(unread, '', [])).toBe(true);
  });
});

describe('zooming and moving the map', () => {
  const near = (a: [number, number], b: [number, number]) => {
    expect(a[0]).toBeCloseTo(b[0], 9);
    expect(a[1]).toBeCloseTo(b[1], 9);
  };
  /** The part of the map drawn at a point of the plate. */
  const under = (v: { k: number; x: number; y: number }, q: [number, number]): [number, number] => [0.5 + (q[0] - 0.5 - v.x) / v.k, 0.5 + (q[1] - 0.5 - v.y) / v.k];

  it('draws the whole map unmoved at the start', () => {
    near(onPlate(WHOLE_MAP, 0.2, 0.7), [0.2, 0.7]);
    expect(isMoved(WHOLE_MAP)).toBe(false);
  });

  it('keeps the part of the map under the pointer in place while zooming in and out', () => {
    const q: [number, number] = [0.62, 0.41];
    const before = under(WHOLE_MAP, q);
    const v = zoomAbout(WHOLE_MAP, 2.5, q);
    expect(v.k).toBe(2.5);
    near(onPlate(v, before[0], before[1]), q);
    const back = zoomAbout(v, 1.7, q);
    near(onPlate(back, before[0], before[1]), q);
  });

  it('brings the part of the map under one point to another in a pinch that moves', () => {
    const from: [number, number] = [0.45, 0.5];
    const to: [number, number] = [0.5, 0.55];
    const p = under(WHOLE_MAP, from);
    near(onPlate(zoomAbout(WHOLE_MAP, 3, from, to), p[0], p[1]), to);
  });

  it('never zooms out past the whole map or in past the limit', () => {
    expect(zoomAbout(WHOLE_MAP, 0.3, [0.5, 0.5])).toEqual(WHOLE_MAP);
    expect(zoomAbout(WHOLE_MAP, 40, [0.5, 0.5]).k).toBe(MAX_ZOOM);
    expect(clampView({ k: NaN, x: 0, y: 0 }).k).toBe(1);
  });

  it('cannot be moved at all at the whole map, and zoomed in only as far as keeps the plate covered', () => {
    expect(panBy(WHOLE_MAP, 0.3, -0.2)).toEqual({ k: 1, x: 0, y: 0 });
    const v = panBy({ k: 2, x: 0, y: 0 }, 5, 5);
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(0.5, 9);
    // Every point of the plate's edge still has map under it.
    for (let a = 0; a < 360; a += 15) {
      const q: [number, number] = [0.5 + 0.5 * Math.cos((a * Math.PI) / 180), 0.5 + 0.5 * Math.sin((a * Math.PI) / 180)];
      const m = under(v, q);
      expect(Math.hypot(m[0] - 0.5, m[1] - 0.5)).toBeLessThanOrEqual(0.5 + 1e-9);
    }
  });

  it('pulls the map back over the plate when zooming out from a moved view', () => {
    const v = zoomAbout({ k: 4, x: 1.4, y: 0 }, 1.5, [0.9, 0.5]);
    expect(Math.hypot(v.x, v.y)).toBeLessThanOrEqual(0.25 + 1e-9);
    expect(isMoved(zoomAbout(v, 1, [0.5, 0.5]))).toBe(false);
  });
});
