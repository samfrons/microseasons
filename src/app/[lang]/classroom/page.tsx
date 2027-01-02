/**
 * /classroom — the classroom edition of the calendar: a class builds mud cells
 * from its own ground, names its own microseasons and reads the cells once per
 * microseason, sharing the readings in an open record. The lessons are written
 * out in full here; the pilot contact is an email to the project. Every sentence and
 * number lives in src/data/classroom.ts (tested there); this file only lays it
 * out, in the almanac design shared with the home page.
 *
 * What moves is in src/components/Classroom: the jar as a 3D model, the
 * lessons tried on screen with an example cell, a microseason card to fill in
 * and a planner for a data logger.
 */
import type { Metadata } from 'next';
import { Activities } from '@/components/Classroom/Activities';
import { PowerLadder, TemperatureStudies } from '@/components/Classroom/Diagrams';
import { JarStage } from '@/components/Classroom/JarStage';
import { LoggerPlanner, SeasonCardMaker } from '@/components/Classroom/Makers';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { MudCell, mudCellParts } from '@/components/Commons/MudCell';
import { Plate } from '@/components/Commons/Plate';
import { sized } from '@/lib/img';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import {
  cellExpectations,
  classroomLessons,
  classroomStatus,
  kitParts,
  localSeasonExamples,
  borrowed,
  ours,
  oursCheck,
  questions,
  readingRecord,
  safety,
  sensorIdeas,
  sensorNotes,
  sensorStatus,
  sources,
  steps,
  termPlan,
} from '@/data/classroom';
import { plates } from '@/data/plates';

const CONTACT = 'contact@microseasons.xyz';
const PILOT_MAIL = `mailto:${CONTACT}?subject=${encodeURIComponent('Microseasons classroom pilot')}`;

export const metadata: Metadata = {
  title: 'Classroom edition | Microseasons',
  description:
    'A living calendar a class builds from its own ground: mud cells read once per local microseason, with the readings shared in an open record.',
};

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto -mx-5 px-5 md:mx-0 md:px-0">
      <table className="ms-table min-w-[520px] lg:min-w-0">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const toc = [
  ['cell', 'The cell and kit'],
  ['how', 'How it works'],
  ['ours', 'What is ours'],
  ['seasons', 'Your microseasons'],
  ['expect', 'What to expect'],
  ['try', 'Try it on screen'],
  ['record', 'Each reading'],
  ['lessons', 'Lessons'],
  ['sensors', 'Sensors'],
  ['term', 'A term'],
  ['safety', 'Safety'],
];

/** Where each lesson can be tried on the page: an activity, or a switch on the model. */
const tryLinks: Record<string, [string, string]> = {
  'lesson-mud-battery': ['#try-clip', 'Try it on screen: clip on the resistor'],
  'lesson-sun-powered': ['#cell', 'Try it on the model: cover the jar'],
  'lesson-best-load': ['#try-load', 'Try it on screen: find the best load'],
  'lesson-uncertainty': ['#try-twins', 'Try it on screen: read twin cells'],
};

/** One picture for each of the four steps: the calendar, the jar as built, the jar being read, and the shared record. */
const STEP_PICTURES = [
  { src: '/images/overview/calendar.jpg', alt: 'The year drawn as a wheel of 72 named seasons' },
  { src: '/images/models/jar-whole.jpg', alt: 'A glass jar of mud under water, wired to a small meter' },
  { src: '/images/models/jar-open-circuit.jpg', alt: 'The same jar cut open, its meter reading 0.60 volts' },
  { src: '/images/overview/observatory.jpg', alt: 'The Observatory, where readings from many places sit side by side' },
];

export default function ClassroomPage() {
  return (
    <main className="ms overflow-x-clip">
      {/* TITLE PAGE */}
      <section className="pt-32 lg:pt-40">
        <Container>
          <div className="flex flex-wrap justify-between gap-4 label pb-10 border-b" style={{ color: 'var(--ink-3)', borderColor: 'var(--rule)' }}>
            <span>A proposed classroom programme · pilot planned for 2027–28 · blueprint v0</span>
            <span>Ages 11–18 · one school year · one jar per group</span>
          </div>
          <div className="grid grid-cols-12 gap-x-6 gap-y-10 pt-12 lg:pt-16">
            <h1 className="col-span-12 lg:col-span-10 display text-[clamp(3.2rem,8vw,8.4rem)] reveal in">
              A living calendar your class builds from its own ground.
            </h1>
            <div className="col-span-12 md:col-span-7 lg:col-span-6">
              <p className="lead text-[clamp(1.3rem,2vw,1.7rem)]" style={{ color: 'var(--ink-2)' }}>
                Each panel is a jar of local mud in which bacteria make a small, measurable current. The class would name its own
                microseasons, read every cell once per season, and share what it measured with the scientists who study these systems.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                <PrimaryLink href="#pilot">Register interest in the pilot</PrimaryLink>
                <TextLink href="#try" className="min-h-[44px]">
                  Try a lesson on screen
                </TextLink>
                <TextLink href="#kit" className="min-h-[44px]">
                  Jump to the kit
                </TextLink>
              </div>
            </div>
            <aside className="col-span-12 md:col-span-4 md:col-start-9 self-end border-t pt-5" style={{ borderColor: 'var(--ink)' }}>
              <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                Status
              </p>
              <p className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                {classroomStatus}
              </p>
            </aside>
          </div>
        </Container>
      </section>

      {/* CONTENTS */}
      <nav aria-label="On this page" className="mt-14 border-y" style={{ borderColor: 'var(--ink)' }}>
        <Container>
          <ol className="flex gap-8 overflow-x-auto py-4 label whitespace-nowrap" style={{ color: 'var(--ink-2)' }}>
            {toc.map(([id, t], i) => (
              <li key={id}>
                <a href={`#${id}`} className="hover:text-[color:var(--ink-2)] transition-colors">
                  <span style={{ color: 'var(--ink-3)' }}>{i + 1}</span>&nbsp; {t}
                </a>
              </li>
            ))}
          </ol>
        </Container>
      </nav>

      {/* THE CELL: the model, then the drawing and the kit */}
      <section id="cell" className="pt-16 lg:pt-24 pb-24 lg:pb-32 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker="The cell"
              title="One panel: a jar of mud and two electrodes."
              intro="Bacteria in the mud break down their food and pass the electrons to the buried electrode. The electrons travel through the wire to the electrode in the water, where oxygen takes them up. The energy comes from the food in the mud."
            />
          </Reveal>
          <JarStage />
        </Container>
      </section>
      <section className="ms-dark py-24 lg:py-32">
        <Container>
          <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-12">
            <Reveal className="col-span-12 min-w-0 lg:col-span-6">
              <p className="label mb-6 flex items-center gap-3" style={{ color: 'var(--bone-2)' }}>
                <span className="inline-block w-8 h-px" style={{ background: 'currentColor' }} />
                The same cell as a drawing
              </p>
              <MudCell />
            </Reveal>
            <Reveal delay={0.1} className="col-span-12 min-w-0 lg:col-span-5 lg:col-start-8 lg:self-center">
              <ol className="mb-8">
                {mudCellParts.map((p) => (
                  <li key={p.n} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-t py-3" style={{ borderColor: 'rgba(255,255,255,.2)' }}>
                    <span className="mono grid h-6 w-6 place-items-center rounded-full border text-[11px]" style={{ borderColor: '#fff' }}>
                      {p.n}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[17px] leading-snug">{p.part}</span>
                      <span className="block text-[14px] leading-relaxed" style={{ color: '#d4d4d4' }}>
                        {p.note}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
              <Fold
                id="kit"
                className="scroll-mt-24"
                title="The kit, per panel"
                note="Eight parts and what each does: jar, mud, two carbon electrodes, wire, one fixed resistor, a meter and a thermometer."
                bodyClassName="!pt-4"
              >
                <Table head={['Part', 'What it does']} rows={kitParts.map((p) => [p.part, p.role])} />
              </Fold>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* HOW */}
      <section id="how" className="py-28 lg:py-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead kicker="How it works" title="Four steps, one school year." />
          </Reveal>
          <ol className="grid md:grid-cols-2 lg:grid-cols-4 border-t" style={{ borderColor: 'var(--ink)' }}>
            {steps.map((s, i) => (
              <Reveal
                as="li"
                key={s.title}
                delay={i * 0.07}
                className={`min-w-0 pt-8 pb-4 lg:pr-8 border-[color:var(--rule)] ${i > 0 ? 'lg:border-l lg:pl-8' : ''} ${i % 2 === 1 ? 'md:border-l md:pl-8' : ''}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...sized(STEP_PICTURES[i].src, '(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw')} alt={STEP_PICTURES[i].alt} width={800} height={600} loading="lazy" decoding="async" className="mb-5 aspect-[4/3] w-full rounded-xl object-cover" style={{ border: '1px solid var(--rule)', background: '#efece6' }} />
                <p className="serif italic text-[32px] leading-none mb-2" style={{ color: 'var(--cyan)' }}>
                  {['i.', 'ii.', 'iii.', 'iv.'][i]}
                </p>
                <Fold className="!border-y-0" title={<span className="display block py-1 text-[clamp(1.8rem,2.4vw,2.2rem)] !leading-[1.05]">{s.title}</span>}>
                  <p className="text-[15px] leading-[1.75]" style={{ color: 'var(--ink-2)' }}>
                    {s.body}
                  </p>
                </Fold>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      {/* BORROWED AND OURS */}
      <section id="ours" className="pb-32 lg:pb-44 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker="What is borrowed, what is ours"
              title="The science is other people’s. The calendar is ours."
              intro="Every measurement and method on this page comes from published research, named where it is used. What this project adds is what the cell is read for."
            />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-14">
            <ol className="col-span-12 min-w-0 lg:col-span-7 grid sm:grid-cols-2 gap-x-8 border-t" style={{ borderColor: 'var(--ink)' }}>
              {ours.map((o, i) => (
                <Reveal as="li" key={o.title} delay={i * 0.06} className="min-w-0 border-b py-7 border-[color:var(--rule)]">
                  <span className="label inline-block rounded-full px-2 py-0.5 mb-4" style={{ background: 'var(--acid)' }}>
                    Ours · {i + 1}
                  </span>
                  <h3 className="display text-[clamp(1.5rem,2.1vw,1.9rem)] !leading-[1.08]">{o.title}</h3>
                  <p className="mt-3 text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                    {o.body}
                  </p>
                </Reveal>
              ))}
            </ol>
            <Reveal className="col-span-12 min-w-0 lg:col-span-4 lg:col-start-9" delay={0.1}>
              <Fold title={`The ${borrowed.length} things borrowed from research`} note="What each is, and whose work it comes from." bodyClassName="!pt-0">
                <dl>
                {borrowed.map((b) => (
                  <div key={b.what} className="border-b py-3 border-[color:var(--rule)]">
                    <dt className="text-[16px] leading-snug">{b.what}</dt>
                    <dd className="mt-1 text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {b.from}
                    </dd>
                  </div>
                ))}
              </dl>
              </Fold>
              <TextLink href="#sources" className="mt-5 min-h-[44px]">
                All {sources.length} sources
              </TextLink>
            </Reveal>
          </div>
          <p className="mt-12 max-w-[70ch] border-l-2 pl-4 text-[15px] leading-[1.7]" style={{ borderColor: 'var(--ink)', color: 'var(--ink-2)' }}>
            {oursCheck}
          </p>
        </Container>
      </section>

      {/* SEASONS: index cards */}
      <section id="seasons" className="pb-32 lg:pb-44 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker="Your microseasons"
              title="Seasons named for what changes where you are."
              intro="The 72 Japanese kō are the model, not the template. A class writes its own: a name, the sign that it has begun, and a prediction for the cells. Three examples of the worksheet, and a blank one to try."
            />
          </Reveal>
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-6 lg:gap-8">
            {localSeasonExamples.map((e, i) => (
              <Reveal key={e.name} delay={i * 0.1}>
                <article className="index-card h-full px-6 pb-7">
                  <div className="h-12 flex items-center justify-between label" style={{ color: 'var(--ink-3)' }}>
                    <span>Microseason {String(i + 1).padStart(2, '0')}</span>
                    <span>Your school</span>
                  </div>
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
                </article>
              </Reveal>
            ))}
            <Reveal delay={0.3}>
              <SeasonCardMaker />
            </Reveal>
          </div>
        </Container>
      </section>

      {/* EXPECT */}
      <section id="expect" className="py-28 lg:py-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker="What to expect"
              title="Small numbers, honestly."
              intro="From published sediment-cell studies. Your class's readings are the point: they will vary, and that variation is what you are measuring."
            />
          </Reveal>
          <div className="mb-16 grid grid-cols-1 gap-x-12 gap-y-12 md:grid-cols-2">
            <Reveal as="figure" className="min-w-0">
              <PowerLadder />
              <figcaption className="mt-4 max-w-[48ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                How little it is. Seven classroom mud cells peaked at 15 to 143 µW (Rumora and others, 2023), hundreds of times short of keeping one small light on; two of the seven gave nothing. Published figures, not ours. The light and the phone are there for scale.
              </figcaption>
            </Reveal>
            <Reveal as="figure" delay={0.1} className="min-w-0">
              <TemperatureStudies />
              <figcaption className="mt-4 max-w-[48ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                Warmer is better only up to a point, and the studies don’t agree on where. Four of the five used laboratory cells; the one mud cell showed no clear change between 20 and 35 °C. Whether a cold week shows in a school jar is not settled.
              </figcaption>
            </Reveal>
          </div>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-5" style={{ listStyle: 'none', padding: 0 }}>
            {cellExpectations.map((e) => (
              <li key={e.label} className="min-w-0 rounded-2xl p-5" style={{ border: '1px solid var(--rule)' }}>
                <p className="label" style={{ color: 'var(--ink-3)' }}>
                  {e.label}
                </p>
                <p className="display mt-3 text-[clamp(1.35rem,2vw,1.8rem)] !leading-[1.08]">{e.value}</p>
              </li>
            ))}
          </ul>
          <Fold className="mt-6" title="Why each of the five figures is what it is" note="One or two sentences for each, with the study it comes from." bodyClassName="!pb-2">
            <dl>
              {cellExpectations.map((e) => (
                <div key={e.label} className="grid grid-cols-12 gap-x-6 gap-y-1 border-b py-5 border-[color:var(--rule)]">
                  <dt className="col-span-12 md:col-span-4 text-[17px] leading-snug">{e.value}</dt>
                  <dd className="col-span-12 md:col-span-8 text-[15px] leading-[1.75]" style={{ color: 'var(--ink-2)' }}>
                    {e.note}
                  </dd>
                </div>
              ))}
            </dl>
          </Fold>
        </Container>
      </section>

      {/* TRY: the lessons on screen */}
      <section id="try" className="pb-28 lg:pb-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker="Try it on screen"
              title="Predict first. Then measure."
              intro="Four short activities from the lessons, with an example cell standing in for the jar. Its numbers are set inside what published studies report, and each activity names the study it follows. They show what the class will do, not what its mud will read."
            />
          </Reveal>
          <Activities />
        </Container>
      </section>

      {/* RECORD: a printed form */}
      <section id="record" className="pb-28 lg:pb-40 scroll-mt-20">
        <Container>
          <div className="grid grid-cols-12 gap-x-6 gap-y-14">
            <div className="col-span-12 lg:col-span-5">
              <div className="lg:sticky lg:top-28">
                <Reveal>
                  <SectionHead
                    kicker="Each reading"
                    title="Eight facts that make a reading comparable."
                    intro="The same short record every time. It follows what good published research reports: a number on its own cannot be compared, a number with its conditions can."
                  />
                </Reveal>
              </div>
            </div>
            <Reveal className="col-span-12 lg:col-span-6 lg:col-start-7" delay={0.1}>
              <div className="index-card px-6 md:px-10 pb-10 rotate-[0.4deg]">
                <div className="h-12 flex items-center justify-between label" style={{ color: 'var(--ink-3)' }}>
                  <span>Reading record</span>
                  <span>Panel no. ___ &nbsp; Kō ___</span>
                </div>
                <ol>
                  {readingRecord.map((f, i) => (
                    <li key={f.field} className="grid grid-cols-[1.8rem_minmax(0,1fr)_auto] gap-x-3 leading-[28px] pt-[14px] first:pt-0">
                      <span className="mono text-[12px]" style={{ color: 'var(--ink-3)' }}>
                        {i + 1}
                      </span>
                      <span className="serif text-[19px]">{f.field}</span>
                      <span className="mono text-[12px]" style={{ color: 'var(--cyan)' }}>
                        {f.unit || ''}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
              <Fold className="mt-8" title="Why each of the eight is recorded" bodyClassName="!pb-2">
                <ol>
                  {readingRecord.map((f, i) => (
                    <li
                      key={f.field}
                      className={`grid grid-cols-[1.8rem_minmax(0,1fr)] gap-x-3 py-3 ${i > 0 ? 'border-t border-[color:var(--rule)]' : ''}`}
                    >
                      <span className="mono text-[12px] pt-1" style={{ color: 'var(--ink-3)' }}>
                        {i + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block serif text-[17px] leading-snug">{f.field}</span>
                        <span className="block text-[14px] leading-relaxed mt-1" style={{ color: 'var(--ink-2)' }}>
                          {f.why}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </Fold>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* LESSONS */}
      <section id="lessons" className="pb-28 lg:pb-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker="Lessons"
              title="Four lessons, written out in full."
              intro="Each has a goal, a materials list, timed steps, a prediction to make before measuring and a short quiz with answers. Open one to teach from it, or try it on screen first."
            />
          </Reveal>
          <ul className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {classroomLessons.map((l, n) => (
              <li key={l.slug} id={l.slug} className="border-b scroll-mt-24" style={{ borderColor: 'var(--rule)' }}>
                <details className="group/lesson">
                  <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden grid grid-cols-12 gap-x-4 lg:gap-x-6 gap-y-2 py-8 items-baseline min-h-[44px]">
                    <span className="col-span-12 md:col-span-5 serif text-[clamp(1.5rem,2.2vw,2rem)] leading-tight transition-colors duration-300 group-hover/lesson:text-[color:var(--ink-2)]">
                      <span className="mono text-[13px] mr-3 align-middle" style={{ color: 'var(--cyan)' }}>
                        {n + 1}
                      </span>
                      {l.title}
                    </span>
                    <span className="col-span-6 md:col-span-2 label" style={{ color: 'var(--ink-3)' }}>
                      Ages {l.ages}
                    </span>
                    <span className="col-span-6 md:col-span-1 label" style={{ color: 'var(--ink-3)' }}>
                      {l.minutes} min
                    </span>
                    <span className="col-span-12 md:col-span-4 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {l.use}
                      <span className="block label mt-3 whitespace-nowrap" style={{ color: 'var(--cyan)' }}>
                        <span className="group-open/lesson:hidden">Open the lesson +</span>
                        <span className="hidden group-open/lesson:inline">Close the lesson −</span>
                      </span>
                    </span>
                  </summary>
                  <div className="grid grid-cols-12 gap-x-4 lg:gap-x-6 gap-y-10 pb-14">
                    <div className="col-span-12 md:col-span-5 min-w-0 space-y-10">
                      <div>
                        <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                          Goal
                        </p>
                        <p className="lead text-[clamp(1.15rem,1.6vw,1.35rem)]">{l.goal}</p>
                        {tryLinks[l.slug] && (
                          <a href={tryLinks[l.slug][0]} className="label mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-black" style={{ background: 'var(--acid)' }}>
                            {tryLinks[l.slug][1]}
                          </a>
                        )}
                      </div>
                      <div>
                        <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                          You need
                        </p>
                        <ul className="space-y-2 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                          {l.materials.map((m) => (
                            <li key={m} className="pl-4 relative before:content-['–'] before:absolute before:left-0">
                              {m}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="index-card px-6 py-6">
                        <p className="label mb-3" style={{ color: 'var(--signal)' }}>
                          Predict first
                        </p>
                        <p className="serif text-[18px] leading-snug">{l.prediction.ask}</p>
                        <details className="mt-4">
                          <summary className="label cursor-pointer min-h-[44px] inline-flex items-center" style={{ color: 'var(--cyan)' }}>
                            What usually happens
                          </summary>
                          <p className="mt-2 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                            {l.prediction.answer}
                          </p>
                        </details>
                      </div>
                    </div>
                    <div className="col-span-12 md:col-span-7 min-w-0 space-y-10">
                      <div>
                        <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                          Steps
                        </p>
                        <ol className="space-y-4">
                          {l.steps.map((st, i) => (
                            <li key={i} className="grid grid-cols-[1.8rem_1fr] gap-x-3 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                              <span className="mono text-[12px] pt-1" style={{ color: 'var(--ink-3)' }}>
                                {i + 1}
                              </span>
                              <span>{st}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                      <div>
                        <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                          Quiz
                        </p>
                        <ol className="border-t" style={{ borderColor: 'var(--rule)' }}>
                          {l.quiz.map((item, i) => (
                            <li key={item.q} className="border-b py-4" style={{ borderColor: 'var(--rule)' }}>
                              <p className="serif text-[18px] leading-snug">
                                <span className="mono text-[12px] mr-3" style={{ color: 'var(--ink-3)' }}>
                                  {i + 1}
                                </span>
                                {item.q}
                              </p>
                              <details className="mt-1">
                                <summary className="label cursor-pointer min-h-[44px] inline-flex items-center" style={{ color: 'var(--cyan)' }}>
                                  Answer
                                </summary>
                                <p className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                                  {item.a}
                                </p>
                              </details>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* SENSORS */}
      <section id="sensors" className="ms-dark py-28 lg:py-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              dark
              kicker="Sensors a class could add"
              title="Between reading days, let the jar keep its own diary."
              intro="A meter and a thermometer are all the programme needs. For a class that wants more, a small computer beside the jar can note the voltage every hour, with the mud’s temperature and the light, and hand the class a file to explore."
            />
          </Reveal>
          <p className="mb-14 max-w-[60ch] border-l-2 pl-4 text-[15px] leading-[1.7]" style={{ borderColor: 'var(--acid)', color: '#d4d4d4' }}>
            {sensorStatus}
          </p>
          <LoggerPlanner sensors={sensorIdeas} />

          <div className="mt-20 grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-12">
            <div className="col-span-12 min-w-0 lg:col-span-7">
              <p className="label mb-4" style={{ color: 'var(--bone-2)' }}>
                {sensorIdeas.length} ideas, simplest first
              </p>
              <FoldList>
                {sensorIdeas.map((s) => (
                  <Fold
                    key={s.id}
                    id={`sensor-${s.id}`}
                    className="scroll-mt-24"
                    title={
                      <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                        <span className="text-[clamp(1.25rem,1.8vw,1.5rem)] leading-tight" style={{ letterSpacing: '-0.02em' }}>
                          {s.title}
                        </span>
                        <span className="label whitespace-nowrap" style={{ color: s.level === 'Start here' ? 'var(--acid)' : 'var(--bone-2)' }}>
                          {s.level}
                        </span>
                      </span>
                    }
                    note={s.measures}
                  >
                    <dl className="grid gap-x-8 gap-y-4 text-[15px] leading-[1.7] md:grid-cols-[8rem_minmax(0,1fr)]" style={{ color: '#d4d4d4' }}>
                      <dt className="label pt-1" style={{ color: 'var(--bone-2)' }}>The part</dt>
                      <dd className="min-w-0">{s.part}</dd>
                      <dt className="label pt-1" style={{ color: 'var(--bone-2)' }}>What it lets you ask</dt>
                      <dd className="min-w-0">{s.why}</dd>
                      <dt className="label pt-1" style={{ color: 'var(--bone-2)' }}>Watch out</dt>
                      <dd className="min-w-0">{s.watch}</dd>
                      <dt className="label pt-1" style={{ color: 'var(--bone-2)' }}>It follows</dt>
                      <dd className="min-w-0">{s.after ?? 'No study stands behind this one. It is our own suggestion.'}</dd>
                    </dl>
                  </Fold>
                ))}
              </FoldList>
            </div>
            <div className="col-span-12 min-w-0 lg:col-span-4 lg:col-start-9">
              <p className="label mb-4" style={{ color: 'var(--bone-2)' }}>
                Before anything is wired
              </p>
              <ul>
                {sensorNotes.map((n, i) => (
                  <li key={n} className="grid grid-cols-[1.8rem_minmax(0,1fr)] gap-x-3 border-t py-4 text-[15px] leading-[1.7]" style={{ borderColor: 'rgba(255,255,255,.2)', color: '#d4d4d4' }}>
                    <span className="mono text-[12px] pt-1" style={{ color: 'var(--bone-2)' }}>
                      {i + 1}
                    </span>
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      {/* TERM */}
      <section id="term" className="pt-28 lg:pt-40 pb-28 lg:pb-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead kicker="A term" title="From building to sharing." />
          </Reveal>
          <Reveal>
            <FoldList>
              {termPlan.map((r) => (
                <Fold
                  key={r.when}
                  title={
                    <span className="grid gap-x-6 gap-y-1 py-2 md:grid-cols-[11rem_minmax(0,1fr)] md:items-baseline">
                      <span className="label" style={{ color: 'var(--cyan)' }}>
                        {r.when}
                      </span>
                      <span className="display text-[clamp(1.7rem,2.4vw,2.2rem)] !leading-[1.05]">{r.focus}</span>
                    </span>
                  }
                >
                  <div className="grid gap-x-10 gap-y-4 md:grid-cols-2 md:pl-[12.5rem]">
                    <p className="min-w-0 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {r.activity}
                    </p>
                    <p className="min-w-0 serif italic text-[17px] leading-snug">{r.outcome}</p>
                  </div>
                </Fold>
              ))}
            </FoldList>
          </Reveal>
        </Container>
      </section>

      {/* QUESTIONS, beside a plate */}
      <section className="pb-28 lg:pb-40">
        <Container>
          <div className="grid grid-cols-12 gap-x-6 gap-y-14">
            <Reveal className="col-span-12 md:col-span-5 lg:col-span-4">
              <Plate plate={plates.gelidium} no="8" sizes="(min-width: 1024px) 30vw, 100vw" />
            </Reveal>
            <div className="col-span-12 md:col-span-7 lg:col-span-7 lg:col-start-6">
              <Reveal>
                <SectionHead kicker="Questions" title="What a class can find out." />
              </Reveal>
              <ul>
                {questions.map((q, i) => (
                  <Reveal as="li" key={q} delay={i * 0.06} className="py-7 border-t border-[color:var(--rule)]">
                    <span className="lead text-[clamp(1.4rem,2.2vw,1.95rem)]">{q}</span>
                  </Reveal>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      {/* SAFETY */}
      <section id="safety" className="pb-28 lg:pb-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead kicker="Safety" title="Mud, handled carefully." />
          </Reveal>
          <div className="grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...sized('/images/models/jar-covered.jpg', '(min-width: 1024px) 33vw, 100vw')} alt="The jar with its lid on and a cover over it" width={1000} height={799} loading="lazy" decoding="async" className="aspect-[4/3] w-full min-w-0 rounded-2xl object-cover" style={{ border: '1px solid var(--rule)', background: '#efece6' }} />
          <ul className="grid min-w-0 sm:grid-cols-2 border-t" style={{ borderColor: 'var(--ink)' }}>
            {safety.map((s, i) => (
              <li
                key={s}
                className={`pt-6 pb-8 pr-6 text-[15px] leading-[1.7] border-[color:var(--rule)] ${i % 2 === 1 ? 'sm:border-l sm:pl-6' : ''}`}
                style={{ color: 'var(--ink-2)' }}
              >
                <span className="block label mb-5" style={{ color: 'var(--ink-3)' }}>
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ul>
          </div>
        </Container>
      </section>

      {/* FULL CALENDAR */}
      <section id="pilot" className="ms-dark py-28 lg:py-36 scroll-mt-20">
        <Container>
          <div className="grid grid-cols-12 gap-6 items-end">
            <div className="col-span-12 lg:col-span-8">
              <p className="label mb-8" style={{ color: 'var(--bone-2)' }}>
                Pilot it with your class · 2027–28
              </p>
              <h2 className="display text-[clamp(2.6rem,5.6vw,5.4rem)]">Classroom readings would be the calendar&rsquo;s first measured values.</h2>
              <p className="mt-8 max-w-[56ch] text-[16px] leading-relaxed" style={{ color: '#d4d4d4' }}>
                A few schools will build cells from their own mud, teach the four lessons above, and send in a reading every microseason.
                We help with the kit and the record, and revise this blueprint with the teachers who used it. To take part, email us with
                your school, your students&rsquo; ages and roughly where your ground is.
              </p>
              <p className="mt-5 max-w-[56ch] text-[16px] leading-relaxed" style={{ color: '#d4d4d4' }}>
                The classroom panels use the same spec as the full calendar&rsquo;s digital twin, where every number is marked as design,
                literature, vendor, assumed or measured.
              </p>
            </div>
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-5 lg:items-end">
              <PrimaryLink href={PILOT_MAIL} tone="bone">
                Interested in piloting it? Get in touch
              </PrimaryLink>
              <a href={PILOT_MAIL} className="label normal-case tracking-normal link-u [overflow-wrap:anywhere]" style={{ color: 'var(--bone-2)' }}>
                {CONTACT}
              </a>
              <TextLink href="/installation" className="min-h-[44px]">
                See the digital twin
              </TextLink>
            </div>
          </div>
        </Container>
      </section>

      {/* SOURCES */}
      <section className="py-20">
        <Container>
          <Fold id="sources" className="scroll-mt-24" title={`All ${sources.length} sources`} note="Each with what this page takes from it and how much of it was read. Where only a title was read, only the title is relied on.">
            <ol className="max-w-[86ch] text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              {sources.map((s, i) => (
                <li key={s.doi ?? s.cite} className={`py-4 ${i > 0 ? 'border-t border-[color:var(--rule)]' : ''}`}>
                  <p>
                    {s.cite}{' '}
                    {s.doi ? (
                      <a href={`https://doi.org/${s.doi}`} className="mono text-[12px] link-u [overflow-wrap:anywhere]">
                        doi:{s.doi}
                      </a>
                    ) : (
                      <span className="mono text-[12px]">no DOI found</span>
                    )}
                  </p>
                  <p className="mt-1" style={{ color: 'var(--ink)' }}>
                    {s.gives}
                  </p>
                  <p className="label mt-1" style={{ color: 'var(--ink-3)' }}>
                    Read: {s.read}
                  </p>
                </li>
              ))}
            </ol>
          </Fold>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
