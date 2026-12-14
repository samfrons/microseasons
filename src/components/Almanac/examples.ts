/**
 * Places a visitor can try with one tap, before typing anything. Berlin and
 * Kyoto sit at the points this site's own study uses (Tempelhofer Feld, the
 * Kamo riverbank); the weather behind a made calendar is on a grid of about
 * 50 km, so each stands for its city.
 */
import type { Place } from '@/lib/almanac/types';

export const EXAMPLE_PLACES: Place[] = [
  { name: 'Berlin', region: 'Berlin', country: 'Germany', countryCode: 'DE', latitude: 52.473, longitude: 13.404 },
  { name: 'Kyoto', region: 'Kyoto Prefecture', country: 'Japan', countryCode: 'JP', latitude: 35.025, longitude: 135.762 },
  { name: 'Oaxaca', region: 'Oaxaca', country: 'Mexico', countryCode: 'MX', latitude: 17.061, longitude: -96.725 },
  { name: 'Cape Town', region: 'Western Cape', country: 'South Africa', countryCode: 'ZA', latitude: -33.925, longitude: 18.424 },
  { name: 'Reykjavik', region: 'Capital Region', country: 'Iceland', countryCode: 'IS', latitude: 64.146, longitude: -21.942 },
  { name: 'Singapore', region: '', country: 'Singapore', countryCode: 'SG', latitude: 1.352, longitude: 103.82 },
];
