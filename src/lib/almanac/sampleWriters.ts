/**
 * Stand-in for the paid writing service, for trying the calendar-maker on a
 * developer's machine (CALENDAR_WRITER=sample; ignored on the live site). It
 * names each span after the sighting that peaks in it, or else its weather,
 * and says so in every entry. It costs nothing and calls nothing.
 */
import { FALLBACK_DESIGN } from './colour';
import type { Draft, Writers } from './models';
import type { CalendarPlan, Portrait, SubjectKind } from './types';
import { measures, unitsFor } from './units';

const ANIMALS = new Set(['bird', 'insect', 'mammal', 'amphibian', 'reptile', 'fish']);

/** What a span can be named after from the records alone, when no model has chosen. */
export function subjectFor(p: Portrait, id: number): { kind: SubjectKind; subject: string; basis: string } {
  const seen = p.nature?.seasonal.find((s) => s.peak === id);
  if (seen) {
    const name = seen.local ?? seen.english ?? seen.name;
    return { kind: ANIMALS.has(seen.group) ? 'animal' : 'plant', subject: name, basis: `${seen.name}: ${seen.count} records, most in this span` };
  }
  const c = p.climate?.spans[id - 1];
  if (c) {
    const m = measures(unitsFor(p.place.countryCode));
    return {
      kind: 'weather',
      subject: `${Math.round(m.temp(c.hi))} ${m.tempUnit} by day, ${m.rain(c.rain)} ${m.rainUnit} of rain`,
      basis: `mean high ${m.temp(c.hi)} ${m.tempUnit}, mean low ${m.temp(c.lo)} ${m.tempUnit}, ${m.rain(c.rain)} ${m.rainUnit}`,
    };
  }
  return { kind: 'light', subject: `span ${id}`, basis: 'no record for this span' };
}

export function sampleWriters(): Writers {
  return {
    async plan(p, language): Promise<CalendarPlan> {
      return {
        language,
        title: `Sample calendar for ${p.place.name}`,
        titleEnglish: `Sample calendar for ${p.place.name}`,
        character: 'This is sample text made without the writing service, to try the page. The dates, colours and records are real; the wording is not.',
        terms: Array.from({ length: 24 }, (_, i) => ({ name: `Term ${i + 1}`, english: `Term ${i + 1}` })),
        subjects: Array.from({ length: 72 }, (_, i) => {
          const s = subjectFor(p, i + 1);
          return { id: i + 1, kind: s.kind, subject: s.subject };
        }),
        design: { ...FALLBACK_DESIGN, motif: 'Sample design.' },
      };
    },
    async write(p, plan, ids, onDraft, _fixes, voice) {
      const drafts: Draft[] = [];
      for (const id of ids) {
        const s = subjectFor(p, id);
        const draft: Draft = { id, name: plan.subjects[id - 1].subject, english: plan.subjects[id - 1].subject, line: `Sample entry for ${p.spans[id - 1].dates}${voice && voice !== 'plain' ? `, ${voice} voice` : ''}.`, basis: s.basis };
        // A short pause, so the page shows entries arriving as it does with the real service.
        await new Promise((r) => setTimeout(r, 120));
        onDraft(draft);
        drafts.push(draft);
      }
      return drafts;
    },
    async reword(p, _plan, season, way, hint) {
      const s = subjectFor(p, season.id);
      return [1, 2, 3].map((n) => ({
        name: `${way === 'record' ? s.subject : season.name.replace(/ \(sample \d\)$/, '')} (sample ${n})`,
        english: `${season.english.replace(/ \(sample \d\)$/, '')} (sample ${n})`,
        line: `Sample wording ${n} for ${p.spans[season.id - 1].dates}${hint ? `, with "${hint}" in mind` : ''}.`,
        basis: hint ? `Local knowledge (owner's note); ${s.basis}` : s.basis,
      }));
    },
    async check() {
      return [];
    },
  };
}
