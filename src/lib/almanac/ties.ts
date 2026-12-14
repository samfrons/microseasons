/**
 * What ties a place to other places: the birds recorded around it in one half
 * of the year only, and the regions where the same species are recorded in
 * the other half. This file holds the reckoning only (no requests), so it can
 * be tested and can run anywhere.
 *
 * What it can and cannot say: a tie means the same species is recorded in
 * both places at opposite times of year. It does not follow single birds,
 * and it measures where people record birds as much as where birds are.
 */
import { shifts } from './shift';
import { SPANS } from './spans';
import type { EndChange, Past, Tie, Traveller } from './types';

export type Season = Tie['season'];

/** The two halves of the year that are compared: three months each, six months apart. */
export const MONTHS_OF: Record<Season, number[]> = { 'dec-feb': [12, 1, 2], 'jun-aug': [6, 7, 8] };
export const OTHER: Record<Season, Season> = { 'dec-feb': 'jun-aug', 'jun-aug': 'dec-feb' };
/** The months in which a bird that is here in that season travels here. */
export const JOURNEY: Record<Season, number[]> = { 'dec-feb': [9, 10, 11], 'jun-aug': [3, 4, 5] };

/** A bird needs this many records here in its season to count. */
export const MIN_HERE = 8;
/** And in the other season no more than this share of that. */
export const MOST_OFF_SEASON = 0.05;
/** At most this many birds of each season are followed. */
export const FOLLOWED = 14;
/** A region counts for a bird when it holds at least this share of the bird's records elsewhere. */
export const MIN_SHARE = 0.1;
/**
 * And the bird must be recorded there mostly in that other season: in the season it is here, no more than this share
 * of that. Without this a bird that lives in both places all year (and was simply not photographed here for three
 * months) would draw a line, and so would a coot in Australia that never leaves Australia. Both seasons are counted
 * as a share of all bird records there, because birdwatchers have seasons too: Thailand has three times as many
 * records in December to February as in June to August.
 */
export const MOST_SAME_SEASON = 0.65;
/** A region needs at least this many such birds: one species alone is too easily a stray. */
export const MIN_BIRDS = 2;
/** Nearer than this is the same countryside, not somewhere else. */
export const MIN_KM = 800;
/** Birds travel mostly north and south, so only this many degrees of longitude either side are searched. */
export const BAND = 60;
export const MOST_TIES = 6;

export interface Count {
  name: string;
  english: string | null;
  count: number;
}

/** The birds recorded in one season and all but absent in the other, the most recorded first. */
export function oneSeasonOnly(inSeason: Count[], offSeason: Count[]): Count[] {
  const off = new Map(offSeason.map((c) => [c.name, c.count]));
  return inSeason
    .filter((c) => c.count >= MIN_HERE && (off.get(c.name) ?? 0) <= MOST_OFF_SEASON * c.count)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** The strip of longitudes searched, kept on the map's own range. */
export function band(longitude: number): [number, number] {
  return [Math.max(-180, Math.round(longitude - BAND)), Math.min(180, Math.round(longitude + BAND))];
}

type Point = { latitude: number; longitude: number };
const rad = (d: number) => (d * Math.PI) / 180;

/** Distance over the ground, km. */
export function distanceKm(a: Point, b: Point): number {
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Compass bearing from a to b, 0 to 360, north at 0. */
export function bearing(a: Point, b: Point): number {
  const y = Math.sin(rad(b.longitude - a.longitude)) * Math.cos(rad(b.latitude));
  const x = Math.cos(rad(a.latitude)) * Math.sin(rad(b.latitude)) - Math.sin(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.cos(rad(b.longitude - a.longitude));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/**
 * Birds that move with the seasons follow the summer: one that is here in June to August is further south in
 * December to February, and one that is here in December to February is further north in June to August, whichever
 * side of the equator "here" is. A region on the wrong side is the same species living there all year, seen more in
 * one season because that is when people go looking.
 */
export const followsSummer = (season: Season, hereLatitude: number, thereLatitude: number) => (season === 'jun-aug' ? thereLatitude < hereLatitude : thereLatitude > hereLatitude);

export interface Followed {
  bird: Count;
  season: Season;
  /** Its records elsewhere in the other season, by country, and their total. */
  countries: { code: string; count: number }[];
  total: number;
  /** Its records in the same countries in the season it is here. */
  sameSeason: { code: string; count: number }[];
}

export interface Region {
  code: string;
  season: Season;
  weight: number;
  travellers: Traveller[];
}

/**
 * The regions the followed birds point to, the weightiest first. A region's
 * weight is the birds' shares added up, so one bird spread over five
 * countries counts for no more than a bird found in one.
 */
export function regionsOf(followed: Followed[], ownCountry: string, allBirds?: Record<Season, Record<string, number>>): Region[] {
  const regions = new Map<string, Region>();
  for (const f of followed) {
    if (!f.total) continue;
    const same = new Map(f.sameSeason.map((c) => [c.code, c.count]));
    for (const c of f.countries) {
      const share = c.count / f.total;
      if (share < MIN_SHARE || c.code === ownCountry) continue;
      // All bird records in that country in each of the two seasons; where unknown, the bird's own counts are compared as they are.
      const inOther = allBirds?.[OTHER[f.season]][c.code];
      const inSame = allBirds?.[f.season][c.code];
      const known = !!inOther && !!inSame;
      const there = known ? c.count / inOther : c.count;
      const thereInSeason = known ? (same.get(c.code) ?? 0) / inSame : (same.get(c.code) ?? 0);
      if (thereInSeason > MOST_SAME_SEASON * there) continue;
      const key = `${c.code} ${f.season}`;
      const region = regions.get(key) ?? { code: c.code, season: f.season, weight: 0, travellers: [] };
      region.weight += share;
      region.travellers.push({ name: f.bird.name, english: f.bird.english, here: f.bird.count, share: Math.round(share * 100) / 100 });
      regions.set(key, region);
    }
  }
  return [...regions.values()]
    .filter((r) => r.travellers.length >= MIN_BIRDS)
    .map((r) => ({ ...r, weight: Math.round(r.weight * 100) / 100, travellers: r.travellers.sort((a, b) => b.share - a.share || b.here - a.here) }))
    .sort((a, b) => b.weight - a.weight || a.code.localeCompare(b.code));
}

/** How the months of a journey have changed at one place: the mean over the spans that start in them. */
export function changeOver(past: Pick<Past, 'then' | 'now'>, months: number[]): EndChange {
  const all = shifts(past);
  const mine = SPANS.filter((s) => months.includes(s.fromMonth)).map((s) => all[s.id - 1]);
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const days = mine.map((s) => s.days).filter((d): d is number => d !== null);
  return {
    warming: Math.round(mean(mine.map((s) => s.warming)) * 10) / 10,
    // Days are only given where most of those weeks have a clear slope to read them off.
    days: days.length >= mine.length / 2 ? Math.round(mean(days)) : null,
  };
}

export { compass, rimAngles, uneven } from './tiesDraw';
