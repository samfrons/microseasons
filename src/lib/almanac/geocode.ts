/**
 * Finding a place by name, or naming the place at a pair of coordinates, with
 * Photon (OpenStreetMap data, free, made for search-as-you-type).
 */
import { getJson } from './http';
import type { Place } from './types';

interface PhotonFeature {
  properties: {
    name?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
    countrycode?: string;
    osm_value?: string;
  };
  geometry: { coordinates: [number, number] };
}

/** Kinds of place a calendar can be made for, best first. */
const KINDS = ['city', 'town', 'village', 'municipality', 'borough', 'suburb', 'quarter', 'neighbourhood', 'hamlet', 'island', 'locality'];

function toPlace(f: PhotonFeature): Place | null {
  const p = f.properties;
  const name = p.name ?? p.city;
  if (!name || !p.country) return null;
  const [longitude, latitude] = f.geometry.coordinates;
  return {
    name,
    region: [p.city && p.city !== name ? p.city : null, p.state ?? p.county].filter(Boolean).join(', '),
    country: p.country,
    countryCode: (p.countrycode ?? '').toUpperCase(),
    latitude: Math.round(latitude * 1000) / 1000,
    longitude: Math.round(longitude * 1000) / 1000,
  };
}

/** Up to six places matching what was typed, towns and cities first. */
export async function searchPlaces(query: string): Promise<Place[]> {
  const q = new URLSearchParams({ q: query, limit: '12', lang: 'en', osm_tag: 'place' });
  const data = await getJson<{ features: PhotonFeature[] }>(`https://photon.komoot.io/api/?${q}`, { timeoutMs: 8000 });
  const rank = (f: PhotonFeature) => {
    const i = KINDS.indexOf(f.properties.osm_value ?? '');
    return i === -1 ? KINDS.length : i;
  };
  const seen = new Set<string>();
  return data.features
    .filter((f) => rank(f) < KINDS.length)
    // Photon lists the best-known match first; within that order, a city outranks a hamlet of the same name.
    .map((f, i) => ({ f, score: i + rank(f) * 2 }))
    .sort((a, b) => a.score - b.score)
    .map(({ f }) => toPlace(f))
    .filter((p): p is Place => {
      if (!p) return false;
      const key = `${p.name}|${p.region}|${p.countryCode}`;
      return !seen.has(key) && Boolean(seen.add(key));
    })
    .slice(0, 6);
}

/** The town or district at a point, for "use where I am". */
export async function placeAt(latitude: number, longitude: number): Promise<Place | null> {
  const q = new URLSearchParams({ lat: latitude.toFixed(4), lon: longitude.toFixed(4), lang: 'en', limit: '5' });
  const data = await getJson<{ features: PhotonFeature[] }>(`https://photon.komoot.io/reverse?${q}`, { timeoutMs: 8000 });
  for (const f of data.features) {
    const p = f.properties;
    const name = p.city ?? p.name;
    if (!name || !p.country) continue;
    return {
      name,
      region: p.state ?? p.county ?? '',
      country: p.country,
      countryCode: (p.countrycode ?? '').toUpperCase(),
      latitude: Math.round(latitude * 1000) / 1000,
      longitude: Math.round(longitude * 1000) / 1000,
    };
  }
  return null;
}
