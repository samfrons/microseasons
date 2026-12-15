/**
 * @jest-environment node
 */
import { dayLength, koppen, markers, summarise, type Daily } from '../climate';
import { hexToLab, inkOn, isHex, labToHex, spanColours, FALLBACK_DESIGN } from '../colour';
import { makeCalendar, rewriteCalendar, PASSES } from '../make';
import { costOf, entryScanner, type Draft, type Writers } from '../models';
import { peakOf, seasonalFrom } from '../nature';
import { readPlace } from '../portrait';
import { rewordPrompt, writePrompt } from '../prompts';
import { sheet } from '../sheet';
import { SPANS, SPAN_DAYS, dayOfYear, monthDay, spanOfDate, spanRange } from '../spans';
import { isKept, type CalendarPlan, type MakeEvent, type Portrait, type Season, type SpanClimate } from '../types';

describe('the 72 spans', () => {
  it('cover every day of the year exactly once', () => {
    const days = SPAN_DAYS.flat().sort((a, b) => a - b);
    expect(days).toHaveLength(365);
    expect(new Set(days).size).toBe(365);
    expect(SPANS).toHaveLength(72);
  });
  it('start on 4 February and place dates in the right span', () => {
    expect(SPANS[0].dates).toBe('4–8 Feb');
    expect(spanOfDate(2, 4)).toBe(1);
    expect(spanOfDate(2, 3)).toBe(72);
    expect(spanOfDate(2, 29)).toBe(spanOfDate(2, 28));
    expect(monthDay(dayOfYear(12, 31))).toEqual({ month: 12, day: 31 });
  });
  it('runs a range over the turn of the cycle', () => {
    expect(spanRange(71, 2)).toEqual([71, 72, 1, 2]);
    expect(spanRange(5, 5)).toEqual([5]);
  });
});

describe('climate', () => {
  it('gives twelve hours at the equator and a long June day in Berlin', () => {
    expect(dayLength(0, 100)).toBeCloseTo(12, 0);
    expect(dayLength(52.5, dayOfYear(6, 21))).toBeGreaterThan(16.5);
    expect(dayLength(52.5, dayOfYear(12, 21))).toBeLessThan(8);
    expect(dayLength(80, dayOfYear(6, 21))).toBe(24);
    expect(dayLength(-80, dayOfYear(6, 21))).toBe(0);
  });
  it('classifies known climates', () => {
    // Berlin, Singapore, Cairo, Oaxaca (dry winter although April is dry too), Perth (dry summer, southern hemisphere).
    expect(koppen([0.6, 1.4, 4.8, 8.9, 14.3, 17.1, 19.2, 18.9, 14.5, 9.7, 4.7, 2], [42, 33, 41, 37, 54, 69, 56, 58, 45, 37, 44, 55], 52.5).code).toBe('Cfb');
    expect(koppen([26.5, 27.1, 27.5, 28, 28.3, 28.3, 27.9, 27.9, 27.6, 27.6, 27, 26.4], [235, 113, 174, 151, 167, 136, 155, 154, 163, 156, 258, 318], 1.3).code).toBe('Af');
    expect(koppen([14, 15, 17.6, 21.5, 24.9, 27, 28, 28, 26, 23.3, 18.9, 15], [5, 4, 4, 1, 1, 0, 0, 0, 0, 1, 4, 6], 30).code).toBe('BWh');
    expect(koppen([14.9, 16.5, 19, 20.5, 21.1, 18.7, 17.9, 17.8, 17.4, 16.5, 15.3, 14.6], [9, 4.4, 12.5, 29.3, 77.2, 200.8, 118.3, 170.9, 196.6, 118.3, 21.5, 10.5], 17).code).toBe('Cwb');
    expect(koppen([24.5, 24.9, 23, 19.7, 16.2, 13.9, 13, 13.4, 14.6, 16.6, 19.6, 22.4], [10, 13, 19, 44, 118, 177, 170, 135, 80, 52, 22, 13], -32).code).toBe('Csa');
  });

  // A made-up northern place: cold January, warm July, a dry first half and a wet second half.
  const daily = {} as Daily;
  for (const f of ['T2M', 'T2M_MAX', 'T2M_MIN', 'PRECTOTCORR', 'RH2M', 'WS2M', 'ALLSKY_SFC_SW_DWN', 'SNODP'] as const) daily[f] = {};
  for (let y = 2020; y <= 2021; y += 1) {
    for (let d = 0; d < 365; d += 1) {
      const { month, day } = monthDay(d);
      const stamp = `${y}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`;
      const t = 10 - 14 * Math.cos((2 * Math.PI * (d - 15)) / 365);
      daily.T2M[stamp] = t;
      daily.T2M_MAX[stamp] = t + 5;
      daily.T2M_MIN[stamp] = t - 5;
      daily.PRECTOTCORR[stamp] = d > 180 && d < 300 ? 6 : 0;
      daily.RH2M[stamp] = 70;
      daily.WS2M[stamp] = 3;
      daily.ALLSKY_SFC_SW_DWN[stamp] = d === 40 ? -999 : 14.4;
      daily.SNODP[stamp] = t < -2 ? 5 : 0;
    }
  }
  const c = summarise(daily, 50, 120.4, 2020, 2021);

  it('averages daily values per span and ignores missing ones', () => {
    expect(c.spans).toHaveLength(72);
    expect(c.elevation).toBe(120);
    expect(c.spans.every((s) => s.sun === 4)).toBe(true);
    expect(c.yearRain).toBe(6 * 119);
    const jan = c.spans[spanOfDate(1, 15) - 1];
    const jul = c.spans[spanOfDate(7, 16) - 1];
    expect(jan.t).toBeLessThan(-3);
    expect(jan.frost).toBe(1);
    expect(jan.snow).toBe(5);
    expect(jul.t).toBeGreaterThan(23);
    expect(jul.frost).toBe(0);
    expect(jul.rain).toBeGreaterThan(25);
  });
  it('finds the turning points', () => {
    const by = Object.fromEntries(c.markers.map((m) => [m.key, m.span]));
    // The curve bottoms out on 16 January and peaks half a year later; rounding may pick the neighbouring span.
    expect(Math.abs(by.coldest - spanOfDate(1, 16))).toBeLessThanOrEqual(1);
    expect(Math.abs(by.warmest - spanOfDate(7, 17))).toBeLessThanOrEqual(1);
    // Rain falls from 1 July to 27 October; a span with a single wet day at either edge does not count.
    expect([spanOfDate(7, 1), spanOfDate(7, 1) + 1]).toContain(by['rains-begin']);
    expect([spanOfDate(10, 27) - 1, spanOfDate(10, 27)]).toContain(by['rains-end']);
    // Frost returns in autumn and ends in spring, whichever way the span numbers run.
    expect(SPANS[by['first-frost'] - 1].fromMonth).toBeGreaterThanOrEqual(10);
    expect(SPANS[by['last-frost'] - 1].fromMonth).toBeLessThanOrEqual(5);
    expect(by['longest-day']).toBe(spanOfDate(6, 21));
    expect(by['shortest-day']).toBe(spanOfDate(12, 21));
  });
  it('reports no frost, snow or rainy season where there is none', () => {
    const flat: SpanClimate[] = Array.from({ length: 72 }, (_, i) => ({ id: i + 1, t: 27, lo: 24, hi: 31, rain: 30, wet: 0.6, frost: 0, hot: 0.9, snow: 0, humid: 80, wind: 2, sun: 5, light: 12.1 }));
    const keys = markers(flat).map((m) => m.key);
    expect(keys).not.toContain('first-frost');
    expect(keys).not.toContain('first-snow');
    expect(keys).not.toContain('rains-begin');
    expect(keys).not.toContain('longest-day');
    expect(keys).not.toContain('heat');
  });
});

describe('sightings', () => {
  it('places a peak and the weeks around it in spans', () => {
    const weeks: Record<string, number> = {};
    for (let w = 1; w <= 53; w += 1) weeks[String(w)] = 0;
    Object.assign(weeks, { '15': 4, '16': 12, '17': 20, '18': 11, '19': 3 });
    const p = peakOf(weeks)!;
    expect(p.peak).toBe(spanOfDate(4, 26));
    expect(SPANS[p.from - 1].fromMonth).toBe(4);
    expect(p.to).toBeGreaterThanOrEqual(p.peak);
    expect(peakOf({})).toBeNull();
  });
  it('wraps a peak at the turn of the year', () => {
    const p = peakOf({ '51': 5, '52': 9, '1': 8, '2': 4 })!;
    expect([spanOfDate(12, 27), spanOfDate(1, 3)]).toContain(p.peak);
  });
  it('keeps the species that bunch in a month and drops the ones seen all year', () => {
    const taxon = (id: number, name: string) => ({ id, name, rank: 'species', iconic_taxon_name: id === 1 ? 'Plantae' : 'Aves', preferred_common_name: name });
    const months = Array.from({ length: 12 }, (_, i) => ({
      total_results: 2,
      results: [
        { count: 20, taxon: taxon(2, 'sparrow') },
        ...(i === 3 ? [{ count: 15, taxon: taxon(1, 'cherry') }] : []),
        ...(i === 5 ? [{ count: 2, taxon: taxon(3, 'rare bird') }] : []),
      ],
    }));
    const out = seasonalFrom(months, new Map([[2, 240]]));
    expect(out.map((s) => s.name)).toEqual(['cherry']);
    expect(out[0]).toMatchObject({ month: 4, group: 'plant', count: 15 });
    expect(out[0].lift).toBeGreaterThan(5);
  });
});

describe('colours', () => {
  it('round-trips a colour and picks readable ink', () => {
    expect(labToHex(hexToLab('#3a7f5c'))).toBe('#3a7f5c');
    expect(inkOn('#f7f5ef')).toBe('#0b0b0b');
    expect(inkOn('#1f3b2d')).toBe('#ffffff');
    expect(isHex('#12ab9F')).toBe(true);
    expect(isHex('teal')).toBe(false);
  });
  it('runs 72 colours through the four quarter colours', () => {
    const colours = spanColours(FALLBACK_DESIGN, null);
    expect(colours).toHaveLength(72);
    expect(colours.every(isHex)).toBe(true);
    // The middle of each quarter is that quarter's colour (to within rounding).
    const near = (a: string, b: string) => hexToLab(a).every((v, i) => Math.abs(v - hexToLab(b)[i]) < 0.02);
    expect(near(colours[8], FALLBACK_DESIGN.quarters[0])).toBe(true);
    expect(near(colours[44], FALLBACK_DESIGN.quarters[2])).toBe(true);
  });
});

describe('reading the answer as it arrives', () => {
  it('hands over each finished entry, whatever the chunking', () => {
    const json = JSON.stringify({ seasons: [{ id: 1, name: 'A {brace} "quote"', line: 'x' }, { id: 2, name: 'B\\', line: 'y}' }] });
    for (const size of [1, 3, 7, 1000]) {
      const got: unknown[] = [];
      const feed = entryScanner((j) => got.push(JSON.parse(j)));
      for (let i = 0; i < json.length; i += size) feed(json.slice(i, i + size));
      expect(got).toEqual([{ id: 1, name: 'A {brace} "quote"', line: 'x' }, { id: 2, name: 'B\\', line: 'y}' }]);
    }
  });
  it('prices a run', () => {
    expect(costOf([{ model: 'claude-opus-5-5', input: 1_000_000, output: 100_000 }, { model: 'claude-haiku-5-5', input: 0, output: 1_000_000 }])).toBe(6.5);
  });
});

const portrait: Portrait = {
  place: { name: 'Testville', region: 'North', country: 'Nowhere', countryCode: 'DE', latitude: 50, longitude: 10 },
  language: { code: 'de', name: 'German' },
  spans: SPANS,
  climate: null,
  nature: {
    source: 'iNaturalist research-grade records',
    radiusKm: 15,
    species: 300,
    seasonal: [
      { taxonId: 1, name: 'Prunus avium', local: 'Vogelkirsche', english: 'Wild Cherry', group: 'plant', count: 40, lift: 5, month: 4, peak: 16, from: 15, to: 17 },
      { taxonId: 2, name: 'Grus grus', local: 'Kranich', english: 'Common Crane', group: 'bird', count: 30, lift: 4, month: 10, peak: 52, from: 71, to: 2 },
    ],
    common: [],
  },
  holidays: [{ date: '2026-05-01', local: 'Tag der Arbeit', english: 'Labour Day', span: spanOfDate(5, 1) }],
  gaps: [],
};

describe('the text handed to the models', () => {
  it('gives a pass only the rows for its own spans', () => {
    const whole = sheet(portrait);
    expect(whole).toContain('Testville, North, Nowhere');
    expect(whole).toContain('Vogelkirsche / Wild Cherry / Prunus avium');
    expect(whole).toContain('Tag der Arbeit / Labour Day');
    const firstQuarter = sheet(portrait, PASSES[0]);
    expect(firstQuarter).toContain('Vogelkirsche');
    // The crane's window runs over the turn of the cycle into spans 1 and 2.
    expect(firstQuarter).toContain('Kranich');
    const third = sheet(portrait, PASSES[2]);
    expect(third).not.toContain('Vogelkirsche');
    expect(third).not.toContain('Tag der Arbeit');
  });
});

describe('writing a calendar', () => {
  const plan: CalendarPlan = {
    language: 'German',
    title: 'Das Jahr in Testville',
    titleEnglish: 'The year in Testville',
    character: 'Kurz.',
    terms: Array.from({ length: 24 }, (_, i) => ({ name: `Abschnitt ${i + 1}`, english: `Term ${i + 1}` })),
    subjects: Array.from({ length: 72 }, (_, i) => ({ id: i + 1, kind: i % 2 ? 'plant' : 'weather', subject: `subject ${i + 1}` })),
    design: FALLBACK_DESIGN,
  };
  const draft = (id: number, name = `Name ${id}`): Draft => ({ id, name, english: `English ${id}`, line: `Line ${id}.`, basis: 'record' });

  it('writes all 72, asks again for entries a pass skipped, and rewords what the check rejects', async () => {
    const calls: string[] = [];
    const writers: Writers = {
      plan: async () => plan,
      write: async (_p, _plan, ids, onDraft, fixes) => {
        calls.push(fixes ? `fix:${ids.join(',')}` : `write:${ids[0]}-${ids[ids.length - 1]}`);
        // The first pass forgets span 5 the first time it is asked.
        const out = ids.filter((id) => !(id === 5 && ids.length === 18)).map((id) => draft(id, fixes ? `Fixed ${id}` : undefined));
        out.forEach(onDraft);
        return out;
      },
      reword: async () => [],
      check: async (_p, ids) => (ids.includes(20) ? [{ id: 20, problem: 'frost the row does not show' }] : []),
    };
    const events: MakeEvent[] = [];
    const made = await makeCalendar(portrait, 'German', writers, (e) => events.push(e));

    expect(made.seasons).toHaveLength(72);
    expect(made.seasons.map((s) => s.id)).toEqual(Array.from({ length: 72 }, (_, i) => i + 1));
    expect(made.seasons[4].name).toBe('Name 5');
    expect(made.seasons[19].name).toBe('Fixed 20');
    expect(made.seasons[0]).toMatchObject({ kind: 'weather', english: 'English 1' });
    expect(made.seasons.every((s: Season) => isHex(s.colour))).toBe(true);
    expect(calls).toContain('write:5-5');
    expect(calls).toContain('fix:20');
    expect(events[0]).toEqual({ type: 'stage', stage: 'plan' });
    expect(events.filter((e) => e.type === 'season').length).toBeGreaterThanOrEqual(72);
  });

  it('keeps the entries when the check itself fails, and fails plainly when entries are missing', async () => {
    const ok: Writers = {
      plan: async () => plan,
      write: async (_p, _plan, ids, onDraft) => {
        const out = ids.map((id) => draft(id));
        out.forEach(onDraft);
        return out;
      },
      reword: async () => [],
      check: async () => {
        throw new Error('check is down');
      },
    };
    await expect(makeCalendar(portrait, 'German', ok, () => {})).resolves.toHaveProperty('seasons.length', 72);

    const short: Writers = { ...ok, write: async (_p, _plan, ids) => ids.filter((id) => id !== 40).map((id) => draft(id)) };
    await expect(makeCalendar(portrait, 'German', short, () => {})).rejects.toThrow(/could not be written/);
  });

  it('writes a calendar again in a voice and leaves kept and hand-reworded entries alone', async () => {
    const asked: { ids: number[]; voice?: string }[] = [];
    const writers: Writers = {
      plan: async () => plan,
      write: async (_p, _plan, ids, onDraft, _fixes, voice) => {
        asked.push({ ids, voice });
        const out = ids.map((id) => draft(id, `New ${id}`));
        out.forEach(onDraft);
        return out;
      },
      reword: async () => [],
      check: async () => [],
    };
    const first = await makeCalendar(portrait, 'German', { ...writers, write: async (_p, _plan, ids, onDraft) => { const out = ids.map((id) => draft(id)); out.forEach(onDraft); return out; } }, () => {});
    const current = first.seasons.map((s) => (s.id === 2 ? { ...s, kept: true } : s.id === 3 ? { ...s, edited: true } : s.id === 4 ? { ...s, edited: true, kept: false } : s));
    expect(current.filter(isKept).map((s) => s.id)).toEqual([2, 3]);

    const events: MakeEvent[] = [];
    const made = await rewriteCalendar(portrait, plan, current, 'lyrical', writers, (e) => events.push(e));
    expect(made.plan.voice).toBe('lyrical');
    expect(asked.every((a) => a.voice === 'lyrical')).toBe(true);
    expect(asked.flatMap((a) => a.ids).sort((a, b) => a - b)).toEqual(Array.from({ length: 72 }, (_, i) => i + 1).filter((id) => id !== 2 && id !== 3));
    expect(made.seasons[0].name).toBe('New 1');
    expect(made.seasons[1]).toEqual(current[1]);
    expect(made.seasons[2]).toEqual(current[2]);
    expect(made.seasons[3].name).toBe('New 4');
    expect(made.seasons[0].colour).toBe(current[0].colour);
    expect(events.filter((e) => e.type === 'season')).toHaveLength(70);
  });

  it('puts the voice and the owner’s hint into what the writer is asked', () => {
    const season = { id: 5, name: 'Name 5', english: 'English 5', line: 'Line 5.', basis: 'record', kind: 'weather' as const, colour: '#778899' };
    expect(writePrompt(portrait, plan, [1, 2, 3])).not.toMatch(/VOICE:/);
    expect(writePrompt(portrait, plan, [1, 2, 3], undefined, 'seventeen')).toMatch(/VOICE: seventeen syllables/);
    const steer = rewordPrompt(portrait, plan, season, 'steer', 'the fishermen at the pond', 'children');
    expect(steer).toMatch(/"the fishermen at the pond"/);
    expect(steer).toMatch(/Local knowledge \(owner's note\)/);
    expect(steer).toMatch(/VOICE: for children/);
    expect(rewordPrompt(portrait, plan, season, 'record')).toMatch(/DIFFERENT thing/);
  });
});

describe('a place sent by the page', () => {
  it('is tidied, and refused when it makes no sense', () => {
    expect(readPlace({ name: ' Oaxaca ', country: 'Mexico', countryCode: 'mx', latitude: '17.0604663', longitude: -96.7253575 })).toEqual({
      name: 'Oaxaca',
      region: '',
      country: 'Mexico',
      countryCode: 'MX',
      latitude: 17.06,
      longitude: -96.725,
    });
    expect(readPlace({ name: 'x', latitude: 91, longitude: 0 })).toBeNull();
    expect(readPlace({ name: '', latitude: 1, longitude: 1 })).toBeNull();
    expect(readPlace(null)).toBeNull();
  });
});
