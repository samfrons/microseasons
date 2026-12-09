/**
 * How a microbial rate answers to temperature and to a limiting substrate.
 *
 * Ported from the kinetics module of the Collapse Earth field study
 * (collapse-earth `src/bio/kinetics.ts`), which wrote these two functions for
 * a methane biofilter. The mathematics does not care which organism it is
 * given; the cardinal temperatures do, and they live in `priors.ts` with
 * their sources.
 *
 * These functions give a rate its SHAPE over the year. The magnitude they are
 * multiplied by is a prior with a range, never a single figure.
 */

export interface CardinalTemperature {
  /** Below this the rate is zero, °C. */
  readonly minC: number;
  /** Where the rate peaks, °C. */
  readonly optC: number;
  /** At and above this the rate is zero, °C. */
  readonly maxC: number;
}

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

/**
 * Cardinal temperature model with inflection (Rosso, Lobry and Flandrois
 * 1993). Returns exactly 1 at the optimum and exactly 0 at or beyond the two
 * outer cardinals. Chosen over a Q10 or Arrhenius curve because a living rate
 * has a true optimum and a hard upper limit, and a curve that only ever rises
 * cannot show either.
 */
export function temperatureFactor(temperatureC: number, c: CardinalTemperature): number {
  const { minC: tmin, optC: topt, maxC: tmax } = c;
  if (!(tmin < topt && topt < tmax)) return 0;
  if (temperatureC <= tmin || temperatureC >= tmax) return 0;
  const dmin = temperatureC - tmin;
  const numerator = (temperatureC - tmax) * dmin * dmin;
  const denominator = (topt - tmin) * ((topt - tmin) * (temperatureC - topt) - (topt - tmax) * (topt + tmin - 2 * temperatureC));
  if (denominator === 0) return 0;
  return clamp01(numerator / denominator);
}

/** The Q10 rule the first version of the mud-cell model used: the rate halves (Q10 = 2) for every 10 °C below a reference. Kept for comparison only. */
export function q10Factor(temperatureC: number, referenceC = 25, q10 = 2): number {
  return Math.min(1, Math.pow(q10, (temperatureC - referenceC) / 10));
}

export interface WarmingResponse {
  /** By what factor the rate rises for each 10 °C, below the optimum. */
  readonly q10: number;
  /** Where the rate stops rising, °C. */
  readonly optC: number;
  /** At and above this the rate is zero, °C. */
  readonly maxC: number;
}

/**
 * The response the microbial-fuel-cell literature actually reports: output
 * rises by a roughly constant factor per 10 °C up to an optimum (a Q10), then
 * falls to nothing at an upper limit. 1 at the optimum. The fall above the
 * optimum is drawn as a straight line; nothing here is ever that warm, so its
 * exact shape does not reach a result.
 *
 * The cardinal temperature curve was tried for the anode first and set aside:
 * with any minimum near freezing it gives about 3 % of the optimum at 4 °C,
 * where established cells have been measured at 9 % to 34 %.
 */
export function warmingFactor(temperatureC: number, r: WarmingResponse): number {
  if (temperatureC >= r.maxC || r.maxC <= r.optC) return 0;
  if (temperatureC <= r.optC) return Math.pow(r.q10, (temperatureC - r.optC) / 10);
  return (r.maxC - temperatureC) / (r.maxC - r.optC);
}

/** Saturating response to one limiting substrate. */
export const monod = (concentration: number, halfSaturation: number): number => (concentration <= 0 ? 0 : concentration / (halfSaturation + concentration));

const meanOf = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/**
 * How much a response is overstated when it is evaluated once at the mean
 * temperature instead of at each step and then averaged. Above 1 the mean
 * flatters the year, below 1 it sells the year short. Which way it goes is
 * Jensen's inequality: where the curve bends upward (the cold limb, just
 * above the minimum) the mean understates, and where it bends downward
 * (around the optimum) the mean overstates. Either way one mean temperature
 * is the wrong input, which is why the calendar is run at 72 steps. Null
 * when the stepped mean is zero.
 */
export function jensenRatio(temps: number[], f: (t: number) => number): number | null {
  if (!temps.length) return null;
  const stepped = meanOf(temps.map(f));
  return stepped > 0 ? f(meanOf(temps)) / stepped : null;
}

/** Average consecutive runs of a series, e.g. 72 kō into 12 blocks of 6. */
export function coarsen(v: number[], blocks: number): number[] {
  const size = v.length / blocks;
  return Array.from({ length: blocks }, (_, b) => meanOf(v.slice(Math.round(b * size), Math.round((b + 1) * size))));
}
