/**
 * The contour panel: the ground around a site, cut into channels.
 *
 * Elevation over a strip of the square around the site, smoothed, is split into bands of equal area, so each
 * band becomes one channel network of about the same size. A cell on the
 * border between two bands stays oak: those cells are the walls.
 *
 * The terrain is measured. The sediments named for the bands are a proposal:
 * nothing is built and no sediment has been tested.
 */
import { areas, elevationAt } from '@/lib/scales';
import type { PlaceKey } from '@/lib/observatory';

export type { PlaceKey };

export interface Sediment {
  name: string;
  from: string;
  colour: string;
  why: string;
}

/** Lowest ground first. */
export const SEDIMENTS: Sediment[] = [
  { name: 'River silt', from: 'the bed of the nearest river or canal', colour: '#3a3a36', why: 'Fine, dark and airless a few millimetres down: the classic sediment for a cell of this kind.' },
  { name: 'Pond mud', from: 'a still pond or ditch', colour: '#4d4636', why: 'Rich in rotting leaves, so rich in food for the microbes that give up electrons.' },
  { name: 'Peat', from: 'a fen or bog margin', colour: '#5e4630', why: 'Nearly all organic matter, but acid and slow to break down. Whether it helps or hinders is an open question.' },
  { name: 'Garden loam', from: 'a bed or allotment', colour: '#7a6248', why: 'Ordinary topsoil, flooded. Less food than pond mud; a baseline.' },
  { name: 'Sand', from: 'a dry bank or pit', colour: '#b9a988', why: 'Almost no food and easy for oxygen to enter: expected to give the least, which is the point of including it.' },
];

export interface Strata {
  /** Cells across and down. */
  n: number;
  rows: number;
  /** Band of each cell, 0 for the lowest ground. */
  band: Uint8Array;
  /** 1 where the cell is an oak wall between two bands. */
  wall: Uint8Array;
  /** Lowest and highest elevation of each band, metres. */
  range: [number, number][];
  /** Share of the table each band's channel takes, walls excluded. */
  share: number[];
  lo: number;
  hi: number;
}

export function strata(place: PlaceKey, n = BASE_CELLS.n, rows = BASE_CELLS.rows, bands = SEDIMENTS.length): Strata {
  const a = areas[place];
  const e = new Float32Array(n * rows);
  // The full width of the square, and a strip through its middle as tall as the base allows.
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) e[j * n + i] = elevationAt(a, i / (n - 1), 0.5 + (j - (rows - 1) / 2) / (n - 1));
  // Smooth first: a channel has to be wide enough to rout and to fill.
  for (let pass = 0; pass < 3; pass++) {
    const src = Float32Array.from(e);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        let sum = 0;
        let w = 0;
        for (let dj = -1; dj <= 1; dj++)
          for (let di = -1; di <= 1; di++) {
            const x = i + di;
            const y = j + dj;
            if (x < 0 || y < 0 || x >= n || y >= rows) continue;
            sum += src[y * n + x];
            w++;
          }
        e[j * n + i] = sum / w;
      }
  }
  const sorted = Float32Array.from(e).sort();
  const cut = Array.from({ length: bands - 1 }, (_, k) => sorted[Math.floor(((k + 1) * sorted.length) / bands)]);
  const band = new Uint8Array(n * rows);
  const range: [number, number][] = Array.from({ length: bands }, () => [Infinity, -Infinity]);
  for (let k = 0; k < e.length; k++) {
    let b = 0;
    while (b < bands - 1 && e[k] >= cut[b]) b++;
    band[k] = b;
    range[b][0] = Math.min(range[b][0], e[k]);
    range[b][1] = Math.max(range[b][1], e[k]);
  }
  const wall = new Uint8Array(n * rows);
  const count = new Array(bands).fill(0);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const edge = i === 0 || j === 0 || i === n - 1 || j === rows - 1;
      // The higher side of a border keeps the wall, so walls are one cell thick.
      const lower = (i + 1 < n && band[k + 1] < band[k]) || (i > 0 && band[k - 1] < band[k]) || (j + 1 < rows && band[k + n] < band[k]) || (j > 0 && band[k - n] < band[k]);
      wall[k] = edge || lower ? 1 : 0;
      if (!wall[k]) count[band[k]]++;
    }
  return { n, rows, band, wall, range, share: count.map((c) => c / (n * rows)), lo: sorted[0], hi: sorted[sorted.length - 1] };
}

/**
 * The base of the panel, mm: the bottom of the hanging panel, where its mud
 * is, built as a dark oak cabinet the full width and depth of the panel. Its
 * face is cut into channels, each a pocket behind glass as deep as the cavity.
 */
export const BASE = { w: 550, h: 260, d: 70, back: 14, cavity: 42, glass: 6, rim: 24, mudShare: 0.7 } as const;
/** Cells across and down: about 10 mm each, wide enough to rout. */
export const BASE_CELLS = { n: Math.round((BASE.w - 2 * BASE.rim) / 10), rows: Math.round((BASE.h - 2 * BASE.rim) / 10) } as const;

/** The projection screen, mm: fabric in a tube frame, hung `drop` below the top rail and `off` in front of the glass. */
export const SCREEN = { w: 230, h: 145, tube: 5, off: 38, drop: 330, opacity: 0.8 } as const;

/** Litres one band's pockets hold: sediment in the lower part, water above it. */
export function bandLitres(s: Strata, b: number): { mud: number; water: number } {
  const litres = (s.share[b] * (BASE.w - 2 * BASE.rim) * (BASE.h - 2 * BASE.rim) * BASE.cavity) / 1e6;
  return { mud: litres * BASE.mudShare, water: litres * (1 - BASE.mudShare) };
}
