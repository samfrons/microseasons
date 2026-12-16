import { wainscottSeasons } from '../wainscott';
import { EXAMPLE_CALENDAR } from '../exampleCalendar';
import { SPANS } from '@/lib/almanac/spans';

const words = (s: string) => s.trim().split(/\s+/).length;

describe('the Wainscott calendar', () => {
  it('has one entry for each of the 72 spans, in order', () => {
    expect(wainscottSeasons.map((s) => s.id)).toEqual(Array.from({ length: 72 }, (_, i) => i + 1));
  });
  it('names no two spans alike', () => {
    expect(new Set(wainscottSeasons.map((s) => s.name.toLowerCase())).size).toBe(72);
  });
  it('keeps names short, lines to one sentence of at most 25 words, and gives every entry its basis', () => {
    for (const s of wainscottSeasons) {
      expect([s.id, words(s.name) >= 2 && words(s.name) <= 8]).toEqual([s.id, true]);
      expect([s.id, words(s.line) <= 25]).toEqual([s.id, true]);
      expect(s.basis.length).toBeGreaterThan(10);
    }
  });
  it('keeps to the units of the place: no °C, millimetres or centimetres', () => {
    for (const s of wainscottSeasons) expect(`${s.name} ${s.line} ${s.basis}`).not.toMatch(/°C|\bmm\b|\bcm\b/);
  });
  it('carries the four example entries word for word, on their own dates', () => {
    for (const row of EXAMPLE_CALENDAR.rows) {
      const span = SPANS.find((s) => s.dates === row.dates);
      expect(span).toBeDefined();
      const mine = wainscottSeasons[span!.id - 1];
      expect([mine.name, mine.line]).toEqual([row.name, row.line]);
    }
  });
});
