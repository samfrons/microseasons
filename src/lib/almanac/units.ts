/**
 * Which measures a place is shown and written in. The records are always
 * stored in metric (°C, mm, cm, m, m/s); they are converted where they are
 * shown to a visitor or handed to the writing models, so that a calendar for
 * an American town speaks of 39 °F and five inches of snow from start to
 * finish and nobody, person or model, has to convert on the way.
 */
export type Units = 'metric' | 'us';

/*
 * Places where everyday weather is given in Fahrenheit and inches: the United
 * States and its territories, the Bahamas, Belize, the Cayman Islands, Palau,
 * Micronesia, the Marshall Islands and Liberia. (Myanmar keeps some of its own
 * and imperial measures but reports weather in °C, so it stays metric.)
 */
const US_MEASURES = new Set(['US', 'PR', 'GU', 'VI', 'AS', 'MP', 'UM', 'BS', 'BZ', 'KY', 'PW', 'FM', 'MH', 'LR']);

export const unitsFor = (countryCode?: string | null): Units => (US_MEASURES.has((countryCode ?? '').toUpperCase()) ? 'us' : 'metric');

const round = (v: number, places: number) => Number(v.toFixed(places));

export interface Measures {
  units: Units;
  /** A temperature, to one decimal. */
  temp(c: number): number;
  /** A difference between two temperatures. */
  tempStep(c: number): number;
  tempUnit: string;
  /** Rain in a span or a year. */
  rain(mm: number): number;
  rainUnit: string;
  /** Snow lying on the ground. */
  depth(cm: number): number;
  depthUnit: string;
  height(m: number): number;
  heightUnit: string;
  speed(ms: number): number;
  speedUnit: string;
  distance(km: number): number;
  distanceUnit: string;
  /** The thresholds the records count days against, as written in these units. */
  freezing: string;
  hot: string;
  /** One line naming the units, for the top of the sheet given to the writers. */
  note: string;
}

const METRIC: Measures = {
  units: 'metric',
  temp: (c) => round(c, 1),
  tempStep: (c) => round(c, 1),
  tempUnit: '°C',
  rain: (mm) => round(mm, 1),
  rainUnit: 'mm',
  depth: (cm) => round(cm, 1),
  depthUnit: 'cm',
  height: (m) => Math.round(m),
  heightUnit: 'm',
  speed: (ms) => round(ms, 1),
  speedUnit: 'm/s',
  distance: (km) => Math.round(km),
  distanceUnit: 'km',
  freezing: '0 °C',
  hot: '30 °C',
  note: 'Temperatures are in °C, rain in mm, lying snow in cm, heights in metres, wind in m/s. Keep to these units.',
};

const US: Measures = {
  units: 'us',
  temp: (c) => round((c * 9) / 5 + 32, 1),
  tempStep: (c) => round((c * 9) / 5, 1),
  tempUnit: '°F',
  rain: (mm) => round(mm / 25.4, 2),
  rainUnit: 'in',
  depth: (cm) => round(cm / 2.54, 1),
  depthUnit: 'in',
  height: (m) => Math.round(m / 0.3048),
  heightUnit: 'ft',
  speed: (ms) => round(ms * 2.23694, 1),
  speedUnit: 'mph',
  distance: (km) => Math.round(km / 1.60934),
  distanceUnit: 'miles',
  freezing: '32 °F',
  hot: '86 °F',
  note: 'Temperatures are in °F, rain and lying snow in inches, heights in feet, wind in miles per hour, as people in this place give them. Keep to these units; never give °C, millimetres or centimetres.',
};

export const measures = (units: Units): Measures => (units === 'us' ? US : METRIC);

/**
 * Rewrites the metric figures inside a ready-made sentence ("mean 24.5 °C,
 * highs near 27 °C", "2.8 °C cooler than the span before", "12 mm in the
 * span") for a place that uses the other measures. Used for the turning
 * points, whose wording is stored with the records.
 */
export function localise(text: string, units: Units): string {
  if (units === 'metric') return text;
  const m = US;
  return text
    .replace(/(-?\d+(?:\.\d+)?) °C( warmer| cooler| colder)?/g, (_, n: string, change?: string) => `${change ? m.tempStep(Number(n)) : m.temp(Number(n))} °F${change ?? ''}`)
    .replace(/(\d+(?:\.\d+)?) mm\b/g, (_, n: string) => `${m.rain(Number(n))} in`)
    .replace(/(\d+(?:\.\d+)?) cm\b/g, (_, n: string) => `${m.depth(Number(n))} in`);
}

/** Does a written entry give a measure in the units this place does not use? Checked in code, so it costs nothing. */
export function otherUnits(text: string, units: Units): boolean {
  return units === 'us' ? /°\s?C\b|\bmm\b|\bcm\b|millimet|centimet|\bkm\b|kilomet/i.test(text) : /°\s?F\b|\binch(es)?\b/i.test(text);
}
