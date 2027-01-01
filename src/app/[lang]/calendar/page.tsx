/**
 * /calendar: the whole year of the traditional Japanese calendar, 72
 * microseasons in 24 solar terms of three, read for Berlin by default. Each microseason has its own
 * address on this page (/calendar#east-wind-melts-the-ice) and a link that
 * opens the Observatory on it. In German at /de/calendar, with Berlin's names
 * and the traditional ones.
 */
import type { Metadata } from 'next';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { microseasons } from '@/data/microseasons';
import { SiteFooter } from '@/components/Commons/ui';
import { FONT_MONO, FONT_TITLE, INK, INK_2 } from '@/lib/design';
import { SOLAR_TERM_EN, dateRange, slugOf } from '@/lib/seasons';
import { SOLAR_TERM_DE, berlinSeasonsDe } from '@/data/berlin-de';
import { microseasonsDe } from '@/data/microseasons-de';
import { EnglishNote } from '@/i18n/EnglishNote';
import { everyLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionary';
import { alternatesFor } from '@/i18n/paths';
import { yearColour } from '@/lib/yearColour';
import { Today } from './Today';
import { Seasons, type CalendarTerm } from './Seasons';
import { Wheel } from './Wheel';
import { berlinSeasons } from '@/data/berlin';
import { wainscottSeasons } from '@/data/wainscott';

export const generateStaticParams = everyLocale;

type Params = { params: { lang: Locale } };

export function generateMetadata({ params: { lang } }: Params): Metadata {
  return { ...getDictionary(lang).calendar.meta, alternates: alternatesFor(lang, '/calendar') };
}

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };

export default function CalendarPage({ params: { lang } }: Params) {
  const text = getDictionary(lang).calendar;
  const de = lang === 'de';
  // 24 solar terms of three microseasons each, in calendar order from 4 February.
  const terms: CalendarTerm[] = Array.from({ length: 24 }, (_, t) => {
    const three = microseasons.slice(t * 3, t * 3 + 3);
    return {
      name: (de ? SOLAR_TERM_DE : SOLAR_TERM_EN)[three[0].solarTerm] ?? three[0].solarTerm,
      romaji: three[0].solarTerm,
      rows: three.map((m) => ({
        id: m.id,
        slug: slugOf(m),
        dates: dateRange(m, lang),
        colour: yearColour(m.id),
        name: de ? microseasonsDe[m.id - 1].name : m.nameEn,
        nameJa: m.nameJa,
        description: de ? microseasonsDe[m.id - 1].description : m.description,
        local: (de ? berlinSeasonsDe : berlinSeasons)[m.id - 1],
        // Wainscott's reading is English only.
        wainscott: de ? undefined : wainscottSeasons[m.id - 1],
      })),
    };
  });
  return (
    <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
      <header className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-center gap-x-4 gap-y-10 px-5 pb-10 pt-28 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-8 lg:px-14 lg:pt-36">
        <div className="min-w-0">
        <p style={{ ...mono, margin: 0, color: INK_2 }}>{text.eyebrow}</p>
        <h1 className="text-[clamp(2.5rem,7vw,6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '12px 0 0', maxWidth: '14ch' }}>
          {text.title}
        </h1>
        <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '20px 0 24px', lineHeight: 1.5, maxWidth: '52ch' }}>
          {text.intro}
        </p>
        <Today terms={terms} text={text.today} />
        <p style={{ margin: '14px 0 0' }}>
          <Link href="/generate" className="inline-flex min-h-[44px] items-center underline underline-offset-4" style={{ ...mono, color: INK }}>
            {text.makeOne}
            <EnglishNote href="/generate" />
            &nbsp;→
          </Link>
        </p>
        </div>
        <div className="min-w-0">
          <Wheel terms={terms} text={text.wheel} compact={de} />
        </div>
      </header>

      <Seasons terms={terms} text={text.seasons} quarters={text.quarters} />

      <div className="ms">
        <SiteFooter lang={lang} />
      </div>
    </main>
  );
}
