/**
 * /overview — the whole project on one page. Seven parts in the order a
 * newcomer would ask about them: what the calendar is, why it matters, the
 * records behind it, the object it could become, making one's own, the school
 * programme, and who is behind it. Each part has two sentences, a label saying
 * whether it works today or is only designed, and a picture of every page that
 * belongs to it, so no page of the site is more than one step from here.
 *
 * The pictures in /public/images/overview are stills of the pages themselves
 * (1280 px wide, the menu bar cut off); retake them when a page's look changes.
 * No script of its own: a server page with links and lazy pictures.
 */
import type { Metadata } from 'next';
import { Container, PrimaryLink, SiteFooter, TextLink } from '@/components/Commons/ui';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { CONTACT_EMAIL } from '@/components/Navigation/links';
import { REPO_URL } from '@/data/status';
import { dissonances } from '@/lib/dissonance';
import { sized } from '@/lib/img';

export const metadata: Metadata = {
  title: 'Overview: the whole project on one page | Microseasons',
  description:
    'Every part of Microseasons in brief, with a picture of each: the 72-season calendar, why it matters, the records behind it, the living installation, making your own, the classroom programme, and who is behind it.',
};

type State = 'working' | 'research' | 'design' | 'planned';

/** The four states a part can be in. Shown beside every part, never folded away. */
const STATES: Record<State, { label: string; what: string; colour: string }> = {
  working: { label: 'Working now', what: 'Software you can use today, on open records.', colour: 'var(--acid)' },
  research: { label: 'Reading of published research', what: 'Other people’s studies, summarised and sourced. Nothing measured by this project.', colour: '#bcd7ff' },
  design: { label: 'Designed, not built', what: 'Drawings and models. No panel exists and nothing has been measured.', colour: '#ffd9a8' },
  planned: { label: 'Planned for 2027–28', what: 'Written and ready to try. No class has run it yet.', colour: '#e7e7e3' },
};

interface Card {
  href: string;
  title: string;
  what: string;
  img: string;
  alt: string;
  /** Square model stills sit whole on a pale ground; page pictures fill the frame. */
  fit?: 'contain';
}

interface Part {
  id: string;
  short: string;
  title: string;
  text: string;
  state: State;
  cards: Card[];
  /** Further links that belong to the part but have no picture of their own. */
  also?: [label: string, href: string][];
}

const O = '/images/overview/';
const M = '/images/models/';

const PARTS: Part[] = [
  {
    id: 'calendar',
    short: 'The calendar',
    title: 'A year in 72 short seasons.',
    text: 'Japan’s old almanac splits the year into 72 seasons of about five days, each named for something a person can notice outdoors. Microseasons writes those names again for one real place at a time, starting with a field in Berlin.',
    state: 'working',
    cards: [
      {
        href: '/calendar',
        title: 'The 72-season calendar',
        what: 'All 72 seasons as a wheel and a list: the Berlin name, the reason for it, and the Japanese name beside it.',
        img: `${O}calendar.jpg`,
        alt: 'The calendar page: a wheel of 72 coloured segments with today’s season in the middle',
      },
    ],
    also: [['The traditional Japanese names', '/calendar?reading=japan']],
  },
  {
    id: 'why',
    short: 'Why it matters',
    title: 'The seasons are moving, and not together.',
    text: 'A flower and its bee, a nest and its caterpillars: a season is a meeting, and warming moves the two sides by different amounts. These three pages make the case from published records and say how firm each claim is.',
    state: 'research',
    cards: [
      {
        href: '/living-rhythms',
        title: 'A world out of sync',
        what: 'The argument in five steps, from twelve centuries of Kyoto cherry blossom to a closed airport in Berlin.',
        img: `${O}rhythms.jpg`,
        alt: 'A chart of the day Kyoto’s cherries flowered, year by year since 812, falling earlier at the right-hand end',
      },
      {
        href: '/dissonance',
        title: 'Out of step: the research notes',
        what: `${dissonances.length} records of change in the living world, ${dissonances.filter((d) => d.kind === 'timing').length} of them a mismatch of timing in the strict sense, each marked for how sure the evidence is.`,
        img: `${O}dissonance.jpg`,
        alt: 'A chart of numbered discs, one per record, placed by how fast the change shows and how far it reaches',
      },
      {
        href: '/loop',
        title: 'The Microseasons cycle',
        what: 'Eight stages for looking after a place in small steps: notice, agree one change, make it, measure, begin again.',
        img: `${O}loop.jpg`,
        alt: 'The eight stages of the cycle in four coloured columns: discover, imagine, act, evolve',
      },
    ],
    also: [['Every source the research notes cite', '/dissonance/sources']],
  },
  {
    id: 'records',
    short: 'The records',
    title: 'What was seen, what was modelled, and what nobody saw.',
    text: 'For each season and place, the Observatory sets the satellite picture, the weather record and people’s own sightings side by side, labels each for what it is, and leaves a marked gap where there is no record.',
    state: 'working',
    cards: [
      {
        href: '/observatory',
        title: 'The Observatory',
        what: 'One season at a time, at five places from Berlin to Kyoto: from above, from below, from here, and not seen.',
        img: `${O}observatory.jpg`,
        alt: 'One season in the Observatory: Berlin from orbit, the field close up, and a hooded crow photographed on the ground',
      },
      {
        href: '/observatory/instrument',
        title: 'The instrument',
        what: 'The same records on one screen. Choose a place, a season and any year from 801 to 2044.',
        img: `${O}instrument.jpg`,
        alt: 'The one-screen instrument: a season’s facts on the left, the hall of panels in the middle, a timeline of records below',
      },
      {
        href: '/methodology',
        title: 'Sources and methods',
        what: 'Where every number comes from, how days become 72 seasons, and what the models cannot tell you.',
        img: `${O}methodology.jpg`,
        alt: 'The sources and methods page, headed “Where every number comes from, and how far to trust it”',
      },
    ],
  },
  {
    id: 'installation',
    short: 'The installation',
    title: 'The calendar as a room of living panels.',
    text: 'A proposal for 72 glass panels, one per season, each holding algae over mud whose bacteria make a small electric current. It is drawn in full and checked against published results, and it is not built.',
    state: 'design',
    cards: [
      {
        href: '/installation',
        title: 'The living installation',
        what: 'One panel taken apart and put together, then joined into seventy-two, with the drawings and the numbers.',
        img: `${M}panel-apart.jpg`,
        alt: 'A model of one panel pulled apart: glass, green culture over brown mud, frame, pipes and hangers',
        fit: 'contain',
      },
      {
        href: '/standing-calendar',
        title: 'The standing version',
        what: 'The whole year as one object: a lit grid of panels on an open steel stand, small enough for one room.',
        img: `${M}standing-grid.jpg`,
        alt: 'A model of the standing calendar: a grid of small lit panels on a black steel stand with a jar of green culture below',
        fit: 'contain',
      },
    ],
    also: [
      ['The four engineering drawings', '/installation#drawings'],
      ['The engineering study', '/installation#study'],
      ['Earlier designs', '/installation#versions'],
    ],
  },
  {
    id: 'make',
    short: 'Make your own',
    title: 'The 72 seasons of where you live.',
    text: 'Name a town and its year appears as 72 seasons, each named from ten years of its weather, the length of its days and the plants and animals recorded there. It is free and needs no account.',
    state: 'working',
    cards: [
      {
        href: '/generate',
        title: 'Make my calendar',
        what: 'Type a place or pick one. You can correct the names afterwards and keep the result at its own address.',
        img: `${O}generate.jpg`,
        alt: 'The make-your-own page: a box for the name of a town beside a wheel of 72 seasons',
      },
    ],
  },
  {
    id: 'classroom',
    short: 'The classroom',
    title: 'A living calendar a class builds from its own ground.',
    text: 'A programme for ages 11 to 18 over one school year. Each group keeps a jar of local mud, names its own seasons, reads the jar once a season and shares the reading in an open record.',
    state: 'planned',
    cards: [
      {
        href: '/classroom',
        title: 'The classroom programme',
        what: 'The kit, the eight facts that make a reading comparable, a term plan and four lessons written out in full.',
        img: `${O}classroom.jpg`,
        alt: 'The classroom page’s list of four lessons, beginning with “A battery powered by mud”',
      },
    ],
    also: [
      ['The four lessons', '/classroom#lessons'],
      ['Pilot it with your class', '/classroom#pilot'],
    ],
  },
];

const chip = (s: State) => (
  <span className="label inline-flex items-center whitespace-nowrap rounded-full border px-3 py-1.5" style={{ background: STATES[s].colour, borderColor: 'var(--ink)', color: '#000' }}>
    {STATES[s].label}
  </span>
);

function CardView({ c, sizes, eager }: { c: Card; sizes: string; eager: boolean }) {
  return (
    <li className="min-w-0">
      <Link href={c.href} className="group block">
        <span className="relative block w-full overflow-hidden rounded-[12px] border" style={{ aspectRatio: '16 / 9', borderColor: 'var(--rule)', background: '#f4f4f2' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            {...sized(c.img, sizes)}
            alt={c.alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            className={`absolute inset-0 h-full w-full ${c.fit === 'contain' ? 'object-contain' : 'object-cover object-top'} transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100`}
          />
        </span>
        <span className="mt-4 block text-[clamp(1.2rem,1.6vw,1.45rem)] underline-offset-4 group-hover:underline" style={{ letterSpacing: '-0.02em', lineHeight: 1.2 }}>
          {c.title}
        </span>
        <span className="mt-1.5 block text-[15px] leading-[1.55]" style={{ color: 'var(--ink-2)' }}>
          {c.what}
        </span>
      </Link>
    </li>
  );
}

export default function OverviewPage() {
  return (
    <main className="ms overflow-x-clip">
      {/* Opening: what the project is in two sentences, then the seven parts as a list to jump from */}
      <section className="pb-16 pt-28 lg:pb-24 lg:pt-36">
        <Container>
          <p className="label mb-8" style={{ color: 'var(--ink-2)' }}>
            Overview · every part of the project
          </p>
          <h1 className="display max-w-[14ch] text-[clamp(2.6rem,6.4vw,6rem)]">The whole project on one page.</h1>
          <p className="lead mt-8 max-w-[46ch] text-[clamp(1.2rem,1.9vw,1.6rem)]">
            Microseasons is a calendar a place writes about itself: 72 short seasons, named by the people who live there and set beside the satellite and weather record of the same days. It has seven
            parts. Each is below in two sentences, with a picture and a way in.
          </p>

          <nav aria-label="Parts of the project" className="mt-12 border-t" style={{ borderColor: 'var(--ink)' }}>
            <ol className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
              {[...PARTS.map((p) => [p.id, p.short] as const), ['who', 'Who is behind it'] as const].map(([id, short], i) => (
                <li key={id} className="border-b" style={{ borderColor: 'var(--rule)' }}>
                  <a href={`#${id}`} className="group flex min-h-[52px] items-baseline gap-3 py-3">
                    <span className="label" style={{ color: 'var(--ink-3)' }}>
                      {i + 1}
                    </span>
                    <span className="text-[17px] underline-offset-4 group-hover:underline">{short}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {/* What the four labels mean. Kept in view: it is the difference between what exists and what is drawn. */}
          <dl className="mt-10 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(STATES) as State[]).map((s) => (
              <div key={s} className="min-w-0">
                <dt>{chip(s)}</dt>
                <dd className="mt-2 text-[14px] leading-[1.5]" style={{ color: 'var(--ink-2)' }}>
                  {STATES[s].what}
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {PARTS.map((p, i) => {
        const n = p.cards.length;
        const grid = n === 1 ? 'grid-cols-1' : n === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';
        const sizes = n === 1 ? '(min-width: 1024px) 60vw, 100vw' : n === 2 ? '(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw' : '(min-width: 1280px) 20vw, (min-width: 640px) 50vw, 100vw';
        return (
          <section key={p.id} id={p.id} className="scroll-mt-20 border-t py-16 lg:py-24" style={{ borderColor: 'var(--rule)', background: i % 2 ? '#f4f4f2' : undefined }}>
            <Container>
              <div className="grid grid-cols-12 gap-x-4 gap-y-10 lg:gap-x-8">
                <div className="col-span-12 min-w-0 lg:col-span-4">
                  <p className="label mb-5 flex flex-wrap items-center gap-x-3 gap-y-2" style={{ color: 'var(--ink-3)' }}>
                    <span>
                      {i + 1} · {p.short}
                    </span>
                    {chip(p.state)}
                  </p>
                  <h2 className="display text-[clamp(2rem,3.4vw,3.2rem)]">{p.title}</h2>
                  <p className="mt-6 max-w-[52ch] text-[17px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                    {p.text}
                  </p>
                  {p.also && (
                    <ul className="mt-6">
                      {p.also.map(([label, href]) => (
                        <li key={href}>
                          <TextLink href={href} className="min-h-[44px]">
                            {label}
                          </TextLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <ul className={`col-span-12 grid min-w-0 gap-x-4 gap-y-10 lg:col-span-8 lg:gap-x-6 ${grid}`}>
                  {p.cards.map((c) => (
                    <CardView key={c.href} c={c} sizes={sizes} eager={i === 0} />
                  ))}
                </ul>
              </div>
            </Container>
          </section>
        );
      })}

      {/* Who is behind it, and the open code */}
      <section id="who" className="scroll-mt-20 border-t py-16 lg:py-24" style={{ borderColor: 'var(--rule)' }}>
        <Container>
          <div className="grid grid-cols-12 gap-x-4 gap-y-10 lg:gap-x-8">
            <div className="col-span-12 min-w-0 lg:col-span-4">
              <p className="label mb-5" style={{ color: 'var(--ink-3)' }}>
                {PARTS.length + 1} · Who is behind it
              </p>
              <h2 className="display text-[clamp(2rem,3.4vw,3.2rem)]">One person’s first draft, made in the open.</h2>
            </div>
            <div className="col-span-12 min-w-0 lg:col-span-8">
              <p className="max-w-[60ch] text-[17px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                The site, the Berlin calendar and the drawings are the work of one designer in Berlin, offered as a starting point for the people of a place to correct and take over. The code, the data, the
                drawings and the lessons are free to copy.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                <PrimaryLink href="/about">About the project</PrimaryLink>
                <TextLink href={REPO_URL} className="min-h-[44px]">
                  Code and data on GitHub
                </TextLink>
                <TextLink href={`mailto:${CONTACT_EMAIL}`} className="min-h-[44px]">
                  {CONTACT_EMAIL}
                </TextLink>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
