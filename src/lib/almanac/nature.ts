/**
 * What people have recorded living near a place, and when in the year, from
 * iNaturalist (free, no key). The useful part for a calendar is not what is
 * most recorded (sparrows, all year) but what bunches in part of the year: a
 * tree in flower, a bird that arrives. Those are found by comparing each
 * species' share of a month's records with the month's share of all records,
 * then asking for their week-by-week counts to place the peak in a span.
 *
 * Records show where people looked, not everything that lives there.
 */
import { getJson, pool } from './http';
import { spanOfDay, spanOfDate } from './spans';
import type { Nature, Place, Sighting } from './types';

const API = 'https://api.inaturalist.org/v1/observations';
const WEEK = 7 * 86400;

const GROUPS: Record<string, string> = {
  Plantae: 'plant',
  Aves: 'bird',
  Insecta: 'insect',
  Fungi: 'fungus',
  Mammalia: 'mammal',
  Amphibia: 'amphibian',
  Reptilia: 'reptile',
  Arachnida: 'spider',
  Mollusca: 'mollusc',
  Actinopterygii: 'fish',
};

interface Taxon {
  id: number;
  name: string;
  rank: string;
  iconic_taxon_name?: string;
  preferred_common_name?: string;
  english_common_name?: string;
}
interface SpeciesCounts {
  total_results: number;
  results: { count: number; taxon: Taxon }[];
}
interface Histogram {
  results: { week_of_year: Record<string, number> };
}

const near = (place: Place, radiusKm: number) => ({
  lat: String(place.latitude),
  lng: String(place.longitude),
  radius: String(radiusKm),
  quality_grade: 'research',
});

function countsUrl(place: Place, radiusKm: number, locale: string, perPage: number, month?: number): string {
  const q = new URLSearchParams({ ...near(place, radiusKm), locale, per_page: String(perPage) });
  if (month) q.set('month', String(month));
  return `${API}/species_counts?${q}`;
}

/** Day of the year in the middle of an iNaturalist week number (1 to 53). */
const weekMid = (week: number) => Math.min(364, (week - 1) * 7 + 3);

/** Where a species' weekly records peak, and the run of weeks around the peak that reach half of it. */
export function peakOf(weeks: Record<string, number>): { peak: number; from: number; to: number } | null {
  const counts = Array.from({ length: 52 }, (_, i) => (weeks[String(i + 1)] ?? 0) + (i === 51 ? weeks['53'] ?? 0 : 0));
  // Smooth over three weeks so one busy weekend does not decide the peak.
  const smooth = counts.map((_, i) => (counts[(i + 51) % 52] + counts[i] * 2 + counts[(i + 1) % 52]) / 4);
  const top = Math.max(...smooth);
  if (top < 1) return null;
  const peak = smooth.indexOf(top);
  let from = peak;
  let to = peak;
  while (to - from < 50 && smooth[(from + 51) % 52] >= top / 2) from -= 1;
  while (to - from < 50 && smooth[(to + 1) % 52] >= top / 2) to += 1;
  const span = (w: number) => spanOfDay(weekMid((((w % 52) + 52) % 52) + 1));
  return { peak: span(peak), from: span(from), to: span(to) };
}

interface Tally {
  taxon: Taxon;
  byMonth: number[];
}

/** The species whose records bunch in one part of the year, strongest first within each month. */
export function seasonalFrom(months: SpeciesCounts[], yearCounts: Map<number, number>): Omit<Sighting, 'peak' | 'from' | 'to'>[] {
  const effort = months.map((m) => m.results.reduce((a, r) => a + r.count, 0));
  const effortAll = effort.reduce((a, b) => a + b, 0) || 1;
  const tallies = new Map<number, Tally>();
  months.forEach((m, i) => {
    for (const r of m.results) {
      if (r.taxon.rank !== 'species') continue;
      const t = tallies.get(r.taxon.id) ?? { taxon: r.taxon, byMonth: new Array<number>(12).fill(0) };
      t.byMonth[i] = r.count;
      tallies.set(r.taxon.id, t);
    }
  });

  const scored = [...tallies.values()].flatMap((t) => {
    const seen = t.byMonth.reduce((a, b) => a + b, 0);
    const year = Math.max(yearCounts.get(t.taxon.id) ?? 0, seen);
    // Best month: the one where the species takes the largest share of that month's records.
    let best = 0;
    for (let i = 1; i < 12; i += 1) if (t.byMonth[i] / (effort[i] || 1) > t.byMonth[best] / (effort[best] || 1)) best = i;
    const lift = t.byMonth[best] / year / ((effort[best] || 1) / effortAll);
    if (t.byMonth[best] < 3 || lift < 1.6) return [];
    return [
      {
        score: Math.min(lift, 6) * Math.log1p(year),
        sighting: {
          taxonId: t.taxon.id,
          name: t.taxon.name,
          local: t.taxon.preferred_common_name ?? null,
          english: t.taxon.english_common_name ?? t.taxon.preferred_common_name ?? null,
          group: GROUPS[t.taxon.iconic_taxon_name ?? ''] ?? 'other',
          count: year,
          lift: Math.round(lift * 10) / 10,
          month: best + 1,
        },
      },
    ];
  });

  // Up to four per month, so every part of the year has something to name.
  const picked: Omit<Sighting, 'peak' | 'from' | 'to'>[] = [];
  for (let month = 1; month <= 12; month += 1) {
    picked.push(
      ...scored
        .filter((s) => s.sighting.month === month)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((s) => s.sighting),
    );
  }
  return picked;
}

export async function fetchNature(place: Place, locale: string): Promise<Nature> {
  // Widen the circle until there is enough on record to say something.
  let radiusKm = 15;
  let year = await getJson<SpeciesCounts>(countsUrl(place, radiusKm, locale, 200), { cacheSeconds: WEEK });
  for (const wider of [40, 100]) {
    if (year.total_results >= 150) break;
    radiusKm = wider;
    year = await getJson<SpeciesCounts>(countsUrl(place, radiusKm, locale, 200), { cacheSeconds: WEEK });
  }
  if (year.total_results < 20) throw new Error('too few sightings on record near this place');

  const months = await pool([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 4, (m) =>
    getJson<SpeciesCounts>(countsUrl(place, radiusKm, locale, 80, m), { cacheSeconds: WEEK }),
  );
  const yearCounts = new Map(year.results.map((r) => [r.taxon.id, r.count]));
  const candidates = seasonalFrom(months, yearCounts);

  // Without weekly counts a species is placed by its best month: the middle of it, give or take two weeks.
  const byMonth = (s: (typeof candidates)[number]) => ({ ...s, peak: spanOfDate(s.month, 15), from: spanOfDate(s.month, 1), to: spanOfDate(s.month, 28) });
  // Weekly counts are asked for the two strongest species of each month only (24 requests, three
  // at a time): iNaturalist asks its users to stay under 60 requests a minute.
  const rank = new Map<number, number>();
  const seasonal = await pool(candidates, 3, async (s): Promise<Sighting> => {
    const place_ = rank.get(s.month) ?? 0;
    rank.set(s.month, place_ + 1);
    if (place_ >= 2) return byMonth(s);
    try {
      const q = new URLSearchParams({ ...near(place, radiusKm), taxon_id: String(s.taxonId), interval: 'week_of_year', date_field: 'observed' });
      const h = await getJson<Histogram>(`${API}/histogram?${q}`, { timeoutMs: 10000, cacheSeconds: WEEK });
      return { ...s, ...(peakOf(h.results.week_of_year) ?? byMonth(s)) };
    } catch {
      return byMonth(s);
    }
  });

  return {
    source: 'iNaturalist research-grade records',
    radiusKm,
    species: year.total_results,
    seasonal,
    common: year.results
      .filter((r) => r.taxon.rank === 'species')
      .slice(0, 12)
      .map((r) => ({
        name: r.taxon.name,
        local: r.taxon.preferred_common_name ?? null,
        english: r.taxon.english_common_name ?? r.taxon.preferred_common_name ?? null,
        group: GROUPS[r.taxon.iconic_taxon_name ?? ''] ?? 'other',
        count: r.count,
      })),
  };
}
