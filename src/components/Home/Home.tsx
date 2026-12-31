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
import { sized } from '@/lib/img';
import { EXAMPLE_CALENDAR } from '@/data/exampleCalendar';

// The hall the page opens on: a still at once, the model over it when its code has arrived.
const loadHall = () => import('@/components/Observatory/Hall');
const Hall = dynamic(loadHall, { ssr: false });
// The installation's three models, one at a time; fetched when the reader nears them.
const InstallationStages = dynamic(() => import('./InstallationStages'), { ssr: false });

export interface HomeSeason {
  id: number;
  slug: string;
  nameEn: string;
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
    /** The same, season by season: a string of 72 ones and noughts. */
    coarseIn: string;
    fineIn: string;
    /** Width of the coarse satellite's square, in metres. */
    coarseM: number;
    year: string;
    /** Seasons averaging below freezing in the earlier and the recent thirty years; null if the station cannot fill both. */
    frost: { then: number; now: number; thenKo: number[]; nowKo: number[]; base: string; recent: string; station: string } | null;
  };
}

/** The dark ground of the opening: the colour the hall clears to, so the model has no edge. */
const NIGHT = '#030303';
const PALE = '#c9c9c9';

/** The year as one row of 72 marks, each in the colour of its time of year, the one shown in acid. Starts at 4 February on the left. */
function YearStrip({ seasons, ko, onPick }: { seasons: HomeSeason[]; ko: number; onPick: (ko: number) => void }) {
  return (
    <div role="group" aria-label="The year as 72 short seasons in a row. Choose one." className="flex w-full items-end" style={{ gap: 2, height: 44 }}>
      {seasons.map((x, i) => (
        <button
          key={x.id}
          type="button"
          onClick={() => onPick(x.id)}
          aria-label={`Season ${x.id}, ${x.dates}`}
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
function YearSheet({ seasons, ko }: { seasons: HomeSeason[]; ko: number }) {
  return (
    <div role="img" aria-label={`The year as 72 microseasons in six rows of twelve; number ${ko} is marked`} style={{ display: 'grid', width: '100%', maxWidth: 260, gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: 3 }}>
      {seasons.map((x, i) => (
        <span key={x.id} style={{ aspectRatio: '1', borderRadius: 2, background: i + 1 === ko ? ACID : x.colour, outline: i + 1 === ko ? `1.5px solid ${INK}` : undefined, outlineOffset: 1 }} />
      ))}
    </div>
  );
}

/** The four words the site uses for how far to trust a line. */
const KINDS: [string, string][] = [
  ['Recorded', 'a person or an instrument recorded it'],
  ['Estimated', 'a model worked it out'],
  ['Interpreted', 'we wrote it from the records'],
  ['Proposed', 'designed, not built or tested'],
];

/** The year as 72 marks in a row, lit where something was seen or true; the rest left as outlines. */
function Marks({ on, label, tone = '#fff' }: { on: (i: number) => boolean; label: string; tone?: string }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <span style={{ fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.3, color: '#c9c9c9' }}>{label}</span>
      <span aria-hidden className="flex w-full" style={{ gap: 2, height: 22 }}>
        {Array.from({ length: 72 }, (_, i) => (
          <span key={i} className="min-w-0 flex-1" style={{ borderRadius: 2, background: on(i) ? tone : 'transparent', boxShadow: on(i) ? undefined : 'inset 0 0 0 1px #4a4a4a' }} />
        ))}
      </span>
    </div>
  );
}

/** The models and views the page shows large: where each sits in the mosaic, and the page that holds the live one. */
const GALLERY: { img: string; kind: string; title: string; what: string; at: string; alt: string; span: string; dark?: boolean; fit?: 'contain' }[] = [
  { img: '/images/models/ring.jpg', kind: '3D model', title: 'Seventy-two in a ring', what: 'Each panel carries a satellite picture of its own five days.', at: '/installation#whole', alt: 'Seventy-two panels hung in a ring in a dark room', span: 'col-span-2 row-span-2', dark: true },
  { img: '/images/models/jar-portrait.jpg', kind: '3D model', title: 'The classroom mud cell', what: 'A jar of mud and two electrodes, cut open.', at: '/classroom#cell', alt: 'A glass jar of layered mud with two electrodes wired to a meter', span: 'row-span-2', fit: 'contain' },
  { img: '/images/models/panel-apart.jpg', kind: '3D model', title: 'One panel, taken apart', what: 'Every part, each with its material.', at: '/installation#parts', alt: 'The parts of one panel pulled apart in a line', span: '' },
  { img: '/images/models/table.jpg', kind: '3D model', title: 'One panel, built step by step', what: 'In the order it would be made.', at: '/installation#build', alt: 'One glass panel of green algae above an oak base', span: '' },
  { img: '/images/models/light-box.jpg', kind: '3D model', title: 'The light boxes', what: 'An earlier design: the ground of a place cut in layers of oak.', at: '/inspiration', alt: 'Two oak boxes with layered relief maps lit from behind', span: 'col-span-2' },
  { img: '/images/models/standing-grid.jpg', kind: '3D model', title: 'The standing calendar', what: 'All 72 on one frame.', at: '/standing-calendar#model', alt: 'A grid of small glass panels on a steel stand', span: '' },
  { img: '/images/models/hall-day.jpg', kind: '3D model', title: 'The hall by day', what: 'Walk between the panels.', at: 'observatory:', alt: 'Seventy-two panels hung in a bright hall', span: '' },
  { img: 'field:', kind: '12 views', title: 'From orbit to a single cell', what: 'From an 11 km satellite square down to a microscope.', at: 'observatory:#scales', alt: 'The field seen from orbit', span: 'col-span-2' },
  { img: '/images/observatory/decades/berlin-1985.jpg', kind: 'Satellite record', title: 'Forty years from orbit', what: 'The same place since 1985, beside its weather.', at: 'observatory:#time', alt: 'Berlin from orbit in 1985', span: 'col-span-2' },
];

/** Small counts written as words at the start of a sentence. */
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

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
    <span className="inline-block whitespace-nowrap rounded-full" style={{ ...mono, fontSize: 10, padding: '1px 8px', color: '#000', background: live ? ACID : 'transparent', border: live ? `1px solid ${ACID}` : `1px dashed ${INK}` }}>
      {children}
    </span>
  );
}

/** The pages the five steps do not lead to. */
const ALSO: [string, string][] = [
  ['Overview of every part', '/overview'],
  ['Sources and methods', '/methodology'],
  ['A world out of sync', '/living-rhythms'],
  ['Classroom programme', '/classroom'],
  ['About the project', '/about'],
];

/**
 * Every other way the project can be looked at, each with a still: the 3D
 * models and the satellite views. Pictures of earlier designs stay on
 * /inspiration and the installation page, not here. `at` is where the view
 * lives; a view inside the Observatory opens on the season being read.
 */

export function Home({ seasons, initialKo, place, field, fieldKm, shown }: Props) {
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
  const dayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const wrap = 'mx-auto w-full max-w-[1400px] px-5 md:px-10 lg:px-14';
  const round: CSSProperties = { ...mono, fontSize: 12, minHeight: 48, borderRadius: 999, padding: '0 22px', display: 'inline-flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap', border: `1px solid ${INK}`, color: INK };
  const arrowButton: CSSProperties = { width: 44, height: 44, borderRadius: 999, border: `1px solid ${INK}`, background: '#fff', color: INK, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };
  const under = 'inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4';

  /** The whole idea in five steps: the word for the step, the part of the project that does it, its picture and where it stands. */
  const steps: { word: string; part: string; line: string; live: boolean; state: string; href: string; cta: string; ground: string; pic: ReactNode }[] = [
    {
      word: 'Rhythm',
      part: 'The calendar',
      line: 'An old Japanese calendar cuts the year into 72 seasons of about five days. That is the pace: short enough to notice a change.',
      live: true,
      state: 'Live',
      href: '/calendar',
      cta: 'All 72 seasons',
      ground: '#f4f4f2',
      pic: (
        <div className="flex h-full items-center justify-center p-4">
          <YearSheet seasons={seasons} ko={ko} />
        </div>
      ),
    },
    {
      word: 'Evidence',
      part: 'The Observatory',
      line: 'For each five days at one real place: what satellites and weather models report, what people saw, and what nobody saw.',
      live: true,
      state: 'Live · open source',
      href: observatoryHref,
      cta: 'Open the Observatory',
      ground: '#0b0b0b',
      pic: (
        <div className="grid h-full grid-cols-2 grid-rows-2 gap-px">
          {field.slice(0, 4).map((f) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={f.day} src={f.src} alt={`${place.site} from orbit on ${dayOf(f.day)}`} width={480} height={480} loading="lazy" decoding="async" className="h-full min-h-0 w-full object-cover" />
          ))}
        </div>
      ),
    },
    {
      word: 'Name',
      part: `${place.name}’s 72 seasons`,
      line: 'From those records each five days gets a name of its own, set beside the Japanese one. A reading of one year, not a rule.',
      live: true,
      state: 'Live',
      href: `/calendar#${s.slug}`,
      cta: `The ${place.name} names`,
      ground: '#fff',
      pic: (
        <div className="flex h-full flex-col justify-center gap-1.5 p-3 lg:p-4">
          <span lang="ja" className="hidden text-[15px] lg:block" style={{ color: INK_2, textDecoration: 'line-through', textDecorationThickness: 1 }}>
            {s.nameJa} {s.nameEn}
          </span>
          <span className="text-[clamp(1rem,1.6vw,1.5rem)]" style={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}>
            {s.local.name}
          </span>
          <span style={{ ...mono, fontSize: 10, color: INK_2 }}>{s.dates}</span>
        </div>
      ),
    },
    {
      word: 'Body',
      part: 'The living installation',
      line: 'Seventy-two glass panels of algae over mud, one for each season, so the year can be stood in front of.',
      live: false,
      state: 'Designed, not built',
      href: '#installation',
      cta: 'See the design',
      ground: '#0b0b0b',
      // eslint-disable-next-line @next/next/no-img-element
      pic: <img src="/images/models/ring.jpg" alt="Glass panels of algae over mud hung in a ring in a dark room" width={680} height={681} loading="lazy" decoding="async" className="h-full w-full object-cover" />,
    },
    {
      word: 'Yours',
      part: 'Make my calendar',
      line: 'Name any town. The same method reads ten years of its records and writes its 72 seasons for you to correct.',
      live: true,
      state: 'Live',
      href: '/generate',
      cta: 'Make a calendar',
      ground: ACID,
      pic: (
        <div className="flex h-full flex-col justify-center gap-1 p-3 lg:p-4">
          <span className="hidden lg:block" style={{ ...mono, fontSize: 10 }}>{EXAMPLE_CALENDAR.place}</span>
          {EXAMPLE_CALENDAR.rows.slice(1, 3).map((r, i) => (
            <span key={r.name} className={`text-[clamp(0.95rem,1.3vw,1.2rem)] ${i ? 'hidden border-t lg:block' : 'border-t-0 lg:border-t'}`} style={{ letterSpacing: '-0.02em', lineHeight: 1.15, borderTopColor: '#000', borderTopStyle: 'solid', paddingTop: 6, marginTop: 4 }}>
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
            <p style={{ ...mono, color: PALE, margin: 0 }}>Microseasons · a calendar of 72 seasons</p>
            <h1 className="text-[clamp(2.5rem,5.2vw,4.9rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '12px 0 0', maxWidth: '11ch' }}>
              The year in 72 short seasons.
            </h1>
            <p className="text-[clamp(1.05rem,1.45vw,1.3rem)]" style={{ margin: '20px 0 0', lineHeight: 1.45, maxWidth: '40ch', color: '#ededed' }}>
              Japan’s old calendar names a new season about every five days. This project names the same days again for one field in {place.name}, sets each name beside what
              satellites and passers-by recorded there, and imagines the year as a room of 72 living panels.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/generate" className="transition-colors hover:bg-white" style={{ ...round, background: ACID, color: '#000', border: `1px solid ${ACID}` }}>
                Make a calendar for my town <Arrow />
              </Link>
              <a href="#idea" className="transition-colors hover:bg-white hover:text-black" style={{ ...round, color: '#fff', border: '1px solid #fff' }}>
                The idea in five steps
              </a>
            </div>
          </div>

          <div id="hall" data-hero-hall className="relative h-[46svh] min-h-[280px] min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-auto">
            <ModelFrame
              preload={loadHall}
              priority
              poster="/images/models/hall.jpg"
              alt="A dark hall with 72 glass panels hung in three rings, each a cell of algae above patterned mud, with visitors standing among them"
              style={{ position: 'absolute', inset: 0 }}
            >
              {(api) => <Hall {...api} place={observatory.places[place.key]} ko={ko} mode="all" written={[]} walking={false} layout="rings" onPick={setKo} />}
            </ModelFrame>
            {/* The model fades into the page, so it has no edge beside the text or above the season. */}
            <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-24 lg:block" style={{ background: `linear-gradient(to right, ${NIGHT}, rgba(3,3,3,0))` }} />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-7 lg:hidden" style={{ background: `linear-gradient(to bottom, ${NIGHT}, rgba(3,3,3,0))` }} />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-7 lg:hidden" style={{ background: `linear-gradient(to top, ${NIGHT}, rgba(3,3,3,0))` }} />
            <p className="pointer-events-none absolute bottom-3 right-3 m-0 max-w-[calc(100%-24px)] rounded-full px-3 py-1.5 lg:bottom-6 lg:right-6" style={{ ...mono, fontSize: 9.5, background: 'rgba(0,0,0,0.7)', border: '1px solid #fff', color: '#fff' }}>
              3D model of a design · not built
            </p>
          </div>

          <div className="min-w-0 px-5 pb-8 pt-5 md:px-10 lg:col-start-1 lg:row-start-2 lg:pb-12 lg:pl-14 lg:pr-0 lg:pt-0">
            <a href="#now" className="group grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 pt-4" style={{ borderTop: '1px solid #4a4a4a', maxWidth: 520 }}>
              <span className="min-w-0">
                <span className="block" style={{ ...mono, color: PALE }}>
                  {isToday ? 'Today · ' : ''}
                  {s.dates} · season {s.id} of 72
                </span>
                <span className="mt-1 block text-[clamp(1.25rem,1.9vw,1.7rem)] underline-offset-4 group-hover:underline" style={{ letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                  {s.local.name}
                </span>
                <span className="mt-1 block text-[14px]" style={{ color: PALE, lineHeight: 1.4 }}>
                  In Japan: <span lang="ja">{s.nameJa}</span> {s.nameEn}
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
              {isToday ? 'Today · ' : ''}
              {s.dates} · season {s.id} of 72
            </h2>
            <div className="flex items-center gap-2">
              {!isToday && (
                <button type="button" onClick={() => setKo(todayKo)} style={{ ...mono, minHeight: 44, padding: '0 14px', borderRadius: 999, border: `1px solid ${INK}`, background: ACID, color: '#000', cursor: 'pointer' }}>
                  Today
                </button>
              )}
              <button type="button" onClick={() => step(-1)} aria-label="The five days before" style={arrowButton}>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M14 8H3M7 4L3 8l4 4" fill="none" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </button>
              <button type="button" onClick={() => step(1)} aria-label="The five days after" style={arrowButton}>
                <Arrow />
              </button>
            </div>
          </div>
          <div className="mt-4 grid min-w-0 gap-3 md:grid-cols-2" aria-live="polite">
            <article className="min-w-0 rounded-2xl p-5 md:p-7" style={{ border: `1px solid ${INK}` }}>
              <div className="flex items-start justify-between gap-3">
                <Kind solid>Japan · traditional</Kind>
                {/* The season's own mark: one line drawing for each of the 72, the same one its panel carries */}
                <SeasonMark id={s.id} size={64} style={{ flexShrink: 0, marginTop: -4 }} />
              </div>
              <p lang="ja" className="text-[clamp(2rem,3.4vw,3rem)]" style={{ lineHeight: 1, margin: '8px 0 0' }}>
                {s.nameJa}
              </p>
              <h3 className="text-[clamp(1.35rem,2vw,1.8rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '12px 0 0' }}>
                {s.nameEn}
              </h3>
              <p style={{ margin: '12px 0 0', color: INK_2, lineHeight: 1.55, maxWidth: '52ch' }}>
                <span style={{ ...mono, fontSize: 10, color: INK }}>Something to look for: </span>
                {s.description}.
              </p>
              <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '14px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>
                Written for Japan centuries ago. {s.term}, one of 24 solar terms.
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
                <span style={{ color: INK }}>Interpreted</span> from the records of these days in {s.seenYear}: {s.local.basis}.
              </p>
            </article>
          </div>
          <div className="mt-4">
            <YearStrip seasons={seasons} ko={ko} onPick={setKo} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-6">
            <Link href={observatoryHref} className={under} style={mono}>
              The records for these days <Arrow />
            </Link>
            <Link href={`/calendar#${s.slug}`} className={under} style={mono}>
              All 72 seasons <Arrow />
            </Link>
          </div>
        </section>

        {/* ── The models, large: every 3D view and satellite view the project has, each a way into its page ── */}
        <section id="models" aria-labelledby="models-title" className="scroll-mt-16" style={{ background: '#f4f4f2', borderTop: `1px solid ${LINE}` }}>
          <div className={`${wrap} py-14 md:py-20`}>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              <div className="min-w-0">
                <p style={{ ...mono, color: INK_2, margin: 0 }}>Look first</p>
                <h2 id="models-title" className={sectionTitle} style={{ ...titleStyle, maxWidth: '22ch' }}>
                  Models you can turn, and the same ground from orbit.
                </h2>
              </div>
              <p className="m-0 rounded-full px-3 py-1.5" style={{ ...mono, fontSize: 10, border: `1px dashed ${INK}` }}>
                The models are designs · nothing here is built
              </p>
            </div>
            <ul className="mt-8 grid grid-flow-dense grid-cols-2 gap-3 [grid-auto-rows:minmax(0,46vw)] md:grid-cols-4 md:gap-4 md:[grid-auto-rows:clamp(190px,21vw,300px)]" style={{ listStyle: 'none', padding: 0 }}>
              {GALLERY.map((v) => {
                const href = v.at.startsWith('observatory:') ? observatoryHref + v.at.slice('observatory:'.length) : v.at;
                const src = v.img === 'field:' ? field[0]?.src : v.img;
                return (
                  <li key={v.title} className={`min-w-0 ${v.span}`}>
                    <Link href={href} className="group relative block h-full overflow-hidden" style={{ borderRadius: 16, border: `1px solid ${v.dark ? '#000' : LINE}`, background: v.dark ? '#000' : v.fit === 'contain' ? '#efece6' : '#fff' }}>
                      {src && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img {...sized(src, v.span.includes('col-span-2') ? '(min-width: 768px) 50vw, 100vw' : '(min-width: 768px) 25vw, 50vw')} alt={v.alt} loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${v.fit === 'contain' ? 'object-contain pb-16' : 'object-cover'}`} />
                      )}
                      <span className="absolute left-2.5 top-2.5 rounded-full px-2 py-1" style={{ ...mono, fontSize: 10, background: '#fff', border: `1px solid ${INK}`, color: INK }}>
                        {v.kind}
                      </span>
                      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 md:p-4" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.82), rgba(0,0,0,0))', color: '#fff', paddingTop: 44 }}>
                        <span className="min-w-0">
                          <span className="block text-[clamp(1rem,1.5vw,1.3rem)] underline-offset-4 group-hover:underline" style={{ letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                            {v.title}
                          </span>
                          <span className="mt-1 hidden text-[13px] sm:block" style={{ color: '#e4e4e4', lineHeight: 1.35 }}>
                            {v.what}
                          </span>
                        </span>
                        <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full md:inline-flex" style={{ border: '1px solid #fff' }}>
                          <Arrow />
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ── Why it matters, in three findings: what a season is, what the satellites saw of it, and what has stopped coming ── */}
        <section id="shown" aria-labelledby="shown-title" className="scroll-mt-16" style={{ background: NIGHT, color: '#fff' }}>
          <div className={`${wrap} py-16 md:py-24`}>
            <p style={{ ...mono, color: PALE, margin: 0 }}>Why keep such a calendar</p>
            <h2 id="shown-title" className={sectionTitle} style={{ ...titleStyle, maxWidth: '16ch' }}>
              A season is a meeting.
            </h2>
            <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '58ch', color: '#ededed' }}>
              A flower is in season when its bee is flying. A nest is in season when the caterpillars are fat. Warming moves the two sides by different amounts, so each still
              happens but the meeting may not. Five days is short enough to see that, and short enough to show what our instruments miss.
            </p>

            <div className="mt-10 grid min-w-0 gap-x-10 gap-y-10 lg:grid-cols-2">
              <article className="min-w-0 pt-5" style={{ borderTop: '1px solid #fff' }}>
                <p style={{ ...mono, color: PALE, margin: 0 }}>
                  <span style={{ color: '#fff' }}>Recorded</span> · how much of a season a satellite sees
                </p>
                <p className="m-0 mt-4 flex flex-wrap items-baseline gap-x-3 text-[clamp(2.6rem,6vw,4.6rem)] tabular-nums" style={{ letterSpacing: '-0.04em', lineHeight: 1 }}>
                  <span style={{ color: ACID }}>{shown.coarse}</span>
                  <span className="text-[0.45em]" style={{ color: PALE, letterSpacing: '-0.01em' }}>and</span>
                  <span>{shown.fine}</span>
                  <span className="text-[0.45em]" style={{ color: PALE, letterSpacing: '-0.01em' }}>of 72</span>
                </p>
                <div className="mt-5 grid gap-2" role="img" aria-label={`The 72 seasons of ${shown.year} in two rows: lit where the coarse satellite got a usable look (${shown.coarse}) and where the finer one got a clear look (${shown.fine})`}>
                  <Marks label="NASA, coarse" tone={ACID} on={(i) => shown.coarseIn[i] === '1'} />
                  <Marks label="Sentinel-2, fine" on={(i) => shown.fineIn[i] === '1'} />
                </div>
                <p style={{ margin: '14px 0 0', lineHeight: 1.55, maxWidth: '54ch', color: '#ededed' }}>
                  Over {place.site} in {shown.year}, NASA’s vegetation record gave a usable look in {shown.coarse} of the 72 seasons, and Europe’s finer Sentinel-2 a clear one in{' '}
                  {shown.fine}. The rest passed under cloud or between looks.
                </p>
                <p style={{ ...mono, fontSize: 10, color: PALE, margin: '12px 0 0', textTransform: 'none', letterSpacing: '0.02em', maxWidth: '64ch' }}>
                  The limits: one {shown.coarseM} m square, one year, and a NASA record (MODIS MOD13Q1) that keeps a single best look per 16 days, so it cannot fill every five. It says
                  nothing of other places or years.
                </p>
                <Link href={`${observatoryHref}#instrument`} className={under} style={{ ...mono, marginTop: 6 }}>
                  The same five days, four answers <Arrow />
                </Link>
              </article>

              {shown.frost && (
                <article className="min-w-0 pt-5" style={{ borderTop: '1px solid #fff' }}>
                  <p style={{ ...mono, color: PALE, margin: 0 }}>
                    <span style={{ color: '#fff' }}>Interpreted</span> · seasons that average below freezing
                  </p>
                  <p className="m-0 mt-4 flex flex-wrap items-baseline gap-x-3 text-[clamp(2.6rem,6vw,4.6rem)] tabular-nums" style={{ letterSpacing: '-0.04em', lineHeight: 1 }}>
                    <span>{shown.frost.then}</span>
                    <span aria-hidden style={{ color: PALE }}>→</span>
                    <span className="sr-only">down to</span>
                    <span style={{ color: ACID }}>{shown.frost.now}</span>
                  </p>
                  <div className="mt-5 grid gap-2" role="img" aria-label={`The 72 seasons in two rows: lit where the season averaged below freezing, ${shown.frost.then} in ${shown.frost.base} and ${shown.frost.now} in ${shown.frost.recent}`}>
                    <Marks label={shown.frost.base} on={(i) => shown.frost!.thenKo.includes(i + 1)} />
                    <Marks label={shown.frost.recent} tone={ACID} on={(i) => shown.frost!.nowKo.includes(i + 1)} />
                  </div>
                  <p style={{ margin: '14px 0 0', lineHeight: 1.55, maxWidth: '54ch', color: '#ededed' }}>
                    {shown.frost.then === 1 ? 'One five-day season' : `${WORDS[shown.frost.then] ?? shown.frost.then} five-day seasons`} in {place.name} averaged below freezing over {shown.frost.base}. Over{' '}
                    {shown.frost.recent}, {shown.frost.now === 0 ? 'none did' : `${shown.frost.now} did`}. Frost still comes, but the calendar can no longer count on it. A season that
                    stops coming is kept and marked, never deleted.
                  </p>
                  <p style={{ ...mono, fontSize: 10, color: PALE, margin: '12px 0 0', textTransform: 'none', letterSpacing: '0.02em', maxWidth: '64ch' }}>
                    The limits: our count from the {shown.frost.station} weather station’s daily record. An average over thirty years; it does not mean those days froze every year.
                  </p>
                  <Link href="/living-rhythms#memory" className={under} style={{ ...mono, marginTop: 6 }}>
                    The seasons we are losing <Arrow />
                  </Link>
                </article>
              )}
            </div>
          </div>
        </section>

        {/* ── The whole idea, as five steps with a picture each ── */}
        <section id="idea" aria-labelledby="idea-title" className="scroll-mt-16" style={{ background: '#f4f4f2', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
          <div className={`${wrap} py-16 md:py-24`}>
            <p style={{ ...mono, color: INK_2, margin: 0 }}>The idea in five steps</p>
            <h2 id="idea-title" className={sectionTitle} style={{ ...titleStyle, maxWidth: '20ch' }}>
              Every five days, ask one place what changed.
            </h2>
            <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '58ch' }}>
              A calendar is a habit of paying attention. This one borrows an old rhythm, checks it against open records, gives the days a local name, and proposes a living object to
              hold them. Then it hands you the method.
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
                        {x.cta} <Arrow />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>

            <dl className="mt-8 flex flex-wrap gap-x-6 gap-y-2 pt-5" style={{ borderTop: `1px solid ${INK}` }} aria-label="The four words this site uses for how far to trust a line">
              <div className="w-full" style={{ ...mono, color: INK_2 }}>
                Every line on this site says which of four things it is
              </div>
              {KINDS.map(([k, what]) => (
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
          <InstallationStages place={place.key} ko={ko} />
          <div className={`${wrap} flex flex-wrap items-center gap-x-8 pb-14 md:pb-20`}>
            <Link href="/installation" className={under} style={mono}>
              What the installation would be <Arrow />
            </Link>
          </div>
        </section>

        {/* ── What the Berlin names rest on: the ground from orbit, and sightings people recorded ── */}
        <section aria-labelledby="two-ways" style={{ background: '#f4f4f2', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
          <div className={`${wrap} py-16 md:py-24`}>
            <p style={{ ...mono, color: INK_2, margin: 0 }}>The evidence · season {s.id} · {s.dates}</p>
            <h2 id="two-ways" className={sectionTitle} style={{ ...titleStyle, maxWidth: '22ch' }}>
              One year of records at one real place.
            </h2>
            <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '60ch' }}>
              Each {place.name} name is written from what people recorded within {place.radiusKm} km of {place.site} in those five days, and from the weather a model gives for them. It is not a
              rule for every year.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-2">
              <Kind solid>Recorded</Kind>
              <span id="field" style={{ ...mono, color: INK_2 }}>
                {place.site} from orbit, {field.length} times in {field[0]?.day.slice(0, 4)} · ESA Sentinel-2, true colour, {fieldKm.toFixed(1)} km across
              </span>
            </div>
            <ol className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4" style={{ listStyle: 'none', padding: 0 }}>
              {field.map((f) => (
                <li key={f.day} className="min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.src} alt={`${place.site} from orbit on ${dayOf(f.day)}`} width={480} height={480} loading="lazy" decoding="async" className="aspect-square h-auto w-full rounded-xl object-cover" />
                  <p style={{ ...mono, margin: '10px 0 0' }}>{dayOf(f.day)}</p>
                  <p style={{ ...mono, fontSize: 10, margin: 0, color: INK_2 }}>{f.cloud}% cloud over the scene</p>
                </li>
              ))}
            </ol>

            <article className="mt-8 grid min-w-0 gap-x-8 gap-y-3 rounded-2xl p-6 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:p-8" style={{ border: `1px solid ${INK}`, background: '#fff' }}>
              {s.species > 0 && s.sighting ? (
                <>
                  <p className="m-0 text-[clamp(2.2rem,4vw,3.4rem)] tabular-nums" style={{ lineHeight: 1 }}>
                    {s.species} species
                  </p>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Kind solid>Recorded</Kind>
                      <Kind>Near {place.name}</Kind>
                    </div>
                    <h3 className="text-[clamp(1.3rem,2vw,1.7rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '10px 0 0' }}>
                      Seen most often: {s.sighting.name}
                    </h3>
                    <p style={{ margin: '8px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '64ch' }}>
                      Within {place.radiusKm} km of our {place.name} site, in these days of {s.seenYear}. <i>{s.sighting.latin}</i>, seen{' '}
                      {s.sighting.count === 1 ? 'once' : `${s.sighting.count} times`}. From iNaturalist, for one place in Germany; it is not a report on where you are.
                    </p>
                  </div>
                </>
              ) : (
                <p className="md:col-span-2" style={{ margin: 0, color: INK_2, lineHeight: 1.6, maxWidth: '64ch' }}>
                  Nobody recorded a species within {place.radiusKm} km of our {place.name} site in these days of {s.seenYear}. An empty record is a result too.
                </p>
              )}
            </article>
            <Link href={observatoryHref} className={`mt-4 ${under}`} style={mono}>
              Compare five places, from {place.name} to Wainscott, in the Observatory <Arrow />
            </Link>
          </div>
        </section>

        {/* ── A calendar of the reader's own town ── */}
        <section aria-labelledby="yours" className={`${wrap} py-16 md:py-24`}>
          <div className="grid gap-5 rounded-3xl p-6 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-12 lg:p-14" style={{ background: ACID, color: '#000' }}>
            <div className="min-w-0">
              <p style={{ ...mono, margin: 0 }}>Make your own</p>
              <h2 id="yours" className={sectionTitle} style={{ ...titleStyle, maxWidth: '16ch' }}>
                What would these five days be called in your town?
              </h2>
              <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '48ch' }}>
                Name a place. The site reads ten years of its weather, the length of its days, and the plants and animals people have recorded there week by week, then writes its 72
                seasons from those records. The first draft is written by a language model, for you to read and correct.
              </p>
              <Link href="/generate" className="mt-8 max-w-full transition-colors hover:bg-white hover:text-black" style={{ ...round, whiteSpace: 'normal', padding: '10px 22px', background: '#000', color: '#fff', border: '1px solid #000' }}>
                Make a calendar for my town <Arrow />
              </Link>
            </div>
            <figure className="m-0 min-w-0 self-center rounded-2xl p-5 md:p-7" style={{ background: '#fff', border: '1px solid #000' }}>
              <figcaption style={{ ...mono, color: INK_2 }}>An example · {EXAMPLE_CALENDAR.place}</figcaption>
              <ol className="mt-3" style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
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
                {EXAMPLE_CALENDAR.note}
              </p>
            </figure>
          </div>
        </section>

        {/* ── Every other view: one still for each way of looking at the project, so none is buried ── */}
        <section aria-labelledby="views" className={`${wrap} pb-16 md:pb-24`}>
          <h2 id="views" className="sr-only">The rest of the project</h2>
          <nav aria-label="The rest of the project" className="flex flex-wrap items-center gap-x-8 pt-3" style={{ borderTop: `1px solid ${INK}` }}>
            <span style={{ ...mono, color: INK_2 }}>Written out in full</span>
            {ALSO.map(([label, href]) => (
              <Link key={href} href={href} className={under} style={mono}>
                {label} <Arrow />
              </Link>
            ))}
          </nav>
        </section>

        <div className="ms">
          <SiteFooter />
        </div>
      </main>
    </MotionConfig>
  );
}
