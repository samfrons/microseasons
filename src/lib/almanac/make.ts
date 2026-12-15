/**
 * Writes one calendar from a place's portrait, reporting as it goes:
 * plan the year, word the 72 entries in four passes side by side, check each
 * pass against the records, and reword the few entries the check rejects.
 */
import { spanColours } from './colour';
import { pool } from './http';
import type { Draft, Writers } from './models';
import { isKept, type CalendarPlan, type MakeEvent, type Portrait, type Season } from './types';
import { measures, otherUnits, unitsFor } from './units';
import type { Voice } from './voices';

/** Spans 1–18, 19–36, 37–54, 55–72: the four quarters, written side by side. */
export const PASSES = [0, 1, 2, 3].map((q) => Array.from({ length: 18 }, (_, i) => q * 18 + i + 1));

export interface Made {
  plan: CalendarPlan;
  seasons: Season[];
}

/** Everything one pass of writing needs; shared by a first writing and a later rewriting. */
interface Job {
  portrait: Portrait;
  plan: CalendarPlan;
  writers: Writers;
  emit: (e: MakeEvent) => void;
  voice?: Voice;
  seasons: Map<number, Season>;
}

/** Words the given spans, checks them against the records and rewords the few the check rejects. */
async function writePass(job: Job, ids: number[]): Promise<void> {
  const { portrait, plan, writers, emit, voice, seasons } = job;
  const units = unitsFor(portrait.place.countryCode);
  const colours = spanColours(plan.design, portrait.climate?.spans ?? null);
  const finish = (d: Draft): Season => ({
    id: d.id,
    name: d.name.trim(),
    english: (d.english || d.name).trim(),
    line: d.line.trim(),
    basis: d.basis.trim(),
    kind: plan.subjects[d.id - 1].kind,
    colour: colours[d.id - 1],
  });
  const show = (d: Draft) => {
    const season = finish(d);
    seasons.set(season.id, season);
    emit({ type: 'season', season });
  };

  let drafts = await writers.write(portrait, plan, ids, show, undefined, voice);
  // A pass that skipped spans is asked once more for the ones it missed.
  const missing = ids.filter((id) => !drafts.some((d) => d.id === id));
  if (missing.length) drafts = [...drafts, ...(await writers.write(portrait, plan, missing, show, undefined, voice))];
  for (const d of drafts) seasons.set(d.id, finish(d));
  if (ids.some((id) => !drafts.some((d) => d.id === id))) throw new Error('Some of the entries could not be written. Please try again.');

  emit({ type: 'stage', stage: 'check' });
  const written = ids.map((id) => seasons.get(id)!);
  // The check is a safeguard, not a step the calendar depends on: if it fails, the entries stand.
  const checked = await writers.check(portrait, ids, written).catch(() => []);
  // Entries in the wrong units (millimetres in an American calendar) are caught here in code and sent back with the rest.
  const offUnits = written
    .filter((w) => !checked.some((c) => c.id === w.id) && otherUnits(`${w.name} ${w.line} ${w.basis}`, units))
    .map((w) => ({ id: w.id, problem: `It gives a measure in units this place does not use. ${measures(units).note}` }));
  const problems = [...checked, ...offUnits];
  const fixes = problems.flatMap((p) => {
    const season = seasons.get(p.id);
    return season ? [{ season, problem: p.problem }] : [];
  });
  if (fixes.length) {
    await writers
      .write(portrait, plan, fixes.map((f) => f.season.id), show, fixes, voice)
      .catch(() => []);
  }
}

export async function makeCalendar(portrait: Portrait, language: string, writers: Writers, emit: (e: MakeEvent) => void): Promise<Made> {
  emit({ type: 'stage', stage: 'plan' });
  const plan = await writers.plan(portrait, language);
  emit({ type: 'plan', plan });

  emit({ type: 'stage', stage: 'write' });
  const job: Job = { portrait, plan, writers, emit, seasons: new Map() };
  await pool(PASSES, writers.parallel ?? PASSES.length, (ids) => writePass(job, ids));
  if (job.seasons.size !== 72) throw new Error('Some of the 72 entries could not be written. Please try again.');

  return { plan, seasons: Array.from({ length: 72 }, (_, i) => job.seasons.get(i + 1)!) };
}

/**
 * Writes a finished calendar's entries again in a voice, leaving alone the
 * ones its owner has kept or reworded by hand. The plan (what each span is
 * named after, the terms, the colours) stays as it was.
 */
export async function rewriteCalendar(portrait: Portrait, plan: CalendarPlan, current: Season[], voice: Voice, writers: Writers, emit: (e: MakeEvent) => void): Promise<Made> {
  const open = new Set(current.filter((s) => !isKept(s)).map((s) => s.id));
  const passes = PASSES.map((ids) => ids.filter((id) => open.has(id))).filter((ids) => ids.length);
  emit({ type: 'stage', stage: 'write' });
  const job: Job = { portrait, plan, writers, emit, voice, seasons: new Map() };
  await pool(passes, writers.parallel ?? PASSES.length, (ids) => writePass(job, ids));
  return { plan: { ...plan, voice }, seasons: current.map((s) => job.seasons.get(s.id) ?? s) };
}
