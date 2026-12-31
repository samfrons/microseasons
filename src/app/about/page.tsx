/**
 * About: who is behind Microseasons, where it stands, who it is for and
 * what comes next; then the proposed school programme, kept together lower
 * down with a link to the classroom page.
 * Microseasons as an open almanac of living ground. A class names its
 * own microseasons, reads living mud cells once per season and shares every
 * reading in an open scientific record. Illustrated with Anna
 * Atkins's cyanotypes (public domain, The Met): sunlight and time drawing
 * living things, which is the idea of the calendar. The page says what is
 * built, what is only drawn, and what is next.
 *
 * Each section shows its heading, a sentence or two and its picture. Lists and
 * supporting detail open on a tap (Fold); the school part keeps a short
 * version here and links to /classroom, where it is written out in full.
 */
import type { Metadata } from 'next';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { CoreStrip } from '@/components/Commons/CoreStrip';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { MudCell, mudCellParts } from '@/components/Commons/MudCell';
import { Plate } from '@/components/Commons/Plate';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import { comingUp, keepers, owned, together, why } from '@/data/audience';
import { CONTACT_EMAIL } from '@/components/Navigation/links';
import { REPO_URL } from '@/data/status';
import { localSeasonExamples } from '@/data/classroom';
import { microseasons } from '@/data/microseasons';
import { plates } from '@/data/plates';

export const metadata: Metadata = {
  title: 'About | Microseasons',
  description:
    'An open blueprint for a calendar a community writes about its own ground: local microseasons, living mud cells read once per season, and every reading shared in an open scientific record.',
};

const moves = [
  {
    n: 'i.',
    word: 'Notice',
    body: 'A class walks its own ground and names the seasons it finds there: first frost on the field, the oak by the gate in leaf. Japan’s 72 kō are the model, not the template.',
  },
  {
    n: 'ii.',
    word: 'Measure',
    body: 'Each panel is a jar of local mud where bacteria make a small current. Once every microseason the class reads every cell and writes down the same eight facts.',
  },
  {
    n: 'iii.',
    word: 'Share',
    body: 'Readings would go into an open record kept with this project, each with its conditions, so another school or a scientist could set your ground beside theirs.',
  },
];

const principles = [
  ['Written by the people who live there.', 'No central list of seasons. Each class writes its own, in its own words, and owns them.'],
  ['An open record, not a dashboard.', 'Readings join an open record, each with the conditions that make it comparable, published with the code and drawings.'],
  ['A blueprint anyone can build.', 'Parts list, drawings, lessons and the reading record, published together so a school can start without us.'],
  ['Honest about every number.', 'Each value is marked as design, literature, assumed or measured. Today nothing here is measured; the pilot changes that.'],
  [
    'Models a community can run itself.',
    'The models that turn a soil temperature into an expected voltage are open, and small enough to run in a web browser. Where a language model helps, the aim is an open one on a school’s own computer, so no place rents its understanding of its ground from a closed company.',
  ],
];

type LedgerItem = [title: string, what: string, href: string, img?: string];

/** Where the project stands. `more` holds the rows of a group that open on a tap. */
const ledger: { state: string; color: string; items: LedgerItem[]; more?: { title: string; note: string; items: LedgerItem[] } }[] = [
  {
    state: 'Live',
    color: 'var(--cyan)',
    items: [
      ['The Observatory', 'Five places, 72 microseasons each: satellites, a weather model, soil maps and people’s sightings side by side, every item labelled by kind.', '/observatory', '/images/overview/observatory.jpg'],
      ['The Berlin calendar', 'All 72 microseasons named again for Tempelhofer Feld, each resting on that year’s records. A first draft, written by one person.', '/calendar', '/images/overview/calendar.jpg'],
      ['Open source', 'The site, data scripts, models, drawings and lessons, in one public repository on GitHub.', 'https://github.com/samfrons/microseasons'],
      ['Digital twin and drawing set', 'The full 72-panel calendar as an engineering twin: elevations, P&ID sheets, a parameters table.', '/installation#drawings', '/images/models/panel-apart.jpg'],
      ['Classroom blueprint', 'Kit, reading record, term plan, lessons and safety, on one page.', '/classroom', '/images/overview/classroom.jpg'],
    ],
  },
  {
    state: 'Drawn, not built',
    color: 'var(--ink-3)',
    items: [['The 72-panel installation', 'Marked concept, not for construction. Every number on the sheets carries its basis.', '/installation', '/images/models/ring.jpg']],
  },
  {
    state: 'Next',
    color: 'var(--signal)',
    items: [
      ['The first measured jars', 'A few jars of mud at Berlin sites, read through the year, with the calibration and every failure published.', '/observatory#entry', '/images/models/jar.jpg'],
      ['Classroom pilot, 2027–28', 'A few schools build cells from their own mud and send the first measured readings.', '/classroom#pilot'],
      [
        'A season-writing tool on an open model',
        'Today the tool that drafts a place’s 72 seasons calls a hosted commercial model. Next it moves to an open one a school can run itself.',
        '/generate',
        '/images/overview/generate.jpg',
      ],
    ],
    more: {
      title: 'Four more next steps',
      note: 'Writing with Berlin, the open blueprint, the fellowship application, and beyond the pilot.',
      items: [
        [
          'Written with Berlin, not about it',
          'The naming, the notes and the rules for checking them, worked out with the people who use and look after Tempelhofer Feld, field ecologists, naturalists and workshop visitors.',
          '#with',
        ],
        ['Open blueprint, version 1', 'Revised with the teachers who used it, then published for anyone to build.', '/classroom'],
        ['The fellowship application', 'What a fellowship year would be used for, written for its reviewers, with a path through the working parts of the site.', '/las'],
        [
          'Beyond the pilot',
          'Standing school programmes, a European research proposal, and residencies inside working science and media art.',
          '/observatory',
        ],
      ],
    },
  },
];

const tilt = ['-rotate-[1.2deg]', 'rotate-[0.8deg] md:translate-y-10', '-rotate-[0.4deg] md:translate-y-3'];

/** One line of the ledger: what it is, one sentence on it, and where it lives. */
function LedgerRow({ item: [t, d, href, img] }: { item: LedgerItem }) {
  return (
    <a href={href} className={`group grid gap-x-8 gap-y-1 py-6 lg:py-8 ${img ? 'grid-cols-[5.5rem_minmax(0,1fr)] items-center md:grid-cols-[9rem_1fr_1.3fr_auto]' : 'items-baseline md:grid-cols-[1fr_1.3fr_auto]'}`}>
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" width={288} height={216} loading="lazy" decoding="async" className="row-span-2 aspect-[4/3] w-full rounded-lg object-cover md:row-span-1" style={{ border: '1px solid var(--rule)', background: '#efece6' }} />
      )}
      <span className="serif text-[clamp(1.4rem,2vw,1.75rem)] leading-tight transition-colors duration-300 group-hover:text-[color:var(--ink-2)]">{t}</span>
      <span className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
        {d}
      </span>
      <span className="hidden md:inline transition-transform duration-500 group-hover:translate-x-1">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      </span>
    </a>
  );
}

export default function AboutPage() {
  return (
    <main className="ms overflow-x-clip">
      {/* HERO: one plate, full bleed */}
      <section className="relative h-[100svh] min-h-[680px] text-[color:var(--bone)]" style={{ background: 'var(--cyan-2)' }}>
        <div className="absolute inset-0 drift">
          <Plate plate={plates.himanthalia} cover priority sizes="100vw" caption={false} />
        </div>
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.25) 48%, rgba(0,0,0,0.45) 100%)' }}
        />
        <div className="relative h-full flex flex-col">
          <Container className="pt-28 lg:pt-32">
            <div className="flex flex-wrap justify-between gap-4 label" style={{ color: 'var(--bone-2)' }}>
              <a href={plates.himanthalia.metUrl} className="link-u">
                Pl. 1 — Himanthalia lorea, Anna Atkins, cyanotype, ca. 1853
              </a>
              <span>About Microseasons · observatory working · installation designed, not built · classroom pilot 2027–28</span>
            </div>
          </Container>
          <Container className="mt-auto pb-12 lg:pb-16">
            <h1 className="display text-[clamp(3.6rem,10.4vw,11.5rem)] max-w-[11ch]">An almanac of living ground</h1>
            <div className="mt-10 lg:mt-14 grid grid-cols-12 gap-6 items-end border-t pt-8" style={{ borderColor: 'rgba(255,255,255,0.35)' }}>
              <p className="col-span-12 md:col-span-6 lg:col-span-5 lead text-[clamp(1.2rem,1.7vw,1.5rem)]" style={{ color: '#ececec' }}>
                A calendar a community writes about its own ground: named by the people who live there, read from living mud, shared in
                the open.
              </p>
              <div className="col-span-12 md:col-span-6 lg:col-span-7 flex flex-wrap gap-x-8 gap-y-4 md:justify-end items-center">
                <PrimaryLink href="/calendar" tone="bone">
                  Read the Berlin calendar
                </PrimaryLink>
                <TextLink href="#who" className="min-h-[44px]">
                  Who is behind it
                </TextLink>
              </div>
            </div>
          </Container>
        </div>
      </section>

      {/* WHO: the maker, the first draft, and how to reach them */}
      <section id="who" className="py-28 lg:py-40 scroll-mt-24">
        <Container>
          <Reveal>
            <SectionHead
              kicker="Who is behind it"
              title="One person’s first draft, made in the open."
              intro="The Berlin calendar on this site was written by one person, from a year of weather data, satellite pictures and wildlife sightings at Tempelhofer Feld. It is a first draft of a local calendar, not a claim about what happens every year."
            />
          </Reveal>
          {/* DRAFT from the owner's CV (August 2026), to be checked and reworded by the owner before the site goes out */}
          <p className="mb-8 text-[18px] leading-[1.65] max-w-[62ch]">
            Microseasons is made by{' '}
            <a href="https://samfrons.com" className="link-u" target="_blank" rel="noreferrer">
              Sam Frons
            </a>
            , a designer and product lead in Berlin, trained in industrial design at New York University and in sustainability in the urban environment at the City University of New York. The final project there was on
            microbial fuel cells, the mud-powered cells the installation is designed around. Other work includes MESSAI, a research platform for those cells, a monitoring tool for insect biodiversity, and Storytime
            Maps, a family of stories told on maps.
          </p>
          <div className="grid md:grid-cols-2 gap-x-10 gap-y-6 text-[16px] leading-[1.75] max-w-[1000px]" style={{ color: 'var(--ink-2)' }}>
            <p>
              Everything it rests on is in{' '}
              <a href={REPO_URL} className="link-u">
                one open repository
              </a>
              , and the{' '}
              <Link href="/methodology" className="link-u">
                sources and methods
              </Link>{' '}
              page says where each figure comes from and how far to trust it.
            </p>
            <p>
              Questions, corrections, or a place you would like a calendar for: write to{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="link-u">
                {CONTACT_EMAIL}
              </a>
              . You can also{' '}
              <Link href="/generate" className="link-u">
                make a calendar for your own town
              </Link>
              .
            </p>
          </div>
        </Container>
      </section>

      {/* WITH, NOT ABOUT */}
      <section id="with" className="pb-28 lg:pb-40 scroll-mt-24">
        <Container>
          <Reveal>
            <SectionHead
              kicker="With, not about"
              title="A calendar written with a place, not about it."
              intro="The draft rests on records other people shared online. That is a starting point, not the almanac."
            />
          </Reveal>
          <div className="max-w-[62ch] text-[16px] leading-[1.75]" style={{ color: 'var(--ink-2)' }}>
            <p>
              The next year is for writing the rest with the people the records come from: those who use and look after Tempelhofer Feld,
              urban ecologists, the naturalists who post their sightings, and visitors to public workshops.
            </p>
            <Fold className="mt-8" title="Who decides, and how names are credited" note="The rules are agreed together and published.">
              <p>
                Together they decide how a season is named, how a note is checked, and who may change what. Their names sit beside the draft,
                never silently over it, and the rules they agree are published for any other place to copy. The proposed starting rules are on
                the{' '}
                <Link href="/methodology#review" className="link-u">
                  methodology page
                </Link>
                .
              </p>
            </Fold>
          </div>
        </Container>
      </section>

      {/* LEDGER */}
      <section className="pb-28 lg:pb-40">
        <Container>
          <Reveal>
            <SectionHead kicker="Where it stands" title="Built, drawn, next." intro="What exists today, what is only on paper, and what the next school year is for." />
          </Reveal>
          <div className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {ledger.map((g) => (
              <div key={g.state} className="grid grid-cols-12 gap-x-6 border-b" style={{ borderColor: 'var(--rule)' }}>
                <p className="col-span-12 lg:col-span-3 pt-6 lg:pt-9 label" style={{ color: g.color }}>
                  {g.state}
                </p>
                <ul className="col-span-12 lg:col-span-9">
                  {g.items.map((item, i) => (
                    <li key={item[0]} className={i > 0 ? 'border-t' : ''} style={{ borderColor: 'var(--rule)' }}>
                      <LedgerRow item={item} />
                    </li>
                  ))}
                  {g.more && (
                    <li className="border-t" style={{ borderColor: 'var(--rule)' }}>
                      <Fold title={g.more.title} note={g.more.note} className="!border-y-0" bodyClassName="!p-0">
                        <ul>
                          {g.more.items.map((item) => (
                            <li key={item[0]} className="border-t" style={{ borderColor: 'var(--rule)' }}>
                              <LedgerRow item={item} />
                            </li>
                          ))}
                        </ul>
                      </Fold>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* THE YEAR */}
      <section className="pb-28 lg:pb-40">
        <Container>
          <Reveal>
            <SectionHead
              kicker="The year"
              title="Seventy-two seasons, laid down like sediment."
              intro="Japan’s old almanac splits the year into 72 kō of about five days, each named for something you can notice. Here they are as strata, January to December, each as wide as its days. Point at one to read it."
            />
          </Reveal>
          <Reveal delay={0.1}>
            <CoreStrip />
          </Reveal>
        </Container>
        <Container className="mt-14">
          <Fold title="All 72 Japanese names, in order" note="Kō 1 to 72, in Japanese and in English.">
            <ol className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {microseasons.map((m) => (
                <li key={m.id} className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-b py-3" style={{ borderColor: 'var(--rule)' }}>
                  <span className="label pt-1.5" style={{ color: 'var(--ink-3)' }}>
                    {m.id}
                  </span>
                  <span className="min-w-0">
                    <span className="block serif text-[19px] leading-snug" lang="ja">
                      {m.nameJa}
                    </span>
                    <span className="block text-[15px] leading-snug" style={{ color: 'var(--ink-2)' }}>
                      {m.nameEn}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </Fold>
        </Container>
      </section>

      {/* WHO IT IS FOR */}
      <section className="pt-28 lg:pt-44">
        <Container>
          <Reveal>
            <SectionHead kicker="Why, and for whom" title="One almanac, kept by many hands." intro={why} />
          </Reveal>
          <Reveal>
            <FoldList>
              {keepers.map(([who, what]) => (
                <Fold key={who} title={<span className="serif block py-1 text-[clamp(1.4rem,2.2vw,1.9rem)] leading-tight">{who}</span>}>
                  <p className="max-w-[60ch] text-[16px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                    {what}
                  </p>
                </Fold>
              ))}
            </FoldList>
          </Reveal>
          <Reveal>
            <p className="mt-10 max-w-[60ch] text-[17px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
              {together}
            </p>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            <Reveal>
              <article className="h-full p-7 lg:p-9" style={{ background: 'var(--ink)', color: 'var(--bone)' }}>
                <p className="label" style={{ color: 'var(--bone-2)' }}>
                  Who owns it
                </p>
                <h3 className="serif text-[clamp(1.5rem,2.4vw,2.1rem)] leading-tight mt-4">{owned.title}</h3>
                <p className="mt-4 text-[16px] leading-[1.7]" style={{ color: '#dcdcdc' }}>
                  {owned.body}
                </p>
              </article>
            </Reveal>
            <Reveal delay={0.08}>
              <article className="h-full border p-7 lg:p-9" style={{ borderColor: 'var(--ink)' }}>
                <p className="label" style={{ color: 'var(--ink-3)' }}>
                  What comes next
                </p>
                <p className="mt-4 text-[16px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                  Aims, not agreements. The installation and the mud cells are not built, so nothing has been measured by the project yet.
                </p>
                <Fold className="mt-6" title="The four steps, in order" note="A first classroom pilot in 2027–28, then three more." bodyClassName="!pb-2">
                  <ol>
                    {comingUp.map(([when, what], i) => (
                      <li
                        key={what}
                        className={`grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 py-3 text-[16px] leading-[1.55] ${i > 0 ? 'border-t border-[color:var(--rule)]' : ''}`}
                      >
                        <span className="label pt-1" style={{ color: 'var(--ink-3)' }}>
                          {when}
                        </span>
                        <span>{what}</span>
                      </li>
                    ))}
                  </ol>
                </Fold>
              </article>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* COMMONS: a manifesto */}
      <section className="py-28 lg:py-44">
        <Container>
          <Reveal>
            <SectionHead
              kicker="Open by design"
              title="A commons, not a product."
              intro="The calendar is only worth building if the readings belong to the places that made them, and anyone can check them."
            />
          </Reveal>
          {/* Each principle is a full sentence; what it means in practice opens on a tap.
              The fourth starts open: it says that nothing here is measured yet. */}
          <Reveal>
            <FoldList>
              {principles.map(([title, body], i) => (
                <Fold
                  key={title}
                  open={i === 3}
                  title={
                    <span className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline gap-x-3 py-3 md:grid-cols-[4rem_minmax(0,1fr)]">
                      <span className="label" style={{ color: 'var(--ink-3)' }}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="display text-[clamp(1.7rem,3.4vw,3.2rem)] !leading-[1.02]">{title}</span>
                    </span>
                  }
                >
                  <p className="max-w-[60ch] pl-[3rem] text-[16px] leading-[1.7] md:pl-[4.75rem]" style={{ color: 'var(--ink-2)' }}>
                    {body}
                  </p>
                </Fold>
              ))}
            </FoldList>
          </Reveal>
        </Container>
      </section>

      {/* LEDE: where the school programme begins on this page */}
      <section id="school" className="py-28 lg:py-44 scroll-mt-24">
        <Container>
          <div className="mb-16 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-t pt-6" style={{ borderColor: 'var(--ink)' }}>
            <p className="label">The classroom programme · proposed for 2027–28 · nothing has been built in a classroom yet</p>
            <Link href="/classroom" className="link-u text-[15px]">
              The full classroom programme
            </Link>
          </div>
          <div className="grid grid-cols-12 gap-x-6 gap-y-16">
            <Reveal className="col-span-8 col-start-3 sm:col-span-5 sm:col-start-1 lg:col-span-3">
              <Plate plate={plates.spiraea} no="2" sizes="(min-width: 1024px) 25vw, 60vw" />
            </Reveal>
            <div className="col-span-12 lg:col-span-8 lg:col-start-5">
              <Reveal>
                <p className="lead text-[clamp(1.7rem,3.3vw,3.1rem)]">
                  In 1843 Anna Atkins laid seaweed on paper washed in iron salts and left it in the sun. The light did the drawing.
                  Microseasons asks a class to do something like it with the ground under its school: let living things keep the record of
                  the year, then read it together.
                </p>
              </Reveal>
              <Reveal delay={0.1}>
                <div className="mt-14 grid md:grid-cols-2 gap-x-10 gap-y-6 text-[16px] leading-[1.75]" style={{ color: 'var(--ink-2)' }}>
                  <p>
                    Each panel of the calendar is a jar of local mud. Bacteria in it make a small electric current, and the current
                    changes with the season: colder mud, slower bacteria. A class builds the cells, names its own microseasons, and reads
                    every cell once each season.
                  </p>
                  <p>
                    The readings would go into an open scientific record, so a school in one valley could set its ground beside a
                    school in another, and researchers would get measurements from places no lab would study. Nothing has been built in a
                    classroom yet. The first pilot is planned for 2027–28.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </Container>
      </section>

      {/* HOW: a spread */}
      <section className="pb-28 lg:pb-44">
        <Container>
          <div className="grid grid-cols-12 gap-x-6 gap-y-16">
            <div className="col-span-12 lg:col-span-5">
              <div className="lg:sticky lg:top-28">
                <Reveal>
                  <div className="relative aspect-[3/4]">
                    <Plate plate={plates.chorda} no="3" cover sizes="(min-width: 1024px) 40vw, 100vw" />
                  </div>
                </Reveal>
              </div>
            </div>
            <div className="col-span-12 lg:col-span-6 lg:col-start-7 pt-4">
              <Reveal>
                <SectionHead kicker="How it works" title="Notice, measure, share." />
              </Reveal>
              <Reveal>
                <FoldList>
                  {moves.map((m) => (
                    <Fold
                      key={m.word}
                      title={
                        <span className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-x-3 py-2">
                          <span className="serif text-[22px] leading-none" style={{ color: 'var(--cyan)' }}>
                            {m.n}
                          </span>
                          <span className="display text-[clamp(2rem,3.2vw,3rem)]">{m.word}</span>
                        </span>
                      }
                    >
                      <p className="text-[16px] leading-[1.75] max-w-[46ch]" style={{ color: 'var(--ink-2)' }}>
                        {m.body}
                      </p>
                    </Fold>
                  ))}
                </FoldList>
                <div className="mt-6">
                  <TextLink href="/classroom#how" className="min-h-[44px]">
                    The steps in full
                  </TextLink>
                </div>
              </Reveal>
            </div>
          </div>
        </Container>
      </section>

      {/* LOCAL SEASONS: index cards */}
      <section className="pb-32 lg:pb-48">
        <Container>
          <Reveal>
            <SectionHead
              kicker="Your microseasons"
              title="Japan wrote seventy-two. Your school writes its own."
              intro="A name, the sign that it has begun, and a prediction for the mud. These cards are examples of the worksheet, not a list to copy."
            />
          </Reveal>
          <Fold title="Three example cards" note={localSeasonExamples.map((e) => e.name).join(' · ')} bodyClassName="!pt-4">
            <div className="grid md:grid-cols-3 gap-6 lg:gap-10">
              {localSeasonExamples.map((e, i) => (
                <article key={e.name} className={`index-card min-w-0 ${tilt[i]} px-6 pb-7`}>
                  <div className="h-12 flex items-center justify-between label" style={{ color: 'var(--ink-3)' }}>
                    <span>Microseason {String(i + 1).padStart(2, '0')}</span>
                    <span>Your school</span>
                  </div>
                  <div className="leading-[28px] pt-0">
                    <h3 className="serif italic text-[24px] leading-[28px] min-h-[56px]">{e.name}</h3>
                    <p className="mt-[28px] text-[15px] leading-[28px]">
                      <span className="mono text-[12px]" style={{ color: 'var(--ink-3)' }}>
                        begins when{' '}
                      </span>
                      {e.signal}
                    </p>
                    <p className="text-[15px] leading-[28px]">
                      <span className="mono text-[12px]" style={{ color: 'var(--signal)' }}>
                        we predict{' '}
                      </span>
                      {e.prediction}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </Fold>
        </Container>
      </section>

      {/* THE JAR: a blueprint plate */}
      <section className="ms-dark py-28 lg:py-40">
        <Container>
          <Reveal>
            <SectionHead
              dark
              kicker="The living part"
              title="What’s in the jar."
              intro="Bacteria in the mud break down their food and pass electrons to a buried electrode. The electrons travel through a wire and a resistor to an electrode in the water, where oxygen takes them up. The class measures that current. The energy comes from the food in the mud."
            />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-6 gap-y-12 items-start">
            <Reveal className="col-span-12 lg:col-span-7">
              <MudCell />
              <p className="label mt-4" style={{ color: 'var(--bone-2)' }}>
                Drawn as a blueprint. Blueprints were cyanotypes too: the same iron salts, the same blue.
              </p>
            </Reveal>
            <Reveal delay={0.1} className="col-span-12 min-w-0 lg:col-span-4 lg:col-start-9">
              <Fold title="The seven numbered parts" note="Jar, water, cathode, mud, anode, resistor, voltmeter." bodyClassName="!pb-2">
                <ol>
                  {mudCellParts.map((p, i) => (
                    <li key={p.n} className={`grid grid-cols-[2rem_minmax(0,1fr)] gap-4 py-4 ${i > 0 ? 'border-t' : ''}`} style={{ borderColor: 'rgba(255,255,255,0.18)' }}>
                      <span className="mono text-[13px]" style={{ color: 'var(--bone-2)' }}>
                        {p.n}
                      </span>
                      <span>
                        <span className="block serif text-[19px]">{p.part}</span>
                        <span className="block text-[14px] leading-relaxed mt-1" style={{ color: '#cfcfcf' }}>
                          {p.note}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </Fold>
            </Reveal>
          </div>

          <Fold
            className="mt-8 lg:mt-14"
            title="What one jar can do, in four numbers"
            note="≤ 1.1 V per cell, µW – mW of power: enough to measure, not to light the calendar."
            bodyClassName="!pb-2"
          >
            <dl className="grid sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['≤ 1.1 V', 'per cell, ever. Chemistry sets the ceiling; a healthy cell reads about 0.6–0.8 V with no load.'],
                ['µW – mW', 'of power. Enough to measure, not to light the calendar: the panel lights run from a battery or the mains.'],
                ['Days – weeks', 'for the bacteria to settle on the electrode, so classes build before the first season they want to read.'],
                ['30 – 37 °C', 'is where these bacteria work fastest. School mud is colder, so a frost is a fair test.'],
              ].map(([n, t], i) => (
                <div key={n} className={`min-w-0 py-6 pr-6 ${i > 0 ? 'lg:border-l lg:pl-6' : ''}`} style={{ borderColor: 'rgba(255,255,255,0.18)' }}>
                  <dt className="display text-[clamp(2.4rem,3.6vw,3.4rem)]">{n}</dt>
                  <dd className="mt-4 text-[14px] leading-relaxed" style={{ color: '#cfcfcf' }}>
                    {t}
                  </dd>
                </div>
              ))}
            </dl>
          </Fold>
          <p className="mt-6 label" style={{ color: 'var(--bone-2)' }}>
            From published sediment-cell studies (Reimers 2001, Bond 2002, Logan 2006, Tender 2008). Not yet measured by us.
          </p>
          <div className="mt-6">
            <TextLink href="/classroom#cell" className="min-h-[44px]">
              The kit and what to expect, in full
            </TextLink>
          </div>
        </Container>
      </section>

      {/* DIPTYCH */}
      <section aria-label="Two plates by Anna Atkins" className="pb-28 lg:pb-44">
        <Container>
          <div className="grid grid-cols-12 gap-6">
            <Reveal className="col-span-12 md:col-span-7">
              <div className="relative aspect-[4/5] md:aspect-[5/6]">
                <Plate plate={plates.halydrys} no="4" cover sizes="(min-width: 768px) 58vw, 100vw" />
              </div>
            </Reveal>
            <Reveal delay={0.12} className="col-span-12 md:col-span-4 md:col-start-9 md:mt-40">
              <div className="relative aspect-[3/4]">
                <Plate plate={plates.desmarestia} no="5" cover sizes="(min-width: 768px) 33vw, 100vw" />
              </div>
              <p className="lead text-[clamp(1.4rem,2vw,1.8rem)] mt-20">
                Atkins printed every plate by hand and issued the book privately, in parts, over ten years. It was the first book illustrated with photographs.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* CTA over a plate */}
      <section className="relative min-h-[88svh] flex items-end text-[color:var(--bone)]" style={{ background: 'var(--cyan-2)' }}>
        <div className="absolute inset-0">
          <Plate plate={plates.ptilota} cover sizes="100vw" caption={false} />
        </div>
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.35) 60%, rgba(0,0,0,0.2))' }} />
        <Container className="relative pb-14 lg:pb-20 pt-40">
          <p className="label mb-8" style={{ color: 'var(--bone-2)' }}>
            Teachers, ecologists, scientists, artists, neighbours
          </p>
          <h2 className="display text-[clamp(3rem,8vw,8.5rem)] max-w-[12ch]">Build the first calendar with us.</h2>
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
            <PrimaryLink href="/classroom#pilot" tone="bone">
              Pilot it with your class
            </PrimaryLink>
            <TextLink href="/classroom#lessons" className="min-h-[44px]">
              Start with the free lessons
            </TextLink>
          </div>
          <a href={plates.ptilota.metUrl} className="label link-u inline-block mt-16" style={{ color: 'var(--bone-2)' }}>
            Pl. 6 — Ptilota plumosa, Anna Atkins, cyanotype, ca. 1853
          </a>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
