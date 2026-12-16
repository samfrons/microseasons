/**
 * Shapes shared by "make your own calendar": the place a visitor picks, what
 * the public record says about that place through the year (its portrait),
 * and the calendar written from it. The same shapes travel from the server to
 * the page and into the database, so they hold plain JSON only.
 */
import type { Voice } from './voices';

export interface Place {
  /** Town or district, as the visitor picked it. */
  name: string;
  region: string;
  country: string;
  /** ISO 3166-1 alpha-2, upper case; '' when unknown. */
  countryCode: string;
  latitude: number;
  longitude: number;
}

/** One of the 72 five-day windows of the traditional calendar. */
export interface SpanInfo {
  id: number;
  /** 0 to 23: which of the 24 solar terms holds it. */
  term: number;
  /** "4–8 Feb". */
  dates: string;
  fromMonth: number;
  fromDay: number;
  /** The traditional Japanese entry for the same days, for comparison. */
  classic: string;
}

/** Ten-year means for one span. */
export interface SpanClimate {
  id: number;
  /** Mean, mean daily low and mean daily high, °C. */
  t: number;
  lo: number;
  hi: number;
  /** Rain and melted snow over the span, mm. */
  rain: number;
  /** Share of days with at least 1 mm, 0 to 1. */
  wet: number;
  /** Share of days whose low was below 0 °C, 0 to 1. */
  frost: number;
  /** Share of days whose high reached 30 °C, 0 to 1. */
  hot: number;
  /** Snow lying, cm. */
  snow: number;
  /** Relative humidity, %. */
  humid: number;
  /** Wind at 2 m, m/s. */
  wind: number;
  /** Sunlight reaching the ground, kWh per m² per day. */
  sun: number;
  /** Hours between sunrise and sunset at mid-span. */
  light: number;
}

export interface Marker {
  key: string;
  /** "Last frost", "Rains begin". */
  label: string;
  span: number;
  /** "mean low drops below 0 °C on 3 days in 10". */
  detail: string;
}

export interface Climate {
  source: string;
  fromYear: number;
  toYear: number;
  elevation: number;
  spans: SpanClimate[];
  /** Twelve monthly means (°C) and totals (mm), January first. */
  monthT: number[];
  monthRain: number[];
  yearT: number;
  yearRain: number;
  koppen: { code: string; name: string };
  markers: Marker[];
}

/**
 * The same 72 spans in two fifteen-year periods, read from one source in one
 * way so they can be set side by side: how warm each span was then, and now.
 */
export interface Past {
  source: string;
  /** First and last year of the earlier period, and of the recent one. */
  thenYears: [number, number];
  nowYears: [number, number];
  /** Mean temperature of each span, °C. */
  then: number[];
  now: number[];
}

export interface Sighting {
  taxonId: number;
  /** Scientific name. */
  name: string;
  /** Common name in the place's language, and in English. */
  local: string | null;
  english: string | null;
  /** Plant, bird, insect, fungus, mammal, amphibian, reptile, other. */
  group: string;
  /** Records within the radius, all years. */
  count: number;
  /** How many times its usual share of records falls in its best month. */
  lift: number;
  /** Month (1 to 12) with the highest share. */
  month: number;
  /** Span where its weekly records peak, and the spans around it that reach half the peak. */
  peak: number | null;
  from: number | null;
  to: number | null;
}

export interface Nature {
  source: string;
  radiusKm: number;
  /** Research-grade species recorded within the radius. */
  species: number;
  /** Seasonal species: the ones whose records bunch in part of the year. */
  seasonal: Sighting[];
  /** The most recorded species all year, for context. */
  common: { name: string; local: string | null; english: string | null; group: string; count: number }[];
}

export interface Holiday {
  /** "2026-11-02". */
  date: string;
  local: string;
  english: string;
  span: number;
}

export interface Language {
  /** ISO 639-1 code used to ask for common names; 'en' when unknown. */
  code: string;
  /** "Spanish". */
  name: string;
}

/** Everything gathered for a place. A part is null when its source could not be read. */
export interface Portrait {
  place: Place;
  language: Language;
  spans: SpanInfo[];
  climate: Climate | null;
  nature: Nature | null;
  holidays: Holiday[];
  /** Plain sentences about anything that could not be read. */
  gaps: string[];
  /** Then and now, for "how far has this season moved". Missing on calendars made before it was gathered. */
  past?: Past | null;
}

/** An entry its owner would not want written over: kept on purpose, or reworded by hand and not let go since. */
export const isKept = (s: Pick<Season, 'kept' | 'edited'>) => (s.kept === undefined ? Boolean(s.edited) : s.kept);

export type SubjectKind = 'weather' | 'light' | 'plant' | 'animal' | 'water' | 'sky' | 'people';

export interface Design {
  /** One strong colour for marks and today's hand. */
  accent: string;
  /** Four colours the wheel runs through, one per quarter from span 1. */
  quarters: [string, string, string, string];
  /** A pale ground the calendar sits on. */
  paper: string;
  /** One thing from the place a drawing or engraving could repeat. */
  motif: string;
}

export interface CalendarPlan {
  /** Language the names are written in. */
  language: string;
  title: string;
  titleEnglish: string;
  /** Two or three sentences on what makes this place's year its own. */
  character: string;
  /** 24 names, three spans each. */
  terms: { name: string; english: string }[];
  /** What each span is named after, before it is worded. */
  subjects: { id: number; kind: SubjectKind; subject: string }[];
  design: Design;
  /** The voice it was last written in; plain when absent. */
  voice?: Voice;
}

export interface Season {
  id: number;
  name: string;
  /** English rendering of the name; equal to `name` when the calendar is in English. */
  english: string;
  line: string;
  /** The record the entry rests on, e.g. "Jacaranda recorded; mean high 29 °C". */
  basis: string;
  kind: SubjectKind;
  /** Colour on the wheel, worked out from the design and the span's weather. */
  colour: string;
  /** True once its owner has reworded it. */
  edited?: boolean;
  /** True once its owner has chosen to keep it: it is left alone when the rest is written again. */
  kept?: boolean;
}

export interface Usage {
  model: string;
  input: number;
  output: number;
}

/** A finished calendar, as stored and as shown. */
export interface Calendar {
  id: string;
  slug: string;
  title: string;
  isPublic: boolean;
  createdAt: string;
  portrait: Portrait;
  plan: CalendarPlan;
  seasons: Season[];
}

/** What the writing route sends while it works, one JSON object per line. */
export type MakeEvent =
  | { type: 'stage'; stage: 'gather' | 'plan' | 'write' | 'check' | 'save'; /** With the first stage: roughly how long the whole thing takes. */ minutes?: number }
  | { type: 'plan'; plan: CalendarPlan }
  | { type: 'season'; season: Season }
  | { type: 'done'; slug: string }
  | { type: 'error'; message: string };

/** A bird recorded around the place in one half of the year only. */
export interface Traveller {
  /** Scientific name. */
  name: string;
  english: string | null;
  /** Records around the place in its season there. */
  here: number;
  /** Of its records elsewhere in the other season, the share that fall in this region (0 to 1). */
  share: number;
}

/** How the weeks of a journey have changed at one end of it, in the weather model. */
export interface EndChange {
  /** °C, now against then. */
  warming: number;
  /** Days by which those weeks' temperature now comes earlier (below zero) or later; null where the year is too even to say. */
  days: number | null;
}

/** A region the place is tied to by birds recorded in each at opposite times of year. */
export interface Tie {
  /** ISO country code. */
  code: string;
  region: string;
  /** The middle of those birds' records there. */
  latitude: number;
  longitude: number;
  km: number;
  /** Compass bearing from the place, in degrees. */
  bearing: number;
  /** When its birds are at the place; they are in the region in the other of the two. */
  season: 'dec-feb' | 'jun-aug';
  /** The travellers' shares added up: about how many species' worth of records the region holds. */
  weight: number;
  travellers: Traveller[];
  here: EndChange | null;
  there: EndChange | null;
  /** Where it sits on the map, as fractions of the map's width and height. */
  x: number;
  y: number;
}

export interface Ties {
  source: string;
  /** Birds were counted within this distance of the place. */
  radiusKm: number;
  /** Degrees of longitude either side of the place that were searched for them. */
  band: number;
  /** How many birds are recorded here in one half of the year only, and how many of those were followed. */
  found: number;
  followed: number;
  ties: Tie[];
  thenYears: [number, number] | null;
  nowYears: [number, number] | null;
  /**
   * A map centred on the place, true in direction from it: the land as one SVG path on a square of `size`. A place
   * `km` away is drawn (km / reachKm) ^ power of the way to the edge; power is 1 where distance is drawn true.
   */
  map: { land: string; size: number; reachKm: number; power: number; /** The point the map is drawn around. */ centre: { latitude: number; longitude: number } };
}
