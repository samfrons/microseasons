'use client';

/**
 * The homepage, in the order a first-time visitor needs it: what the calendar
 * is and what these five days are called in Japan and in Berlin; the seasons
 * coming next; what the Berlin names rest on; how to get a calendar of your
 * own town; and only then the rest of the project: the Observatory, the
 * installation (a design, not built) and where everything is written out in
 * full. The hall of 72 panels opens the Observatory, not this page; the
 * panel's earlier designs are on the installation page; why the project
 * exists and who it is for is on About.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import { MotionConfig } from 'framer-motion';
import { SeasonMark } from '@/components/Commons/SeasonMark';
import { SiteFooter } from '@/components/Commons/ui';
import { StatusStrip } from '@/components/Commons/StatusStrip';
import { ACID, FONT_MONO, FONT_TITLE, INK, INK_2, LINE } from '@/lib/design';
import { koOn } from '@/lib/seasons';
import { EXAMPLE_CALENDAR } from '@/data/exampleCalendar';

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
}

/** The year as one row of 72 marks, each in its panel's colour, the one shown in acid. Starts at 4 February on the left. */
function YearStrip({ seasons, ko }: { seasons: HomeSeason[]; ko: number }) {
  return (
    <div role="img" aria-label={`The year as 72 short seasons in a row; number ${ko} is marked`} className="flex w-full items-end" style={{ gap: 2, height: 22 }}>
      {seasons.map((x, i) => (
        <span key={x.id} className="min-w-0 flex-1" style={{ height: i + 1 === ko ? 22 : 12, borderRadius: 2, background: i + 1 === ko ? ACID : x.colour, outline: i + 1 === ko ? `1.5px solid ${INK}` : undefined }} />
      ))}
    </div>
  );
}

/** The year as a calendar sheet: 72 squares in rows of twelve, each in its panel's colour, the one shown in acid. Starts at 4 February, top left. */
function YearSheet({ seasons, ko }: { seasons: HomeSeason[]; ko: number }) {
  return (
    <div role="img" aria-label={`The year as 72 microseasons in six rows of twelve; number ${ko} is marked`} style={{ width: '100%', maxWidth: 300 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: 3 }}>
        {seasons.map((x, i) => (
          <span key={x.id} style={{ aspectRatio: '1', borderRadius: 3, background: i + 1 === ko ? ACID : x.colour, outline: i + 1 === ko ? `1.5px solid ${INK}` : undefined, outlineOffset: 1 }} />
        ))}
      </div>
      <p style={{ fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: INK_2, margin: '12px 0 0', textAlign: 'center' }}>
        <span style={{ fontFamily: FONT_TITLE, fontSize: 22, letterSpacing: '-0.03em', color: INK, marginRight: 6 }}>{ko}</span>of 72
      </p>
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

const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.6 };
const Arrow = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

/** A chip saying what kind of thing the text beside it is. */
function Kind({ children, solid = false }: { children: React.ReactNode; solid?: boolean }) {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5" style={{ ...mono, fontSize: 10, border: `1px solid ${INK}`, background: solid ? INK : '#fff', color: solid ? '#fff' : INK }}>
      {children}
    </span>
  );
}

/** Where each part of the project is written out in full. */
const IN_FULL: [string, string, string][] = [
  ['Make your own', 'Name a town and get its 72 seasons, written from its own weather and wildlife records.', '/generate'],
  ['The calendar', 'All 72 seasons named for Berlin, each with what it rests on, beside the traditional Japanese names.', '/calendar'],
  ['The Observatory', 'Every season at five places from Berlin to Wainscott: satellite, weather, soil, sightings, and what nobody saw.', '/observatory'],
  ['Sources and methods', 'Where each figure comes from, how the models work and what they cannot say.', '/methodology'],
  ['The living installation', 'What the room of panels would be, then parts, build steps, earlier designs, drawings and numbers.', '/installation'],
  ['Classroom programme', 'Lessons, the kit, the reading record and how a school could pilot it.', '/classroom'],
  ['About', 'Who is behind it, why, who it is for, where the project stands and what comes next.', '/about'],
];

/**
 * Every way the project can be looked at, each with a still: the 3D models, the
 * satellite views, the earlier designs. The homepage shows a few of them; this
 * index keeps all of them one step away. `at` is where the view lives; a view
 * inside the Observatory opens on the season being read.
 */
const VIEWS: { img: string; kind: string; title: string; what: string; at: string; alt: string }[] = [
  { img: '/images/models/hall.jpg', kind: '3D model', title: 'The hall', what: 'Seventy-two panels in three rings you can walk between, lit by season.', at: 'observatory:', alt: 'A hall of hanging glass panels in three rings' },
  { img: '/images/models/standing-grid.jpg', kind: '3D model', title: 'The standing calendar', what: 'All 72 on one frame. Each panel’s water and drawing follow its season.', at: '/standing-calendar#model', alt: 'A grid of small glass panels on a steel stand' },
  { img: '/images/models/table.jpg', kind: '3D model', title: 'One panel, built step by step', what: 'Algae over mud in an oak base, assembled in the order it would be made.', at: '/installation#build', alt: 'One glass panel of green algae above an oak base' },
  { img: '/images/models/panel-apart.jpg', kind: '3D model', title: 'One panel, taken apart', what: 'Every part pulled apart in order, each with its material.', at: '/installation#parts', alt: 'The parts of one panel pulled apart in a line' },
  { img: '/images/models/ring.jpg', kind: '3D model', title: 'Seventy-two in a ring', what: 'Each panel carrying a satellite picture of its own five days.', at: '/installation#whole', alt: 'Seventy-two panels hung in a ring' },
  { img: 'field:', kind: '12 views', title: 'From orbit to a single cell', what: 'The same ground from an 11 km satellite square down to a microscope.', at: 'observatory:#scales', alt: 'The field seen from orbit' },
  { img: '/images/observatory/decades/berlin-1985.jpg', kind: 'Satellite record', title: 'Forty years from orbit', what: 'The same place in pictures since 1985, beside its weather.', at: 'observatory:#time', alt: 'Berlin from orbit in 1985' },
  { img: '/images/models/table-flat.jpg', kind: '12 designs', title: 'Earlier designs', what: 'Every version of the panel, from the first contour table to the current one.', at: '/installation#versions', alt: 'An early design: the ground laid flat as a table under glass' },
];

export function Home({ seasons, initialKo, place, field, fieldKm }: Props) {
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
  const next = [1, 2, 3].map((d) => seasons[(ko - 1 + d) % 72]);
  const observatoryHref = `/observatory/${s.slug}`;
  const sectionTitle = 'text-[clamp(1.9rem,3.6vw,3.2rem)]';
  const titleStyle: CSSProperties = { fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.02, margin: '10px 0 0' };
  const dayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const wrap = 'mx-auto w-full max-w-[1400px] px-5 md:px-10 lg:px-14';
  const round: CSSProperties = { ...mono, fontSize: 12, minHeight: 48, borderRadius: 999, padding: '0 22px', display: 'inline-flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap', border: `1px solid ${INK}`, color: INK };
  const arrowButton: CSSProperties = { width: 44, height: 44, borderRadius: 999, border: `1px solid ${INK}`, background: '#fff', color: INK, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };

  return (
    <MotionConfig reducedMotion="user">
      <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
        {/* ── What this is, and what these five days are called: in Japan, and in Berlin ── */}
        <header id="now" className={`${wrap} grid grid-cols-1 items-start gap-x-8 gap-y-10 pb-14 pt-28 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-x-12 lg:pb-20 lg:pt-36`}>
          <div className="min-w-0">
            <p style={{ ...mono, color: INK_2, margin: 0 }}>Microseasons · a calendar of 72 seasons</p>
            <h1 className="text-[clamp(2.6rem,6.4vw,5.6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '12px 0 0', maxWidth: '12ch' }}>
              The year in 72 short seasons.
            </h1>
            <p className="text-[clamp(1.1rem,1.6vw,1.35rem)]" style={{ margin: '22px 0 0', lineHeight: 1.45, maxWidth: '46ch' }}>
              Japan’s traditional calendar names a new season about every five days: the east wind melts the ice, frogs start singing, bears go to their dens. Here the same days are
              named again for one field in {place.name}, from a year of wildlife sightings and weather data.
            </p>
            <p className="text-[clamp(1.1rem,1.6vw,1.35rem)]" style={{ margin: '14px 0 0', lineHeight: 1.45, maxWidth: '46ch' }}>
              What would they be called where you live?
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/generate" className="transition-colors hover:bg-white" style={{ ...round, background: ACID, color: '#000' }}>
                Make a calendar for my town <Arrow />
              </Link>
              <Link href="/calendar" className="transition-colors hover:bg-black hover:text-white" style={round}>
                Explore the {place.name} year
              </Link>
            </div>
          </div>

          <section aria-labelledby="these-days" className="min-w-0">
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
            <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2" aria-live="polite">
              <article className="min-w-0 rounded-2xl p-5 md:p-6" style={{ border: `1px solid ${INK}` }}>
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
                <p style={{ margin: '12px 0 0', color: INK_2, lineHeight: 1.55 }}>
                  <span style={{ ...mono, fontSize: 10, color: INK }}>Something to look for: </span>
                  {s.description}.
                </p>
                <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '14px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>
                  Written for Japan centuries ago. {s.term}, one of 24 solar terms.
                </p>
              </article>
              <article className="min-w-0 rounded-2xl p-5 md:p-6" style={{ border: `1px solid ${INK}`, background: '#f4f4f2' }}>
                <div className="flex flex-wrap items-center gap-2">
                  <Kind>{place.name} · {place.site}</Kind>
                </div>
                <h3 className="text-[clamp(1.7rem,2.9vw,2.6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.05, margin: '20px 0 0' }}>
                  {s.local.name}
                </h3>
                <p style={{ margin: '12px 0 0', lineHeight: 1.55 }}>{s.local.line}</p>
                <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '14px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>
                  <span style={{ color: INK }}>Interpreted</span> from the records of these days in {s.seenYear}: {s.local.basis}.
                </p>
              </article>
            </div>
            <div className="mt-4">
              <YearStrip seasons={seasons} ko={ko} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-6">
              <Link href={observatoryHref} className="inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={mono}>
                The records for these days <Arrow />
              </Link>
              <Link href={`/calendar#${s.slug}`} className="inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={mono}>
                All 72 seasons <Arrow />
              </Link>
            </div>
          </section>
        </header>

        {/* ── The seasons coming next ── */}
        <section aria-labelledby="coming" className={`${wrap} pb-16 md:pb-24`}>
          <div className="flex flex-wrap items-end justify-between gap-4" style={{ borderBottom: `1px solid ${INK}`, paddingBottom: 12 }}>
            <h2 id="coming" style={{ ...mono, margin: 0 }}>
              Coming next in {place.name}
            </h2>
            <Link href="/calendar" className="inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={{ ...mono }}>
              Browse all 72 <Arrow />
            </Link>
          </div>
          <ol>
            {next.map((n) => (
              <li key={n.id} style={{ borderBottom: `1px solid ${LINE}` }}>
                <Link href={`/calendar#${n.slug}`} className="group grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto]">
                  <span className="tabular-nums" style={{ ...mono, color: INK_2 }}>
                    {String(n.id).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[clamp(1.2rem,2vw,1.6rem)] transition-colors group-hover:text-[color:#5c5c5c]" style={{ letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: n.colour }} aria-hidden />
                      {n.local.name}
                    </span>
                    <span className="mt-1 flex items-center gap-2" style={{ color: INK_2, lineHeight: 1.45 }}>
                      <SeasonMark id={n.id} size={26} style={{ flexShrink: 0 }} />
                      <span className="min-w-0">
                        In Japan: <span lang="ja">{n.nameJa}</span> {n.nameEn}
                      </span>
                    </span>
                  </span>
                  <span className="col-start-2 sm:col-start-auto" style={{ ...mono, color: INK_2 }}>
                    {n.dates}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {/* ── What the Berlin names rest on: sightings people recorded, and the ground from orbit ── */}
        <section aria-labelledby="two-ways" style={{ background: '#f4f4f2', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
          <div className={`${wrap} py-16 md:py-24`}>
            <p style={{ ...mono, color: INK_2, margin: 0 }}>What the names rest on · season {s.id} · {s.dates}</p>
            <h2 id="two-ways" className={sectionTitle} style={{ ...titleStyle, maxWidth: '22ch' }}>
              One year of records at one real place.
            </h2>
            <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '60ch' }}>
              Each {place.name} name is written from what people recorded within {place.radiusKm} km of {place.site} in those five days, and from the weather a model gives for them. It is one
              year at one place, not a rule for every year.
            </p>
            <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2" aria-label="The four words this site uses for how far to trust a line">
              {KINDS.map(([k, what]) => (
                <div key={k} className="flex flex-wrap items-baseline gap-x-2">
                  <dt style={{ ...mono, fontSize: 10 }}>{k}</dt>
                  <dd className="m-0 text-[14px]" style={{ color: INK_2 }}>
                    {what}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-8">
              <article className="min-w-0 rounded-2xl p-6 md:p-8" style={{ border: `1px solid ${INK}`, background: '#fff' }}>
                <div className="flex flex-wrap items-center gap-2">
                  <Kind solid>Recorded</Kind>
                  <Kind>Near {place.name}</Kind>
                </div>
                {s.species > 0 && s.sighting ? (
                  <>
                    <p className="text-[clamp(2.2rem,4vw,3.4rem)] tabular-nums" style={{ lineHeight: 1, margin: '24px 0 0' }}>
                      {s.species} species
                    </p>
                    <h3 className="text-[clamp(1.4rem,2.2vw,1.9rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '12px 0 0' }}>
                      Seen most often: {s.sighting.name}
                    </h3>
                    <p style={{ margin: '14px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '46ch' }}>
                      In these days of {s.seenYear}, people recorded {s.species} species within {place.radiusKm} km of our {place.name} site. The one seen most often was{' '}
                      {s.sighting.name} (<i>{s.sighting.latin}</i>), {s.sighting.count === 1 ? 'once' : `${s.sighting.count} times`}.
                    </p>
                  </>
                ) : (
                  <p style={{ margin: '24px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '46ch' }}>
                    Nobody recorded a species within {place.radiusKm} km of our {place.name} site in these days of {s.seenYear}. An empty record is a result too.
                  </p>
                )}
                <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '18px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>
                  From iNaturalist, for one place in Germany. It is not a report on where you are.
                </p>
                <Link href={observatoryHref} className="mt-4 inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={{ ...mono }}>
                  Compare {place.name}, Leipzig and Kyoto in the Observatory <Arrow />
                </Link>
              </article>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Kind solid>Recorded</Kind>
                  <span style={{ ...mono, color: INK_2 }}>ESA Sentinel-2, true colour, {fieldKm.toFixed(1)} km across</span>
                </div>
                <h3 id="field" className="text-[clamp(1.4rem,2.2vw,1.9rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '14px 0 0' }}>
                  The same ground, four times in one year.
                </h3>
                <p style={{ margin: '10px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '56ch' }}>
                  {place.site} in {place.name}, seen from orbit in {field.length} different seasons of {field[0]?.day.slice(0, 4)}. The Observatory sets pictures like these beside the
                  weather, the soil and what people recorded on the ground.
                </p>
                <ol className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                  {field.map((f) => (
                    <li key={f.day} className="min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.src} alt={`${place.site} from orbit on ${dayOf(f.day)}`} width={480} height={480} loading="lazy" decoding="async" className="aspect-square h-auto w-full rounded-xl object-cover" />
                      <p style={{ ...mono, margin: '10px 0 0' }}>{dayOf(f.day)}</p>
                      <p style={{ ...mono, fontSize: 10, margin: 0, color: INK_2 }}>{f.cloud}% cloud over the scene</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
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
                seasons from those records.
              </p>
              <ul className="mt-5 grid gap-2" style={{ listStyle: 'none', padding: 0, lineHeight: 1.5, maxWidth: '48ch' }}>
                {['A page of your own with all 72 seasons, a chart of the year and the records behind it.', 'Every name comes with what it rests on, so you can check it.', 'A first draft written by a language model, for you to read and correct.'].map((t) => (
                  <li key={t} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2">
                    <span aria-hidden>✓</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
              <Link href="/generate" className="mt-8 transition-colors hover:bg-white hover:text-black" style={{ ...round, background: '#000', color: '#fff', border: '1px solid #000' }}>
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

        {/* ── The whole project: a calendar, an observatory, an installation ── */}
        <section aria-labelledby="what" className={`${wrap} pb-16 md:pb-24`}>
          <p style={{ ...mono, color: INK_2, margin: 0 }}>The whole project</p>
          <h2 id="what" className={sectionTitle} style={{ ...titleStyle, maxWidth: '24ch' }}>
            An old way of dividing the year, used to watch how places are changing now.
          </h2>
          <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '60ch' }}>
            The 72-season calendar sets the pace. The Observatory is the open tool at the centre: for each season it sets what satellites and
            models report beside what people noticed, and marks what nobody saw. The installation is one way those readings could be shown in a room.
          </p>
          <StatusStrip className="mt-8 max-w-[960px]" />
          <ol className="mt-10 grid gap-5 md:grid-cols-3 lg:gap-8">
            {[
              {
                n: '1',
                title: 'A calendar',
                state: 'Live',
                body: 'Japan’s 72 microseasons, each about five days and named for something you can notice, and the same days named again for Berlin.',
                href: '/calendar',
                cta: 'The calendar',
                pic: (
                  <div className="flex h-full items-center justify-center p-6">
                    <YearSheet seasons={seasons} ko={ko} />
                  </div>
                ),
              },
              {
                n: '2',
                title: 'An observatory',
                state: 'Live · open source',
                body: `For each microseason, what satellites, weather records and people saw at real places (${place.name}, Leipzig, Kyoto), with every figure labelled as measured, witnessed or modelled.`,
                href: observatoryHref,
                cta: 'Open the Observatory',
                pic: field[1] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={field[1].src} alt={`${place.site}, ${place.name}, from orbit on ${dayOf(field[1].day)}`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                ) : null,
              },
              {
                n: '3',
                title: 'An installation',
                state: 'Design study, not built',
                body: 'A room of 72 living panels of algae and mud, one for each microseason, that brings the calendar indoors. Designed, not yet built.',
                href: '#installation',
                cta: 'How it works',
                pic: (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src="/images/models/ring.jpg" alt="Panels of algae over mud hung in a ring in a dark room" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                ),
              },
            ].map((x) => (
              <li key={x.n} className="flex min-w-0 flex-col">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl" style={{ background: x.n === '1' ? '#f4f4f2' : '#0b0b0b' }}>
                  {x.pic}
                </div>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1" style={{ ...mono, color: INK_2, margin: '18px 0 0' }}>
                  {x.n}
                  <span
                    className="whitespace-nowrap rounded-full"
                    style={{ padding: '1px 8px', color: '#000', background: x.n === '3' ? 'transparent' : ACID, border: x.n === '3' ? `1px dashed ${INK}` : `1px solid ${ACID}` }}
                  >
                    {x.state}
                  </span>
                </p>
                <h3 className="text-[clamp(1.4rem,2.2vw,1.9rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.1, margin: '4px 0 0' }}>
                  {x.title}
                </h3>
                <p style={{ margin: '10px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '40ch' }}>{x.body}</p>
                <Link href={x.href} className="mt-auto inline-flex min-h-[44px] items-center gap-2 self-start pt-3 underline underline-offset-4" style={mono}>
                  {x.cta} <Arrow />
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {/* ── The installation, at three sizes; its earlier designs and the engineering are on its own page ── */}
        <section id="installation" aria-labelledby="installation-title" className="scroll-mt-20" style={{ background: '#f4f4f2', borderTop: `1px solid ${LINE}` }}>
          <InstallationStages place={place.key} ko={ko} />
          <div className={`${wrap} flex flex-wrap items-center gap-x-8 pb-14 md:pb-20`}>
            <Link href="/installation" className="inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={mono}>
              What the installation would be <Arrow />
            </Link>
            <Link href="/installation#versions" className="inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={mono}>
              Twelve earlier designs <Arrow />
            </Link>
            <Link href="/observatory" className="inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={mono}>
              Walk the hall in the Observatory <Arrow />
            </Link>
          </div>
        </section>

        {/* ── Every view: one still for each way of looking at the project, so none is buried ── */}
        <section aria-labelledby="views" className={`${wrap} pt-16 md:pt-24`}>
          <p style={{ ...mono, color: INK_2, margin: 0 }}>Every way to see it</p>
          <h2 id="views" className={sectionTitle} style={{ ...titleStyle, maxWidth: '22ch' }}>
            Models you can turn, pictures from orbit, and every design so far.
          </h2>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-6" style={{ listStyle: 'none', padding: 0 }}>
            {VIEWS.map((v) => {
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
                    </span>
                    <span className="mt-1 block text-[14px]" style={{ color: INK_2, lineHeight: 1.45 }}>
                      {v.what}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="mt-8" style={{ color: INK_2, lineHeight: 1.6, maxWidth: '70ch' }}>
            Also drawn out in full: the{' '}
            <Link href="/installation#drawings" className="underline underline-offset-4">
              four engineering drawings
            </Link>
            , the{' '}
            <Link href={`${observatoryHref}#analysis`} className="underline underline-offset-4">
              year’s charts
            </Link>
            , and the{' '}
            <Link href="/calendar" className="underline underline-offset-4">
              72 season drawings
            </Link>
            .
          </p>
        </section>

        {/* ── Everything in full: where each part of the project is written out ── */}
        <section aria-labelledby="in-full" className={`${wrap} py-16 md:py-24`}>
          <p style={{ ...mono, color: INK_2, margin: 0 }}>The detail</p>
          <h2 id="in-full" className={sectionTitle} style={{ ...titleStyle, maxWidth: '22ch' }}>
            This page is the short version. Everything is written out in full.
          </h2>
          <ul className="mt-10 grid gap-x-8 md:grid-cols-2" style={{ listStyle: 'none', padding: 0, borderTop: `1px solid ${INK}` }}>
            {IN_FULL.map(([title, what, href]) => (
              <li key={href} style={{ borderBottom: `1px solid ${LINE}` }}>
                <Link href={href === '/observatory' ? observatoryHref : href} className="group grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-5">
                  <span className="min-w-0">
                    <span className="block text-[clamp(1.2rem,1.8vw,1.5rem)] underline-offset-4 group-hover:underline" style={{ letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                      {title}
                    </span>
                    <span className="mt-1 block" style={{ color: INK_2, lineHeight: 1.5 }}>
                      {what}
                    </span>
                  </span>
                  <Arrow />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="ms">
          <SiteFooter />
        </div>
      </main>
    </MotionConfig>
  );
}
