/**
 * The example cell for the on-screen activities on /classroom. It is a cell
 * reduced to two numbers, a voltage with nothing connected and an internal
 * resistance. Loading a cell with a series of resistors and plotting the power
 * is the method of Logan et al. 2006; that the power peaks where the load
 * equals the internal resistance is ordinary circuit theory. A real mud cell
 * is messier: its curve bends, and its internal resistance shifts with its
 * conditions (Menicucci et al. 2006). The page says so wherever these numbers
 * are shown.
 *
 * The two numbers are examples, set inside what has been published:
 *  - 0.60 V with nothing connected is under the roughly 0.8 V of Kim et al. 2011;
 *  - the peak, 90 µW, is inside the 15 to 143 µW that seven classroom mud cells
 *    reached in Rumora et al. 2023 (two of the seven gave nothing);
 *  - and they reproduce the worked example in the lessons: 0.30 V across 1 kΩ
 *    is 0.30 mA and 90 µW.
 * 0.30 V across 1 kΩ is more than the seven soils of Jiang et al. 2016 gave on
 * that resistor (6 to 148 mV): this is a good cell, not a typical one.
 */

export const MODEL_CELL = {
  /** Voltage with nothing connected, V. Inside the 0.6–0.8 V the page gives for a healthy cell. */
  openV: 0.6,
  /** Internal resistance, Ω. */
  internalOhm: 1000,
  /** One face of the buried electrode, cm². A 10 cm disc is about 79 cm² (geometry, not a source). */
  anodeCm2: 79,
} as const;

/** The resistors of the best-load lesson, Ω. */
export const LESSON_LOADS = [100, 470, 1000, 4700, 10000] as const;

/** No single cell gives more than about this, V. */
export const ONE_CELL_LIMIT_V = 1.1;

/** Voltage across a load resistor, V. */
export function loadedVolts(loadOhm: number, openV: number = MODEL_CELL.openV, internalOhm: number = MODEL_CELL.internalOhm): number {
  if (!(loadOhm > 0)) return 0;
  return (openV * loadOhm) / (loadOhm + internalOhm);
}

export interface Worked {
  /** mA */
  milliamps: number;
  /** µW */
  microwatts: number;
  /** µW per cm² of electrode, when an area is given. */
  microwattsPerCm2: number | null;
}

/** Ohm's law, as the reading record needs it: current and power from a voltage and a resistor. */
export function workOut(volts: number, loadOhm: number, areaCm2?: number): Worked | null {
  if (!(volts >= 0) || !(loadOhm > 0)) return null;
  const amps = volts / loadOhm;
  const microwatts = volts * amps * 1e6;
  return {
    milliamps: amps * 1e3,
    microwatts,
    microwattsPerCm2: areaCm2 && areaCm2 > 0 ? microwatts / areaCm2 : null,
  };
}

/** "1 kΩ", "470 Ω". */
export function ohmLabel(ohm: number): string {
  return ohm >= 1000 ? `${+(ohm / 1000).toFixed(1)} kΩ` : `${ohm} Ω`;
}

/** A repeatable stream of numbers in 0..1, so a "reading" is the same for every visitor. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Two example cells built alike. Their powers across 1 kΩ (96 and 130 µW)
 * differ by about 15 % either side of the middle, which is the spread Yang et
 * al. 2017 report for cells of one design in one laboratory (1.36 ± 0.20
 * W m⁻²). Those were laboratory cells fed acetate, not mud. The few millivolts
 * each reading wobbles by is an example with no study behind it.
 */
export const TWIN_CELLS = [
  { name: 'Cell A', settled: 0.31, wobble: 0.012, seed: 11 },
  { name: 'Cell B', settled: 0.36, wobble: 0.012, seed: 29 },
] as const;

/** The nth reading of a twin cell, V, to the nearest millivolt. */
export function twinReading(cell: (typeof TWIN_CELLS)[number], n: number): number {
  const r = seeded(cell.seed * 1000 + n);
  // Two draws averaged: mostly near the middle, now and then further out.
  const off = (r() + r() - 1) * cell.wobble;
  return Math.round((cell.settled + off) * 1000) / 1000;
}
