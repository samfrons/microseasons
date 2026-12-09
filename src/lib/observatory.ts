/**
 * The observatory's data and the small amount of logic on top of it.
 *
 * One cycle of the 72 microseasons (4 Feb 2025 to 3 Feb 2026) for three
 * places. Two real open sources, built by scripts/observatory/:
 *  - "model": Open-Meteo historical archive (default model choice; for this period most
 *    likely ECMWF IFS on a 9 km grid, not a reanalysis), daily
 *    values averaged over each microseason.
 *  - "satellite": NASA MODIS MOD13Q1 vegetation index (NDVI), one 250 m pixel,
 *    one best look per 16-day window, via the ORNL DAAC subset service.
 * The mud-cell voltage is a model with assumed parameters. No cell exists.
 */
import raw from '@/data/observatory/data.json';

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
  modelGrid: { lat: number; lon: number };
  pixelM: number;
  spans: Span[];
  looks: Look[];
}

export const placeKeys = ['berlin', 'leipzig', 'kyoto'] as const;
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

/** Assumed plateau under load for a settled mud cell, in volts. */
export const V_PLATEAU = 0.35;

/**
 * A guess at what a settled mud cell would read under its resistor, from soil
 * temperature alone: zero in frozen ground, otherwise the assumed plateau
 * halved for every 10 °C below 25 °C (Q10 = 2). A model to be replaced by
 * readings, not a prediction to quote.
 */
export function modelVoltage(soilT: number): number {
  if (soilT <= 0) return 0;
  return Math.round(V_PLATEAU * Math.min(1, Math.pow(2, (soilT - 25) / 10)) * 1000) / 1000;
}
