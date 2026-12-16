/**
 * @jest-environment node
 */
import { sheet } from '../sheet';
import { SPANS } from '../spans';
import { writePrompt, checkPrompt } from '../prompts';
import { localise, measures, otherUnits, unitsFor } from '../units';
import { makeCalendar } from '../make';
import type { Writers } from '../models';
import type { CalendarPlan, Portrait, SpanClimate } from '../types';

const span = (id: number): SpanClimate => ({ id, t: 1.8, lo: -1.2, hi: 4, rain: 17.1, wet: 0.4, frost: 0.62, hot: 0, snow: 12.2, light: 10.4, sun: 2.1, wind: 4.3, humid: 78 });

const portrait = (countryCode: string): Portrait => ({
  place: { name: 'Testville', region: 'New York', country: 'United States', countryCode, latitude: 40.94, longitude: -72.24 },
  language: { code: 'en', name: 'English' },
  spans: SPANS,
  climate: {
    source: 'test',
    fromYear: 2015,
    toYear: 2024,
    elevation: 12,
    koppen: { code: 'Cfa', name: 'temperate' },
    yearT: 12.1,
    yearRain: 1203,
    monthT: Array(12).fill(12),
    monthRain: Array(12).fill(100),
    spans: Array.from({ length: 72 }, (_, i) => span(i + 1)),
    markers: [{ key: 'cool-down', label: 'Fastest cooling', span: 2, detail: '2.8 °C cooler than the span before; 12.2 cm on the ground, 31 mm in the span, nights below 0 °C' }],
  },
  nature: null,
  holidays: [],
  gaps: [],
});

describe('the measures a place is written and shown in', () => {
  it('uses Fahrenheit and inches for the United States and the few places like it, metric everywhere else', () => {
    expect(['US', 'us', 'PR', 'BS', 'BZ', 'KY', 'PW', 'LR'].map(unitsFor)).toEqual(Array(8).fill('us'));
    expect(['DE', 'GB', 'CA', 'MM', 'JP', '', undefined, null].map(unitsFor)).toEqual(Array(8).fill('metric'));
  });

  it('converts each kind of figure the right way', () => {
    const us = measures('us');
    expect(us.temp(0)).toBe(32);
    expect(us.temp(30)).toBe(86);
    expect(us.temp(-12)).toBe(10.4);
    // A difference of temperature has no 32 added.
    expect(us.tempStep(2.8)).toBe(5);
    expect(us.rain(25.4)).toBe(1);
    expect(us.rain(1203)).toBe(47.36);
    expect(us.depth(12.2)).toBe(4.8);
    expect(us.height(12)).toBe(39);
    expect(us.speed(4.3)).toBe(9.6);
    expect(us.distance(15)).toBe(9);
    const metric = measures('metric');
    expect([metric.temp(1.84), metric.rain(17.1), metric.depth(12.2), metric.height(12), metric.distance(15)]).toEqual([1.8, 17.1, 12.2, 12, 15]);
  });

  it('rewrites the figures inside a stored sentence, and leaves a metric place alone', () => {
    const text = 'mean 24.5 °C, highs near 27 °C; 2.8 °C cooler than the span before; 31 mm in the span; 12.2 cm on the ground; nights below 0 °C on 3 days in 10';
    expect(localise(text, 'metric')).toBe(text);
    expect(localise(text, 'us')).toBe('mean 76.1 °F, highs near 80.6 °F; 5 °F cooler than the span before; 1.22 in in the span; 4.8 in on the ground; nights below 32 °F on 3 days in 10');
  });

  it('hands the writers an American place entirely in its own units', () => {
    const us = sheet(portrait('US'));
    expect(us).toContain('UNITS: Temperatures are in °F');
    expect(us).toContain('39 ft above sea level');
    expect(us).toContain('year mean 53.8 °F, 47.36 in of rain');
    expect(us).toContain('mean / night low / day high °F | rain in (days with rain) | frost nights | days reaching 86 °F | snow lying in');
    // Span 1: 1.8 / -1.2 / 4 °C, 17.1 mm, 12.2 cm of snow, 4.3 m/s.
    expect(us).toContain('35.2 / 29.8 / 39.2 | 0.67 (40%) | 62% | – | 4.8 | 10.4 | 2.1 | 9.6 | 78');
    expect(us).toContain('5 °F cooler than the span before; 4.8 in on the ground, 1.22 in in the span, nights below 32 °F');
    // Apart from the line that names the units to avoid, nothing metric is left.
    expect(us.split('\n').filter((l) => !l.startsWith('UNITS:')).join('\n')).not.toMatch(/°C| mm\b| cm\b|m\/s/);

    const metric = sheet(portrait('DE'));
    expect(metric).toContain('UNITS: Temperatures are in °C');
    expect(metric).toContain('1.8 / -1.2 / 4 | 17.1 (40%) | 62% | – | 12.2 | 10.4 | 2.1 | 4.3 | 78');
    expect(metric).not.toMatch(/°F/);
  });

  it('tells the writer and the checker to keep to those units', () => {
    const plan: CalendarPlan = {
      language: 'English',
      title: 't',
      titleEnglish: 't',
      character: 'c',
      terms: Array.from({ length: 24 }, (_, i) => ({ name: `A${i}`, english: `A${i}` })),
      subjects: Array.from({ length: 72 }, (_, i) => ({ id: i + 1, kind: 'weather' as const, subject: `s${i + 1}` })),
      design: { accent: '#aa3311', quarters: ['#778899', '#99aa55', '#cc9944', '#556677'], paper: '#f6f2ea', motif: 'm' },
    };
    const write = writePrompt(portrait('US'), plan, [1, 2, 3]);
    expect(write).toContain('in the units of the records above and in no others');
    expect(write).toContain('This calendar keeps to its own units.');
    expect(writePrompt(portrait('DE'), plan, [1, 2, 3])).not.toContain('This calendar keeps to its own units.');
    expect(checkPrompt(portrait('US'), [1], [])).toContain('An entry that gives a measure in any other unit has a problem');
  });

  it('sends an entry in the wrong units back to be reworded, without asking a model to notice', async () => {
    expect(otherUnits('Rain on six days in ten, 32 mm in the span', 'us')).toBe(true);
    expect(otherUnits('Highs near 4 °C', 'us')).toBe(true);
    expect(otherUnits('About five inches of snow, highs near 39°F, common in the commons', 'us')).toBe(false);
    expect(otherUnits('Highs near 39 °F', 'metric')).toBe(true);
    expect(otherUnits('Twelve below at night, 13.6 mm rain, two miles of reeds', 'metric')).toBe(false);

    const reworded: { ids: number[]; problem: string }[] = [];
    const writers: Writers = {
      async plan() {
        return {
          language: 'English',
          title: 't',
          titleEnglish: 't',
          character: 'c',
          terms: Array.from({ length: 24 }, (_, i) => ({ name: `A${i}`, english: `A${i}` })),
          subjects: Array.from({ length: 72 }, (_, i) => ({ id: i + 1, kind: 'weather' as const, subject: `s${i + 1}` })),
          design: { accent: '#aa3311', quarters: ['#778899', '#99aa55', '#cc9944', '#556677'], paper: '#f6f2ea', motif: 'm' },
        };
      },
      async write(_p, _plan, ids, onDraft, fixes) {
        if (fixes) reworded.push({ ids, problem: fixes[0].problem });
        const drafts = ids.map((id) => ({ id, name: `Entry ${id}`, english: `Entry ${id}`, line: !fixes && id === 39 ? 'Rain, 32 mm in the span.' : 'Rain, 1.26 inches.', basis: 'b' }));
        drafts.forEach(onDraft);
        return drafts;
      },
      async reword() {
        return [];
      },
      async check() {
        return [];
      },
    };
    const made = await makeCalendar(portrait('US'), 'English', writers, () => {});
    expect(reworded).toHaveLength(1);
    expect(reworded[0].ids).toEqual([39]);
    expect(reworded[0].problem).toContain('°F');
    expect(made.seasons[38].line).toBe('Rain, 1.26 inches.');
  });
});
