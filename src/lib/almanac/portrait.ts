/**
 * Gathers what the public record says about a place through the year. Every
 * source is free and needs no key, and each answer is kept for a month under
 * the place's rounded coordinates, so asking again for the same town costs
 * nothing and is immediate. A source that fails leaves a gap, never an error:
 * a calendar can still be written from the parts that arrived.
 */
import { unstable_cache } from 'next/cache';
import { PAST_FROM, PAST_YEARS, pastUrl, summarise, summarisePast, powerUrl, type Daily } from './climate';
import { fetchHolidays } from './holidays';
import { getJson } from './http';
import { languageFor } from './language';
import { fetchNature } from './nature';
import { SPANS } from './spans';
import type { Climate, Holiday, Nature, Past, Place, Portrait, Ties } from './types';

const MONTH = 30 * 86400;
/** One decimal of a degree is about 11 km: finer than the weather grid, coarse enough to share between neighbours. */
const key = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

interface PowerResponse {
  geometry: { coordinates: [number, number, number] };
  properties: { parameter: Daily };
}

const cachedClimate = unstable_cache(
  async (lat: string, lon: string, toYear: number): Promise<Climate> => {
    const fromYear = toYear - 9;
    // The answer is about half a megabyte; only the summary is kept.
    const res = await getJson<PowerResponse>(powerUrl(Number(lat), Number(lon), fromYear, toYear), { timeoutMs: 45000, cacheSeconds: 0 });
    return summarise(res.properties.parameter, Number(lat), res.geometry.coordinates[2] ?? 0, fromYear, toYear);
  },
  ['almanac-climate-v2'],
  { revalidate: MONTH },
);

interface TemperatureResponse {
  properties: { parameter: { T2M: Record<string, number> } };
}

/** The first fifteen years NASA's record holds, and the last fifteen, asked for side by side: two small answers of about 90 kB. */
const cachedPast = unstable_cache(
  async (lat: string, lon: string, toYear: number): Promise<Past> => {
    const thenYears: [number, number] = [PAST_FROM, PAST_FROM + PAST_YEARS - 1];
    const nowYears: [number, number] = [toYear - PAST_YEARS + 1, toYear];
    const [then, now] = await Promise.all(
      [thenYears, nowYears].map((y) => getJson<TemperatureResponse>(pastUrl(Number(lat), Number(lon), y[0], y[1]), { timeoutMs: 30000, cacheSeconds: 0 })),
    );
    return summarisePast(then.properties.parameter.T2M, now.properties.parameter.T2M, thenYears, nowYears);
  },
  ['almanac-past-v1'],
  { revalidate: MONTH },
);

const cachedNature = unstable_cache(
  async (lat: string, lon: string, locale: string): Promise<Nature> =>
    fetchNature({ name: '', region: '', country: '', countryCode: '', latitude: Number(lat), longitude: Number(lon) }, locale),
  ['almanac-nature-v2'],
  { revalidate: MONTH },
);

const cachedHolidays = unstable_cache(async (countryCode: string, year: number): Promise<Holiday[]> => fetchHolidays(countryCode, year), ['almanac-holidays-v1'], {
  revalidate: MONTH,
});

/** The last full calendar year. */
const lastYear = () => new Date().getUTCFullYear() - 1;

export function climateOf(place: Place): Promise<Climate> {
  return cachedClimate(key(place.latitude), key(place.longitude), lastYear());
}

export function pastOf(place: Place): Promise<Past> {
  return cachedPast(key(place.latitude), key(place.longitude), lastYear());
}

const cachedTies = unstable_cache(
  // The year is part of the key only: a new year's birds are read afresh.
  async (lat: string, lon: string, countryCode: string, _year: number): Promise<Ties> => {
    const place: Place = { name: '', region: '', country: '', countryCode, latitude: Number(lat), longitude: Number(lon) };
    // Loaded only when asked for: it brings the map-drawing code, which nothing else here needs.
    const { fetchTies } = await import('./tiesFetch');
    return fetchTies(place);
  },
  ['almanac-ties-v8'],
  { revalidate: MONTH },
);

/**
 * The regions a place is tied to by birds recorded in each at opposite times of year, with how the weather has
 * changed at both ends. The two are kept apart: the birds and the map for a month once read, each end's weather for
 * a month once it has answered, so a day when the weather model is silent does not leave a month of empty figures.
 */
export async function tiesOf(place: Place): Promise<Ties> {
  const year = lastYear();
  const ties = await cachedTies(key(place.latitude), key(place.longitude), place.countryCode, year);
  const { addChanges } = await import('./tiesFetch');
  return addChanges(ties, (p) => cachedPast(key(p.latitude), key(p.longitude), year));
}

export function natureOf(place: Place): Promise<Nature> {
  return cachedNature(key(place.latitude), key(place.longitude), languageFor(place.countryCode).code);
}

export function holidaysOf(place: Place): Promise<Holiday[]> {
  return place.countryCode ? cachedHolidays(place.countryCode, new Date().getUTCFullYear()).catch(() => []) : Promise.resolve([]);
}

const reason = (e: unknown) => (e instanceof Error ? e.message : 'no answer');

/** Everything at once, for writing a calendar. */
export async function gatherPortrait(place: Place): Promise<Portrait> {
  const [climate, nature, holidays, past] = await Promise.allSettled([
    climateOf(place),
    natureOf(place),
    cachedHolidays(place.countryCode, new Date().getUTCFullYear()),
    pastOf(place),
  ]);
  const gaps: string[] = [];
  if (climate.status === 'rejected') gaps.push(`The weather record could not be read (${reason(climate.reason)}).`);
  if (nature.status === 'rejected') gaps.push(`Sightings of plants and animals could not be read (${reason(nature.reason)}).`);
  return {
    place,
    language: languageFor(place.countryCode),
    spans: SPANS,
    climate: climate.status === 'fulfilled' ? climate.value : null,
    nature: nature.status === 'fulfilled' ? nature.value : null,
    holidays: holidays.status === 'fulfilled' ? holidays.value : [],
    gaps,
    past: past.status === 'fulfilled' ? past.value : null,
  };
}

/** Check and tidy a place sent by the page. */
export function readPlace(input: unknown): Place | null {
  if (!input || typeof input !== 'object') return null;
  const p = input as Record<string, unknown>;
  const latitude = Number(p.latitude);
  const longitude = Number(p.longitude);
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const name = text(p.name, 80);
  if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  const countryCode = text(p.countryCode, 2).toUpperCase();
  return {
    name,
    region: text(p.region, 80),
    country: text(p.country, 60),
    countryCode: /^[A-Z]{2}$/.test(countryCode) ? countryCode : '',
    latitude: Math.round(latitude * 1000) / 1000,
    longitude: Math.round(longitude * 1000) / 1000,
  };
}
