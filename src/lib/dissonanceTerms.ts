/**
 * The words /dissonance is written in: the kinds of record, the labels for how
 * firm a claim is, and the shape of one record. No records are loaded here, so
 * a part of the page that runs in the reader's browser can use these without
 * bringing the whole list with it. The records are in src/lib/dissonance.ts.
 */
/** Which part of the world the record belongs to. */
export type System = 'land' | 'ocean' | 'earth' | 'water' | 'human';
/**
 * What sort of change it really is. Only `timing` is two things drifting
 * apart in time; the rest are filed here so the page can say so.
 */
export type Kind = 'timing' | 'trend' | 'stock' | 'threshold' | 'pressure';
/** How firm a claim is, firmest first. */
export type Level = 'observed' | 'causal' | 'correlation' | 'modelled' | 'plausible' | 'speculative';
export type Tempo = 'seasonal' | 'continuous' | 'episodic' | 'cumulative';
/** How far the consequences are documented to reach. */
export type Reach = 'site' | 'region' | 'continent' | 'planet';
/** How long the change takes to show itself. */
export type Pace = 'weeks' | 'years' | 'decades' | 'centuries';
/** Who could act: 1 household, 2 community, 3 research group, 4 local authority, 5 national, 6 international. */
export type Actor = 1 | 2 | 3 | 4 | 5 | 6;

export interface Claim {
  text: string;
  level: Level;
  refs: string[];
}

export interface Reference {
  key: string;
  /** Short form, as cited: "Both & Visser". */
  authors: string;
  year: number;
  title: string;
  /** Journal, report series or publisher. */
  venue: string;
  doi: string | null;
  url: string;
  /** False when the link could not be opened while the notes were written. */
  verified: boolean;
}

export interface DataSource {
  name: string;
  measures: string;
  url: string;
  access: string;
  /** Address of the provider's own page describing its programming interface, if one was found there. */
  api: string | null;
}

export interface Entry {
  slug: string;
  name: string;
  system: System;
  kind: Kind;
  oneLine: string;
  /** The one number that carries the record, in the source's own terms. */
  figure: { value: string; label: string; ref: string; level: Level } | null;
  /** How firm it is that the change is happening. */
  core: Level;
  /** How firm it is that the change does harm further along. */
  harm: Level;
  inStep: string;
  keptBy: string;
  outOfStep: string;
  drivers: string[];
  tempo: Tempo;
  reach: Reach;
  pace: Pace;
  cascade: { first: Claim; second: Claim; third: Claim };
  affected: string;
  travels: string;
  amplifies: string;
  dampens: string;
  tipping: string | null;
  surprise: string;
  claims: Claim[];
  evidenceEnds: string;
  /** Where calling this "out of rhythm" is weak. */
  weakFit: string;
  berlin: { visible: boolean; note: string };
  distant: { place: string; text: string; level: Level }[];
  datasets: DataSource[];
  /** A first pointer only; interventions are not assessed yet. */
  lead: { text: string; actor: Actor };
  perceptible: string;
}

export interface SystemFile {
  entries: Entry[];
  references: Reference[];
}

export interface Overview {
  /** The day the sources were last opened, as YYYY-MM-DD. */
  checkedOn: string;
  summary: string[];
  findings: { title: string; text: string; refs: string[] }[];
  frameworks: { name: string; claim: string; limits: string; use: string; refs: string[] }[];
  critique: { assumption: string; objection: string; concede: string; refs: string[] }[];
  datasets: {
    name: string;
    measures: string;
    coverage: string;
    history: string;
    update: string;
    resolution: string;
    access: string;
    api: string | null;
    limits: string;
    use: 'detect' | 'evaluate' | 'both';
    url: string;
  }[];
  openQuestions: string[];
  references: Reference[];
}

export const SYSTEMS: { id: System; name: string; short: string; colour: string }[] = [
  { id: 'land', name: 'Timing of life on land', short: 'Land', colour: '#2f8f3c' },
  { id: 'ocean', name: 'Oceans and marine life', short: 'Ocean', colour: '#2a6fdb' },
  { id: 'earth', name: 'Ice, air, forest and fire', short: 'Ice and fire', colour: '#8b6fe0' },
  { id: 'water', name: 'Water, soil and nutrients', short: 'Water and soil', colour: '#0f9aa0' },
  { id: 'human', name: 'Light, heat, air and land use', short: 'Human-made', colour: '#e0457b' },
];

export const KINDS: { id: Kind; name: string; gloss: string }[] = [
  { id: 'timing', name: 'Timing mismatch', gloss: 'Two things that kept time with each other now happen at different times.' },
  { id: 'trend', name: 'Steady trend', gloss: 'One quantity moves in one direction, year on year.' },
  { id: 'stock', name: 'Store running down', gloss: 'Something built up slowly is being used or lost faster than it returns.' },
  { id: 'threshold', name: 'Threshold', gloss: 'A system that can switch state and may not switch back the way it came.' },
  { id: 'pressure', name: 'Added pressure', gloss: 'Something people put into a place that was not there before.' },
];

export const LEVELS: { id: Level; name: string; gloss: string }[] = [
  { id: 'observed', name: 'Observed', gloss: 'Measured directly, more than once.' },
  { id: 'causal', name: 'Established cause', gloss: 'The mechanism is shown, by experiment or by several independent lines.' },
  { id: 'correlation', name: 'Correlation', gloss: 'The two move together; cause not shown.' },
  { id: 'modelled', name: 'Modelled', gloss: 'A result of a simulation, not yet seen.' },
  { id: 'plausible', name: 'Plausible, unverified', gloss: 'A mechanism that makes sense and has not been tested.' },
  { id: 'speculative', name: 'Speculative', gloss: 'A scenario. No direct evidence.' },
];

export const PACES: { id: Pace; name: string }[] = [
  { id: 'weeks', name: 'Days to weeks' },
  { id: 'years', name: 'Seasons to years' },
  { id: 'decades', name: 'Decades' },
  { id: 'centuries', name: 'Centuries' },
];

export const REACHES: { id: Reach; name: string }[] = [
  { id: 'planet', name: 'The planet' },
  { id: 'continent', name: 'A continent or ocean basin' },
  { id: 'region', name: 'A region' },
  { id: 'site', name: 'One place' },
];

export const ACTORS: Record<Actor, string> = {
  1: 'A household',
  2: 'A community, school or small organisation',
  3: 'An artist, research group or university',
  4: 'A local authority',
  5: 'A national government or major industry',
  6: 'International coordination',
};

export const TEMPOS: Record<Tempo, string> = {
  seasonal: 'Returns each season',
  continuous: 'Goes on all the time',
  episodic: 'Comes in episodes',
  cumulative: 'Builds up',
};

export const systemOf = (id: System) => SYSTEMS.find((s) => s.id === id)!;
export const kindOf = (id: Kind) => KINDS.find((k) => k.id === id)!;
export const levelOf = (id: Level) => LEVELS.find((l) => l.id === id)!;
/** 6 for observed down to 1 for speculative. */
export const levelRank = (id: Level) => LEVELS.length - LEVELS.findIndex((l) => l.id === id);

/** What the tile on the index needs, and no more: the index sends this to the reader's browser. */
export interface Tile {
  id: string;
  slug: string;
  name: string;
  oneLine: string;
  system: System;
  kind: Kind;
  core: Level;
  harm: Level;
  berlin: boolean;
  figure: { value: string; label: string } | null;
}
