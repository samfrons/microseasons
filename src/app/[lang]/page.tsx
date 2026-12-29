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
import { coverage, observatory } from '@/lib/observatory';
import { fineSeen } from '@/lib/fine';
import { frostSeasons } from '@/lib/drift';
import { BASE, RECENT, history } from '@/lib/history';
import { yearColour } from '@/lib/yearColour';
import { SOLAR_TERM_EN, dateRange, koOn, slugOf } from '@/lib/seasons';
import { Home, type HomeSeason } from '@/components/Home/Home';
import { berlinSeasons } from '@/data/berlin';
import { SOLAR_TERM_DE, berlinSeasonsDe } from '@/data/berlin-de';
import { microseasonsDe } from '@/data/microseasons-de';
import { SPECIES_DE } from '@/data/species-de';
import { everyLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionary';
import { alternatesFor } from '@/i18n/paths';

export const generateStaticParams = everyLocale;

type Params = { params: { lang: Locale } };

export function generateMetadata({ params: { lang } }: Params): Metadata {
  return { ...getDictionary(lang).home.meta, alternates: alternatesFor(lang, '/') };
}

// The season on the page changes every five days; rebuild the page at least every hour.
export const revalidate = 3600;

/** The place whose records the homepage quotes. The Observatory offers the others. */
const PLACE = 'berlin' as const;

export default function HomePage({ params: { lang } }: Params) {
  const de = lang === 'de';
  const spans = witnessed[PLACE].spans;
  const local = de ? berlinSeasonsDe : berlinSeasons;
  const seasons: HomeSeason[] = microseasons.map((m, i) => {
    const top = spans[i]?.top.find((t) => t.common) ?? spans[i]?.top[0];
    return {
      id: m.id,
      slug: slugOf(m),
      name: de ? microseasonsDe[i].name : m.nameEn,
      nameJa: m.nameJa,
      description: de ? microseasonsDe[i].description : m.description,
      dates: dateRange(m, lang),
      term: (de ? SOLAR_TERM_DE : SOLAR_TERM_EN)[m.solarTerm] ?? m.solarTerm,
      colour: yearColour(m.id),
      // In German the name comes from the scientific name, not the English common name; with none settled, the scientific name alone.
      sighting: top ? { name: de ? (SPECIES_DE[top.name] ?? top.name) : (top.common ?? top.name), latin: top.name, count: top.count } : null,
      species: spans[i]?.species ?? 0,
      seenYear: observatory.places[PLACE].spans[i].from.slice(0, 4),
      local: { name: local[i].name, line: local[i].line, basis: local[i].basis },
    };
  });
  const here = observatory.places[PLACE];
  const frost = frostSeasons(PLACE);
  return (
    <Home
      lang={lang}
      text={getDictionary(lang).home}
      shown={{
        coarse: coverage(here),
        fine: fineSeen(PLACE, here.spans),
        coarseM: here.pixelM,
        year: here.spans[0].from.slice(0, 4),
        frost: frost && { then: frost.then.length, now: frost.now.length, base: `${BASE[0]}–${BASE[1]}`, recent: `${RECENT[0]}–${RECENT[1]}`, station: history[PLACE].station.name },
      }}
      seasons={seasons}
      initialKo={koOn(new Date())}
      place={{ key: PLACE, name: observatory.places[PLACE].name, site: observatory.places[PLACE].site, radiusKm: witnessed[PLACE].radiusKm }}
      field={fine[PLACE].pictures.map((p) => ({ day: p.day, src: PICTURE_ROOT + p.near, cloud: p.sceneCloud }))}
      fieldKm={fine[PLACE].nearKm}
    />
  );
}
