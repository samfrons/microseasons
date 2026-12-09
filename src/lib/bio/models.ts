/**
 * The two things this project claims a temperature does to: a mud cell in the
 * ground, and the calendar's panels in a room. Each is a short model on top of
 * a temperature response, run with every uncertain input drawn from
 * its prior (see `priors.ts`) and reported as a 5 % to 95 % range.
 *
 * Neither model has been compared with a reading, because no cell and no
 * panel exists yet. They are here to say how wide the honest range is and
 * which unknown to measure first.
 */
import { coarsen, jensenRatio, q10Factor, temperatureFactor, warmingFactor, type CardinalTemperature, type WarmingResponse } from './kinetics';
import { CALENDAR_DESIGN, CALENDAR_PRIORS, MUD_PRIORS } from './priors';
import { band, centralDraw, drivers, monteCarlo, type Band, type Draw, type Driver } from './uncertainty';

const cardinal = (d: Draw, prefix: string): CardinalTemperature => ({ minC: d[`${prefix}.tMin`], optC: d[`${prefix}.tOpt`], maxC: d[`${prefix}.tMax`] });
const anode = (d: Draw): WarmingResponse => ({ q10: d['anode.q10'], optC: d['anode.tOpt'], maxC: d['anode.tMax'] });
const meanOf = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/* ── The mud cell ─────────────────────────────────────────────────── */

/**
 * Voltage across the resistor of a settled mud cell at one soil temperature:
 * the plateau it reaches at its best temperature, scaled by how the microbes
 * on the anode answer to cold. Frozen ground gives nothing, whatever the
 * curve says: ions do not move through ice.
 *
 * It assumes the microbes, not the wiring or the supply of food, set the
 * current. Where a real cell is limited by something else the true curve is
 * flatter than this one.
 */
export function mudVoltage(soilT: number, d: Draw): number {
  if (soilT <= 0) return 0;
  return d['mud.vPlateau'] * warmingFactor(soilT, anode(d));
}

export const MUD_CENTRAL = centralDraw(MUD_PRIORS);
/** The single best-guess voltage, for the places that can only show one number. */
export const mudVoltageCentral = (soilT: number): number => Math.round(mudVoltage(soilT, MUD_CENTRAL) * 1000) / 1000;
/** What the first version of this model said: 0.35 V, halved for every 10 °C below 25 °C. Kept to show the difference. */
export const mudVoltageQ10 = (soilT: number): number => (soilT <= 0 ? 0 : 0.35 * q10Factor(soilT));

/** A share of the plateau above which the cell is called awake. */
export const AWAKE = 0.5;

export interface KoValue {
  ko: number;
  /** The temperature the model was given, or null where the record has none. */
  t: number | null;
  /** 5 %, 50 % and 95 % of the draws; null where there was no temperature. */
  band: Band | null;
  /** The model at every prior's central value. */
  central: number | null;
}

export interface MudYear {
  kos: KoValue[];
  /** Mean voltage over the microseasons that have a temperature. */
  mean: Band;
  /** How many of the 72 microseasons the cell is above half its plateau. */
  awake: Band;
  awakeCentral: number;
  /** f(mean temperature) over mean of f, at the central draw: for 12 blocks of six microseasons, and for one yearly mean. */
  jensen: { monthly: number | null; yearly: number | null };
  /** Which unknown the yearly mean voltage follows most closely. */
  drivers: Driver[];
  n: number;
}

const filled = (temps: (number | null)[]) => temps.filter((t): t is number => t !== null);

/** How many microseasons of a year the cell is awake, at one draw. */
export function awakeCount(temps: (number | null)[], d: Draw = MUD_CENTRAL): number {
  const half = AWAKE * d['mud.vPlateau'];
  return filled(temps).filter((t) => mudVoltage(t, d) >= half && half > 0).length;
}

/** The mud cell through one year of 72 soil temperatures. */
export function mudYear(temps: (number | null)[], opts: { n?: number; seed?: string } = {}): MudYear {
  const have = filled(temps);
  const run = monteCarlo(
    MUD_PRIORS,
    (d) => {
      const out: Record<string, number> = {};
      let sum = 0;
      temps.forEach((t, i) => {
        if (t === null) return;
        const v = mudVoltage(t, d);
        out[`k${i + 1}`] = v;
        sum += v;
      });
      out.mean = have.length ? sum / have.length : 0;
      out.awake = awakeCount(temps, d);
      return out;
    },
    { n: opts.n ?? 1500, seed: opts.seed ?? 'mud-v1' }
  );
  const f = (t: number) => mudVoltage(t, MUD_CENTRAL);
  // Twelve blocks only make sense for a complete year.
  const whole = have.length === temps.length && temps.length % 12 === 0;
  return {
    kos: temps.map((t, i) => ({ ko: i + 1, t, band: t === null ? null : band(run.outputs[`k${i + 1}`]), central: t === null ? null : f(t) })),
    mean: band(run.outputs.mean),
    awake: band(run.outputs.awake),
    awakeCentral: awakeCount(temps),
    jensen: {
      monthly: whole ? ratio(coarsen(have, 12).map(f), have.map(f)) : null,
      yearly: have.length ? jensenRatio(have, f) : null,
    },
    drivers: drivers(run, 'mean'),
    n: run.n,
  };
}

/** Mean of a coarse answer over mean of the fine one. */
function ratio(coarse: number[], fine: number[]): number | null {
  const m = meanOf(fine);
  return m > 0 ? meanOf(coarse) / m : null;
}

/* ── The calendar ─────────────────────────────────────────────────── */

/** Where the calendar stands: a room held at the design temperature, or a hall that follows the weather. */
export type Venue = 'gallery' | 'hall';

/** Temperature of the culture in one microseason, given the outdoor mean. */
export function cultureTemperature(airC: number, venue: Venue, d: Draw): number {
  return venue === 'gallery' ? d['venue.galleryC'] : airC + d['venue.hallOffsetC'];
}

/** Electrical power of the whole array at one culture temperature, in watts, before the converter. */
export function arrayPower(cultureC: number, d: Draw): number {
  if (cultureC <= 0) return 0;
  return d['cell.powerDensity'] * CALENDAR_DESIGN.anodeAreaM2 * CALENDAR_DESIGN.cells * warmingFactor(cultureC, anode(d));
}

/** How fast the algae grow at one culture temperature, as a share of their best. */
export const algaeGrowth = (cultureC: number, d: Draw): number => temperatureFactor(cultureC, cardinal(d, 'chlorella'));

export interface CalendarKo {
  ko: number;
  air: number | null;
  /** Culture temperature, °C. */
  culture: Band | null;
  /** Array power before the converter, W. */
  power: Band | null;
  /** Algal growth as a share of its best, 0 to 1. */
  growth: Band | null;
  /** Share of draws in which the culture sits inside its design window. */
  inWindow: number | null;
}

export interface CalendarYear {
  venue: Venue;
  kos: CalendarKo[];
  /** Mean array power over the year, W. */
  power: Band;
  /** Share of the design power draw the array returns after the converter, 0 to 1. */
  returned: Band;
  /** Mean algal growth over the year, as a share of its best. */
  growth: Band;
  /** How many of the 72 microseasons the culture is inside its design window at the central draw. */
  inWindowCentral: number;
  drivers: Driver[];
  n: number;
}

export const CALENDAR_CENTRAL = centralDraw(CALENDAR_PRIORS);

/** The calendar through one year of 72 outdoor mean temperatures. In a gallery the weather does not reach it. */
export function calendarYear(air: (number | null)[], venue: Venue, opts: { n?: number; seed?: string } = {}): CalendarYear {
  const [lo, hi] = CALENDAR_DESIGN.cultureWindowC;
  // A conditioned room does not hear the weather, so a gap in the station record does not matter there.
  const idx = air.map((t, i) => (t === null && venue === 'hall' ? -1 : i)).filter((i) => i >= 0);
  const run = monteCarlo(
    CALENDAR_PRIORS,
    (d) => {
      const out: Record<string, number> = {};
      let p = 0;
      let g = 0;
      for (const i of idx) {
        const c = cultureTemperature(air[i] ?? 0, venue, d);
        const w = arrayPower(c, d);
        const a = algaeGrowth(c, d);
        out[`c${i}`] = c;
        out[`p${i}`] = w;
        out[`g${i}`] = a;
        out[`w${i}`] = c >= lo && c <= hi ? 1 : 0;
        p += w;
        g += a;
      }
      out.power = idx.length ? p / idx.length : 0;
      out.growth = idx.length ? g / idx.length : 0;
      out.returned = (out.power * d['cell.converter']) / CALENDAR_DESIGN.drawW;
      return out;
    },
    { n: opts.n ?? 1500, seed: opts.seed ?? 'calendar-v1' }
  );
  const inC = (i: number) => {
    const c = cultureTemperature(air[i] ?? 0, venue, CALENDAR_CENTRAL);
    return c >= lo && c <= hi;
  };
  return {
    venue,
    kos: air.map((t, i) =>
      !idx.includes(i)
        ? { ko: i + 1, air: null, culture: null, power: null, growth: null, inWindow: null }
        : { ko: i + 1, air: venue === 'hall' ? t : null, culture: band(run.outputs[`c${i}`]), power: band(run.outputs[`p${i}`]), growth: band(run.outputs[`g${i}`]), inWindow: meanOf(run.outputs[`w${i}`]) }
    ),
    power: band(run.outputs.power),
    returned: band(run.outputs.returned),
    growth: band(run.outputs.growth),
    inWindowCentral: idx.filter(inC).length,
    drivers: drivers(run, 'power'),
    n: run.n,
  };
}

/* ── Checks on the design figures ─────────────────────────────────── */

export interface DesignCheck {
  id: string;
  /** What the drawing set says. */
  claim: string;
  /** What follows from it, or what it has to be compared with. */
  finding: string;
  verdict: 'holds' | 'fails' | 'open';
  /** The verdict in words. */
  label: string;
}

/** Energy two supercapacitors hold between full voltage and half of it, in watt-hours. */
export function supercapWh(farads = 350, volts = 2.7, count = 2): number {
  return (count * 0.5 * farads * volts * volts * 0.75) / 3600;
}

const r = (v: number, d = 1) => v.toFixed(d);

/** The design figures that can be checked by arithmetic or against the literature range, and how each comes out. */
export function designChecks(): DesignCheck[] {
  const D = CALENDAR_DESIGN;
  const pd = CALENDAR_PRIORS.find((p) => p.id === 'cell.powerDensity')!.dist;
  const [pdLo, pdHi] = pd.kind === 'point' ? [pd.value, pd.value] : [pd.lo, pd.hi];
  const implied = D.cellPowerW.map((w) => w / D.anodeAreaM2) as [number, number];
  const current = D.cellCurrentA.map((a) => a / D.anodeAreaM2) as [number, number];
  const wh = supercapWh();
  const today = 7 * D.dayLedW;
  return [
    {
      id: 'power-density',
      claim: `${D.cellPowerW[0].toFixed(2)} to ${D.cellPowerW[1].toFixed(2)} W per cell on a ${D.anodeAreaM2.toFixed(3)} m² anode`,
      finding: `That is ${r(implied[0])} to ${r(implied[1])} W per m² of anode. The range taken from published cells of this kind is ${r(pdLo, 2)} to ${r(pdHi, 1)} W/m².`,
      verdict: implied[0] > pdHi ? 'fails' : implied[1] <= pdHi ? 'holds' : 'open',
      label: implied[0] > pdHi ? 'Above the published range' : implied[1] <= pdHi ? 'Inside the published range' : 'Partly inside the published range',
    },
    {
      id: 'array-power',
      claim: `${D.arrayPowerW[0]} to ${D.arrayPowerW[1]} W from the array of ${D.cells}`,
      finding: `At the top of the published range the array gives ${r(pdHi * D.anodeAreaM2 * D.cells)} W; at its most likely value, ${r((pd.kind === 'pert' ? pd.mode : (pdLo + pdHi) / 2) * D.anodeAreaM2 * D.cells, 2)} W.`,
      verdict: D.arrayPowerW[0] > pdHi * D.anodeAreaM2 * D.cells ? 'fails' : 'open',
      label: D.arrayPowerW[0] > pdHi * D.anodeAreaM2 * D.cells ? 'Above the published range' : 'Not settled',
    },
    {
      id: 'current-density',
      claim: `${D.cellCurrentA[0]} to ${D.cellCurrentA[1]} A per cell`,
      finding: `That is ${r(current[0])} to ${r(current[1])} A per m² of anode. At the sheet's ${D.cellVoltageV} V those currents make ${r(D.cellCurrentA[0] * D.cellVoltageV, 2)} to ${r(D.cellCurrentA[1] * D.cellVoltageV, 2)} W per cell, not the ${D.cellPowerW[0].toFixed(2)} to ${D.cellPowerW[1].toFixed(2)} W in the row above: the two rows of the sheet disagree.`,
      verdict: 'fails',
      label: 'The sheet disagrees with itself',
    },
    {
      id: 'supercap',
      claim: 'Two 350 F, 2.7 V supercapacitors carry the night strips for an hour',
      finding: `Between full and half voltage they hold ${r(wh, 2)} Wh. That carries one panel's seven day LEDs (${r(today, 2)} W) for ${r(wh / today, 1)} hours, and all 365 (${r(365 * D.dayLedW, 1)} W) for ${r((wh / (365 * D.dayLedW)) * 60, 0)} minutes.`,
      verdict: wh / today >= 1 ? 'holds' : 'fails',
      label: wh / today >= 1 ? 'Holds for one panel, not for all' : 'Does not hold',
    },
    {
      id: 'returned',
      claim: `The array returns ${D.arrayPowerW[0]} to ${D.arrayPowerW[1]} W of a ${D.drawW} W draw`,
      finding: `The backlights alone take ${r(D.backlightW * D.cells, 0)} W. On the published range the array returns between ${r((pdLo * D.anodeAreaM2 * D.cells * 0.85 * 100) / D.drawW, 2)} % and ${r((pdHi * D.anodeAreaM2 * D.cells * 0.85 * 100) / D.drawW, 1)} % of the draw, at its best temperature and after the converter.`,
      verdict: 'fails',
      label: 'Above the published range',
    },
  ];
}
