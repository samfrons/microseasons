/**
 * @jest-environment node
 */
import { markers, spanMeans, summarise, summarisePast, type Daily } from '../climate';
import { isHex } from '../colour';
import { makeCalendar } from '../make';
import { MIN_LIFT, MIN_RECORDS, MOST_SIGHTINGS, rulesWriters, writeByRules } from '../rules';
import { daysText, shiftText, shifts, smooth, warmingText, yearShift } from '../shift';
import { SPANS, monthDay, spanOfDate } from '../spans';
import type { Nature, Portrait, Sighting } from '../types';
import { measures, otherUnits } from '../units';

/** A made-up year of daily values: a cosine through the year, coldest on `coldDay`, with rain in part of it. */
function year({ mean, swing, coldDay = 15, wetFrom = 180, wetTo = 300 }: { mean: number; swing: number; coldDay?: number; wetFrom?: number; wetTo?: number }): Daily {
  const daily = {} as Daily;
  for (const f of ['T2M', 'T2M_MAX', 'T2M_MIN', 'PRECTOTCORR', 'RH2M', 'WS2M', 'ALLSKY_SFC_SW_DWN', 'SNODP'] as const) daily[f] = {};
  for (let y = 2020; y <= 2021; y += 1) {
    for (let d = 0; d < 365; d += 1) {
      const { month, day } = monthDay(d);
      const stamp = `${y}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`;
      const t = mean - swing * Math.cos((2 * Math.PI * (d - coldDay)) / 365);
      daily.T2M[stamp] = t;
      daily.T2M_MAX[stamp] = t + 5;
      daily.T2M_MIN[stamp] = t - 5;
      daily.PRECTOTCORR[stamp] = d > wetFrom && d < wetTo ? 6 : 0;
      daily.RH2M[stamp] = 60 + 20 * Math.cos((2 * Math.PI * (d - coldDay)) / 365);
      daily.WS2M[stamp] = 3 + Math.cos((2 * Math.PI * d) / 365);
      daily.ALLSKY_SFC_SW_DWN[stamp] = 12 - 8 * Math.cos((2 * Math.PI * (d - coldDay)) / 365);
      daily.SNODP[stamp] = t < -2 ? 5 : 0;
    }
  }
  return daily;
}

const sighting = (over: Partial<Sighting> & { taxonId: number; peak: number }): Sighting => ({
  name: `Genus species${over.taxonId}`,
  local: null,
  english: `Creature ${over.taxonId}`,
  group: 'bird',
  count: 120,
  lift: 4,
  month: SPANS[over.peak - 1].fromMonth,
  from: over.peak,
  to: over.peak,
  ...over,
});

const nature = (seasonal: Sighting[]): Nature => ({ source: 'iNaturalist research-grade records', radiusKm: 15, species: 900, seasonal, common: [] });

function portrait({ latitude = 50, countryCode = 'DE', daily = year({ mean: 10, swing: 14 }), seen = null as Nature | null, withClimate = true } = {}): Portrait {
  return {
    place: { name: 'Testby', region: '', country: 'Nowhere', countryCode, latitude, longitude: 10 },
    language: { code: 'en', name: 'English' },
    spans: SPANS,
    climate: withClimate ? summarise(daily, latitude, 100, 2020, 2021) : null,
    nature: seen,
    holidays: [{ date: '2026-05-01', local: 'Tag der Arbeit', english: 'Labour Day', span: spanOfDate(5, 1) }],
    gaps: [],
  };
}

const text = (p: Portrait) => writeByRules(p).seasons.map((s) => `${s.name} ${s.line} ${s.basis}`).join(' ');

describe('a calendar written by rules', () => {
  const north = portrait();
  const made = writeByRules(north);

  it('names all 72 spans, each once, with a line, a record and a colour', () => {
    expect(made.seasons.map((s) => s.id)).toEqual(Array.from({ length: 72 }, (_, i) => i + 1));
    expect(new Set(made.seasons.map((s) => s.name.toLowerCase())).size).toBe(72);
    for (const s of made.seasons) {
      expect(s.name.trim().length).toBeGreaterThan(3);
      expect(s.line.trim().length).toBeGreaterThan(20);
      expect(s.basis.trim().length).toBeGreaterThan(5);
      expect(isHex(s.colour)).toBe(true);
      expect(s.english).toBe(s.name);
    }
    expect(made.plan.terms).toHaveLength(24);
    expect(made.plan.subjects).toHaveLength(72);
    expect(made.plan.terms[0].name).toBe('From 4 February');
    expect(made.plan.character).toContain('Written by rules');
  });

  it('gives the same answer every time', () => {
    expect(writeByRules(portrait())).toEqual(made);
  });

  it('keeps the turning points of the year on their own spans', () => {
    const name = (id: number) => made.seasons[id - 1].name;
    expect(name(spanOfDate(6, 21))).toBe('The longest days');
    expect(name(spanOfDate(12, 21))).toBe('The shortest days');
    const by = Object.fromEntries(north.climate!.markers.map((m) => [m.key, m.span]));
    expect(name(by.warmest)).toBe('The warmest days');
    expect(name(by.coldest)).toBe('The coldest days');
    expect(name(by['rains-begin'])).toBe('The rains begin');
  });

  it('names thresholds once on the way up and once on the way down', () => {
    const names = made.seasons.map((s) => s.name);
    expect(names.filter((n) => n === 'Days reach 20 °C')).toHaveLength(1);
    expect(names.filter((n) => n === 'Days fall below 20 °C')).toHaveLength(1);
    expect(SPANS[names.indexOf('Days reach 20 °C')].fromMonth).toBeLessThan(7);
    expect(SPANS[names.indexOf('Days fall below 20 °C')].fromMonth).toBeGreaterThan(7);
  });

  it('adds a public holiday to the entry whose days hold it', () => {
    expect(made.seasons[spanOfDate(5, 1) - 1].line).toContain('Public holiday: Labour Day (Tag der Arbeit), 1 May.');
    expect(made.seasons.filter((s) => s.line.includes('Public holiday'))).toHaveLength(1);
  });

  it('names a span after what is seen then, and leaves out thin or nameless records', () => {
    const free = made.seasons.findIndex((s) => s.name.startsWith('Warming through')) + 1;
    expect(free).toBeGreaterThan(0);
    const p = portrait({
      seen: nature([
        sighting({ taxonId: 1, peak: free, english: 'common snowdrop', local: 'Schneeglöckchen', group: 'plant', count: 300 }),
        sighting({ taxonId: 2, peak: free + 4, count: MIN_RECORDS - 1 }),
        sighting({ taxonId: 3, peak: free + 6, english: null, local: null }),
      ]),
    });
    const out = writeByRules(p);
    const entry = out.seasons[free - 1];
    expect(entry.name).toBe('Common snowdrop shows');
    expect(entry.kind).toBe('plant');
    expect(entry.line).toContain('300 records within 15 km');
    expect(entry.line).toContain('Its name here: Schneeglöckchen.');
    expect(entry.basis).toContain('Genus species1');
    expect(text(p)).not.toContain('Creature 2');
    expect(text(p)).not.toContain('Genus species3');
    expect(out.plan.design.motif).toContain('common snowdrop');
  });

  it('moves a sighting to a free span near its peak, never outside its weeks', () => {
    const solstice = spanOfDate(6, 21);
    const near = writeByRules(portrait({ seen: nature([sighting({ taxonId: 1, peak: solstice, from: solstice - 1, to: solstice + 1 })]) }));
    expect(near.seasons[solstice - 1].name).toBe('The longest days');
    expect([solstice - 1, solstice + 1].map((id) => near.seasons[id - 1].name)).toContain('Creature 1 is about');
    const pinned = writeByRules(portrait({ seen: nature([sighting({ taxonId: 1, peak: solstice })]) }));
    expect(pinned.seasons.some((s) => s.name.startsWith('Creature 1'))).toBe(false);
  });

  it('keeps living things to part of the year: at most two in fifteen days', () => {
    const many = nature(Array.from({ length: 72 }, (_, i) => sighting({ taxonId: i + 1, peak: i + 1, count: 500 - i })));
    const out = writeByRules(portrait({ seen: many }));
    const living = out.seasons.filter((s) => s.kind === 'animal');
    expect(living.length).toBeLessThanOrEqual(MOST_SIGHTINGS);
    expect(living.length).toBeGreaterThan(20);
    for (let term = 0; term < 24; term += 1) expect(living.filter((s) => SPANS[s.id - 1].term === term).length).toBeLessThanOrEqual(2);
    expect(new Set(out.seasons.map((s) => s.name)).size).toBe(72);
  });

  it('speaks in the measures the place uses', () => {
    expect(otherUnits(text(north), 'metric')).toBe(false);
    const free = made.seasons.findIndex((s) => s.name.startsWith('Warming through')) + 1;
    const american = portrait({ countryCode: 'US', seen: nature([sighting({ taxonId: 1, peak: free })]) });
    expect(otherUnits(text(american), 'us')).toBe(false);
    expect(text(american)).toContain('°F');
    expect(text(american)).toContain('within 9 miles');
  });

  it('turns the year round south of the equator', () => {
    const south = portrait({ latitude: -35, daily: year({ mean: 16, swing: 6, coldDay: 197, wetFrom: 120, wetTo: 250 }) });
    const out = writeByRules(south);
    expect(out.seasons[spanOfDate(12, 21) - 1].name).toBe('The longest days');
    expect(out.seasons[spanOfDate(6, 21) - 1].name).toBe('The shortest days');
    expect(out.plan.design.quarters[0]).toBe(made.plan.design.quarters[2]);
    expect(new Set(out.seasons.map((s) => s.name)).size).toBe(72);
  });

  it('says nothing of frost, snow or day length where the year has none to speak of', () => {
    const tropics = portrait({ latitude: 1, countryCode: 'SG', daily: year({ mean: 27, swing: 0.8, wetFrom: -1, wetTo: 400 }) });
    const all = text(tropics);
    expect(all).not.toMatch(/[Ff]rost|[Ss]now|Daylight passes|Daylight falls|outlasts/);
    expect(new Set(writeByRules(tropics).seasons.map((s) => s.name)).size).toBe(72);
  });

  it('still names every span when the weather or the sightings are missing', () => {
    const noWeather = writeByRules(portrait({ withClimate: false, seen: nature([sighting({ taxonId: 1, peak: 10 })]) }));
    expect(new Set(noWeather.seasons.map((s) => s.name)).size).toBe(72);
    expect(noWeather.seasons[9].name).toBe('Creature 1 is about');
    expect(noWeather.seasons[0].basis).toBe('no record for this span');
    expect(new Set(writeByRules(portrait({ seen: null })).seasons.map((s) => s.name)).size).toBe(72);
  });

  it('is the same calendar when saved through the writing route', async () => {
    const saved = await makeCalendar(north, 'English', rulesWriters(), () => {});
    expect(saved.plan).toEqual(made.plan);
    expect(saved.seasons).toEqual(made.seasons);
  });
});

describe('names that would mislead', () => {
  it('leaves out a resident that only stands out when little else is recorded', () => {
    const seen = nature([sighting({ taxonId: 1, peak: 62, english: 'Rock Pigeon', count: 1113, lift: 3 }), sighting({ taxonId: 2, peak: 20, english: 'Swift', lift: 6 })]);
    const all = text(portrait({ seen }));
    expect(all).not.toContain('Rock Pigeon');
    expect(all).toContain('Swift');
    expect(MIN_LIFT).toBeGreaterThan(3);
  });

  it('does not read a mild fortnight in early winter as the year warming', () => {
    // Coldest in mid-January, with two weeks in December that run 4 °C milder than the days around them.
    const daily = year({ mean: 9, swing: 10 });
    for (const stamp of Object.keys(daily.T2M)) {
      const md = Number(stamp.slice(4));
      if (md >= 1212 && md <= 1226) for (const f of ['T2M', 'T2M_MAX', 'T2M_MIN'] as const) daily[f][stamp] += 4;
    }
    const names = writeByRules(portrait({ daily })).seasons.filter((s) => s.id >= 56 && s.id <= 68).map((s) => s.name);
    for (const n of names) expect(n).not.toMatch(/^(Days reach|Nights stay above|Warming through|Still warming)/);
  });

  it('does not name the day length passing a whole hour where it is hardly changing', () => {
    for (const s of writeByRules(portrait({ latitude: 17, countryCode: 'MX', daily: year({ mean: 20, swing: 4 }) })).seasons) {
      if (/^Daylight (passes|falls under)/.test(s.name)) expect(s.line).not.toContain('about 0 minutes');
    }
  });
});

describe('turning points read off a noisy record', () => {
  it('counts snow as lying only where it is cold enough to stay', () => {
    const c = summarise(year({ mean: 10, swing: 14 }), 50, 100, 2020, 2021).spans;
    // The model reports deep snow well into a mild spring; the mean there is far above freezing.
    const odd = c.map((s) => (s.id >= spanOfDate(4, 1) && s.id <= spanOfDate(4, 25) ? { ...s, snow: 9 } : s));
    const last = markers(odd).find((m) => m.key === 'last-snow')!;
    expect(odd[last.span - 1].t).toBeLessThanOrEqual(0);
    expect(SPANS[last.span - 1].fromMonth).toBeLessThan(4);
  });

  it('is not thrown by one span that jumps', () => {
    const c = summarise(year({ mean: 10, swing: 14 }), 50, 100, 2020, 2021).spans;
    const january = spanOfDate(1, 12);
    const jumpy = c.map((s) => (s.id === january ? { ...s, t: s.t + 3 } : s));
    const fastest = markers(jumpy).find((m) => m.key === 'warm-up')!;
    expect(SPANS[fastest.span - 1].fromMonth).toBeGreaterThanOrEqual(3);
    expect(SPANS[fastest.span - 1].fromMonth).toBeLessThanOrEqual(5);
  });
});

describe('how far the seasons have moved', () => {
  // Coldest in the span that holds 20 January, warmest half a year later.
  const curve = (mean: number, swing = 10) => Array.from({ length: 72 }, (_, i) => mean - swing * Math.cos((2 * Math.PI * (i + 3)) / 72));
  const then = curve(10);

  it('reads a warmer year as spring coming earlier and autumn later', () => {
    const all = shifts({ then, now: curve(12) });
    for (const s of all) expect(s.warming).toBeCloseTo(2, 5);
    const spring = all[spanOfDate(4, 15) - 1];
    const autumn = all[spanOfDate(10, 15) - 1];
    expect(spring.days).toBeLessThan(-8);
    expect(autumn.days).toBeGreaterThan(8);
    // The curve is flat at its top and bottom, so no number of days is given there.
    expect(all[spanOfDate(7, 21) - 1].days).toBeNull();
    const whole = yearShift({ then, now: curve(12) });
    expect(whole.warming).toBeCloseTo(2, 5);
    expect(whole.warmUp).toBeLessThan(-8);
    expect(whole.coolDown).toBeGreaterThan(8);
  });

  it('reads a colder year the other way round, and an unchanged one as unchanged', () => {
    const colder = shifts({ then, now: curve(9) });
    expect(colder[spanOfDate(4, 15) - 1].days).toBeGreaterThan(3);
    expect(colder[spanOfDate(10, 15) - 1].days).toBeLessThan(-3);
    const same = shifts({ then, now: then });
    expect(same.every((s) => Math.abs(s.warming) < 1e-9 && (s.days === null || Math.abs(s.days) < 1e-6))).toBe(true);
  });

  it('gives no days where the year is flat', () => {
    const flat = Array.from({ length: 72 }, () => 27);
    expect(shifts({ then: flat, now: flat.map((t) => t + 0.6) }).every((s) => s.days === null)).toBe(true);
    const whole = yearShift({ then: flat, now: flat.map((t) => t + 0.6) });
    expect(whole.warmUp).toBeNull();
    expect(whole.coolDown).toBeNull();
    expect(whole.warming).toBeCloseTo(0.6, 5);
  });

  it('averages over the turn of the cycle and is not moved much by one odd span', () => {
    const v = Array.from({ length: 72 }, () => 0);
    v[0] = 5;
    const s = smooth(v);
    expect(s[70]).toBe(1);
    expect(s[71]).toBe(1);
    expect(s[2]).toBe(1);
    expect(s[3]).toBe(0);
    const odd = curve(12);
    odd[20] += 4;
    expect(shifts({ then, now: odd })[20].warming).toBeCloseTo(2.8, 5);
  });

  it('says it in plain words and in the place\'s own measures', () => {
    const past = { thenYears: [1981, 1995] as [number, number] };
    expect(shiftText({ warming: 1.6, days: -9.4 }, past, measures('metric'))).toBe('About 1.5 °C warmer than in 1981–1995. The temperature these days had then now comes about 9 days earlier.');
    expect(shiftText({ warming: 1.6, days: 11 }, past, measures('us'))).toBe('About 3 °F warmer than in 1981–1995. The temperature these days had then now comes about 11 days later.');
    expect(warmingText(-0.8, past, measures('metric'))).toBe('About 1 °C colder than in 1981–1995');
    expect(warmingText(0.1, past, measures('metric'))).toBe('About as warm as in 1981–1995');
    expect(daysText(2)).toBeNull();
    expect(daysText(null)).toBeNull();
  });

  it('reads a period of daily temperatures into the 72 spans', () => {
    const daily = year({ mean: 10, swing: 14 }).T2M;
    const warm = Object.fromEntries(Object.entries(daily).map(([k, v]) => [k, v + 1.5]));
    const past = summarisePast({ ...daily, '20200229': -999 }, warm, [2020, 2021], [2020, 2021]);
    expect(past.then).toHaveLength(72);
    expect(yearShift(past).warming).toBeCloseTo(1.5, 1);
    expect(() => spanMeans({ '20200101': 3 })).toThrow('gaps');
  });
});
