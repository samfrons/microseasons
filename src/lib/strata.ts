/**
 * The contour panel: the ground around a site, cut into channels.
 *
 * Elevation over the square around the site, smoothed, is split into bands of equal area, so each
 * band becomes one channel network of about the same size. A cell on the
 * border between two bands stays oak: those cells are the walls.
 *
 * The terrain is measured. The sediments named for the bands are a proposal:
 * nothing is built and no sediment has been tested.
 */
import { areas, elevationAt } from '@/lib/scales';

export type PlaceKey = 'berlin' | 'leipzig' | 'kyoto';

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
  n: number;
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

export function strata(place: PlaceKey, n = 84, bands = SEDIMENTS.length): Strata {
  const a = areas[place];
  const e = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) e[j * n + i] = elevationAt(a, i / (n - 1), j / (n - 1));
  // Smooth first: a channel has to be wide enough to rout and to fill.
  for (let pass = 0; pass < 3; pass++) {
    const src = Float32Array.from(e);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let sum = 0;
        let w = 0;
        for (let dj = -2; dj <= 2; dj++)
          for (let di = -2; di <= 2; di++) {
            const x = i + di;
            const y = j + dj;
            if (x < 0 || y < 0 || x >= n || y >= n) continue;
            sum += src[y * n + x];
            w++;
          }
        e[j * n + i] = sum / w;
      }
  }
  const sorted = Float32Array.from(e).sort();
  const cut = Array.from({ length: bands - 1 }, (_, k) => sorted[Math.floor(((k + 1) * sorted.length) / bands)]);
  const band = new Uint8Array(n * n);
  const range: [number, number][] = Array.from({ length: bands }, () => [Infinity, -Infinity]);
  for (let k = 0; k < e.length; k++) {
    let b = 0;
    while (b < bands - 1 && e[k] >= cut[b]) b++;
    band[k] = b;
    range[b][0] = Math.min(range[b][0], e[k]);
    range[b][1] = Math.max(range[b][1], e[k]);
  }
  const wall = new Uint8Array(n * n);
  const count = new Array(bands).fill(0);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const edge = i === 0 || j === 0 || i === n - 1 || j === n - 1;
      // The higher side of a border keeps the wall, so walls are one cell thick.
      const lower = (i + 1 < n && band[k + 1] < band[k]) || (i > 0 && band[k - 1] < band[k]) || (j + 1 < n && band[k + n] < band[k]) || (j > 0 && band[k - n] < band[k]);
      wall[k] = edge || lower ? 1 : 0;
      if (!wall[k]) count[band[k]]++;
    }
  return { n, band, wall, range, share: count.map((c) => c / (n * n)), lo: sorted[0], hi: sorted[sorted.length - 1] };
}

/**
 * The contour section, mm: upright, as deep as a hanging panel, and paired
 * with one. Behind its front pane each channel is a closed pocket as deep as
 * the panel's cavity.
 */
export const TABLE = { d: 70, back: 14, cavity: 42, glass: 6, rim: 30, clear: 450, gap: 24, mudShare: 0.4 } as const;

/** Where the contour section sits against the glass panel, and how big that makes it. */
export type Pairing = 'below' | 'beside';
/** Below, it takes the panel's width; beside, its height. Square either way, like the ground it shows. */
export const SIDE: Record<Pairing, number> = { below: 550, beside: 860 };
/** Cells across: about 10 mm each, wide enough to rout. */
export const cellsFor = (pair: Pairing) => Math.round((SIDE[pair] - 2 * TABLE.rim) / 10);

/** Litres one band's pockets hold: sediment settled in the lower part, water above it. */
export function bandLitres(s: Strata, b: number, side: number): { mud: number; water: number } {
  const inner = side - 2 * TABLE.rim;
  const litres = (s.share[b] * inner * inner * TABLE.cavity) / 1e6;
  return { mud: litres * TABLE.mudShare, water: litres * (1 - TABLE.mudShare) };
}

/** Filled weight of the contour section alone, kg: one pane, oak at 0.7 kg/L, wet sediment at 1.6, water at 1. */
export function sectionKg(s: Strata, side: number): number {
  const glass = (side / 1000) ** 2 * TABLE.glass * 2.5;
  const inner = side - 2 * TABLE.rim;
  const open = s.share.reduce((t, x) => t + x, 0);
  const fill = s.share.reduce((t, _, b) => t + bandLitres(s, b, side).mud * 1.6 + bandLitres(s, b, side).water, 0);
  const oakL = (side * side * TABLE.d - inner * inner * (TABLE.cavity * open + TABLE.glass)) / 1e6;
  return glass + fill + oakL * 0.7;
}
