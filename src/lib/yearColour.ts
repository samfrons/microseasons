/**
 * Two runs of colour round the year.
 *
 * YEAR_STOPS is what the hall of 72 panels is lit from: ice, first green,
 * deep green, olive, amber, rust, grey. It belongs to the hall.
 *
 * PAGE_STOPS is the cleaner run flat pages use, built on the owner's map
 * palette (deep sea teals, greens, periwinkle, lilac, pink, pale ice) with a
 * yellow, an orange and a red added for late summer and autumn: pale ice in
 * February, blossom pink in April, greens through summer, yellow to red in
 * autumn, teal in the dark of the year. Design choices, not measured pigments.
 */
export const YEAR_STOPS: [number, string][] = [
  [0, '#b9c6cb'], [9, '#c9cfa4'], [18, '#9dbb6c'], [29, '#4f8f58'], [39, '#7f9448'],
  [48, '#b98f4c'], [55, '#9c5f44'], [63, '#807c80'], [72, '#b9c6cb'],
];

export const PAGE_STOPS: [number, string][] = [
  [0, '#e6eef1'], [6, '#b5c7e3'], [11, '#cfa3dc'], [15, '#e3aad4'], [21, '#8cc688'], [27, '#5ea46a'],
  [33, '#37754a'], [39, '#5ba69e'], [45, '#f2cf5b'], [51, '#f29a4a'], [56, '#e8604c'], [62, '#3a7076'],
  [67, '#b5c7e3'], [72, '#e6eef1'],
];

const rgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));

/** The colour of a point in the year, 0 to 72 (microseason 1 begins at 0), as r, g, b. */
export function yearRgb(at: number): [number, number, number] {
  const p = ((at % 72) + 72) % 72;
  const k = PAGE_STOPS.findIndex(([stop]) => stop > p);
  const [a0, c0] = PAGE_STOPS[k - 1];
  const [a1, c1] = PAGE_STOPS[k];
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
 * The fixed colours a page may use beside the year, from the same palette:
 * one for each kind of record and each kind of living thing. Fills and marks
 * only; text stays ink.
 */
export const TONE = {
  navy: '#1c3440',
  deepTeal: '#3a7076',
  teal: '#5ba69e',
  deepGreen: '#37754a',
  green: '#5ea46a',
  periwinkle: '#b5c7e3',
  lilac: '#cfa3dc',
  pink: '#e3aad4',
  ice: '#e6eef1',
  yellow: '#f2cf5b',
  orange: '#f29a4a',
  red: '#e8604c',
} as const;
