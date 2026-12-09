/**
 * Every uncertain number the two models use, as a range with a source.
 *
 * `evidence` follows the twin's own vocabulary (design, literature, vendor,
 * assumed, measured). Nothing here is `measured`: no cell and no panel
 * exists. A range marked `literature` was read from the papers listed in
 * `references.ts`; one marked `assumed` is a judgement, and says so.
 *
 * The shape used for most ranges is a PERT bump: the lowest and highest
 * values a careful reader of the sources would defend, and the value they
 * point to most often.
 */
import type { Prior } from './uncertainty';

/** How the microbes on an anode answer to temperature. Shared by the mud cell and the calendar's fuel cells. */
export const ANODE: Prior[] = [
  {
    id: 'anode.q10',
    label: 'Rise in output per 10 °C',
    unit: '×',
    dist: { kind: 'pert', lo: 1.2, mode: 1.6, hi: 2.0 },
    evidence: 'literature',
    basis: 'Reported temperature coefficients: 1.6 across 4 to 35 °C; 2 for acetate-fed and 1.2 for wastewater-fed cells. The first version of this model used a flat 2.',
    refs: ['larrosa2010', 'heidrich2018', 'cheng2011'],
  },
  {
    id: 'anode.tOpt',
    label: 'Temperature where output stops rising',
    unit: '°C',
    dist: { kind: 'pert', lo: 20, mode: 30, hi: 37 },
    evidence: 'literature',
    basis: 'A sediment cell showed no temperature effect from 20 to 35 °C; a two-chamber cell peaked at 37 °C; a reactor held at 20 °C eventually beat one held at 35 °C.',
    refs: ['hong2009', 'li2013', 'michie2011', 'cheng2011'],
  },
  {
    id: 'anode.tMax',
    label: 'Temperature where output ends',
    unit: '°C',
    dist: { kind: 'pert', lo: 45, mode: 47, hi: 50 },
    evidence: 'literature',
    basis: 'Mixed anodic biofilms were active up to 45 °C with a limit at 50 °C; another cell produced nothing at 55 °C. No place here comes near it.',
    refs: ['patil2010', 'li2013'],
  },
];

export const MUD_PRIORS: Prior[] = [
  {
    id: 'mud.vPlateau',
    label: 'Voltage of a settled cell at its best temperature',
    unit: 'V',
    dist: { kind: 'pert', lo: 0.05, mode: 0.35, hi: 0.5 },
    evidence: 'literature',
    basis: 'Soil cells under a resistor have read from 6 mV to about 480 mV depending on the soil and the resistor; two of seven classroom cells gave nothing. 0.35 V is the figure this project has drawn with since its first version, and it sits inside that spread.',
    refs: ['marcano2022', 'jiang2016', 'wolinska2014', 'rumora2023'],
  },
  ...ANODE,
];

export const CALENDAR_PRIORS: Prior[] = [
  {
    id: 'cell.powerDensity',
    label: 'Power per square metre of anode, at the best temperature',
    unit: 'W/m²',
    dist: { kind: 'pert', lo: 0.02, mode: 0.19, hi: 0.6 },
    evidence: 'literature',
    basis: 'Published two-chamber, Nafion, acetate-fed cells with a dissolved-oxygen or algal cathode: 0.04 to 0.38 W/m², with algal cathodes at 0.06 to 0.19 in the light. The range is a reading of those papers, not a published statistic.',
    refs: ['rossi2020', 'oh2006', 'min2005', 'gouveia2014', 'liu2015'],
  },
  {
    id: 'cell.converter',
    label: 'Converter efficiency',
    unit: '',
    dist: { kind: 'pert', lo: 0.7, mode: 0.85, hi: 0.92 },
    evidence: 'vendor',
    basis: 'The parameters sheet carries 85 % as a catalogue figure. Boost converters fed at half a volt and a few watts do worse than their headline, so the range leans down.',
    refs: [],
  },
  ...ANODE,
  {
    id: 'chlorella.tMin',
    label: 'Chlorella: coldest temperature it grows at',
    unit: '°C',
    dist: { kind: 'pert', lo: 2, mode: 4, hi: 6 },
    evidence: 'literature',
    basis: 'A fitted minimum of 4 °C (read through another paper); growth reported from 5 °C.',
    refs: ['zalizniak2025', 'goncalves2016', 'bechet2015'],
  },
  {
    id: 'chlorella.tOpt',
    label: 'Chlorella: temperature it grows fastest at',
    unit: '°C',
    dist: { kind: 'pert', lo: 24, mode: 25.5, hi: 30 },
    evidence: 'literature',
    basis: 'Fitted optima of 24 to 26.5 °C and 25.4 °C; an older study gives 30 °C.',
    refs: ['lopez2021', 'goncalves2016'],
  },
  {
    id: 'chlorella.tMax',
    label: 'Chlorella: warmest temperature it grows at',
    unit: '°C',
    dist: { kind: 'pert', lo: 36, mode: 38, hi: 42 },
    evidence: 'literature',
    basis: 'A fitted maximum of 38 °C (read through another paper); the species has been tested up to 42 °C.',
    refs: ['zalizniak2025', 'bechet2015'],
  },
  {
    id: 'venue.galleryC',
    label: 'Temperature of a conditioned room',
    unit: '°C',
    dist: { kind: 'uniform', lo: 18, hi: 26 },
    evidence: 'design',
    basis: 'The ambient range on the parameters sheet. Anywhere in it is equally likely as far as the design knows.',
    refs: [],
  },
  {
    id: 'venue.hallOffsetC',
    label: 'How much warmer an unheated hall runs than the air outside',
    unit: '°C',
    dist: { kind: 'uniform', lo: 0, hi: 5 },
    evidence: 'assumed',
    basis: 'An unheated building averaged over five days sits a little above the outdoor mean. No hall has been measured; this is a judgement.',
    refs: [],
  },
];

/** The fixed figures the calendar model takes from the drawing set (MS-CAL-001 / 004). */
export const CALENDAR_DESIGN = {
  cells: 72,
  anodeAreaM2: 0.02,
  /** Culture temperature window, °C. */
  cultureWindowC: [20, 25] as [number, number],
  /** Design power draw of the piece, W. */
  drawW: 60,
  backlightW: 0.5,
  dayLedW: 0.02,
  /** The claims the checks compare against. */
  cellPowerW: [0.1, 0.15] as [number, number],
  cellCurrentA: [0.25, 0.39] as [number, number],
  cellVoltageV: 0.5,
  arrayPowerW: [7, 11] as [number, number],
} as const;

/** The highest power density published for an acetate-fed cell of any design, W per m² (Rossi & Logan 2021): a zero-gap cell with an anion-exchange membrane and a gas cathode, not this design. */
export const RECORD_POWER_DENSITY = 8.8;

export const ALL_PRIORS: Prior[] = [...MUD_PRIORS, ...CALENDAR_PRIORS.filter((p) => !p.id.startsWith('anode.'))];
