/**
 * Sound, as three more views of a place: aircraft noise over the whole city,
 * all traffic noise over the satellite's square, and what that noise leaves of
 * a bird's hearing on the field itself.
 *
 * The noise comes from Berlin's strategic noise maps of 2007, 2012, 2017 and
 * 2022 (Umweltatlas Berlin). They are computed by the city from counted
 * traffic, on a 10 m grid, as a yearly average weighted towards evening and
 * night (L_DEN). No microphone is involved, so every view here is a model.
 * The maps of 2022 were computed by a different method from the earlier ones,
 * so a change between years is partly the method.
 *
 * Built by scripts/observatory/fetch_noise.py. Only places with a public noise
 * map have these views; today that is Berlin.
 */
import raw from '@/data/observatory/noise.json';
import type { PlaceKey } from '@/lib/observatory';
import type { Provenance, Tier } from '@/lib/scales';

export interface NoiseYear {
  /** The quietest band the aircraft map and the all-traffic map can tell apart, dB. */
  airFloor: number;
  allFloor: number;
  /** Ground inside the city where aircraft noise is over 55, 60 and 65 dB, km². */
  airKm2: Record<'55' | '60' | '65', number>;
  /** Distance from the site to the nearest ground over 55 dB from aircraft, km. */
  airNearestKm: number | null;
  /** Share of the mapped square and of the field in each band, bands 1 to 7. */
  squareShare: number[];
  fieldShare: number[];
  /** The band at the site itself. */
  siteBand: number;
}
export interface NoisePlace {
  lat: number;
  lon: number;
  windows: Record<'city' | 'square' | 'field', { km: number; px: number }>;
  /** The field's boundary from the city's register of green spaces, rings of [lon, lat]. */
  field: { name: string; areaM2: number; rings: [number, number][][] };
  years: Record<string, NoiseYear>;
}
const file = raw as unknown as { fetched: string; places: Partial<Record<PlaceKey, NoisePlace>> };
export const noise = file.places;
export const noiseFetched = file.fetched;
export const NOISE_ROOT = '/images/observatory/noise/';
export const hasNoise = (place: PlaceKey): boolean => place in noise;
export const noiseYears = (place: PlaceKey): number[] => Object.keys(noise[place]?.years ?? {}).map(Number);

export const SOUND_VIEWS = [
  { key: 'air', tier: 'Macro', name: 'Aircraft noise', size: '48 KM', metres: 48000, kind: 'Model' },
  { key: 'traffic', tier: 'Macro', name: 'All traffic noise', size: '11 KM', metres: 11400, kind: 'Model' },
  { key: 'hearing', tier: 'Meso', name: 'How far a song carries', size: '3 KM', metres: 3000, kind: 'Model' },
  { key: 'record', tier: 'Meso', name: 'Flights and skylarks', size: '1995 TO 2025', metres: 2000, kind: 'Witnessed' },
] as const satisfies readonly { key: string; tier: Tier; name: string; size: string; metres: number; kind: Provenance }[];
export type SoundKey = (typeof SOUND_VIEWS)[number]['key'];
export const isSound = (key: string): key is SoundKey => SOUND_VIEWS.some((v) => v.key === key);

/** The picture that carries one map: a grey image whose value is the band times 32. */
export const noisePicture = (place: PlaceKey, window: 'city-air' | 'city-all' | 'square-all' | 'field-all', year: number) => `${NOISE_ROOT}${place}-${window}-${year}.png`;

/** Lower edge of each band in dB; band 1 has none. Band 0 is ground outside the map. */
const EDGE = [NaN, NaN, 50, 55, 60, 65, 70, 75];

/** A band in words. `floor` is the quietest level the map tells apart (50 or 55). */
export function bandLabel(band: number, floor: number): string {
  if (band <= 0) return 'Outside the map';
  const lowest = floor === 55 ? 2 : 1;
  if (band <= lowest) return `${floor} dB or less`;
  if (band >= 7) return 'Over 75 dB';
  return `${EDGE[band]} to ${EDGE[band] + 5} dB`;
}

/**
 * How much of the area a listener can hear across is left when the background
 * is `steps` bands (of 5 dB) louder. Sound spreading out from a point loses
 * 6 dB per doubling of distance, so the distance a call carries falls by a
 * factor of 10^(dB/20) and the area by 10^(dB/10): 3 dB halves the area, 5 dB
 * leaves about a third, 10 dB a tenth (Barber, Crooks & Fristrup 2010). It
 * ignores what air and ground absorb, and treats the map's yearly average as
 * the level at the moment of listening.
 */
export function listeningShare(steps: number): number {
  return Math.pow(10, (-5 * Math.max(0, steps)) / 10);
}

/** The quietest band that covers any real part of the field (at least 1 %). */
export function quietestBand(share: number[]): number {
  const i = share.findIndex((s) => s >= 0.01);
  return i < 0 ? 1 : i + 1;
}

/** Listening area averaged over the field, as a share of what the field's quietest band would give. */
export function fieldListening(share: number[]): number {
  const q = quietestBand(share);
  const total = share.reduce((a, s, i) => (i + 1 >= q ? a + s : a), 0);
  return share.reduce((a, s, i) => (i + 1 >= q ? a + s * listeningShare(i + 1 - q) : a), 0) / (total || 1);
}

/** Share of a window at or above a level (55, 60, 65, 70 or 75 dB). */
export function shareOver(share: number[], db: 55 | 60 | 65 | 70 | 75): number {
  const from = EDGE.indexOf(db);
  return share.reduce((a, s, i) => (i + 1 >= from ? a + s : a), 0);
}

export interface Airport {
  key: string;
  name: string;
  lat: number;
  lon: number;
  /** ISO day flying began or ended, where it falls inside the years mapped. */
  opened?: string;
  closed?: string;
  /** The first map that includes this airport's noise; absent if none does. */
  mappedFrom?: number;
  note: string;
}
/** Berlin's three airports. Dates: Flughafen Berlin Brandenburg GmbH and the Berlin Senate. */
export const AIRPORTS: Partial<Record<PlaceKey, Airport[]>> = {
  berlin: [
    { key: 'thf', name: 'Tempelhof', lat: 52.4736, lon: 13.4017, closed: '2008-10-30', note: 'This site. Still flying when the 2007 map was made, but left out of it.' },
    { key: 'txl', name: 'Tegel', lat: 52.5597, lon: 13.2877, closed: '2020-11-08', mappedFrom: 2007, note: 'The city airport of West Berlin.' },
    { key: 'ber', name: 'Schönefeld, now BER', lat: 52.3667, lon: 13.5033, mappedFrom: 2012, note: 'Outside the city line. Only the part of its noise that falls inside Berlin is mapped.' },
  ],
};
/** Whether an airport was flying in the year a map describes. */
export const flying = (a: Airport, year: number): boolean => (!a.opened || +a.opened.slice(0, 4) <= year) && (!a.closed || +a.closed.slice(0, 4) > year);

/** Where a point falls in a window centred on the site, 0 to 1 from the north-west. */
export function inWindow(site: { lat: number; lon: number }, km: number, lat: number, lon: number): { u: number; v: number } {
  const dLat = km / 2 / 111.32;
  const dLon = km / 2 / (111.32 * Math.cos((site.lat * Math.PI) / 180));
  return { u: (lon - (site.lon - dLon)) / (2 * dLon), v: (site.lat + dLat - lat) / (2 * dLat) };
}

/** Colour of a band of noise on the dark ground: from ember to pale flame. */
export const HEAT: [number, number, number][] = [
  [5, 5, 5],
  [20, 20, 22],
  [38, 34, 44],
  [92, 36, 78],
  [170, 48, 72],
  [232, 98, 52],
  [255, 176, 66],
  [255, 240, 190],
];

/** Aircraft noise on the dark city: brighter than HEAT, since there is so little of it. Bands 3 to 7. */
export const FLAME: Record<number, [number, number, number]> = { 3: [214, 72, 62], 4: [244, 122, 52], 5: [255, 178, 66], 6: [255, 220, 130], 7: [255, 250, 224] };

/** Whether a map of a given year includes an airport's noise. */
export const mapped = (a: Airport, year: number): boolean => a.mappedFrom !== undefined && a.mappedFrom <= year;

/** The year of flying each map's aircraft noise was computed from. The 2022 map uses 2021, when the pandemic had thinned traffic. */
export const AIR_TRAFFIC_YEAR: Record<number, string> = {
  2007: 'Tegel in 2005',
  2012: 'Tegel in 2011, Schönefeld in 2010',
  2017: 'Tegel in 2015, Schönefeld in 2010',
  2022: 'BER in 2021, a year thinned by the pandemic',
};

/** A skylark singing on the field itself, recorded there and shared for reuse with credit. */
export const SKYLARK_SONG = {
  src: '/audio/observatory/skylark-tempelhofer-feld-2022-03-27.mp3',
  by: 'Donald Davesne',
  on: '27 March 2022',
  licence: 'CC BY 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  page: 'https://www.inaturalist.org/observations/110035950',
  seconds: 10,
} as const;

/**
 * How loud the generated traffic rumble plays against the song, as a gain,
 * when the ground is `steps` bands of 5 dB louder than the quietest the map
 * tells apart. Each band is a true 5 dB step; where the scale starts is a
 * choice, since a speaker's volume is not a sound level.
 */
export const RUMBLE_BASE = 0.045;
export function rumbleGain(steps: number): number {
  return RUMBLE_BASE * Math.pow(10, (5 * Math.max(0, Math.min(6, steps))) / 20);
}
