/**
 * Home: the hall of 72 panels and what the project is; what these five days
 * are called in Japan and in Berlin; the whole idea in five steps; the
 * installation; the records the Berlin names rest on; and how to get a
 * calendar of your own town. Everything the page shows for the 72 seasons is
 * gathered here on the server, so the reader's device gets a small list, not
 * the data files.
 */
import type { Metadata } from 'next';
import { microseasons } from '@/data/microseasons';
import { PICTURE_ROOT, fine, witnessed } from '@/lib/place';
import { coverage, lookFor, observatory } from '@/lib/observatory';
import { fineLooks, fineSeen, fineSummary } from '@/lib/fine';
import { frostSeasons } from '@/lib/drift';
import { BASE, RECENT, history } from '@/lib/history';
import { yearColour } from '@/lib/yearColour';
import { SOLAR_TERM_EN, dateRange, koOn, slugOf } from '@/lib/seasons';
import { Home, type HomeSeason } from '@/components/Home/Home';
import { berlinSeasons } from '@/data/berlin';

export const metadata: Metadata = {
  title: 'Microseasons | The year in 72 short seasons',
  description:
    'Japan’s traditional calendar names a new season about every five days. See what these days are called in Japan and in Berlin, then make a calendar of 72 seasons for your own town.',
};

// The season on the page changes every five days; rebuild the page at least every hour.
export const revalidate = 3600;

/** The place whose records the homepage quotes. The Observatory offers the others. */
const PLACE = 'berlin' as const;

export default function HomePage() {
  const spans = witnessed[PLACE].spans;
  const seasons: HomeSeason[] = microseasons.map((m, i) => {
    const top = spans[i]?.top.find((t) => t.common) ?? spans[i]?.top[0];
    return {
      id: m.id,
      slug: slugOf(m),
      nameEn: m.nameEn,
      nameJa: m.nameJa,
      description: m.description,
      dates: dateRange(m),
      term: SOLAR_TERM_EN[m.solarTerm] ?? m.solarTerm,
      colour: yearColour(m.id),
      sighting: top ? { name: top.common ?? top.name, latin: top.name, count: top.count } : null,
      species: spans[i]?.species ?? 0,
      seenYear: observatory.places[PLACE].spans[i].from.slice(0, 4),
      local: { name: berlinSeasons[i].name, line: berlinSeasons[i].line, basis: berlinSeasons[i].basis },
    };
  });
  const here = observatory.places[PLACE];
  const frost = frostSeasons(PLACE);
  return (
    <Home
      shown={{
        coarse: coverage(here),
        coarseIn: here.spans.map((s) => (lookFor(here.looks, s.from, s.to).inSpan ? 1 : 0)).join(''),
        fineIn: here.spans.map((s) => (fineSummary(fineLooks(PLACE, s.from, s.to)).clear > 0 ? 1 : 0)).join(''),
        fine: fineSeen(PLACE, here.spans),
        coarseM: here.pixelM,
        year: here.spans[0].from.slice(0, 4),
        frost: frost && { then: frost.then.length, now: frost.now.length, thenKo: frost.then, nowKo: frost.now, base: `${BASE[0]}–${BASE[1]}`, recent: `${RECENT[0]}–${RECENT[1]}`, station: history[PLACE].station.name },
      }}
      seasons={seasons}
      initialKo={koOn(new Date())}
      place={{ key: PLACE, name: observatory.places[PLACE].name, site: observatory.places[PLACE].site, radiusKm: witnessed[PLACE].radiusKm }}
      field={fine[PLACE].pictures.map((p) => ({ day: p.day, src: PICTURE_ROOT + p.near, cloud: p.sceneCloud }))}
      fieldKm={fine[PLACE].nearKm}
    />
  );
}
