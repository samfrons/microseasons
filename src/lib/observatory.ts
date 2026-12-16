/**
 * The observatory's data and the small amount of logic on top of it.
 *
 * One cycle of the 72 microseasons (4 Feb 2025 to 3 Feb 2026) for four
 * places: three city sites, the ground of a closed coal mine and a farming hamlet on the Atlantic shore. Two real open sources, built by scripts/observatory/:
 *  - "model": Open-Meteo historical archive (default model choice; for this period most
 *    likely ECMWF IFS on a 9 km grid, not a reanalysis), daily
 *    values averaged over each microseason.
 *  - "satellite": NASA MODIS MOD13Q1 vegetation index (NDVI), one 250 m pixel,
 *    one best look per 16-day window, via the ORNL DAAC subset service.
 * The mud-cell voltage is a model whose parameters are ranges read from
 * published cells (src/lib/bio). No cell exists here.
 */
import raw from '@/data/observatory/data.json';
import { MUD_CENTRAL, mudVoltage, mudVoltageCentral } from '@/lib/bio/models';
import { MUD_PRIORS } from '@/lib/bio/priors';
import { band, monteCarlo, type Band } from '@/lib/bio/uncertainty';

export interface Span {
  id: number;
  from: string;
  to: string;
  /** Air temperature at 2 m, mean and lowest, in °C. */
  tMean: number;
  tMin: number;
  /** Totals over the span: rain in mm, snowfall in cm. */
  precip: number;
  snow: number;
  /** Soil at 0 to 7 cm: temperature in °C, water content in m³/m³. */
  soilT: number;
  soilM: number;
  /** Mean cloud cover in %. */
  cloud: number;
}

export interface Look {
  /** First day of the 16-day window the look was chosen from. */
  window: string;
  /** The day the chosen pixel was actually observed; null if there was none. */
  day: string | null;
  ndvi: number | null;
  /** MOD13Q1 pixel reliability: -1 no data, 0 good, 1 marginal, 2 snow or ice, 3 cloud. */
  reliability: number;
}

export interface Place {
  name: string;
  site: string;
  lat: number;
  lon: number;
  /** A city site, or the ground of a closed mine. Absent means a city. */
  kind?: 'city' | 'mine';
  /** For a mine: the day it closed. */
  closed?: string;
  /** Which weather model the spans come from, where it is not the default (Open-Meteo, about 9 km). */
  model?: { source: string; label: string; gridKm: number; note: string };
  modelGrid: { lat: number; lon: number };
  pixelM: number;
  spans: Span[];
  looks: Look[];
}

export const placeKeys = ['berlin', 'leipzig', 'kyoto', 'marl', 'wainscott'] as const;
export type PlaceKey = (typeof placeKeys)[number];

export const observatory = raw as unknown as {
  cycle: { from: string; to: string };
  places: Record<PlaceKey, Place>;
};

export const RELIABILITY: Record<number, string> = {
  [-1]: 'No data',
  0: 'Good',
  1: 'Marginal',
  2: 'Snow or ice',
  3: 'Cloud',
};

const DAY = 86_400_000;
const t = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** A look shows the ground only if it has a day and was not snow, cloud or fill. */
export const usable = (l: Look) => l.day !== null && (l.reliability === 0 || l.reliability === 1);

export interface LookResult {
  /** A usable look taken inside the span. */
  inSpan: Look | null;
  /** A look inside the span that saw cloud or snow instead of the ground. */
  blocked: Look | null;
  /** The closest usable look outside the span; days is negative when it came before. */
  nearest: { look: Look; days: number } | null;
}

export function lookFor(looks: Look[], from: string, to: string): LookResult {
  const a = t(from);
  const b = t(to);
  const inside = looks.filter((l) => l.day !== null && t(l.day) >= a && t(l.day) <= b);
  const inSpan = inside.find(usable) ?? null;
  const blocked = inSpan ? null : (inside.find((l) => !usable(l)) ?? null);
  let nearest: LookResult['nearest'] = null;
  if (!inSpan) {
    for (const l of looks.filter(usable)) {
      const d = t(l.day as string);
      const days = Math.round((d < a ? d - a : d - b) / DAY);
      if (!nearest || Math.abs(days) < Math.abs(nearest.days)) nearest = { look: l, days };
    }
  }
  return { inSpan, blocked, nearest };
}

/** How many of a place's 72 microseasons contain a usable satellite look. */
export function coverage(place: Place): number {
  return place.spans.filter((s) => lookFor(place.looks, s.from, s.to).inSpan).length;
}

/** The plateau under load a settled mud cell is drawn with, in volts: the most likely value of a range of 0.05 to 0.5 V. */
export const V_PLATEAU = MUD_CENTRAL['mud.vPlateau'];

/**
 * The single best guess at what a settled mud cell would read under its
 * resistor, from soil temperature alone: zero in frozen ground, otherwise the
 * plateau scaled by how published cells answer to cold (a factor of 1.6 per
 * 10 °C below an optimum of 30 °C). Every number in it is the middle of a
 * range; `voltageBand` gives the range. A model to be replaced by readings,
 * not a prediction to quote. Method and sources: /methodology.
 */
export function modelVoltage(soilT: number): number {
  return mudVoltageCentral(soilT);
}

const BAND_RUN = monteCarlo(MUD_PRIORS, (d) => d, { n: 800, seed: 'mud-band' });

/** The 5 % to 95 % range of the same guess, over the ranges of every assumption behind it. */
export function voltageBand(soilT: number): Band {
  const draws = Array.from({ length: BAND_RUN.n }, (_, i) => Object.fromEntries(Object.entries(BAND_RUN.inputs).map(([k, v]) => [k, v[i]])));
  return band(draws.map((d) => mudVoltage(soilT, d)));
}
