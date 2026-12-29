/**
 * Words used by pieces shared between pages: the Atkins plates, the year as
 * strata, the mud-cell drawing and the example season cards. English is the
 * source; German copies its shape.
 */
import { localSeasonExamples } from '@/data/classroom';
import { plates } from '@/data/plates';

type PlateKey = keyof typeof plates;

export const common = {
  plate: {
    /** Before a plate number, as in "Pl. 3". */
    pl: 'Pl.',
    /** "cyanotype" in a credit line. */
    cyanotype: 'cyanotype',
    /** How a date like "ca. 1853" is written. */
    circa: 'ca.',
    credit: '{title}. Anna Atkins, cyanotype, {date}. The Metropolitan Museum of Art, public domain.',
    alt: Object.fromEntries(Object.entries(plates).map(([k, p]) => [k, p.alt])) as Record<PlateKey, string>,
  },
  strata: {
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    /** A day and a short month. */
    day: '{d} {m}',
    aria: 'The 72 microseasons laid out as strata across one year, January to December.',
    today: 'today',
    point: 'Point at a stratum',
    /** {id} of 72, then the dates. */
    todayLabel: 'Today, kō {id} of 72 · {from} – {to}',
    otherLabel: 'Kō {id} of 72 · {from} – {to}',
  },
  mudCell: {
    aria: 'Cross-section of a mud cell: a lidded jar with water over mud, a cathode in the water, an anode buried in the mud, and a wire from the anode through a resistor to the cathode, with a voltmeter across the resistor.',
    air: 'air',
    water: 'water, with oxygen',
    mud: 'mud, no oxygen',
    parts: [
      { part: 'Lidded jar', note: 'About a litre, clear, so the class can watch the layers.' },
      { part: 'Water', note: 'Holds the oxygen the cathode needs.' },
      { part: 'Cathode', note: 'Carbon, at the top, where oxygen takes up the electrons.' },
      { part: 'Local mud', note: 'Brings the bacteria and their food. Below the surface there is no oxygen.' },
      { part: 'Anode and bacteria', note: 'Carbon felt, buried. Bacteria hand their electrons to it.' },
      { part: 'Fixed resistor', note: 'The same value in every class, so readings compare.' },
      { part: 'Voltmeter', note: 'Reads the voltage across the resistor, once per microseason.' },
    ],
  },
  /** The small words on an example season card. */
  cardLabels: { number: 'Microseason {n}', school: 'Your school', begins: 'begins when', predict: 'we predict' },
  seasonCards: localSeasonExamples.map((e) => ({ name: e.name, signal: e.signal, prediction: e.prediction })),
};

export type CommonText = typeof common;
