/**
 * Reads the records behind "what ties this place to others". Three free
 * services, no keys: iNaturalist for the birds around the place in each half
 * of the year, GBIF (which gathers eBird, national bird atlases and others)
 * for where the same species are recorded in the other half, and NASA's
 * weather model for how those months have changed at both ends. About ninety
 * small requests the first time a place is asked for; the answer is then
 * kept for a month.
 */
import { getJson, pool } from './http';
import { BAND, FOLLOWED, JOURNEY, MIN_KM, MONTHS_OF, MOST_TIES, OTHER, band, bearing, changeOver, distanceKm, followsSummer, median, oneSeasonOnly, regionsOf, type Count, type Followed, type Season } from './ties';
import { mapAround } from './tiesMap';
import type { Past, Place, Tie, Ties } from './types';

const INAT = 'https://api.inaturalist.org/v1/observations/species_counts';
const GBIF = 'https://api.gbif.org/v1/occurrence/search';
/** Wider than the 15 km used for the calendar's own sightings: birds are counted over a district. */
const RADIUS_KM = 40;

interface SpeciesCounts {
  results: { count: number; taxon: { name: string; rank: string; preferred_common_name?: string; english_common_name?: string } }[];
}
interface Occurrences {
  count: number;
  facets?: { counts: { name: string; count: number }[] }[];
  results: { decimalLatitude?: number; decimalLongitude?: number }[];
}

async function birdsHere(place: Place, season: Season): Promise<Count[]> {
  const q = new URLSearchParams({
    lat: String(place.latitude),
    lng: String(place.longitude),
    radius: String(RADIUS_KM),
    quality_grade: 'research',
    iconic_taxa: 'Aves',
    month: MONTHS_OF[season].join(','),
    locale: 'en',
    per_page: '200',
  });
  const res = await getJson<SpeciesCounts>(`${INAT}?${q}`);
  return res.results.filter((r) => r.taxon.rank === 'species').map((r) => ({ name: r.taxon.name, english: r.taxon.english_common_name ?? r.taxon.preferred_common_name ?? null, count: r.count }));
}

/** The part of a GBIF question that is the same for the counts by country and for the records themselves. */
function elsewhere(names: string[], months: number[], longitudes: [number, number]): URLSearchParams {
  const q = new URLSearchParams({ hasCoordinate: 'true', occurrenceStatus: 'PRESENT', decimalLongitude: `${longitudes[0]},${longitudes[1]}` });
  for (const n of names) q.append('scientificName', n);
  for (const m of months) q.append('month', String(m));
  return q;
}

/** How many records of a bird (or, with no name, of all birds) each country holds in those months, the most first. */
async function byCountry(name: string | null, months: number[], longitudes: [number, number], most: number): Promise<{ total: number; countries: { code: string; count: number }[] }> {
  const q = elsewhere(name ? [name] : [], months, longitudes);
  // 212 is the class of birds in GBIF's list of species.
  if (!name) q.set('taxonKey', '212');
  q.set('facet', 'country');
  q.set('facetLimit', String(most));
  q.set('limit', '0');
  const res = await getJson<Occurrences>(`${GBIF}?${q}`);
  return { total: res.count, countries: (res.facets?.[0]?.counts ?? []).map((c) => ({ code: c.name, count: c.count })) };
}

const regionName = (code: string) => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
};

/**
 * The birds, the regions and the map. How the weather has changed at each end is left empty here and added by the
 * caller (addChanges), so that this part can be kept for a month even on a day the weather model does not answer.
 */
export async function fetchTies(place: Place): Promise<Ties> {
  // iNaturalist asks for no more than about one request a second.
  const winter = await birdsHere(place, 'dec-feb');
  await new Promise((r) => setTimeout(r, 1100));
  const summer = await birdsHere(place, 'jun-aug');
  const only: Record<Season, Count[]> = { 'dec-feb': oneSeasonOnly(winter, summer), 'jun-aug': oneSeasonOnly(summer, winter) };
  const found = only['dec-feb'].length + only['jun-aug'].length;
  const birds = (['jun-aug', 'dec-feb'] as Season[]).flatMap((season) => only[season].slice(0, FOLLOWED).map((bird) => ({ bird, season })));
  const longitudes = band(place.longitude);

  // Where each is recorded in the other half of the year, by country, and how much it is recorded in the same
  // countries in the half it is here. A bird GBIF does not know by that name is left out.
  const followed = await pool(birds, 6, async ({ bird, season }): Promise<Followed> => {
    try {
      const [other, same] = await Promise.all([byCountry(bird.name, MONTHS_OF[OTHER[season]], longitudes, 8), byCountry(bird.name, MONTHS_OF[season], longitudes, 40)]);
      return { bird, season, total: other.total, countries: other.countries, sameSeason: same.countries };
    } catch {
      return { bird, season, total: 0, countries: [], sameSeason: [] };
    }
  });

  // All bird records by country in each of the two seasons, as the yardstick for "recorded there mostly in the other season".
  const all = await Promise.all((['dec-feb', 'jun-aug'] as Season[]).map((season) => byCountry(null, MONTHS_OF[season], longitudes, 150).catch(() => null)));
  const tally = (a: (typeof all)[number]) => Object.fromEntries((a?.countries ?? []).map((c) => [c.code, c.count]));
  const allBirds = all[0] && all[1] ? { 'dec-feb': tally(all[0]), 'jun-aug': tally(all[1]) } : undefined;

  // Where in each country: the middle of a hundred of those records. More regions are placed than are shown, because some turn out to be too near.
  const candidates = regionsOf(followed, place.countryCode, allBirds).slice(0, MOST_TIES + 4);
  const placed = await pool(candidates, 4, async (r) => {
    const q = elsewhere(r.travellers.map((t) => t.name), MONTHS_OF[OTHER[r.season]], longitudes);
    q.set('country', r.code);
    q.set('limit', '100');
    // About half a megabyte each: read once and not kept, only the middle point is.
    const res = await getJson<Occurrences>(`${GBIF}?${q}`, { timeoutMs: 30000, cacheSeconds: 0 }).catch(() => null);
    const points = (res?.results ?? []).filter((o) => typeof o.decimalLatitude === 'number' && typeof o.decimalLongitude === 'number');
    if (points.length < 5) return null;
    const at = { latitude: Math.round(median(points.map((o) => o.decimalLatitude!)) * 10) / 10, longitude: Math.round(median(points.map((o) => o.decimalLongitude!)) * 10) / 10 };
    return { ...r, ...at, km: Math.round(distanceKm(place, at) / 10) * 10, bearing: Math.round(bearing(place, at)) };
  });
  const far = placed.filter((r): r is NonNullable<typeof r> => r !== null && r.km >= MIN_KM && followsSummer(r.season, place.latitude, r.latitude)).slice(0, MOST_TIES);

  const reachKm = Math.min(15000, Math.max(2500, Math.ceil((Math.max(0, ...far.map((r) => r.km)) * 1.12) / 500) * 500));
  const map = mapAround(place, reachKm, Math.min(...far.map((r) => r.km), reachKm));
  const ties: Tie[] = far.map((r) => ({
    code: r.code,
    region: regionName(r.code),
    latitude: r.latitude,
    longitude: r.longitude,
    km: r.km,
    bearing: r.bearing,
    season: r.season,
    weight: r.weight,
    travellers: r.travellers,
    here: null,
    there: null,
    ...map.at(r),
  }));
  return {
    source: 'iNaturalist research-grade records for the birds here; GBIF occurrence records for where they are elsewhere; NASA POWER for the change',
    radiusKm: RADIUS_KM,
    band: BAND,
    found,
    followed: birds.length,
    ties,
    thenYears: null,
    nowYears: null,
    map: { land: map.land, size: map.size, reachKm, power: map.power, centre: { latitude: place.latitude, longitude: place.longitude } },
  };
}

/** How the months of each journey have changed at both ends. The weather model is asked two places at a time; an end it does not answer for stays empty. */
export async function addChanges(ties: Ties, pastOf: (p: { latitude: number; longitude: number }) => Promise<Past>): Promise<Ties> {
  if (!ties.ties.length) return ties;
  const here = await pastOf(ties.map.centre).catch(() => null);
  const there = await pool(ties.ties, 2, (t) => pastOf(t).catch(() => null));
  return {
    ...ties,
    thenYears: here?.thenYears ?? null,
    nowYears: here?.nowYears ?? null,
    ties: ties.ties.map((t, i) => ({ ...t, here: here ? changeOver(here, JOURNEY[t.season]) : null, there: there[i] ? changeOver(there[i]!, JOURNEY[t.season]) : null })),
  };
}
