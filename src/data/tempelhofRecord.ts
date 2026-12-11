/**
 * Two records of Tempelhofer Feld, year by year: how many aircraft used the
 * airport until its last flight on 30 October 2008, and how many skylark
 * territories were counted on the field. Neither was made for the other, and
 * putting them side by side proves nothing about cause.
 *
 * Flights: commercial take-offs and landings counted by the Federal
 * Statistical Office (Fachserie 8 Reihe 6; from 2005 as reprinted in the
 * Statistisches Jahrbuch Berlin 2007 to 2009). The years 1995 to 2001 were
 * read by eye from scanned pages and are marked `scan`. 1994 and 2002 are
 * left out: the printed figures could not be trusted. 2008 runs to 30 October.
 *
 * Skylarks: territories mapped by R. Altenkamp for Grün Berlin, "Monitoring
 * Avifauna Tempelhofer Feld" 2022 (tables 3a and 4a) and 2025 (summary).
 * There was no skylark count in 2013, 2023 or 2024, and none between 2005
 * and 2010. Read on 11 December 2026.
 */
export interface FlightYear {
  year: number;
  movements: number;
  /** Read by eye from a scanned page. */
  scan?: boolean;
  /** The year was not complete. */
  part?: string;
}
export const THF_FLIGHTS: FlightYear[] = [
  { year: 1995, movements: 31420, scan: true },
  { year: 1996, movements: 34839, scan: true },
  { year: 1997, movements: 40888, scan: true },
  { year: 1998, movements: 41994, scan: true },
  { year: 1999, movements: 35217, scan: true },
  { year: 2000, movements: 34777, scan: true },
  { year: 2001, movements: 37998, scan: true },
  { year: 2003, movements: 27704 },
  { year: 2004, movements: 25732 },
  { year: 2005, movements: 25063 },
  { year: 2006, movements: 30444 },
  { year: 2007, movements: 23475 },
  { year: 2008, movements: 20251, part: 'to 30 October' },
];

export interface LarkYear {
  year: number;
  territories: number;
}
export const THF_SKYLARKS: LarkYear[] = [
  { year: 2005, territories: 95 },
  { year: 2010, territories: 162 },
  { year: 2011, territories: 163 },
  { year: 2012, territories: 195 },
  { year: 2014, territories: 187 },
  { year: 2015, territories: 204 },
  { year: 2016, territories: 205 },
  { year: 2017, territories: 201 },
  { year: 2018, territories: 221 },
  { year: 2019, territories: 224 },
  { year: 2020, territories: 252 },
  { year: 2021, territories: 227 },
  { year: 2022, territories: 191 },
  { year: 2025, territories: 145 },
];
/** The last flight, as a point on the year axis. */
export const THF_LAST_FLIGHT = 2008 + 303 / 366;
export const THF_RECORD_SPAN = { from: 1995, to: 2025 } as const;

/** Peer-reviewed work on birds and aircraft noise, with what each abstract says. Checked on 11 December 2026. */
export const NOISE_STUDIES = [
  {
    key: 'dominoni2016',
    where: 'Berlin Tegel',
    cite: 'Dominoni, Greif, Nemeth & Brumm 2016, Ecology and Evolution',
    doi: '10.1002/ece3.2357',
    says: 'Five of ten songbird species began singing significantly earlier in the morning beside the airport than at a quieter forest, and chaffinches avoided singing during take-offs once the noise passed a threshold.',
  },
  {
    key: 'deframond2022',
    where: 'Berlin Tegel, after it closed',
    cite: 'de Framond & Brumm 2022, Proceedings of the Royal Society B',
    doi: '10.1098/rspb.2022.0906',
    says: 'Several species shifted their song back after the closure to the schedule of birds at a control site. Some still sang earlier: removing the noise may not bring immediate recovery.',
  },
  {
    key: 'barber2010',
    where: 'Review',
    cite: 'Barber, Crooks & Fristrup 2010, Trends in Ecology & Evolution',
    doi: '10.1016/j.tree.2009.08.002',
    says: 'A rise of 3 dB in background sound corresponds to a 50% loss of listening area. The formula overstates the loss for signals that travel far enough to be absorbed and scattered.',
  },
] as const;
