/**
 * The year as one slow run of colour: ice, first green, deep green, olive,
 * amber, rust, grey, and back to ice. The hall of 72 panels is lit from these
 * stops, and pages that draw the 72 seasons flat use them too, so a season
 * has the same colour wherever it appears. A design choice, not a measured
 * pigment.
 */
export const YEAR_STOPS: [number, string][] = [
  [0, '#b9c6cb'], [9, '#c9cfa4'], [18, '#9dbb6c'], [29, '#4f8f58'], [39, '#7f9448'],
  [48, '#b98f4c'], [55, '#9c5f44'], [63, '#807c80'], [72, '#b9c6cb'],
];

const rgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));

/** The colour of a point in the year, 0 to 72 (microseason 1 begins at 0), as r, g, b. */
export function yearRgb(at: number): [number, number, number] {
  const p = ((at % 72) + 72) % 72;
  const k = YEAR_STOPS.findIndex(([stop]) => stop > p);
  const [a0, c0] = YEAR_STOPS[k - 1];
  const [a1, c1] = YEAR_STOPS[k];
  const f = (p - a0) / (a1 - a0);
  const A = rgb(c0);
  const B = rgb(c1);
  return [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * f)) as [number, number, number];
}

/** The colour of a microseason, 1 to 72, optionally see-through. */
export function yearColour(ko: number, alpha = 1): string {
  const [r, g, b] = yearRgb(ko - 0.5);
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * The few fixed colours a page may use beside the year: one for each kind of
 * record and each kind of living thing, taken from the same stops so they sit
 * with the seasons. Fills and marks only; text stays ink.
 */
export const TONE = {
  ice: '#b9c6cb',
  green: '#4f8f58',
  olive: '#7f9448',
  amber: '#b98f4c',
  rust: '#9c5f44',
  slate: '#48596b',
  grey: '#807c80',
} as const;
