'use client';

/**
 * The homepage as a preview of the Observatory: the current microseason
 * first, in the same opening the Observatory has; then what the old calendar says
 * and what people recorded at one real place, kept apart; then the seasons
 * coming next; and only then the installation that brings them to life.
 * After the installation, briefly: why the project exists, who it is for,
 * who owns it and what comes next (the words are in src/data/audience.ts).
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { Instrument } from '@/components/Observatory/Instrument';
import { Annotate } from '@/components/Observatory/Annotate';
import { NOTES_STORE, validNote, type Stance } from '@/lib/sources';
import { SiteFooter } from '@/components/Commons/ui';
import { StatusStrip } from '@/components/Commons/StatusStrip';
import { comingUp, keepers, owned, together, why } from '@/data/audience';
import { ACID, FONT_MONO, FONT_TITLE, INK, INK_2, LINE } from '@/lib/design';
import { observatory } from '@/lib/observatory';
import { koOn } from '@/lib/seasons';

// The orbit-to-cell views carry their own data, so they are fetched only when the reader nears them.
const Scales = dynamic(() => import('@/components/Observatory/Scales'), { ssr: false });
// A panel's details, fetched only when one is clicked in the hall.
const HeroPanelCard = dynamic(() => import('./HeroPanelCard'), { ssr: false });
// The single panel that takes the hall's place once one is opened.
const SeasonPanel = dynamic(() => import('@/components/Observatory/SeasonPanel'), { ssr: false });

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

/** Mounts its children once the reader has scrolled to within a screen of them. */
function WhenNear({ children, minHeight }: { children: ReactNode; minHeight: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '100% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} style={{ minHeight: near ? undefined : minHeight }}>
      {near && children}
    </div>
  );
}

/** The year as a ring of 72 wedges, each in its panel's colour, the one shown in acid. Starts at 4 February, at the top. */
function YearRing({ seasons, ko, size = 220 }: { seasons: HomeSeason[]; ko: number; size?: number }) {
  const wedge = (i: number, r0: number, r1: number) => {
    const a0 = ((i + 0.08) / 72) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 0.92) / 72) * 2 * Math.PI - Math.PI / 2;
    const pt = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
    return `M${pt(r0, a0)} L${pt(r1, a0)} A${r1} ${r1} 0 0 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0} ${r0} 0 0 0 ${pt(r0, a0)}Z`;
  };
  return (
    <svg viewBox="-110 -110 220 220" width={size} height={size} role="img" aria-label={`The year as 72 microseasons in a ring; number ${ko} is marked`} style={{ maxWidth: '100%', height: 'auto' }}>
      {seasons.map((x, i) => (
        <path key={x.id} d={wedge(i, i + 1 === ko ? 62 : 70, i + 1 === ko ? 108 : 100)} fill={i + 1 === ko ? ACID : x.colour} stroke={i + 1 === ko ? INK : 'none'} strokeWidth={1} />
      ))}
      <text x="0" y="-4" textAnchor="middle" style={{ fontFamily: FONT_TITLE, fontSize: 30, letterSpacing: '-0.03em' }} fill={INK}>
        {ko}
      </text>
      <text x="0" y="16" textAnchor="middle" style={{ fontFamily: FONT_MONO, fontSize: 8, letterSpacing: '0.1em' }} fill={INK_2}>
        OF 72
      </text>
    </svg>
  );
}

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

/** Every version of the panel that has a model, oldest idea last. Each still is the model's own first frame. */
const PANEL_VERSIONS: { img: string; name: string; note: string; href: string; alt: string }[] = [
  { img: 'table-touch', name: 'Oak base, small screen', note: 'Algae over five sediments in oak, with a screen that names the season. The one a clicked panel opens as.', href: '/installation?panel=touch#whole', alt: 'A hanging glass panel of green algae over a dark oak base of sediment channels, with a small screen on the glass' },
  { img: 'table', name: 'Oak base, fabric screen', note: 'The same panel with a hung cloth for projection in place of the screen. The current design.', href: '/installation?panel=fabric#whole', alt: 'The same panel with a small fabric screen hung in front of the glass' },
  { img: 'panel-built', name: 'The plain hanging panel', note: 'Algae above one band of mud, behind glass: the cell every other version is built on.', href: '/installation#parts', alt: 'A tall glass panel of pale green algae over a band of mud, hung from two wires' },
  { img: 'panel-apart', name: 'Taken apart', note: 'All of its parts pulled apart in order, each with its material.', href: '/installation#parts', alt: 'The hanging panel pulled apart into glass, frame, electrodes and mud' },
  { img: 'table-below', name: 'Glass above, oak below', note: 'A separate oak section strapped under the glass panel.', href: '/installation?panel=below#whole', alt: 'A glass panel of algae with a square oak contour section hung beneath it' },
  { img: 'table-beside', name: 'Glass beside oak', note: 'The oak section as tall as the glass, hung next to it.', href: '/installation?panel=beside#whole', alt: 'A glass panel of algae with a larger oak contour section hung beside it' },
  { img: 'table-upright', name: 'Upright oak panel', note: 'The ground around the site cut into oak, on its own as one large panel.', href: '/installation?panel=upright#whole', alt: 'A large square oak panel cut into contour channels of different sediments' },
  { img: 'table-flat', name: 'Contour table', note: 'The first version: the same ground laid flat as a table under water and glass.', href: '/installation?panel=flat#whole', alt: 'A low oak table whose top is cut into contour channels' },
  { img: 'ring', name: 'Seventy-two in a ring', note: 'Each panel carrying a satellite picture over a microscope view of its five days.', href: '/installation?panel=ring#whole', alt: 'Glass panels hung in a ring in a dark room' },
  { img: 'hall', name: 'The hall', note: 'Three rings you can walk between, lit by season. The view at the top of this page.', href: '/observatory', alt: 'A dark hall with 72 lit panels hung in rings' },
  { img: 'monolith', name: 'Standing wall', note: 'An earlier form: 72 smaller cells in one freestanding wall, 36 to a face.', href: '/installation?panel=monolith#whole', alt: 'A freestanding wall of 36 small green panels on a stand' },
  { img: 'standing-grid', name: 'Standing calendar', note: 'The wall reworked as a grid on an open steel frame.', href: '/observatory/v2', alt: 'A grid of small panels on a black steel frame' },
];

/** Where each part of the project is written out in full. */
const IN_FULL: [string, string, string][] = [
  ['The Observatory', 'Every microseason at Berlin, Leipzig and Kyoto: satellite, weather, soil, sightings, and what nobody saw.', '/observatory'],
  ['The 72-season calendar', 'All 72 Japanese microseasons with their dates, and a Berlin draft beside them.', '/calendar'],
  ['The installation', 'Parts, build steps, every version of the panel, the drawings and the numbers.', '/installation'],
  ['Methodology', 'Where each figure comes from, how the models work and what they cannot say.', '/methodology'],
  ['Classroom', 'Lessons, the kit, the reading record and how a school could pilot it.', '/classroom'],
  ['About', 'Who is behind it, where the project stands and what comes next.', '/about'],
];

export function Home({ seasons, initialKo, place, field, fieldKm }: Props) {
  const [ko, setKo] = useState(initialKo);
  // A click on a panel opens it: the panel on its own in the middle, its details beside it.
  const [focus, setFocus] = useState(false);
  const [drawing, setDrawing] = useState(false);
  useEffect(() => {
    if (!focus) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setFocus(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [focus]);
  // The page may have been built on another day: settle on the season that holds the reader's own date.
  useEffect(() => {
    setKo(koOn(new Date()));
  }, []);
  // Notes a reader writes on the views below. They stay in the reader's own browser, in the same place the Observatory keeps them, so a note written here shows there too.
  const [notes, setNotes] = useState<{ place: string; target?: string; [k: string]: unknown }[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(NOTES_STORE) ?? '[]');
      if (Array.isArray(saved)) setNotes(saved);
    } catch {
      /* a blocked or corrupt store just means no saved notes */
    }
  }, []);
  const annotate = (target: string) => (
    <Annotate
      target={target}
      dark
      count={notes.filter((n) => n.target === target && n.place === place.key).length}
      onSave={(stance: Stance, text: string) => {
        if (!validNote({ target, stance, text })) return;
        const next = [...notes, { place: place.key, ko, kind: 'datum', value: text.trim(), at: new Date().toISOString(), target, stance }];
        setNotes(next);
        try {
          localStorage.setItem(NOTES_STORE, JSON.stringify(next));
        } catch {
          /* private mode: keep it for this visit only */
        }
      }}
    />
  );
  const s = seasons[ko - 1];
  const next = [1, 2, 3].map((d) => seasons[(ko - 1 + d) % 72]);
  const observatoryHref = `/observatory/${s.slug}`;
  const sectionTitle = 'text-[clamp(1.9rem,3.6vw,3.2rem)]';
  const titleStyle: CSSProperties = { fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.02, margin: '10px 0 0' };
  const dayOf = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

  return (
    <MotionConfig reducedMotion="user">
      <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
        {/* ── The current microseason, over the hall that lights it ── */}
        <section id="now" aria-labelledby="season-name" className="relative flex min-h-[100svh] flex-col" style={{ background: '#0b0b0b', color: '#fff' }}>
          {/* On a phone the hall gets the top of the screen and the words sit below it; from a tablet up the words lie over the hall.
              Once a panel is opened, that one panel takes the hall's place in a narrower frame between its details. */}
          <div
            className={`relative shrink-0 ${
              focus
                ? 'h-[62svh] min-h-[360px] md:absolute md:bottom-0 md:left-0 md:right-[400px] md:top-16 md:h-auto md:min-h-0 xl:left-[380px] xl:right-[420px] xl:top-20'
                : 'h-[46svh] min-h-[280px] pt-16 md:absolute md:inset-0 md:h-auto md:min-h-0 md:pt-0'
            }`}
          >
            {focus ? (
              <div className="absolute inset-x-0 bottom-0 top-16 md:top-0">
                <SeasonPanel place={place.key} ko={ko} drawing={drawing} style={{ position: 'absolute', inset: 0 }} />
              </div>
            ) : (
              <ModelFrame
                preload={loadHall}
                poster="/images/models/hall.jpg"
                alt="A dark hall with 72 glass panels hung in three rings, each a cell of algae above patterned mud, with visitors standing among them"
                style={{ position: 'absolute', inset: 0 }}
              >
                {(api) => (
                  <Hall
                    {...api}
                    place={observatory.places[place.key]}
                    ko={ko}
                    mode="all"
                    written={[]}
                    walking={false}
                    layout="rings"
                    onPick={(id) => {
                      setKo(id);
                      setFocus(true);
                    }}
                  />
                )}
              </ModelFrame>
            )}
            {focus && (
              <>
                <button type="button" onClick={() => setFocus(false)} className="absolute left-4 top-20 z-10 min-h-[44px] px-4 md:top-4" style={darkPill}>
                  ← Back<span className="hidden sm:inline">&nbsp;to the hall</span>
                </button>
                <div className="absolute inset-x-4 bottom-3 z-10">
                  <PanelSlider ko={ko} onKo={setKo} label="Panel" compact />
                </div>
                <div role="group" aria-label="Show the panel as" className="absolute right-4 top-20 z-10 flex gap-1.5 md:top-4">
                  {([['Model', false], ['Drawing', true]] as [string, boolean][]).map(([label, d]) => (
                    <button key={label} type="button" aria-pressed={drawing === d} onClick={() => setDrawing(d)} className="min-h-[44px] whitespace-nowrap px-3 sm:px-4" style={drawing === d ? { ...darkPill, background: ACID, color: INK, borderColor: INK } : darkPill}>
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          {focus && (
            <>
              {/* Below a wide screen: one card with two tabs. */}
              <div
                role="dialog"
                aria-label={`Panel ${ko}: ${s.nameEn}`}
                className="relative z-20 w-full md:absolute md:bottom-0 md:right-0 md:top-16 md:w-[400px] xl:hidden"
                style={{ borderLeft: `1px solid ${LINE}` }}
              >
                <HeroPanelCard s={s} place={place} onKo={setKo} onClose={() => setFocus(false)} href={observatoryHref} />
              </div>
              {/* On a wide screen: the season on the left of the panel, what it is made of on the right. */}
              <div role="region" aria-label={`Panel ${ko}: ${s.nameEn}, this season`} className="absolute bottom-0 left-0 top-20 z-20 hidden w-[380px] xl:block" style={{ borderRight: `1px solid ${LINE}` }}>
                <HeroPanelCard only="season" s={s} place={place} onKo={setKo} onClose={() => setFocus(false)} href={observatoryHref} />
              </div>
              <div role="region" aria-label={`Panel ${ko}: what it is made of`} className="absolute bottom-0 right-0 top-20 z-20 hidden w-[420px] xl:block" style={{ borderLeft: `1px solid ${LINE}` }}>
                <HeroPanelCard only="panel" s={s} place={place} onKo={setKo} onClose={() => setFocus(false)} href={observatoryHref} />
              </div>
            </>
          )}
          {/* Keeps the words readable over a lit panel. */}
          <div
            aria-hidden
            className={`pointer-events-none absolute inset-0 hidden ${focus ? '' : 'md:block'}`}
            style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.92) 78%)' }}
          />

          <div hidden={focus} className={`pointer-events-none relative mx-auto w-full max-w-[1400px] px-5 pb-8 pt-6 md:mt-auto md:px-10 md:pb-12 md:pt-28 lg:px-14 ${focus ? '!hidden' : ''}`}>
            <div className="grid grid-cols-12 items-end gap-x-4 gap-y-8 lg:gap-x-8">
              <div className="col-span-12 min-w-0 lg:col-span-8" aria-live="polite">
                <p style={{ ...mono, margin: 0, color: '#d0d0d0' }}>
                  Microseason {s.id} of 72 · Traditional Japanese calendar
                </p>
                <h1 id="season-name" className="text-[clamp(2.5rem,7vw,6.2rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '14px 0 0', maxWidth: '16ch' }}>
                  {s.nameEn}
                </h1>
                <p style={{ ...mono, margin: '14px 0 0', color: '#b5b5b5' }}>
                  {s.dates} <span lang="ja">· {s.nameJa}</span> · {s.term}
                  {!isToday && <span style={{ color: ACID }}> · not today</span>}
                </p>
                <p className="text-[clamp(1.05rem,1.6vw,1.35rem)]" style={{ margin: '22px 0 0', maxWidth: '46ch', lineHeight: 1.45, color: '#ececec' }}>
                  Japan’s traditional calendar divides the year into 72 short seasons of about five days. This open observatory reads each one at real places, from satellites, weather models and what people saw. What’s changing where you are?
                </p>
                <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-x-3 gap-y-3">
                  <button type="button" style={darkPill} className="h-12 w-12 shrink-0" onClick={() => setKo((k) => ((k + 70) % 72) + 1)} aria-label="Previous microseason">
                    ←
                  </button>
                  <button type="button" style={darkPill} className="h-12 w-12 shrink-0" onClick={() => setKo((k) => (k % 72) + 1)} aria-label="Next microseason">
                    →
                  </button>
                  <button
                    type="button"
                    onClick={() => setFocus(true)}
                    className="inline-flex min-h-[48px] items-center gap-3 whitespace-nowrap rounded-full px-6 transition-colors hover:bg-white"
                    style={{ ...mono, fontSize: 12, background: ACID, color: '#000', border: 0, cursor: 'pointer' }}
                  >
                    Open this panel <Arrow />
                  </button>
                  <Link
                    href={observatoryHref}
                    className="inline-flex min-h-[48px] items-center gap-3 whitespace-nowrap rounded-full px-6 transition-colors hover:bg-white hover:text-black"
                    style={{ ...mono, fontSize: 12, border: '1px solid #fff', background: 'rgba(0,0,0,0.45)', color: '#fff' }}
                  >
                    Open the Observatory
                  </Link>
                  {!isToday && (
                    <button type="button" onClick={() => setKo(today)} className="min-h-[48px] whitespace-nowrap px-5" style={darkPill}>
                      Back to today
                    </button>
                  )}
                </div>
                {/* The year as one strip: drag it to move through the 72 seasons. */}
                <div className="pointer-events-auto mt-5 max-w-[760px]">
                  <PanelSlider ko={ko} onKo={setKo} label="Microseason" />
                </div>
              </div>

              <div className="pointer-events-auto col-span-12 min-w-0 lg:col-span-4">
                <p style={{ ...mono, fontSize: 10, color: '#b5b5b5', margin: 0 }}>{isToday ? 'Today’s microseason. Drag the strip to see another.' : `Today is microseason ${today}.`}</p>
                <p className="hidden md:block" style={{ ...mono, fontSize: 10, color: '#8a8a8a', margin: '10px 0 0', lineHeight: 1.7 }}>
                  A concept render of the installation: 72 panels, one for each microseason. Click one to open it and read it; drag to look round. Nothing here is built.
                </p>
                <Link href={`/calendar#${s.slug}`} className="inline-flex min-h-[44px] items-center whitespace-nowrap underline underline-offset-4" style={{ ...mono, color: '#fff' }}>
                  Browse all 72 microseasons
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── What this is: a calendar, an observatory, an installation ── */}
        <section aria-labelledby="what" className="mx-auto w-full max-w-[1400px] px-5 py-16 md:px-10 md:py-24 lg:px-14">
          <p style={{ ...mono, color: INK_2, margin: 0 }}>What Microseasons is</p>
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
                body: 'Japan’s 72 microseasons, each about five days and named for something you can notice: frogs singing, first frost, bears going to their dens.',
                href: '/calendar',
                cta: 'The 72-season calendar',
                pic: (
                  <div className="flex h-full items-center justify-center p-6">
                    <YearRing seasons={seasons} ko={ko} />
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

        {/* ── The installation: part of saying what the project is, so it comes straight after ── */}
        <section id="installation" aria-labelledby="installation-title" className="scroll-mt-20" style={{ background: '#f4f4f2', borderTop: `1px solid ${LINE}` }}>
          <div className="mx-auto grid w-full max-w-[1400px] grid-cols-12 items-center gap-x-4 gap-y-8 px-5 py-16 md:px-10 md:py-24 lg:gap-x-8 lg:px-14">
            <div className="col-span-12 min-w-0 md:col-span-5">
              <img
                src="/images/models/panel-built.jpg"
                alt="One panel of the installation: a tall glass frame of green algae over a band of brown mud, hung from two wires"
                width={680}
                height={681}
                loading="lazy"
                decoding="async"
                className="h-auto w-full rounded-2xl"
                style={{ maxWidth: 520 }}
              />
            </div>
            <div className="col-span-12 min-w-0 md:col-span-7 lg:col-span-6 lg:col-start-7">
              <p style={{ ...mono, color: INK_2, margin: 0 }}>The installation</p>
              <h2 id="installation-title" className="text-[clamp(1.9rem,3.6vw,3.2rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.02, margin: '10px 0 0', maxWidth: '18ch' }}>
                The installation has 72 living algae panels, one for each microseason.
              </h2>
              <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '44ch' }}>
                The panel for the current microseason lights up.
              </p>
              <p style={{ margin: '12px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '50ch' }}>
                Each panel holds green algae above a layer of mud, behind glass. It is a design so far: no panel has been built.
              </p>
              <Link
                href="/installation"
                className="mt-7 inline-flex min-h-[48px] items-center gap-3 whitespace-nowrap rounded-full px-6 transition-colors hover:bg-black hover:text-white"
                style={{ ...mono, fontSize: 12, border: `1px solid ${INK}` }}
              >
                See how it works <Arrow />
              </Link>
            </div>
          </div>

          {/* Every version of the panel drawn so far, each a still of its model; the models themselves are on the installation page. */}
          <div className="mx-auto w-full max-w-[1400px] px-5 pb-16 md:px-10 md:pb-24 lg:px-14">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2" style={{ borderTop: `1px solid ${INK}`, paddingTop: 16 }}>
              <div className="min-w-0">
                <p style={{ ...mono, color: INK_2, margin: 0 }}>The panel, version by version</p>
                <h3 className="text-[clamp(1.4rem,2.2vw,1.9rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '8px 0 0', maxWidth: '30ch' }}>
                  {PANEL_VERSIONS.length} ways we have drawn it, from one panel to a hall of 72.
                </h3>
              </div>
              <p className="m-0" style={{ ...mono, fontSize: 10, color: INK_2 }}>
                Scroll sideways · each opens as a model you can turn
              </p>
            </div>
            <ul className="mt-6 flex snap-x gap-4 overflow-x-auto pb-3" style={{ listStyle: 'none', margin: '24px 0 0', padding: '0 0 12px' }} aria-label="Versions of the panel">
              {PANEL_VERSIONS.map((v) => (
                <li key={v.img} className="w-[240px] shrink-0 snap-start md:w-[280px]">
                  <Link href={v.href} className="group block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/images/models/${v.img}.jpg`}
                      alt={v.alt}
                      width={560}
                      height={560}
                      loading="lazy"
                      decoding="async"
                      className="aspect-square h-auto w-full rounded-2xl object-cover"
                      style={{ background: '#fff', border: `1px solid ${LINE}` }}
                    />
                    <p style={{ margin: '12px 0 0', fontSize: 17, letterSpacing: '-0.01em', lineHeight: 1.25 }} className="underline-offset-4 group-hover:underline">
                      {v.name}
                    </p>
                    <p style={{ margin: '4px 0 0', color: INK_2, lineHeight: 1.45, fontSize: 14 }}>{v.note}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── The standing calendar: the year as one object you can walk round ── */}
        <section aria-labelledby="standing-title" className="mx-auto w-full max-w-[1400px] px-5 py-16 md:px-10 md:py-24 lg:px-14">
          <div className="grid grid-cols-12 items-center gap-x-4 gap-y-8 lg:gap-x-8">
            <div className="col-span-12 min-w-0 md:col-span-7 md:order-2">
              <Link href="/standing-calendar" className="block overflow-hidden rounded-2xl" style={{ background: '#f1f2ee' }} aria-label="Open the standing calendar model">
                <img
                  src="/images/models/standing-grid.jpg"
                  alt="The standing calendar: seventy-two small panels of green culture over mud in a lit grid, on an open black steel stand"
                  width={680}
                  height={681}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full transition-transform duration-700 hover:scale-[1.02]"
                />
              </Link>
            </div>
            <div className="col-span-12 min-w-0 md:col-span-5 md:order-1">
              <p style={{ ...mono, color: INK_2, margin: 0 }}>The standing calendar</p>
              <h2 id="standing-title" className="text-[clamp(1.9rem,3.6vw,3.2rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.02, margin: '10px 0 0', maxWidth: '16ch' }}>
                The whole year as one object you can walk round.
              </h2>
              <p style={{ margin: '18px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '46ch' }}>
                Seventy-two small panels of living culture over mud, thirty-six on each face, in a lit grid on an open steel stand. The vessel and pump that
                feed them sit on the stand&rsquo;s shelf, in view. Turn the model, and click any panel to read its five days.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link
                  href="/standing-calendar"
                  className="inline-flex min-h-[48px] items-center gap-3 whitespace-nowrap rounded-full px-6 transition-colors hover:bg-black hover:text-white"
                  style={{ ...mono, fontSize: 12, border: `1px solid ${INK}` }}
                >
                  Open the model <Arrow />
                </Link>
                <Link href="/installation#whole" className="inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={mono}>
                  Compare it with the ring <Arrow />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── Why it exists, who it is for, who owns it, what comes next ── */}
        <section aria-labelledby="for-whom" className="mx-auto w-full max-w-[1400px] px-5 py-16 md:px-10 md:py-24 lg:px-14">
          <p style={{ ...mono, color: INK_2, margin: 0 }}>Why, and for whom</p>
          <h2 id="for-whom" className={sectionTitle} style={{ ...titleStyle, maxWidth: '20ch' }}>
            One almanac, kept by many hands.
          </h2>
          <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '58ch' }}>
            {why}
          </p>
          <ul className="mt-10" style={{ borderTop: `1px solid ${INK}` }}>
            {keepers.map(([who, what]) => (
              <li key={who} className="grid grid-cols-12 gap-x-4 gap-y-2 py-6 lg:gap-x-8" style={{ borderBottom: `1px solid ${LINE}` }}>
                <h3 className="col-span-12 min-w-0 text-[clamp(1.3rem,2vw,1.7rem)] md:col-span-5" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: 0 }}>
                  {who}
                </h3>
                <p className="col-span-12 min-w-0 md:col-span-6 md:col-start-7" style={{ margin: 0, color: INK_2, lineHeight: 1.6, maxWidth: '52ch' }}>
                  {what}
                </p>
              </li>
            ))}
          </ul>
          <p style={{ margin: '24px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '58ch' }}>{together}</p>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:gap-8">
            <article className="min-w-0 rounded-2xl p-6 md:p-8" style={{ background: ACID, color: '#000' }}>
              <p style={{ ...mono, margin: 0 }}>Who owns it</p>
              <h3 className="text-[clamp(1.4rem,2.2vw,1.9rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '12px 0 0' }}>
                {owned.title}
              </h3>
              <p style={{ margin: '14px 0 0', lineHeight: 1.6, maxWidth: '48ch' }}>{owned.body}</p>
            </article>
            <article className="min-w-0 rounded-2xl p-6 md:p-8" style={{ border: `1px solid ${INK}` }}>
              <p style={{ ...mono, margin: 0, color: INK_2 }}>What comes next</p>
              <ol className="mt-3">
                {comingUp.map(([when, what]) => (
                  <li key={what} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 py-2.5" style={{ borderBottom: `1px solid ${LINE}` }}>
                    <span style={{ ...mono, color: INK_2 }}>{when}</span>
                    <span style={{ lineHeight: 1.5 }}>{what}</span>
                  </li>
                ))}
              </ol>
              <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '14px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>
                Aims, not agreements. The installation and the mud cells are not built, so nothing has been measured by the project yet.
              </p>
              <Link href="/about" className="mt-2 inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={mono}>
                Where the project stands <Arrow />
              </Link>
            </article>
          </div>
        </section>

        {/* ── This microseason, from the calendar and from one real place, kept apart ── */}
        <section aria-labelledby="two-ways" className="mx-auto w-full max-w-[1400px] px-5 py-16 md:px-10 md:py-24 lg:px-14">
          <p style={{ ...mono, color: INK_2, margin: 0 }}>Microseason {s.id} · {s.dates}</p>
          <h2 id="two-ways" className="text-[clamp(1.9rem,3.6vw,3.2rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.02, margin: '10px 0 0', maxWidth: '22ch' }}>
            What the old calendar says, and what people recorded.
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:gap-8">
            <article className="min-w-0 rounded-2xl p-6 md:p-8" style={{ border: `1px solid ${INK}` }}>
              <div className="flex flex-wrap items-center gap-2">
                <Kind solid>Traditional Japanese calendar</Kind>
              </div>
              <p lang="ja" className="mt-6 text-[clamp(2.2rem,4vw,3.4rem)]" style={{ lineHeight: 1, margin: '24px 0 0' }}>
                {s.nameJa}
              </p>
              <h3 className="text-[clamp(1.4rem,2.2vw,1.9rem)]" style={{ fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '12px 0 0' }}>
                {s.nameEn}
              </h3>
              <p style={{ margin: '14px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '44ch' }}>
                <span style={{ ...mono, fontSize: 10, color: INK }}>Something to look for: </span>
                {s.description}.
              </p>
              <dl className="mt-6" style={{ borderTop: `1px solid ${LINE}` }}>
                {[
                  ['Dates', s.dates],
                  ['Solar term', `${s.term}, one of 24`],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 py-2.5" style={{ borderBottom: `1px solid ${LINE}` }}>
                    <dt style={{ color: INK_2 }}>{k}</dt>
                    <dd className="text-right">{v}</dd>
                  </div>
                ))}
              </dl>
              <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '14px 0 0', textTransform: 'none', letterSpacing: '0.02em' }}>
                A calendar entry written for Japan centuries ago, not a report on today’s weather.
              </p>
            </article>

            <article className="min-w-0 rounded-2xl p-6 md:p-8" style={{ border: `1px solid ${INK}`, background: '#f4f4f2' }}>
              <div className="flex flex-wrap items-center gap-2">
                <Kind>Recorded near {place.name}</Kind>
                <Kind>Witnessed</Kind>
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
          </div>
        </section>

        {/* ── One real place through the year, from orbit ── */}
        <section aria-labelledby="field" style={{ background: '#f4f4f2', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
          <div className="mx-auto w-full max-w-[1400px] px-5 py-16 md:px-10 md:py-24 lg:px-14">
            <div className="flex flex-wrap items-center gap-2">
              <Kind solid>Measured</Kind>
              <span style={{ ...mono, color: INK_2 }}>ESA Sentinel-2, true colour, {fieldKm.toFixed(1)} km across</span>
            </div>
            <h2 id="field" className={sectionTitle} style={{ ...titleStyle, maxWidth: '22ch' }}>
              The same ground, four times in one year.
            </h2>
            <p style={{ margin: '14px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '56ch' }}>
              {place.site} in {place.name}, seen from orbit in {field.length} different microseasons of {field[0]?.day.slice(0, 4)}. The Observatory sets pictures like these beside the
              weather, the soil and what people recorded on the ground.
            </p>
            <ol className="mt-10 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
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
        </section>

        {/* ── From orbit to a single cell: the Observatory's eight scales, zooming by themselves ── */}
        <div className="obs-dark">
          <WhenNear minHeight={900}>
            <Scales placeKey={place.key} place={observatory.places[place.key]} ko={ko} tour annotate={annotate} />
          </WhenNear>
          <div className="mx-auto w-full max-w-[1400px] px-5 pb-16 md:px-10 lg:px-14">
            <Link href={`${observatoryHref}#scales`} className="inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={{ ...mono, color: '#fff' }}>
              The same zoom for Leipzig and Kyoto, in the Observatory <Arrow />
            </Link>
          </div>
        </div>

        {/* ── Everything in full: where each part of the project is written out ── */}
        <section aria-labelledby="in-full" className="mx-auto w-full max-w-[1400px] px-5 pt-16 md:px-10 md:pt-24 lg:px-14">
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

        {/* ── The seasons coming next ── */}
        <section aria-labelledby="coming" className="mx-auto w-full max-w-[1400px] px-5 py-16 md:px-10 md:py-24 lg:px-14">
          <div className="flex flex-wrap items-end justify-between gap-4" style={{ borderBottom: `1px solid ${INK}`, paddingBottom: 12 }}>
            <h2 id="coming" style={{ ...mono, margin: 0 }}>
              Coming next
            </h2>
            <Link href="/calendar" className="inline-flex min-h-[44px] items-center gap-2 underline underline-offset-4" style={{ ...mono }}>
              Browse all 72 microseasons <Arrow />
            </Link>
          </div>
          <ol>
            {next.map((n) => (
              <li key={n.id} style={{ borderBottom: `1px solid ${LINE}` }}>
                <Link href={`/calendar#${n.slug}`} className="group grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto]">
                  <span className="tabular-nums" style={{ ...mono, color: INK_2 }}>
                    {String(n.id).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 text-[clamp(1.2rem,2vw,1.6rem)] transition-colors group-hover:text-[color:#5c5c5c]" style={{ letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: n.colour }} aria-hidden />
                    {n.nameEn}
                  </span>
                  <span className="col-start-2 sm:col-start-auto" style={{ ...mono, color: INK_2 }}>
                    {n.dates}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <div className="ms">
          <SiteFooter />
        </div>
      </main>
    </MotionConfig>
  );
}
