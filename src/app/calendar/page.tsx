/**
 * /calendar: the whole year of the traditional Japanese calendar, 72
 * microseasons in 24 solar terms of three. Each microseason has its own
 * address on this page (/calendar#east-wind-melts-the-ice) and a link that
 * opens the Observatory on it.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { microseasons } from '@/data/microseasons';
import { SiteFooter } from '@/components/Commons/ui';
import { FONT_MONO, FONT_TITLE, INK, INK_2, LINE } from '@/lib/design';
import { SOLAR_TERM_EN, dateRange, slugOf } from '@/lib/seasons';
import { succession } from '@/lib/succession';
import { Today } from './Today';

export const metadata: Metadata = {
  title: '72-season calendar | Microseasons',
  description: 'All 72 microseasons of Japan’s traditional calendar, each about five days long, grouped in the 24 solar terms that hold them.',
};

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };
const QUARTERS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export default function CalendarPage() {
  // 24 solar terms of three microseasons each, in calendar order from 4 February.
  const terms = Array.from({ length: 24 }, (_, t) => microseasons.slice(t * 3, t * 3 + 3));
  return (
    <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
      <header className="mx-auto w-full max-w-[1400px] px-5 pb-10 pt-28 md:px-10 lg:px-14 lg:pt-36">
        <p style={{ ...mono, margin: 0, color: INK_2 }}>Traditional Japanese calendar · 72 microseasons</p>
        <h1 className="text-[clamp(2.5rem,7vw,6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '12px 0 0', maxWidth: '14ch' }}>
          The year in 72 short seasons.
        </h1>
        <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '20px 0 24px', lineHeight: 1.5, maxWidth: '52ch' }}>
          Japan’s traditional calendar divides the year into 24 solar terms, and each of those into three microseasons of about five days. Each one is named for something you could notice outdoors.
        </p>
        <Today />
      </header>

      {QUARTERS.map((q, qi) => (
        <section key={q} aria-labelledby={`q-${q}`} className="mx-auto w-full max-w-[1400px] px-5 pb-12 md:px-10 lg:px-14">
          <h2 id={`q-${q}`} className="text-[clamp(1.6rem,3vw,2.4rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', margin: 0, padding: '18px 0 12px', borderBottom: `1px solid ${INK}` }}>
            {q}
          </h2>
          {terms.slice(qi * 6, qi * 6 + 6).map((three) => (
            <div key={three[0].solarTerm} className="grid grid-cols-1 gap-x-4 md:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-8" style={{ borderBottom: `1px solid ${LINE}` }}>
              <div className="pb-1 pt-5 md:pb-5">
                <p style={{ ...mono, margin: 0 }}>{SOLAR_TERM_EN[three[0].solarTerm] ?? three[0].solarTerm}</p>
                <p style={{ ...mono, margin: 0, color: INK_2, textTransform: 'none' }}>{three[0].solarTerm}</p>
              </div>
              <ol className="min-w-0">
                {three.map((m) => (
                  <li
                    key={m.id}
                    id={slugOf(m)}
                    className="cal-row grid scroll-mt-24 grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto] lg:scroll-mt-28"
                    style={{ borderTop: `1px solid ${LINE}` }}
                  >
                    <span className="tabular-nums" style={{ ...mono, color: INK_2, paddingTop: 4 }}>
                      {String(m.id).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[clamp(1.2rem,2vw,1.6rem)]" style={{ margin: 0, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                        <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: succession[m.id - 1].organism.bright }} aria-hidden />
                        {m.nameEn}
                      </p>
                      <p style={{ margin: '6px 0 0', color: INK_2, lineHeight: 1.5 }}>
                        <span lang="ja">{m.nameJa}</span> · {m.description}.
                      </p>
                    </div>
                    <div className="col-start-2 flex flex-wrap items-center gap-x-5 sm:col-start-auto sm:flex-col sm:items-end sm:gap-0">
                      <span style={{ ...mono, color: INK_2 }}>{dateRange(m)}</span>
                      <Link href={`/observatory/${slugOf(m)}`} className="inline-flex min-h-[44px] items-center whitespace-nowrap underline underline-offset-4" style={mono}>
                        Open in the Observatory →
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </section>
      ))}

      <div className="ms">
        <SiteFooter />
      </div>
    </main>
  );
}
