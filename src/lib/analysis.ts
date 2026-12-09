/**
 * The models of `src/lib/bio` run on the observatory's own records: one
 * place, 72 microseasons, the temperatures the station and the reanalysis
 * hold. Everything the observatory and twin pages print about "what the
 * cell would do" comes through here, so both pages and the methodology page
 * quote the same numbers.
 */
import { awakeCount, calendarYear, mudYear, type CalendarYear, type MudYear, type Venue } from '@/lib/bio';
import { history, mean, RECENT, theilSen } from '@/lib/history';
import { observatory, type PlaceKey } from '@/lib/observatory';

/** The two ends of the soil record that are compared: its first twenty years and its last. */
export const SOIL_EARLY: [number, number] = [1981, 2000];
export const SOIL_LATE: [number, number] = [2006, 2025];

/** Soil temperature of each microseason in the one cycle the observatory follows (2025 to 2026), from the weather model. */
export const cycleSoil = (place: PlaceKey): number[] => observatory.places[place].spans.map((s) => s.soilT);

/** Mean soil temperature of each microseason over a span of years, from the reanalysis. Null where fewer than half the years have a value. */
export function soilClimate(place: PlaceKey, span: [number, number]): (number | null)[] {
  const s = history[place].soil;
  return Array.from({ length: 72 }, (_, k) => {
    const v: (number | null)[] = [];
    for (let y = span[0]; y <= span[1]; y++) v.push(s.temp[y - s.from]?.[k] ?? null);
    return v.filter((x) => x !== null).length * 2 >= v.length ? mean(v) : null;
  });
}

/** The fewest years a microseason's station mean may rest on. Kyoto's record has gaps after 2001 and some microseasons have only six. */
export const MIN_YEARS = 5;

/** Mean air temperature of each microseason over a span of years, from the weather station: the mean of the years that have a value. */
export function airClimate(place: PlaceKey, span: [number, number] = RECENT): (number | null)[] {
  return airYears(place, span).map((v) => (v.length >= MIN_YEARS ? mean(v) : null));
}

/** The station values behind each microseason's mean. */
function airYears(place: PlaceKey, span: [number, number]): number[][] {
  const h = history[place];
  return Array.from({ length: 72 }, (_, k) => {
    const v: number[] = [];
    for (let y = span[0]; y <= span[1]; y++) {
      const x = h.temp[y - h.from]?.[k] ?? null;
      if (x !== null) v.push(x);
    }
    return v;
  });
}

/** The smallest number of years behind any microseason's station mean at a place. */
export const thinnestAirYears = (place: PlaceKey, span: [number, number] = RECENT): number => Math.min(...airYears(place, span).map((v) => v.length));

const cache = new Map<string, unknown>();
function once<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

export interface MudAnalysis {
  /** The cycle the observatory follows. */
  cycle: MudYear;
  /** The first and last twenty years of the soil record. */
  early: MudYear;
  late: MudYear;
  /** Awake microseasons in every year of the soil record, at the central draw; null for a year with gaps. */
  years: { year: number; awake: number | null }[];
  /** Change in awake microseasons per decade (Theil-Sen), or null. */
  awakePerDecade: number | null;
}

/** The mud cell at one place: this cycle, the two ends of the record, and the trend between them. */
export function mudAnalysis(place: PlaceKey): MudAnalysis {
  return once(`mud:${place}`, () => {
    const s = history[place].soil;
    const years = s.temp.map((row, i) => ({ year: s.from + i, awake: row.every((v) => v !== null) ? awakeCount(row) : null }));
    const slope = theilSen(years.map((y) => ({ x: y.year, y: y.awake })));
    return {
      cycle: mudYear(cycleSoil(place), { seed: `mud-cycle-${place}` }),
      early: mudYear(soilClimate(place, SOIL_EARLY), { seed: `mud-early-${place}` }),
      late: mudYear(soilClimate(place, SOIL_LATE), { seed: `mud-late-${place}` }),
      years,
      awakePerDecade: slope === null ? null : slope * 10,
    };
  });
}

/** The calendar at one place and in one kind of room, on the station's last thirty years. */
export function calendarAnalysis(place: PlaceKey, venue: Venue): CalendarYear {
  return once(`cal:${place}:${venue}`, () => calendarYear(airClimate(place), venue, { seed: `calendar-${venue}` }));
}

/** Microseasons 18 to 48: early May to early October, when the ground is in leaf. */
export const LEAF_KO: [number, number] = [18, 48];

export interface ClosureRecord {
  closedYear: number;
  /** Mean leaf-season greenness of the site pixel in each year, 0 to 1; null where fewer than five looks were usable. */
  years: { year: number; ndvi: number | null; looks: number }[];
  before: number | null;
  after: number | null;
  /** Change in greenness per decade before and after closure (Theil-Sen), or null with fewer than ten years. */
  trendBefore: number | null;
  trendAfter: number | null;
}

/**
 * What one satellite pixel over a closed mine's ground has looked like, year
 * by year, before and after the day it closed. One 232 m pixel, so it mixes
 * whatever stands on it; a new roof lowers it as surely as a felled tree.
 */
export function closureRecord(place: PlaceKey): ClosureRecord | null {
  const p = observatory.places[place];
  if (p.kind !== 'mine' || !p.closed) return null;
  return once(`closure:${place}`, () => {
    const closedYear = +p.closed!.slice(0, 4);
    const g = history[place].green;
    const years = g.v.map((row, i) => {
      const v = row.slice(LEAF_KO[0] - 1, LEAF_KO[1]).filter((x): x is number => x !== null && x >= 0);
      return { year: g.from + i, ndvi: v.length >= 5 ? v.reduce((a, b) => a + b, 0) / v.length / 100 : null, looks: v.length };
    });
    // The closing year itself belongs to neither side: the pit shut in its last fortnight.
    const before = years.filter((y) => y.year < closedYear);
    const after = years.filter((y) => y.year > closedYear);
    const trend = (ys: typeof years) => {
      const s = theilSen(ys.map((y) => ({ x: y.year, y: y.ndvi })));
      return s === null ? null : s * 10;
    };
    return { closedYear, years, before: mean(before.map((y) => y.ndvi)), after: mean(after.map((y) => y.ndvi)), trendBefore: trend(before), trendAfter: trend(after) };
  });
}

/** Everything the observatory page prints for one place. Computed once on the server and handed to the page. */
export interface PlaceAnalysis {
  mud: MudAnalysis;
  closure: ClosureRecord | null;
}

/** Round every number so the page carries four significant places, not sixteen. */
export function trimmed<T>(value: T): T {
  return JSON.parse(JSON.stringify(value, (_k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v)));
}

export const placeAnalysis = (place: PlaceKey): PlaceAnalysis => trimmed({ mud: mudAnalysis(place), closure: closureRecord(place) });
