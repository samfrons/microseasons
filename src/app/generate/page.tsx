/**
 * /generate: make your own calendar. Name a place and its 72 short seasons
 * are on the page at once, written by rules from its weather, its light and
 * what has been seen living there, each set against the same days thirty
 * years ago. Everything else on the page is folded under that.
 */
import type { Metadata } from 'next';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { SiteFooter } from '@/components/Commons/ui';
import { Maker } from '@/components/Almanac/Maker';
import { SPANS } from '@/lib/almanac/spans';
import { canWrite } from '@/lib/almanac/writers';
import { ExampleWheel } from '@/components/Almanac/ExampleWheel';
import { EXAMPLE_CALENDAR } from '@/data/exampleCalendar';
import { FONT_MONO, FONT_TITLE, INK, INK_2, LINE } from '@/lib/design';

export const metadata: Metadata = {
  title: 'Make your own calendar | Microseasons',
  description: 'Name your town and see its year as 72 short seasons at once: each named from ten years of its weather, the length of its days and the plants and animals recorded there, and set against the same days thirty years ago.',
};

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };

/** The idea in three steps, so nobody has to guess what the page is about to show them. */
const IDEA: [string, string][] = [
  ['The year in 72 parts', `Japan’s old almanac cuts the year into 72 seasons of about five days, each named for what happens then. The first, on 4 February: “${SPANS[0].classic}”.`],
  ['Named again for your place', 'Each of the 72 is renamed from what the records say happens where you live: its weather, its light, and the plants and animals people have recorded there.'],
  ['And how far each has moved', 'Every season is set against the same days thirty years ago, so you can see which have warmed and by how many days they now come earlier or later.'],
  ['And what ties it to elsewhere', 'A map of the regions where the birds that spend half the year with you are recorded in the other half, and how the weather has changed at both ends.'],
];

const SOURCES: [string, string, string][] = [
  ['Weather', 'NASA POWER daily values, 2016 to 2025 for the usual year and 1981 to 1995 against 2011 to 2025 for the change. A global weather model on a grid of about 50 km, so it describes the district, not one street.', 'https://power.larc.nasa.gov/'],
  ['Day length', 'Worked out from the latitude of the place.', ''],
  ['Plants and animals', 'iNaturalist records that two or more people agree on, within 15 km (wider where few have been made). They show where people looked and what they photographed.', 'https://www.inaturalist.org/'],
  ['Ties to other places', 'Birds recorded within 40 km in June to August or December to February only (iNaturalist), and where the same species are recorded in the other of the two (GBIF, which gathers eBird, national bird atlases and museum records).', 'https://www.gbif.org/'],
  ['The map under the ties', 'Land height and sea-floor depth from NOAA’s ETOPO1; NASA’s Blue Marble satellite picture of August 2004; and for the warming view the same weather model as above, read at points 10° apart.', 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/'],
  ['Public holidays', 'Nager.Date, for the current year.', 'https://date.nager.at/'],
  ['Finding the place', 'Photon, a search of OpenStreetMap.', 'https://photon.komoot.io/'],
];

const RULES = [
  'First, the turning points of the year keep their own five days: the last frosts, the start of the rains, the longest and shortest days, the warmest and the coldest.',
  'Then up to thirty of the plants and animals whose records bunch clearly at one time of year (at least three and a half times their usual share), the most recorded first, each on the free days nearest its peak, and never more than two in any fifteen days.',
  'Then the round numbers the usual weather and the day length cross: days reaching 20 °C, nights falling below freezing, daylight passing twelve hours.',
  'Days that are left are named for what they are like and which way the year is going.',
  'No name is used twice. Nothing is named after a species with fewer than five records or without a common name.',
];

const LIMITS = [
  'The words are plain and written by rules. A sighting is said to “show” or “be about”, never to flower or arrive, because a count of records cannot tell those apart.',
  'A rare visitor that many people photographed in one month can look like a season. So can a common bird in winter, when little else is recorded.',
  'The weather is a model on a coarse grid. A valley, a coast or a city centre can differ from its square by a degree or more, and the model’s snow is not used unless the days are also at or below freezing.',
  'The change since 1981 to 1995 is the same model compared with itself. Checked against the weather station at Berlin-Tempelhof it reads about 0.2 °C high (1.6 °C against the station’s 1.4 °C), and the days by which spring has moved agree to within two. Elsewhere it has not been checked.',
  'Two periods of fifteen years differ by chance as well as by a changing climate, and a town that has grown is warmer for that reason too. The figures say how much has changed, not why.',
  'The lines to other places say that the same kinds of bird are recorded at both ends in opposite seasons. They do not follow single birds, they favour countries with many birdwatchers, and they miss birds that go where nobody records them (the Arctic, the open sea). Only birds are followed: not insects, fish, seeds or anything else that travels.',
  'Nothing here shows what the change does to living things that depend on each other’s timing, at either end of a line. Sightings are too uneven from year to year to date a flowering or an arrival.',
];

/** How a calendar made here differs from the Berlin one on this site, so nobody expects the wrong thing. */
const COMPARE: [string, string, string][] = [
  ['Who writes it', 'One person, by hand', 'Rules, straight from the records; you correct it'],
  ['Weather', 'One year (2025 to 2026), from a weather model', 'The usual of the last ten years, from a weather model'],
  ['Living things', 'Sightings people recorded within 3 km', 'Sightings people recorded near your place, by their best weeks'],
  ['Change over time', 'Weather stations back to the 1800s, in the Observatory', 'A weather model, 1981 to 1995 against 2011 to 2025'],
  ['Other places', 'Four sites compared, in the Observatory', 'Up to six regions its half-year birds are also recorded in'],
  ['What each name shows', 'The record it rests on', 'The record it rests on'],
  ['What it is', 'A first draft for one year', 'A first draft for you to read, rename and keep'],
];

const list = { listStyle: 'none', padding: 0, margin: 0, lineHeight: 1.55, maxWidth: '72ch' } as const;

export default function GeneratePage() {
  // Saving keeps the rule-written calendar unless the site's owner has switched on a writing service, which rewrites it first.
  const model = canWrite();
  return (
    <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
      <div className="mx-auto w-full max-w-[1400px] px-5 pb-24 pt-28 md:px-10 lg:px-14 lg:pt-36">
        <Maker
          writer={model ? 'model' : 'rules'}
          intro={
            <>
              <p style={{ ...mono, margin: 0, color: INK_2 }}>Make your own</p>
              <h1 className="text-[clamp(2.2rem,6vw,4.75rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1, margin: '12px 0 0', maxWidth: '14ch' }}>
                The 72 seasons of where you live.
              </h1>
              <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '50ch' }}>
                Name a place. Its year appears at once, in 72 seasons of five days, with how far each has moved in thirty years and which other places it is tied to. Berlin is shown until you do. No account, nothing to pay.
              </p>
            </>
          }
          aside={
            <div className="grid min-w-0 gap-y-8">
            <ExampleWheel place={EXAMPLE_CALENDAR.place} rows={EXAMPLE_CALENDAR.rows} />
            <ol className="m-0 min-w-0 rounded-2xl p-5 md:p-7" style={{ listStyle: 'none', border: `1px solid ${INK}`, background: '#f4f4f2' }}>
              {IDEA.map(([title, text], i) => (
                <li key={title} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 py-3" style={{ borderTop: i ? `1px solid ${LINE}` : undefined }}>
                  <span aria-hidden className="tabular-nums" style={{ ...mono, color: INK_2, paddingTop: 4 }}>
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[clamp(1.1rem,1.6vw,1.35rem)]" style={{ letterSpacing: '-0.02em', lineHeight: 1.2, margin: 0 }}>{title}</p>
                    <p style={{ margin: '4px 0 0', color: INK_2, lineHeight: 1.45, fontSize: 15 }}>{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            </div>
          }
        />

        <section aria-labelledby="draft" className="mt-20">
          <h2 id="draft" className="text-[clamp(1.6rem,3vw,2.4rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.05, margin: 0, maxWidth: '24ch' }}>
            A first draft, with its records beside it.
          </h2>
          <p style={{ margin: '14px 0 24px', maxWidth: '64ch', fontSize: 17, lineHeight: 1.55, color: INK_2 }}>
            What you get is written by rules from public records, not by a person who lives there. The weather is modelled on a grid of about 50 km; the sightings show only where people looked. Read it against what you know and correct it.
          </p>
          <FoldList>
            <Fold title="The six sources it is written from" note="NASA weather, the latitude, iNaturalist, GBIF, public holidays, OpenStreetMap. All free; each answer is kept for a month.">
              <ul style={list}>
                {SOURCES.map(([what, text, url]) => (
                  <li key={what} className="grid grid-cols-1 gap-x-4 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)]" style={{ borderTop: `1px solid ${LINE}` }}>
                    <span style={{ ...mono, color: INK_2 }}>{what}</span>
                    <span className="[overflow-wrap:anywhere]">
                      {text}{' '}
                      {url && (
                        <a href={url} rel="noopener noreferrer" target="_blank" className="underline underline-offset-4" style={{ color: INK }}>
                          {new URL(url).hostname}
                        </a>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </Fold>
            <Fold title="How the 72 names are chosen" note="Applied in order, the same for every place.">
              <ol style={{ ...list, listStyle: 'decimal', paddingLeft: '1.25rem' }}>
                {RULES.map((t) => (
                  <li key={t} className="py-1.5">{t}</li>
                ))}
              </ol>
            </Fold>
            <Fold title="What it cannot tell you" note="Seven limits of the records and of the rules.">
              <ul style={list}>
                {LIMITS.map((t) => (
                  <li key={t} className="py-2.5" style={{ borderTop: `1px solid ${LINE}` }}>{t}</li>
                ))}
              </ul>
            </Fold>
            <Fold title="How yours differs from the Berlin calendar on this site" note="Seven differences, side by side.">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left" style={{ borderCollapse: 'collapse', lineHeight: 1.45 }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${INK}` }}>
                      <th scope="col" className="py-3 pr-4" style={{ ...mono, fontWeight: 400, color: INK_2, width: '22%' }}>
                        <span className="sr-only">What</span>
                      </th>
                      <th scope="col" className="py-3 pr-4" style={{ ...mono, fontWeight: 400 }}>
                        The Berlin calendar
                      </th>
                      <th scope="col" className="py-3" style={{ ...mono, fontWeight: 400 }}>
                        A calendar made here
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE.map(([what, berlin, yours]) => (
                      <tr key={what} style={{ borderBottom: `1px solid ${LINE}` }}>
                        <th scope="row" className="py-3 pr-4 align-top" style={{ ...mono, fontWeight: 400, color: INK_2 }}>
                          {what}
                        </th>
                        <td className="py-3 pr-4 align-top">{berlin}</td>
                        <td className="py-3 align-top">{yours}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Fold>
          </FoldList>
        </section>
      </div>
      <div className="ms">
        <SiteFooter />
      </div>
    </main>
  );
}
