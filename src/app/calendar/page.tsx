/**
 * /calendar: the whole year of the traditional Japanese calendar, 72
 * microseasons in 24 solar terms of three, read for Berlin by default. Each microseason has its own
 * address on this page (/calendar#east-wind-melts-the-ice) and a link that
 * opens the Observatory on it.
 */
import type { Metadata } from 'next';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { microseasons } from '@/data/microseasons';
import { SiteFooter } from '@/components/Commons/ui';
import { FONT_MONO, FONT_TITLE, INK, INK_2 } from '@/lib/design';
import { SOLAR_TERM_EN, dateRange, slugOf } from '@/lib/seasons';
import { succession } from '@/lib/succession';
import { Today } from './Today';
import { Seasons, type CalendarTerm } from './Seasons';
import { Wheel } from './Wheel';
import { berlinSeasons } from '@/data/berlin';
import { wainscottSeasons } from '@/data/wainscott';

export const metadata: Metadata = {
  title: '72-season calendar | Microseasons',
  description: 'All 72 microseasons, each about five days long, named for what happens at Tempelhofer Feld in Berlin, and again for Wainscott on Long Island, beside the traditional Japanese names.',
};

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };

export default function CalendarPage() {
  // 24 solar terms of three microseasons each, in calendar order from 4 February.
  const terms: CalendarTerm[] = Array.from({ length: 24 }, (_, t) => {
    const three = microseasons.slice(t * 3, t * 3 + 3);
    return {
      en: SOLAR_TERM_EN[three[0].solarTerm] ?? three[0].solarTerm,
      romaji: three[0].solarTerm,
      rows: three.map((m) => ({
        id: m.id,
        slug: slugOf(m),
        dates: dateRange(m),
        colour: succession[m.id - 1].organism.bright,
        nameEn: m.nameEn,
        nameJa: m.nameJa,
        description: m.description,
        local: berlinSeasons[m.id - 1],
        wainscott: wainscottSeasons[m.id - 1],
      })),
    };
  });
  return (
    <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
      <header className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-center gap-x-4 gap-y-10 px-5 pb-10 pt-28 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-8 lg:px-14 lg:pt-36">
        <div className="min-w-0">
        <p style={{ ...mono, margin: 0, color: INK_2 }}>72 microseasons · read for Berlin and Wainscott</p>
        <h1 className="text-[clamp(2.5rem,7vw,6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '12px 0 0', maxWidth: '14ch' }}>
          The year in 72 short seasons.
        </h1>
        <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '20px 0 24px', lineHeight: 1.5, maxWidth: '52ch' }}>
          Japan’s traditional calendar divides the year into 24 solar terms, and each of those into three microseasons of about five days, each named for something you could notice outdoors. Here they are named again for one place in Berlin, and for Wainscott on Long Island.
        </p>
        <Today />
        <p style={{ margin: '14px 0 0' }}>
          <Link href="/generate" className="inline-flex min-h-[44px] items-center underline underline-offset-4" style={{ ...mono, color: INK }}>
            Make one for your own town →
          </Link>
        </p>
        </div>
        <div className="min-w-0">
          <Wheel terms={terms} />
        </div>
      </header>

      <Seasons terms={terms} />

      <div className="ms">
        <SiteFooter />
      </div>
    </main>
  );
}
