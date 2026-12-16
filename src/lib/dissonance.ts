/**
 * The research behind /dissonance: a list of ways the living world is falling
 * out of step, each with what used to hold, what is changing, what follows
 * from it, and how firm each claim is. The records are JSON files written
 * from the research notes in docs/research/, one file per part of the world
 * (src/data/dissonance/<system>.json) plus one for the overview.
 *
 * Nothing here was measured by this project. Every figure is someone else's
 * published finding and carries its reference; `verified: false` on a
 * reference means the link could not be opened when the notes were written.
 *
 * `check()` is what the unit test runs over the files: it is the form the
 * files must keep (word limits, known labels, every reference present).
 */
import earth from '@/data/dissonance/earth.json';
import human from '@/data/dissonance/human.json';
import land from '@/data/dissonance/land.json';
import ocean from '@/data/dissonance/ocean.json';
import overviewFile from '@/data/dissonance/overview.json';
import water from '@/data/dissonance/water.json';

import {
  KINDS,
  LEVELS,
  PACES,
  REACHES,
  SYSTEMS,
  TEMPOS,
  type Claim,
  type Entry,
  type Overview,
  type Reference,
  type System,
  type SystemFile,
  type Tile,
} from './dissonanceTerms';

export * from './dissonanceTerms';

/** A record with its number in the list and its references looked up. */
export interface Dissonance extends Entry {
  /** "D07": its place in the list, stable while the files keep their order. */
  id: string;
  n: number;
  references: Reference[];
}

const FILES: Record<System, SystemFile> = {
  land: land as unknown as SystemFile,
  ocean: ocean as unknown as SystemFile,
  earth: earth as unknown as SystemFile,
  water: water as unknown as SystemFile,
  human: human as unknown as SystemFile,
};

export const overview = overviewFile as unknown as Overview;

const claimsOf = (e: Entry): Claim[] => [e.cascade.first, e.cascade.second, e.cascade.third, ...e.claims];

/** Every reference key an entry cites, in the order first used. */
export function refKeys(e: Entry): string[] {
  const keys = [...(e.figure ? [e.figure.ref] : []), ...claimsOf(e).flatMap((c) => c.refs)];
  return [...new Set(keys)];
}

export const dissonances: Dissonance[] = SYSTEMS.flatMap((s) => FILES[s.id].entries.map((e) => ({ e, refs: FILES[s.id].references }))).map(
  ({ e, refs }, i) => ({
    ...e,
    n: i + 1,
    id: `D${String(i + 1).padStart(2, '0')}`,
    references: refKeys(e)
      .map((k) => refs.find((r) => r.key === k))
      .filter((r): r is Reference => Boolean(r)),
  }),
);

export const bySlug = (slug: string) => dissonances.find((d) => d.slug === slug);

/** Every reference across all files, one per work, by first author and year. */
export function allReferences(): Reference[] {
  const seen = new Map<string, Reference>();
  const every = [...SYSTEMS.flatMap((s) => FILES[s.id].references), ...overview.references];
  for (const r of every) {
    const id = (r.doi ?? r.url).toLowerCase();
    if (!seen.has(id)) seen.set(id, r);
  }
  return [...seen.values()].sort((a, b) => a.authors.localeCompare(b.authors) || a.year - b.year);
}

/** The same list in the groups it came from: the five parts of the world, then the overview. A work is listed under the first group that cites it. */
export function referencesByGroup(): { name: string; refs: Reference[] }[] {
  const seen = new Set<string>();
  const fresh = (list: Reference[]) =>
    list
      .filter((r) => {
        const id = (r.doi ?? r.url).toLowerCase();
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      })
      .sort((a, b) => a.authors.localeCompare(b.authors) || a.year - b.year);
  return [...SYSTEMS.map((s) => ({ name: s.name, refs: fresh(FILES[s.id].references) })), { name: 'The wider picture: theory, critique and open records', refs: fresh(overview.references) }];
}

export const tiles = (): Tile[] =>
  dissonances.map((d) => ({
    id: d.id,
    slug: d.slug,
    name: d.name,
    oneLine: d.oneLine,
    system: d.system,
    kind: d.kind,
    core: d.core,
    harm: d.harm,
    berlin: d.berlin.visible,
    figure: d.figure ? { value: d.figure.value, label: d.figure.label } : null,
  }));

// ---------------------------------------------------------------------------
// The form the files must keep.

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const isUrl = (s: unknown) => typeof s === 'string' && /^https?:\/\/\S+$/.test(s);
const ids = <T extends { id: string }>(list: T[]) => list.map((x) => x.id) as string[];

/** Most words allowed in each piece of running text. */
export const LIMITS = {
  name: 9,
  oneLine: 32,
  figureLabel: 20,
  inStep: 75,
  keptBy: 40,
  outOfStep: 85,
  driver: 7,
  claim: 42,
  affected: 45,
  travels: 50,
  amplifies: 40,
  dampens: 40,
  tipping: 40,
  surprise: 45,
  evidenceEnds: 55,
  weakFit: 50,
  berlinNote: 40,
  distant: 34,
  lead: 40,
  perceptible: 45,
} as const;

/** Problems with one system's file, as sentences. An empty list means the file is sound. */
export function check(file: SystemFile, system: System): string[] {
  const out: string[] = [];
  const keys = new Set(file.references.map((r) => r.key));
  const levels = ids(LEVELS);
  const long = (where: string, text: unknown, max: number) => {
    if (typeof text !== 'string' || !text.trim()) out.push(`${where}: missing`);
    else if (words(text) > max) out.push(`${where}: ${words(text)} words, limit ${max}`);
  };
  const claim = (where: string, c: Claim) => {
    if (!c) return void out.push(`${where}: missing`);
    long(where, c.text, LIMITS.claim);
    if (!levels.includes(c.level)) out.push(`${where}: unknown level "${c.level}"`);
    if (!Array.isArray(c.refs)) out.push(`${where}: refs must be a list`);
    else for (const k of c.refs) if (!keys.has(k)) out.push(`${where}: reference "${k}" is not in the file`);
    // A claim said to be seen or shown must say where.
    if (['observed', 'causal', 'correlation'].includes(c.level) && !c.refs?.length) out.push(`${where}: "${c.level}" needs a reference`);
  };

  if (new Set(file.references.map((r) => r.key)).size !== file.references.length) out.push('references: a key is used twice');
  for (const r of file.references) {
    const w = `reference ${r.key}`;
    if (!r.authors || !r.title || !r.venue) out.push(`${w}: authors, title and venue are all needed`);
    if (!Number.isInteger(r.year) || r.year < 1800 || r.year > 2027) out.push(`${w}: year ${r.year}`);
    if (!isUrl(r.url)) out.push(`${w}: url`);
    if (r.doi !== null && !/^10\.\d{4,9}\/\S+$/.test(r.doi)) out.push(`${w}: doi "${r.doi}" (give it bare, as 10.xxxx/…)`);
    if (typeof r.verified !== 'boolean') out.push(`${w}: verified must be true or false`);
  }

  const slugs = new Set<string>();
  for (const e of file.entries) {
    const w = e.slug || '(no slug)';
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.slug ?? '')) out.push(`${w}: slug must be lower-case words joined by hyphens`);
    if (slugs.has(e.slug)) out.push(`${w}: slug used twice`);
    slugs.add(e.slug);
    if (e.system !== system) out.push(`${w}: system is "${e.system}", file is "${system}"`);
    if (!ids(KINDS).includes(e.kind)) out.push(`${w}: unknown kind "${e.kind}"`);
    if (!levels.includes(e.core)) out.push(`${w}: unknown core level "${e.core}"`);
    if (!levels.includes(e.harm)) out.push(`${w}: unknown harm level "${e.harm}"`);
    if (!(e.tempo in TEMPOS)) out.push(`${w}: unknown tempo "${e.tempo}"`);
    if (!ids(REACHES).includes(e.reach)) out.push(`${w}: unknown reach "${e.reach}"`);
    if (!ids(PACES).includes(e.pace)) out.push(`${w}: unknown pace "${e.pace}"`);
    long(`${w} name`, e.name, LIMITS.name);
    long(`${w} oneLine`, e.oneLine, LIMITS.oneLine);
    long(`${w} inStep`, e.inStep, LIMITS.inStep);
    long(`${w} keptBy`, e.keptBy, LIMITS.keptBy);
    long(`${w} outOfStep`, e.outOfStep, LIMITS.outOfStep);
    long(`${w} affected`, e.affected, LIMITS.affected);
    long(`${w} travels`, e.travels, LIMITS.travels);
    long(`${w} amplifies`, e.amplifies, LIMITS.amplifies);
    long(`${w} dampens`, e.dampens, LIMITS.dampens);
    long(`${w} surprise`, e.surprise, LIMITS.surprise);
    long(`${w} evidenceEnds`, e.evidenceEnds, LIMITS.evidenceEnds);
    long(`${w} weakFit`, e.weakFit, LIMITS.weakFit);
    long(`${w} perceptible`, e.perceptible, LIMITS.perceptible);
    if (e.tipping !== null) long(`${w} tipping`, e.tipping, LIMITS.tipping);
    if (!Array.isArray(e.drivers) || e.drivers.length < 1 || e.drivers.length > 5) out.push(`${w}: 1 to 5 drivers`);
    else e.drivers.forEach((d, i) => long(`${w} driver ${i + 1}`, d, LIMITS.driver));
    if (e.figure) {
      if (!e.figure.value || e.figure.value.length > 16) out.push(`${w} figure: value must be 16 characters or fewer`);
      long(`${w} figure label`, e.figure.label, LIMITS.figureLabel);
      if (!keys.has(e.figure.ref)) out.push(`${w} figure: reference "${e.figure.ref}" is not in the file`);
      if (!levels.includes(e.figure.level)) out.push(`${w} figure: unknown level`);
    }
    claim(`${w} cascade.first`, e.cascade?.first);
    claim(`${w} cascade.second`, e.cascade?.second);
    claim(`${w} cascade.third`, e.cascade?.third);
    if (!Array.isArray(e.claims) || e.claims.length < 3 || e.claims.length > 6) out.push(`${w}: 3 to 6 claims`);
    else e.claims.forEach((c, i) => claim(`${w} claim ${i + 1}`, c));
    if (typeof e.berlin?.visible !== 'boolean') out.push(`${w}: berlin.visible must be true or false`);
    long(`${w} berlin note`, e.berlin?.note, LIMITS.berlinNote);
    if (!Array.isArray(e.distant) || e.distant.length > 3) out.push(`${w}: up to 3 distant links`);
    else
      e.distant.forEach((d, i) => {
        long(`${w} distant ${i + 1}`, d.text, LIMITS.distant);
        if (!d.place) out.push(`${w} distant ${i + 1}: place`);
        if (!levels.includes(d.level)) out.push(`${w} distant ${i + 1}: unknown level`);
      });
    if (!Array.isArray(e.datasets) || e.datasets.length < 1 || e.datasets.length > 4) out.push(`${w}: 1 to 4 datasets`);
    else
      e.datasets.forEach((d, i) => {
        if (!d.name || !d.measures || !d.access) out.push(`${w} dataset ${i + 1}: name, measures and access are all needed`);
        if (!isUrl(d.url)) out.push(`${w} dataset ${i + 1}: url`);
        if (d.api !== null && !isUrl(d.api)) out.push(`${w} dataset ${i + 1}: api must be an address or null`);
      });
    long(`${w} lead`, e.lead?.text, LIMITS.lead);
    if (![1, 2, 3, 4, 5, 6].includes(e.lead?.actor)) out.push(`${w}: lead.actor must be 1 to 6`);
  }
  return out;
}

/** Problems with the overview file. */
export function checkOverview(o: Overview): string[] {
  const out: string[] = [];
  const keys = new Set(o.references.map((r) => r.key));
  const cited = (where: string, refs: string[]) => {
    for (const k of refs ?? []) if (!keys.has(k)) out.push(`${where}: reference "${k}" is not in the file`);
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.checkedOn ?? '')) out.push('checkedOn: a date as YYYY-MM-DD');
  if (!Array.isArray(o.summary) || o.summary.length < 2 || o.summary.length > 5) out.push('summary: 2 to 5 paragraphs');
  else o.summary.forEach((p, i) => words(p) > 90 && out.push(`summary ${i + 1}: ${words(p)} words, limit 90`));
  o.findings?.forEach((f, i) => {
    if (!f.title || words(f.text) > 70) out.push(`finding ${i + 1}: a title, and 70 words at most`);
    cited(`finding ${i + 1}`, f.refs);
  });
  o.frameworks?.forEach((f) => {
    for (const [k, v] of Object.entries({ claim: f.claim, limits: f.limits, use: f.use })) if (!v || words(v) > 60) out.push(`framework ${f.name} ${k}: needed, 60 words at most`);
    cited(`framework ${f.name}`, f.refs);
  });
  o.critique?.forEach((c, i) => {
    for (const [k, v] of Object.entries({ assumption: c.assumption, objection: c.objection, concede: c.concede })) if (!v || words(v) > 70) out.push(`critique ${i + 1} ${k}: needed, 70 words at most`);
    cited(`critique ${i + 1}`, c.refs);
  });
  o.datasets?.forEach((d) => {
    if (!isUrl(d.url)) out.push(`dataset ${d.name}: url`);
    if (d.api !== null && !isUrl(d.api)) out.push(`dataset ${d.name}: api must be an address or null`);
    if (!['detect', 'evaluate', 'both'].includes(d.use)) out.push(`dataset ${d.name}: use`);
  });
  for (const r of o.references ?? []) {
    if (!isUrl(r.url)) out.push(`reference ${r.key}: url`);
    if (r.doi !== null && !/^10\.\d{4,9}\/\S+$/.test(r.doi)) out.push(`reference ${r.key}: doi`);
  }
  return out;
}

export const filesBySystem = FILES;
