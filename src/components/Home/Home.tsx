'use client';

/**
 * The homepage, pictures first. It opens on the hall of 72 panels (the
 * project's strongest picture; a design, and labelled as one) beside the one
 * sentence that says what the project is. Under it: what these five days are
 * called in Japan and in Berlin; the whole idea as five steps, each with its
 * picture and whether it is live or only designed; the installation at three
 * sizes; the records the names rest on; how to get a calendar of your own
 * town; and one still for every other way of looking at the project.
 *
 * On a phone the hall has a band of its own between the headline and the
 * season, so nothing lies over it (`npm run test:hero-overlap`).
 */
import dynamic from 'next/dynamic';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import ModelFrame from '@/components/Model/ModelFrame';
import { SeasonMark } from '@/components/Commons/SeasonMark';
import { SiteFooter } from '@/components/Commons/ui';
import { ACID, FONT_MONO, FONT_TITLE, INK, INK_2, LINE } from '@/lib/design';
import { observatory } from '@/lib/observatory';
import { koOn } from '@/lib/seasons';
import { EXAMPLE_CALENDAR } from '@/data/exampleCalendar';
import type { Locale } from '@/i18n/config';
import { fill } from '@/i18n/format';
import { EnglishNote } from '@/i18n/EnglishNote';
import type { HomeText } from '@/i18n/locales/en/home';

// The hall the page opens on: a still at once, the model over it when its code has arrived.
const loadHall = () => import('@/components/Observatory/Hall');
const Hall = dynamic(loadHall, { ssr: false });
// The installation's three models, one at a time; fetched when the reader nears them.
const InstallationStages = dynamic(() => import('./InstallationStages'), { ssr: false });

export interface HomeSeason {
  id: number;
  slug: string;
  /** The traditional name, in the page's language. */
  name: string;
  nameJa: string;
  description: string;
  dates: string;
  /** The solar term in English. */
  term: string;
  colour: string;
  /** The species recorded most often at the quoted place in these days. */
  sighting: { name: string; latin: string; count: number } | null;
  species: number;
  seenYear: string;
  /** The same days named for the Berlin site: the name, one line, and the records it rests on. */
  local: { name: string; line: string; basis: string };
}

interface Props {
  lang: Locale;
  /** Every word on the page, in its language (from the dictionaries, on the server). */
  text: HomeText;
  seasons: HomeSeason[];
  /** The season holding the day the page was built; corrected on the reader's device. */
  initialKo: number;
  place: { key: 'berlin'; name: string; site: string; radiusKm: number };
  /** The finer satellite's true-colour pictures of the site, a few through the year. */
  field: { day: string; src: string; cloud: number }[];
  /** Width of those pictures on the ground, in km. */
  fieldKm: number;
  /** What the records of the quoted place already show: how often each satellite saw it, and the seasons that used to freeze. */
  shown: {
    /** Of 72 seasons, how many hold a usable look from the coarse satellite, and a clear one from the finer. */
    coarse: number;
    fine: number;
    /** Width of the coarse satellite's square, in metres. */
    coarseM: number;
    year: string;
    /** Seasons averaging below freezing in the earlier and the recent thirty years; null if the station cannot fill both. */
    frost: { then: number; now: number; base: string; recent: string; station: string } | null;
  };
}

/** The dark ground of the opening: the colour the hall clears to, so the model has no edge. */
const NIGHT = '#030303';
const PALE = '#c9c9c9';

/** The year as one row of 72 marks, each in the colour of its time of year, the one shown in acid. Starts at 4 February on the left. */
function YearStrip({ seasons, ko, onPick, text }: { seasons: HomeSeason[]; ko: number; onPick: (ko: number) => void; text: HomeText['now'] }) {
  return (
    <div role="group" aria-label={text.strip} className="flex w-full items-end" style={{ gap: 2, height: 44 }}>
      {seasons.map((x, i) => (
        <button
          key={x.id}
          type="button"
          onClick={() => onPick(x.id)}
          aria-label={fill(text.stripSeason, { id: x.id, dates: x.dates })}
          aria-pressed={i + 1 === ko}
          className="flex h-full min-w-0 flex-1 items-end"
          style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer' }}
        >
          <span className="block w-full" style={{ height: i + 1 === ko ? 26 : 14, borderRadius: 2, background: i + 1 === ko ? ACID : x.colour, outline: i + 1 === ko ? `1.5px solid ${INK}` : undefined }} />
        </button>
      ))}
    </div>
  );
}

/** The year as a calendar sheet: 72 squares in rows of twelve, each in the colour of its time of year, the one shown in acid. Starts at 4 February, top left. */
function YearSheet({ seasons, ko, label }: { seasons: HomeSeason[]; ko: number; label: string }) {
  return (
    <div role="img" aria-label={label} style={{ display: 'grid', width: '100%', maxWidth: 260, gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: 3 }}>
      {seasons.map((x, i) => (
        <span key={x.id} style={{ aspectRatio: '1', borderRadius: 2, background: i + 1 === ko ? ACID : x.colour, outline: i + 1 === ko ? `1.5px solid ${INK}` : undefined, outlineOffset: 1 }} />
      ))}
    </div>
  );
}

const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.6 };
const Arrow = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

/** A chip saying what kind of thing the text beside it is. */
function Kind({ children, solid = false }: { children: ReactNode; solid?: boolean }) {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5" style={{ ...mono, fontSize: 10, border: `1px solid ${INK}`, background: solid ? INK : '#fff', color: solid ? '#fff' : INK }}>
      {children}
    </span>
  );
}

/** Whether a part of the project runs today (acid, solid) or is only designed (dashed). */
function State({ live, children }: { live: boolean; children: ReactNode }) {
  return (
    <span className="inline-block max-w-full rounded-full" style={{ ...mono, fontSize: 10, padding: '1px 8px', color: '#000', background: live ? ACID : 'transparent', border: live ? `1px solid ${ACID}` : `1px dashed ${INK}` }}>
      {children}
    </span>
  );
}

/** The pages the five steps do not lead to. */
const ALSO = ['/overview', '/methodology', '/living-rhythms', '/classroom', '/about'];

/**
 * Every other way the project can be looked at, each with a still: the 3D
 * models and the satellite views. Pictures of earlier designs stay on
 * /inspiration and the installation page, not here. `at` is where the view
 * lives; a view inside the Observatory opens on the season being read.
 */
const VIEWS: { img: string; at: string }[] = [
  { img: '/images/models/table.jpg', at: '/installation#build' },
  { img: '/images/models/panel-apart.jpg', at: '/installation#parts' },
  { img: '/images/models/ring.jpg', at: '/installation#whole' },
  { img: '/images/models/standing-grid.jpg', at: '/standing-calendar#model' },
  { img: 'field:', at: 'observatory:#scales' },
  { img: '/images/observatory/decades/berlin-1985.jpg', at: 'observatory:#time' },
];

export function Home({ lang, text, seasons, initialKo, place, field, fieldKm, shown }: Props) {
  const t = text;
  const [ko, setKo] = useState(initialKo);
  const [todayKo, setTodayKo] = useState(initialKo);
  // The page may have been built on another day: settle on the season that holds the reader's own date.
  useEffect(() => {
    const now = koOn(new Date());
    setKo(now);
    setTodayKo(now);
  }, []);
  const s = seasons[ko - 1];
  const isToday = ko === todayKo;
  const step = (d: number) => setKo((k) => ((k - 1 + d + 72) % 72) + 1);
  const observatoryHref = `/observatory/${s.slug}`;
  const sectionTitle = 'text-[clamp(1.9rem,3.6vw,3.2rem)]';
  const titleStyle: CSSProperties = { fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.02, margin: '10px 0 0' };
  const dayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const wrap = 'mx-auto w-full max-w-[1400px] px-5 md:px-10 lg:px-14';
  // Long labels (German) wrap on a narrow phone rather than run off the screen.
  const round: CSSProperties = { ...mono, fontSize: 12, minHeight: 48, maxWidth: '100%', borderRadius: 999, padding: '8px 22px', display: 'inline-flex', alignItems: 'center', gap: 10, whiteSpace: 'normal', border: `1px solid ${INK}`, color: INK };
  const arrowButton: CSSProperties = { width: 44, height: 44, borderRadius: 999, border: `1px solid ${INK}`, background: '#fff', color: INK, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };
  const under = 'inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4';

  /** The whole idea in five steps: the word for the step, the part of the project that does it, its picture and where it stands. */
  const st = t.idea.steps;
  const steps: { word: string; part: string; line: string; live: boolean; state: string; href: string; cta: string; ground: string; pic: ReactNode }[] = [
    {
      ...st.rhythm,
      live: true,
      href: '/calendar',
      ground: '#f4f4f2',
      pic: (
        <div className="flex h-full items-center justify-center p-4">
          <YearSheet seasons={seasons} ko={ko} label={fill(t.now.sheet, { id: ko })} />
        </div>
      ),
    },
    {
      ...st.evidence,
      live: true,
      href: observatoryHref,
      ground: '#0b0b0b',
      pic: (
        <div className="grid h-full grid-cols-2 grid-rows-2 gap-px">
          {field.slice(0, 4).map((f) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={f.day} src={f.src} alt={fill(t.idea.fieldAlt, { site: place.site, day: dayOf(f.day) })} width={480} height={480} loading="lazy" decoding="async" className="h-full min-h-0 w-full object-cover" />
          ))}
        </div>
      ),
    },
    {
      ...st.name,
      part: fill(st.name.part, { place: place.name }),
      cta: fill(st.name.cta, { place: place.name }),
      live: true,
      href: `/calendar#${s.slug}`,
      ground: '#fff',
      pic: (
        <div className="flex h-full flex-col justify-center gap-1.5 p-3 lg:p-4">
          <span lang="ja" className="hidden text-[15px] xl:block" style={{ color: INK_2, textDecoration: 'line-through', textDecorationThickness: 1 }}>
            {s.nameJa} {s.name}
          </span>
          <span className="text-[13px] sm:text-[clamp(1rem,1.6vw,1.5rem)]" style={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}>
            {s.local.name}
          </span>
          <span className="whitespace-nowrap" style={{ ...mono, fontSize: 10, color: INK_2 }}>{s.dates}</span>
        </div>
      ),
    },
    {
      ...st.body,
      live: false,
      href: '#installation',
      ground: '#0b0b0b',
      // eslint-disable-next-line @next/next/no-img-element
      pic: <img src="/images/models/ring.jpg" alt={st.body.alt} width={680} height={681} loading="lazy" decoding="async" className="h-full w-full object-cover" />,
    },
    {
      ...st.yours,
      live: true,
      href: '/generate',
      ground: ACID,
      pic: (
        <div className="flex h-full flex-col justify-center gap-1 p-3 lg:p-4">
          <span className="hidden xl:block" style={{ ...mono, fontSize: 10 }}>{EXAMPLE_CALENDAR.place}</span>
          {EXAMPLE_CALENDAR.rows.slice(1, 3).map((r, i) => (
            <span key={r.name} lang="en" className={`text-[clamp(0.95rem,1.3vw,1.2rem)] ${i ? 'hidden border-t xl:block' : 'border-t-0 xl:border-t'}`} style={{ letterSpacing: '-0.02em', lineHeight: 1.15, borderTopColor: '#000', borderTopStyle: 'solid', paddingTop: 6, marginTop: 4 }}>
              {r.name}
            </span>
          ))}
        </div>
      ),
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
        {/* ── The opening: what this is, beside the hall of 72 panels ── */}
        <header className="grid min-h-[100svh] grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[minmax(0,1fr)_auto]" style={{ background: NIGHT, color: '#fff' }}>
          <div data-hero-top className="min-w-0 px-5 pb-6 pt-24 md:px-10 md:pt-28 lg:col-start-1 lg:row-start-1 lg:pb-8 lg:pl-14 lg:pr-0 lg:pt-36">
            <p style={{ ...mono, color: PALE, margin: 0 }}>{t.hero.eyebrow}</p>
            <h1 className="text-[clamp(2.5rem,5.2vw,4.9rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '12px 0 0', maxWidth: '11ch' }}>
              {t.hero.title}
            </h1>
            <p className="text-[clamp(1.05rem,1.45vw,1.3rem)]" style={{ margin: '20px 0 0', lineHeight: 1.45, maxWidth: '40ch', color: '#ededed' }}>
              {fill(t.hero.intro, { place: place.name })}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/generate" className="transition-colors hover:bg-white" style={{ ...round, background: ACID, color: '#000', border: `1px solid ${ACID}` }}>
                {t.hero.make}
                <EnglishNote href="/generate" /> <Arrow />
              </Link>
              <a href="#idea" className="transition-colors hover:bg-white hover:text-black" style={{ ...round, color: '#fff', border: '1px solid #fff' }}>
                {t.hero.idea}
              </a>
            </div>
          </div>

          <div id="hall" data-hero-hall className="relative h-[46svh] min-h-[280px] min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-auto">
            <ModelFrame
              preload={loadHall}
              priority
              poster="/images/models/hall.jpg"
              alt={t.hero.hallAlt}
              style={{ position: 'absolute', inset: 0 }}
            >
              {(api) => <Hall {...api} place={observatory.places[place.key]} ko={ko} mode="all" written={[]} walking={false} layout="rings" onPick={setKo} />}
            </ModelFrame>
            {/* The model fades into the page, so it has no edge beside the text or above the season. */}
            <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-24 lg:block" style={{ background: `linear-gradient(to right, ${NIGHT}, rgba(3,3,3,0))` }} />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-7 lg:hidden" style={{ background: `linear-gradient(to bottom, ${NIGHT}, rgba(3,3,3,0))` }} />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-7 lg:hidden" style={{ background: `linear-gradient(to top, ${NIGHT}, rgba(3,3,3,0))` }} />
            <p className="pointer-events-none absolute bottom-3 right-3 m-0 max-w-[calc(100%-24px)] rounded-full px-3 py-1.5 lg:bottom-6 lg:right-6" style={{ ...mono, fontSize: 9.5, background: 'rgba(0,0,0,0.7)', border: '1px solid #fff', color: '#fff' }}>
              {t.hero.notBuilt}
            </p>
          </div>

          <div className="min-w-0 px-5 pb-8 pt-5 md:px-10 lg:col-start-1 lg:row-start-2 lg:pb-12 lg:pl-14 lg:pr-0 lg:pt-0">
            <a href="#now" className="group grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 pt-4" style={{ borderTop: '1px solid #4a4a4a', maxWidth: 520 }}>
              <span className="min-w-0">
                <span className="block" style={{ ...mono, color: PALE }}>
                  {isToday ? t.today : ''}
                  {fill(t.seasonOf, { dates: s.dates, id: s.id })}
                </span>
                <span className="mt-1 block text-[clamp(1.25rem,1.9vw,1.7rem)] underline-offset-4 group-hover:underline" style={{ letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                  {s.local.name}
                </span>
                <span className="mt-1 block text-[14px]" style={{ color: PALE, lineHeight: 1.4 }}>
                  {t.hero.inJapan} <span lang="ja">{s.nameJa}</span> {s.name}
                </span>
              </span>
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full" style={{ border: '1px solid #fff', transform: 'rotate(90deg)' }}>
                <Arrow />
              </span>
            </a>
          </div>
        </header>

        {/* ── What these five days are called: in Japan, and in Berlin ── */}
        <section id="now" aria-labelledby="these-days" className={`${wrap} scroll-mt-20 py-12 md:py-16`}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <h2 id="these-days" style={{ ...mono, margin: 0 }}>
              {isToday ? t.today : ''}
              {fill(t.seasonOf, { dates: s.dates, id: s.id })}
            </h2>
            <div className="flex items-center gap-2">
              {!isToday && (
                <button type="button" onClick={() => setKo(todayKo)} style={{ ...mono, minHeight: 44, padding: '0 14px', borderRadius: 999, border: `1px solid ${INK}`, background: ACID, color: '#000', cursor: 'pointer' }}>
                  {t.now.todayButton}
                </button>
              )}
              <button type="button" onClick={() => step(-1)} aria-label={t.now.before} style={arrowButton}>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M14 8H3M7 4L3 8l4 4" fill="none" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </button>
              <button type="button" onClick={() => step(1)} aria-label={t.now.after} style={arrowButton}>
                <Arrow />
              </button>
            </div>
          </div>
          <div className="mt-4 grid min-w-0 gap-3 md:grid-cols-2" aria-live="polite">
            <article className="min-w-0 rounded-2xl p-5 md:p-7" style={{ border: `1px solid ${INK}` }}>
              <div className="flex items-start justify-between gap-3">
                <Kind solid>{t.now.japan}</Kind>
                {/* The season's own mark: one line drawing for each of the 72, the same one its panel carries */}
                <SeasonMark id={s.id} size={64} style={{ flexShrink: 0, marginTop: -4 }} />
              </div>
              <p lang="ja" className="text-[clamp(2rem,3.4vw,3rem)]" style={{ lineHeight: 1, margin: '8px 0 0' }}>
                {s.nameJa}
              </p>
              <h3 className="text-[clamp(1.35rem,2vw,1.8rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '12px 0 0' }}>
                {s.name}
              </h3>
              <p style={{ margin: '12px 0 0', color: INK_2, lineHeight: 1.55, maxWidth: '52ch' }}>
                <span style={{ ...mono, fontSize: 10, color: INK }}>{t.now.lookFor}</span>
                {s.description}.
              </p>
              <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '14px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>
                {fill(t.now.writtenFor, { term: s.term })}
              </p>
            </article>
            <article className="min-w-0 rounded-2xl p-5 md:p-7" style={{ border: `1px solid ${INK}`, background: '#f4f4f2' }}>
              <div className="flex flex-wrap items-center gap-2">
                <Kind>{place.name} · {place.site}</Kind>
              </div>
              <h3 className="text-[clamp(1.7rem,2.9vw,2.6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.05, margin: '20px 0 0' }}>
                {s.local.name}
              </h3>
              <p style={{ margin: '12px 0 0', lineHeight: 1.55, maxWidth: '52ch' }}>{s.local.line}</p>
              <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '14px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>
                <span style={{ color: INK }}>{t.now.interpreted}</span>
                {fill(t.now.fromRecords, { year: s.seenYear, basis: s.local.basis })}
              </p>
            </article>
          </div>
          <div className="mt-4">
            <YearStrip seasons={seasons} ko={ko} onPick={setKo} text={t.now} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-6">
            <Link href={observatoryHref} className={under} style={mono}>
              {t.now.records}
              <EnglishNote href={observatoryHref} /> <Arrow />
            </Link>
            <Link href={`/calendar#${s.slug}`} className={under} style={mono}>
              {t.now.all72} <Arrow />
            </Link>
          </div>
        </section>

        {/* ── Why it matters, in three findings: what a season is, what the satellites saw of it, and what has stopped coming ── */}
        <section id="shown" aria-labelledby="shown-title" className="scroll-mt-16" style={{ background: NIGHT, color: '#fff' }}>
          <div className={`${wrap} py-16 md:py-24`}>
            <p style={{ ...mono, color: PALE, margin: 0 }}>{t.shown.eyebrow}</p>
            <h2 id="shown-title" className={sectionTitle} style={{ ...titleStyle, maxWidth: '16ch' }}>
              {t.shown.title}
            </h2>
            <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '58ch', color: '#ededed' }}>
              {t.shown.intro}
            </p>

            <div className="mt-10 grid min-w-0 gap-x-10 gap-y-10 lg:grid-cols-2">
              <article className="min-w-0 pt-5" style={{ borderTop: '1px solid #fff' }}>
                <p style={{ ...mono, color: PALE, margin: 0 }}>
                  <span style={{ color: '#fff' }}>{t.shown.recorded}</span>
                  {t.shown.satelliteKicker}
                </p>
                <p className="m-0 mt-4 flex flex-wrap items-baseline gap-x-3 text-[clamp(2.6rem,6vw,4.6rem)] tabular-nums" style={{ letterSpacing: '-0.04em', lineHeight: 1 }}>
                  <span style={{ color: ACID }}>{shown.coarse}</span>
                  <span className="text-[0.45em]" style={{ color: PALE, letterSpacing: '-0.01em' }}>{t.shown.and}</span>
                  <span>{shown.fine}</span>
                  <span className="text-[0.45em]" style={{ color: PALE, letterSpacing: '-0.01em' }}>{t.shown.of72}</span>
                </p>
                <p style={{ margin: '14px 0 0', lineHeight: 1.55, maxWidth: '54ch', color: '#ededed' }}>
                  {fill(t.shown.satellite, { site: place.site, year: shown.year, coarse: shown.coarse, fine: shown.fine })}
                </p>
                <p style={{ ...mono, fontSize: 10, color: PALE, margin: '12px 0 0', textTransform: 'none', letterSpacing: '0.02em', maxWidth: '64ch' }}>
                  {fill(t.shown.satelliteLimits, { m: shown.coarseM })}
                </p>
                <Link href={`${observatoryHref}#instrument`} className={under} style={{ ...mono, marginTop: 6 }}>
                  {t.shown.fourAnswers}
                  <EnglishNote href={observatoryHref} /> <Arrow />
                </Link>
              </article>

              {shown.frost && (
                <article className="min-w-0 pt-5" style={{ borderTop: '1px solid #fff' }}>
                  <p style={{ ...mono, color: PALE, margin: 0 }}>
                    <span style={{ color: '#fff' }}>{t.shown.interpreted}</span>
                    {t.shown.frostKicker}
                  </p>
                  <p className="m-0 mt-4 flex flex-wrap items-baseline gap-x-3 text-[clamp(2.6rem,6vw,4.6rem)] tabular-nums" style={{ letterSpacing: '-0.04em', lineHeight: 1 }}>
                    <span>{shown.frost.then}</span>
                    <span aria-hidden style={{ color: PALE }}>→</span>
                    <span className="sr-only">{t.shown.downTo}</span>
                    <span style={{ color: ACID }}>{shown.frost.now}</span>
                  </p>
                  <p style={{ margin: '14px 0 0', lineHeight: 1.55, maxWidth: '54ch', color: '#ededed' }}>
                    {fill(shown.frost.then === 1 ? t.shown.frostOne : t.shown.frostMany, { count: t.shown.words[shown.frost.then] ?? shown.frost.then, place: place.name, base: shown.frost.base })}{' '}
                    {fill(shown.frost.now === 0 ? t.shown.frostNowNone : t.shown.frostNowSome, { recent: shown.frost.recent, now: shown.frost.now })} {t.shown.frostAfter}
                  </p>
                  <p style={{ ...mono, fontSize: 10, color: PALE, margin: '12px 0 0', textTransform: 'none', letterSpacing: '0.02em', maxWidth: '64ch' }}>
                    {fill(t.shown.frostLimits, { station: shown.frost.station })}
                  </p>
                  <Link href="/living-rhythms#memory" className={under} style={{ ...mono, marginTop: 6 }}>
                    {t.shown.losing}
                    <EnglishNote href="/living-rhythms" /> <Arrow />
                  </Link>
                </article>
              )}
            </div>
          </div>
        </section>

        {/* ── The whole idea, as five steps with a picture each ── */}
        <section id="idea" aria-labelledby="idea-title" className="scroll-mt-16" style={{ background: '#f4f4f2', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
          <div className={`${wrap} py-16 md:py-24`}>
            <p style={{ ...mono, color: INK_2, margin: 0 }}>{t.idea.eyebrow}</p>
            <h2 id="idea-title" className={sectionTitle} style={{ ...titleStyle, maxWidth: '20ch' }}>
              {t.idea.title}
            </h2>
            <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '58ch' }}>
              {t.idea.intro}
            </p>

            <ol className="mt-10 grid gap-x-4 gap-y-0 lg:grid-cols-5 lg:gap-x-5" style={{ listStyle: 'none', padding: 0 }}>
              {steps.map((x, i) => (
                <li key={x.word} className="min-w-0 border-t py-5 lg:border-t-0 lg:py-0" style={{ borderColor: INK }}>
                  <Link href={x.href} className="group grid h-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 lg:flex lg:flex-col">
                    <span className="relative block self-start overflow-hidden rounded-xl lg:w-full" style={{ aspectRatio: '4 / 3', background: x.ground, border: `1px solid ${x.ground === '#fff' ? INK : 'transparent'}` }}>
                      {x.pic}
                    </span>
                    <span className="flex min-w-0 flex-col lg:mt-4 lg:grow">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1" style={{ ...mono, color: INK_2 }}>
                        0{i + 1}
                        <State live={x.live}>{x.state}</State>
                      </span>
                      <span className="mt-1 flex items-baseline gap-2 text-[clamp(1.5rem,2.3vw,2.1rem)]" style={{ letterSpacing: '-0.03em', lineHeight: 1.05 }}>
                        {x.word}
                        {i < steps.length - 1 && (
                          <span aria-hidden className="hidden lg:inline" style={{ color: INK_2 }}>
                            →
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block" style={{ ...mono, color: INK }}>
                        {x.part}
                      </span>
                      <span className="mt-2 block text-[15px]" style={{ color: INK_2, lineHeight: 1.5 }}>
                        {x.line}
                      </span>
                      <span className="mt-auto inline-flex min-h-[44px] items-center gap-2 pt-1 underline underline-offset-4 group-hover:no-underline" style={mono}>
                        {x.cta}
                        <EnglishNote href={x.href} /> <Arrow />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>

            <dl className="mt-8 flex flex-wrap gap-x-6 gap-y-2 pt-5" style={{ borderTop: `1px solid ${INK}` }} aria-label={t.idea.kindsLabel}>
              <div className="w-full" style={{ ...mono, color: INK_2 }}>
                {t.idea.kindsTitle}
              </div>
              {t.idea.kinds.map(([k, what]) => (
                <div key={k} className="flex flex-wrap items-baseline gap-x-2">
                  <dt style={{ ...mono, fontSize: 10 }}>{k}</dt>
                  <dd className="m-0 text-[14px]" style={{ color: INK_2 }}>
                    {what}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ── The installation, at three sizes; the engineering is on its own page ── */}
        <section id="installation" aria-labelledby="installation-title" className="scroll-mt-20">
          <InstallationStages place={place.key} ko={ko} text={t.installation} />
          <div className={`${wrap} flex flex-wrap items-center gap-x-8 pb-14 md:pb-20`}>
            <Link href="/installation" className={under} style={mono}>
              {t.installation.more}
              <EnglishNote href="/installation" /> <Arrow />
            </Link>
          </div>
        </section>

        {/* ── What the Berlin names rest on: the ground from orbit, and sightings people recorded ── */}
        <section aria-labelledby="two-ways" style={{ background: '#f4f4f2', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
          <div className={`${wrap} py-16 md:py-24`}>
            <p style={{ ...mono, color: INK_2, margin: 0 }}>{fill(t.evidence.eyebrow, { id: s.id, dates: s.dates })}</p>
            <h2 id="two-ways" className={sectionTitle} style={{ ...titleStyle, maxWidth: '22ch' }}>
              {t.evidence.title}
            </h2>
            <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '60ch' }}>
              {fill(t.evidence.intro, { place: place.name, km: place.radiusKm, site: place.site })}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2">
              <Kind solid>{t.evidence.recorded}</Kind>
              <span id="field" style={{ ...mono, color: INK_2 }}>
                {fill(t.evidence.field, { site: place.site, n: field.length, year: field[0]?.day.slice(0, 4) ?? '', km: lang === 'de' ? fieldKm.toFixed(1).replace('.', ',') : fieldKm.toFixed(1) })}
              </span>
            </div>
            <ol className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4" style={{ listStyle: 'none', padding: 0 }}>
              {field.map((f) => (
                <li key={f.day} className="min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.src} alt={fill(t.idea.fieldAlt, { site: place.site, day: dayOf(f.day) })} width={480} height={480} loading="lazy" decoding="async" className="aspect-square h-auto w-full rounded-xl object-cover" />
                  <p style={{ ...mono, margin: '10px 0 0' }}>{dayOf(f.day)}</p>
                  <p style={{ ...mono, fontSize: 10, margin: 0, color: INK_2 }}>{fill(t.evidence.cloud, { n: f.cloud })}</p>
                </li>
              ))}
            </ol>

            <article className="mt-8 grid min-w-0 gap-x-8 gap-y-3 rounded-2xl p-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:p-8" style={{ border: `1px solid ${INK}`, background: '#fff' }}>
              {s.species > 0 && s.sighting ? (
                <>
                  <p className="m-0 text-[clamp(2.2rem,4vw,3.4rem)] tabular-nums" style={{ lineHeight: 1 }}>
                    {fill(t.evidence.species, { n: s.species })}
                  </p>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Kind solid>{t.evidence.recorded}</Kind>
                      <Kind>{fill(t.evidence.near, { place: place.name })}</Kind>
                    </div>
                    <h3 className="text-[clamp(1.3rem,2vw,1.7rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '10px 0 0' }}>
                      {fill(t.evidence.seenMost, { name: s.sighting.name })}
                    </h3>
                    <p style={{ margin: '8px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '64ch' }}>
                      {fill(t.evidence.within, { km: place.radiusKm, place: place.name, year: s.seenYear })}
                      <i>{s.sighting.latin}</i>, {s.sighting.count === 1 ? t.evidence.once : fill(t.evidence.times, { n: s.sighting.count })}
                      {t.evidence.source}
                    </p>
                  </div>
                </>
              ) : (
                <p className="md:col-span-2" style={{ margin: 0, color: INK_2, lineHeight: 1.6, maxWidth: '64ch' }}>
                  {fill(t.evidence.nobody, { km: place.radiusKm, place: place.name, year: s.seenYear })}
                </p>
              )}
            </article>
            <Link href={observatoryHref} className={`mt-4 ${under}`} style={mono}>
              {fill(t.evidence.compare, { place: place.name })}
              <EnglishNote href={observatoryHref} /> <Arrow />
            </Link>
          </div>
        </section>

        {/* ── A calendar of the reader's own town ── */}
        <section aria-labelledby="yours" className={`${wrap} py-16 md:py-24`}>
          <div className="grid gap-5 rounded-3xl p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-12 lg:p-14" style={{ background: ACID, color: '#000' }}>
            <div className="min-w-0">
              <p style={{ ...mono, margin: 0 }}>{t.yours.eyebrow}</p>
              <h2 id="yours" className={sectionTitle} style={{ ...titleStyle, maxWidth: '16ch' }}>
                {t.yours.title}
              </h2>
              <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '48ch' }}>
                {t.yours.intro}
              </p>
              <Link href="/generate" className="mt-8 max-w-full transition-colors hover:bg-white hover:text-black" style={{ ...round, whiteSpace: 'normal', padding: '10px 22px', background: '#000', color: '#fff', border: '1px solid #000' }}>
                {t.yours.make}
                <EnglishNote href="/generate" /> <Arrow />
              </Link>
            </div>
            <figure className="m-0 min-w-0 self-center rounded-2xl p-5 md:p-7" style={{ background: '#fff', border: '1px solid #000' }}>
              <figcaption style={{ ...mono, color: INK_2 }}>{fill(t.yours.example, { place: EXAMPLE_CALENDAR.place })}</figcaption>
              <ol lang="en" className="mt-3" style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
                {EXAMPLE_CALENDAR.rows.map(({ dates, name }) => (
                  <li key={name} className="grid grid-cols-1 gap-x-4 py-3 sm:grid-cols-[6.5rem_minmax(0,1fr)]" style={{ borderTop: `1px solid ${LINE}` }}>
                    <span style={{ ...mono, color: INK_2, paddingTop: 5 }}>{dates}</span>
                    <span className="text-[clamp(1.15rem,1.7vw,1.45rem)]" style={{ letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                      {name}
                    </span>
                  </li>
                ))}
              </ol>
              <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '12px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>
                {t.yours.exampleLanguage || EXAMPLE_CALENDAR.note}
              </p>
            </figure>
          </div>
        </section>

        {/* ── Every other view: one still for each way of looking at the project, so none is buried ── */}
        <section aria-labelledby="views" className={`${wrap} pb-16 md:pb-24`}>
          <p style={{ ...mono, color: INK_2, margin: 0 }}>{t.views.eyebrow}</p>
          <h2 id="views" className={sectionTitle} style={{ ...titleStyle, maxWidth: '22ch' }}>
            {t.views.title}
          </h2>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3 lg:gap-x-6" style={{ listStyle: 'none', padding: 0 }}>
            {VIEWS.map((at, i) => {
              const v = { ...at, kind: t.views.model, ...t.views.list[i] };
              const href = v.at.startsWith('observatory:') ? observatoryHref + v.at.slice('observatory:'.length) : v.at;
              const src = v.img === 'field:' ? field[0]?.src : v.img;
              return (
                <li key={v.title} className="min-w-0">
                  <Link href={href} className="group block">
                    <span className="relative block overflow-hidden" style={{ borderRadius: 12, border: `1px solid ${LINE}`, background: '#f4f4f2', aspectRatio: '4 / 3' }}>
                      {src && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} alt={v.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                      )}
                      <span className="absolute left-2 top-2 rounded-full px-2 py-1" style={{ ...mono, fontSize: 10, background: '#fff', border: `1px solid ${INK}` }}>
                        {v.kind}
                      </span>
                    </span>
                    <span className="mt-3 block text-[clamp(1.05rem,1.4vw,1.25rem)] underline-offset-4 group-hover:underline" style={{ letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                      {v.title}
                      <EnglishNote href={href} />
                    </span>
                    <span className="mt-1 block text-[14px]" style={{ color: INK_2, lineHeight: 1.45 }}>
                      {v.what}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <nav aria-label={t.views.restLabel} className="mt-10 flex flex-wrap items-center gap-x-8 pt-3" style={{ borderTop: `1px solid ${INK}` }}>
            <span style={{ ...mono, color: INK_2 }}>{t.views.rest}</span>
            {ALSO.map((href, i) => (
              <Link key={href} href={href} className={under} style={mono}>
                {t.views.also[i]}
                <EnglishNote href={href} /> <Arrow />
              </Link>
            ))}
          </nav>
        </section>

        <div className="ms">
          <SiteFooter lang={lang} />
        </div>
      </main>
    </MotionConfig>
  );
}
