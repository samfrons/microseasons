import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { berlinSeasons } from '@/data/berlin';
import { SOLAR_TERM_DE, berlinSeasonsDe } from '@/data/berlin-de';
import { microseasons } from '@/data/microseasons';
import { microseasonsDe } from '@/data/microseasons-de';
import { TRANSLATED_PAGES } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionary';
import { fill } from '@/i18n/format';
import { alternatesFor, localeHref, stripLocale } from '@/i18n/paths';
import { SOLAR_TERM_EN, dateRange } from '@/lib/seasons';

describe('addresses', () => {
  test('a language prefix comes off, and nothing else does', () => {
    expect(stripLocale('/de/calendar')).toBe('/calendar');
    expect(stripLocale('/de')).toBe('/');
    expect(stripLocale('/dessau')).toBe('/dessau');
    expect(stripLocale('/')).toBe('/');
  });
  test('a translated page gets the prefix and keeps its query and section', () => {
    expect(localeHref('de', '/calendar?reading=japan#q-2')).toBe('/de/calendar?reading=japan#q-2');
    expect(localeHref('en', '/de/calendar#x')).toBe('/calendar#x');
  });
  test('an English-only page and an outside link are left alone', () => {
    expect(localeHref('de', '/methodology#a')).toBe('/methodology#a');
    expect(localeHref('de', 'https://example.org/x')).toBe('https://example.org/x');
    expect(localeHref('de', '#winter')).toBe('#winter');
  });
  test('each version names itself as the original and lists the others', () => {
    expect(alternatesFor('de', '/calendar')).toEqual({ canonical: '/de/calendar', languages: { en: '/calendar', de: '/de/calendar', 'x-default': '/calendar' } });
  });
  test('every page called translated exists and is built in each language', () => {
    for (const p of TRANSLATED_PAGES) {
      const file = join(process.cwd(), 'src/app/[lang]', p, 'page.tsx');
      expect(existsSync(file)).toBe(true);
      expect(readFileSync(file, 'utf8')).toMatch(/generateStaticParams = everyLocale/);
    }
  });
});

describe('German words', () => {
  const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
  const walk = (en: unknown, de: unknown, at: string) => {
    if (typeof en === 'string') {
      // An empty German string is a part the German page leaves out.
      if (de !== '') expect({ at, slots: slots(de as string) }).toEqual({ at, slots: slots(en) });
      return;
    }
    // A number, or an empty value (a sensor idea with no study behind it), is the same in both.
    if (en === null || typeof en !== 'object') return expect({ at, de }).toEqual({ at, de: en });
    if (Array.isArray(en)) expect((de as unknown[]).length).toBe(en.length);
    for (const k of Object.keys(en as object)) walk((en as Record<string, unknown>)[k], (de as Record<string, unknown>)[k], `${at}.${k}`);
  };
  test('every slot in an English string is in the German one', () => walk(getDictionary('en'), getDictionary('de'), ''));

  test('the Berlin entries carry the same figures in both languages', () => {
    const figures = (s: string) => (s.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(',', '.'));
    expect(berlinSeasonsDe).toHaveLength(72);
    berlinSeasonsDe.forEach((d, i) => {
      expect(d.id).toBe(berlinSeasons[i].id);
      expect({ id: d.id, f: figures(d.basis) }).toEqual({ id: d.id, f: figures(berlinSeasons[i].basis) });
    });
  });
  test.each(['home', 'about', 'common', 'classroom'] as const)('%s keeps every figure, in German as in English', (page) => {
    const figures = (s: string) => (s.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(',', '.')).sort();
    const pairs = (en: unknown, de: unknown, at: string): [string, string, string][] =>
      typeof en === 'string' ? (de === '' || en === '' ? [] : [[at, en, de as string]]) : en === null || typeof en !== 'object' ? [] : Object.keys(en as object).flatMap((k) => pairs((en as Record<string, unknown>)[k], (de as Record<string, unknown>)[k], `${at}.${k}`));
    for (const [at, en, de] of pairs(getDictionary('en')[page], getDictionary('de')[page], page)) expect({ at, f: figures(de) }).toEqual({ at, f: figures(en) });
  });
  test('all 72 traditional names and 24 terms are there', () => {
    expect(microseasonsDe).toHaveLength(microseasons.length);
    expect(Object.keys(SOLAR_TERM_DE)).toEqual(Object.keys(SOLAR_TERM_EN));
  });
  test('dates', () => {
    expect(dateRange(microseasons[0])).toBe('4–8 Feb');
    expect(dateRange(microseasons[0], 'de')).toBe('4.–8. Feb.');
    expect(fill('{n} von 72', { n: 3 })).toBe('3 von 72');
  });
});
