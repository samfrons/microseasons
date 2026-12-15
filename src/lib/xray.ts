/**
 * How strongly each material in a panel stops X-rays, so that the drawn CT
 * slice can give every part the grey a scanner would.
 *
 * A CT picture is a map of the linear attenuation coefficient: mass
 * attenuation (how much a gram stops, by element) times density. The mass
 * values are NIST's, read at 80 keV, a usual effective energy for a
 * laboratory scanner run at 150 to 200 kV:
 * Hubbell & Seltzer, Tables of X-Ray Mass Attenuation Coefficients (NIST
 * Standard Reference Database 126), https://doi.org/10.18434/T4D01F.
 * Densities are handbook values. Compounds are mixed by mass fraction.
 *
 * No panel has been scanned. These numbers set the order and spacing of the
 * greys in a drawing; they are not a measurement.
 */

/** Mass attenuation at 80 keV, cm² per g, by element (NIST). */
const EL = { H: 0.3091, C: 0.161, O: 0.1678, Na: 0.1796, Al: 0.2018, Si: 0.2228, Ca: 0.3656, Ti: 0.4052, Cr: 0.4905, Fe: 0.5952, Ni: 0.7306, Mo: 1.962 } as const;
const mix = (parts: Partial<Record<keyof typeof EL, number>>) => Object.entries(parts).reduce((s, [k, w]) => s + EL[k as keyof typeof EL] * (w as number), 0);

/** Water, liquid (NIST compound table). */
const WATER_MASS = 0.1837;
/** Quartz, SiO2, by mass. */
const QUARTZ_MASS = mix({ Si: 0.467, O: 0.533 });

/** Linear attenuation at 80 keV, per cm. */
export const MU = {
  air: 0.0002,
  water: WATER_MASS * 1.0,
  /** Soda-lime glass, 2.5 g/cm³: the two panes. */
  glass: mix({ Si: 0.337, O: 0.46, Na: 0.104, Ca: 0.071, Al: 0.028 }) * 2.5,
  /** Borosilicate glass (NIST 'Pyrex'), 2.23 g/cm³: the coil. */
  borosilicate: 0.189 * 2.23,
  quartz: QUARTZ_MASS * 2.65,
  aluminium: EL.Al * 2.7,
  /** Silicone rubber (PDMS), 1.15 g/cm³: the spacer. */
  silicone: mix({ Si: 0.379, O: 0.216, C: 0.324, H: 0.081 }) * 1.15,
  /** Acrylic (PMMA), 1.18 g/cm³: the lid. */
  acrylic: mix({ C: 0.6, O: 0.32, H: 0.08 }) * 1.18,
  /** Solid graphite fibre, 1.8 g/cm³. */
  graphite: EL.C * 1.8,
  titanium: EL.Ti * 4.51,
  /** Stainless steel 316, 8.0 g/cm³. */
  steel: mix({ Fe: 0.685, Cr: 0.17, Ni: 0.12, Mo: 0.025 }) * 8.0,
  /** Wet plant fragments: a little lighter than water. */
  debris: 0.16,
} as const;

/** Share of a graphite felt that is fibre; the rest is pore, filled with whatever it sits in. */
export const FELT_SOLID = 0.06;

/** A graphite felt soaked in something: almost all pore, so almost the grey of what fills it. */
export const feltMu = (fill: number) => FELT_SOLID * MU.graphite + (1 - FELT_SOLID) * fill;

/**
 * Wet mud with every pore full of water, from its dry bulk density in kg/dm³:
 * mineral grains (taken as quartz, 2.65 kg/dm³) plus water in the space left.
 */
export function mudMu(bulkDensity: number): number {
  const solid = Math.max(0.15, Math.min(0.8, bulkDensity / 2.65));
  return solid * MU.quartz + (1 - solid) * MU.water;
}

/** The top of the grey scale the slice is drawn on, per cm: glass and quartz near white, metal beyond it. */
export const MU_WHITE = 0.62;
