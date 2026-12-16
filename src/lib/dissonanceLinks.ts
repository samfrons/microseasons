/**
 * Where the research notes (/dissonance) and the calendar maker (/generate)
 * are about the same thing, so each can point at the other.
 *
 * A record on /dissonance is other people's published finding, usually for
 * one studied place. The matching part of the maker is this project's own
 * working for any place a visitor names: recorded sightings of birds, and
 * NASA's weather model. The two are not the same kind of evidence and every
 * link here says which is which.
 *
 * Kept apart from src/lib/dissonance.ts on purpose: that file brings all the
 * records with it, and the maker runs in the browser, where only these few
 * names are wanted. A unit test checks that every record named here exists
 * under that name.
 */

/** A part of a place's page on the maker, by the id it carries there. */
export type MakerPart = 'ties' | 'moved' | 'records';

export interface PlaceView {
  /** The record this is a view of, by its slug in src/data/dissonance/. */
  slug: string;
  /** The record's name, as on its own page. */
  name: string;
  part: MakerPart;
  /** What that part of the maker is called on the page. */
  title: string;
  /** What it shows of this record, and what it cannot. */
  text: string;
}

/** The maker opens on Berlin, so a link to a part of it always has something to show. */
export const makerHref = (part: MakerPart) => `/generate#${part}`;

export const PLACE_VIEWS: PlaceView[] = [
  {
    slug: 'migrant-birds-and-the-caterpillar-peak',
    name: 'Migrant birds and the moved caterpillar peak',
    part: 'ties',
    title: 'What ties this place to others',
    text: 'A map of the regions a place shares its migrant birds with, and how far the weeks of their journey have moved at each end. It draws the first link of this chain, the two calendars drifting apart. It cannot show whether the birds have kept pace, or what follows for their food.',
  },
  {
    slug: 'spring-that-starts-weeks-earlier',
    name: 'Spring that starts weeks earlier',
    part: 'moved',
    title: 'How far the year has moved here',
    text: 'How many days earlier spring warmth now arrives than in 1981 to 1995, for each of the 72 seasons. It is temperature from a weather model, not the flowering dates this record rests on.',
  },
  {
    slug: 'an-autumn-that-barely-moves',
    name: 'An autumn that barely moves',
    part: 'moved',
    title: 'How far the year has moved here',
    text: 'The move of spring warmth set beside the move of autumn cool, in days, against 1981 to 1995. It is temperature from a weather model, not the leaf dates this record rests on.',
  },
  {
    slug: 'early-growth-caught-by-late-frost',
    name: 'Early growth caught by late frost',
    part: 'records',
    title: 'The turning points of the year',
    text: 'The date of the last frost in an average recent year, among the turning points of a place’s year. It is an average of ten years from a weather model; it does not show a single frost night or what was in flower.',
  },
];

/** The records that a part of the maker is a view of, for the link back. */
export const recordsBehind = (part: MakerPart) => PLACE_VIEWS.filter((v) => v.part === part);

/** The maker's view of a record, if it has one. */
export const placeViewOf = (slug: string) => PLACE_VIEWS.find((v) => v.slug === slug);

export const recordHref = (slug: string) => `/dissonance/${slug}`;
