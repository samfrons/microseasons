/**
 * /generate: make your own calendar. Name a place; the page reads its weather,
 * its light and what has been seen living there, and a calendar of 72 short
 * seasons is written from those records.
 */
import type { Metadata } from 'next';
import { SiteFooter } from '@/components/Commons/ui';
import { ExampleWheel } from '@/components/Almanac/ExampleWheel';
import { Maker, MakerStart } from '@/components/Almanac/Maker';
import { EXAMPLE_CALENDAR } from '@/data/exampleCalendar';
import { FONT_MONO, FONT_TITLE, INK, INK_2, LINE } from '@/lib/design';
import { yearColour } from '@/lib/yearColour';

export const metadata: Metadata = {
  title: 'Make your own calendar | Microseasons',
  description: 'Name your town and get a calendar of 72 short seasons written from its own records: ten years of weather, the length of its days, and the plants and animals seen there week by week.',
};

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };

/** How a calendar made here differs from the Berlin one on this site, so nobody expects the wrong thing. */
const COMPARE: [string, string, string][] = [
  ['Who writes it', 'One person, by hand', 'A language model, checked against the records; you correct it'],
  ['Weather', 'One year (2025 to 2026), from a weather model', 'The usual of the last ten years, from a weather model'],
  ['Living things', 'Sightings people recorded within 3 km', 'Sightings people recorded near your place, week by week'],
  ['What each name shows', 'The record it rests on', 'The record it rests on'],
  ['What it is', 'A first draft for one year', 'A first draft for you to read, rename and keep'],
];

export default function GeneratePage() {
  // The writing step needs a service the site's owner switches on. Until then the page says so before a visitor starts.
  const canWrite = Boolean(process.env.ANTHROPIC_API_KEY) || process.env.CALENDAR_WRITER === 'ollama' || (process.env.NODE_ENV !== 'production' && process.env.CALENDAR_WRITER === 'sample');
  return (
    <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
      <div className="mx-auto w-full max-w-[1400px] px-5 pb-24 pt-24 md:px-10 md:pt-28 lg:px-14 lg:pt-36">
        <div className="grid grid-cols-1 items-center gap-x-12 gap-y-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="min-w-0 lg:self-end">
            <p style={{ ...mono, margin: 0, color: INK_2 }}>Make your own</p>
            <h1 className="text-[clamp(2.4rem,6vw,5rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '10px 0 0', maxWidth: '12ch' }}>
              72 seasons for where you live.
            </h1>
            <p className="text-[clamp(1rem,1.4vw,1.2rem)]" style={{ margin: '14px 0 20px', lineHeight: 1.5, maxWidth: '48ch' }}>
              Type your town. We read ten years of its weather, the length of its days and what has been seen living there, and write its year.
            </p>
            <MakerStart />
          </div>
          <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <ExampleWheel place={EXAMPLE_CALENDAR.place} rows={EXAMPLE_CALENDAR.rows} />
          </div>
          <ol className="flex min-w-0 flex-wrap gap-x-5 gap-y-1 lg:col-start-1 lg:row-start-2 lg:self-start" style={{ ...mono, listStyle: 'none', padding: 0, color: INK_2 }}>
            {['Pick a place', 'See its records', 'Watch it being written', 'Keep, reword, share'].map((t, i) => (
              <li key={t} className="whitespace-nowrap">
                <span style={{ color: INK }}>{i + 1}</span> {t}
              </li>
            ))}
          </ol>
        </div>

        {!canWrite && (
          <p className="mt-6" style={{ ...mono, textTransform: 'none', letterSpacing: '0.02em', fontSize: 13, padding: '12px 14px', border: `1px dashed ${INK}`, borderRadius: 12, maxWidth: '72ch' }}>
            Not switched on yet: you can already look up your place and see its records. Writing the 72 seasons from them opens soon.
          </p>
        )}

        <Maker />

        <section aria-labelledby="get" className="mt-20 grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="min-w-0">
            <h2 id="get" className="text-[clamp(1.6rem,3vw,2.4rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.05, margin: 0 }}>
              What you get.
            </h2>
            <ul className="mt-5 grid gap-2" style={{ listStyle: 'none', padding: 0, lineHeight: 1.5, maxWidth: '56ch', color: INK_2 }}>
              {[
                'You get a page of your own: all 72 seasons, a chart of the year, and the records behind it.',
                'Every name comes with the record it rests on, so you can check it.',
                'It is a first draft written by a language model from those records, not a verified account of your town. You read it and correct it.',
              ].map((t) => (
                <li key={t} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2">
                  <span aria-hidden style={{ color: INK }}>✓</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <figure className="m-0 min-w-0 rounded-2xl p-5 md:p-7" style={{ border: `1px solid ${INK}`, background: '#f4f4f2' }}>
            <figcaption style={{ ...mono, color: INK_2 }}>An example · {EXAMPLE_CALENDAR.place}</figcaption>
            <ol style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
              {EXAMPLE_CALENDAR.rows.map((r) => (
                <li key={r.name} className="grid grid-cols-[0.5rem_minmax(0,1fr)] gap-x-3 py-3" style={{ borderTop: `1px solid ${LINE}` }}>
                  <span aria-hidden className="mt-1.5 h-2.5 w-2.5 rounded-full" style={{ background: yearColour(r.ko) }} />
                  <div className="min-w-0">
                    <p style={{ ...mono, color: INK_2, margin: 0 }}>{r.dates}</p>
                    <p className="text-[clamp(1.15rem,1.7vw,1.45rem)]" style={{ letterSpacing: '-0.02em', lineHeight: 1.2, margin: '2px 0 0' }}>
                      {r.name}
                    </p>
                    <p style={{ margin: '4px 0 0', color: INK_2, lineHeight: 1.45, fontSize: 15 }}>{r.line}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '12px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>{EXAMPLE_CALENDAR.note}</p>
          </figure>
        </section>

        <section aria-labelledby="differs" className="mt-20">
          <h2 id="differs" className="text-[clamp(1.6rem,3vw,2.4rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.05, margin: 0, maxWidth: '24ch' }}>
            How yours differs from the Berlin calendar on this site.
          </h2>
          <div className="mt-6 overflow-x-auto">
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
        </section>
      </div>
      <div className="ms">
        <SiteFooter />
      </div>
    </main>
  );
}
