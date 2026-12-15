/**
 * /classroom — the classroom edition of the calendar: a class builds mud cells
 * from its own ground, names its own microseasons and reads the cells once per
 * microseason, sharing the readings in an open record. The lessons are written
 * out in full here; the pilot contact is an email to the project. Every sentence and
 * number lives in src/data/classroom.ts (tested there); this file only lays it
 * out, in the almanac design shared with the home page.
 */
import type { Metadata } from 'next';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { MudCell } from '@/components/Commons/MudCell';
import { Plate } from '@/components/Commons/Plate';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import {
  cellExpectations,
  classroomLessons,
  classroomStatus,
  kitParts,
  localSeasonExamples,
  questions,
  readingRecord,
  safety,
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
  ['how', 'How it works'],
  ['seasons', 'Your microseasons'],
  ['cell', 'The cell and kit'],
  ['expect', 'What to expect'],
  ['record', 'Each reading'],
  ['lessons', 'Lessons'],
  ['term', 'A term'],
  ['safety', 'Safety'],
];

const tilt = ['-rotate-[1deg]', 'rotate-[0.7deg] md:translate-y-8', '-rotate-[0.5deg] md:translate-y-2'];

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
                <TextLink href="#lessons" className="min-h-[44px]">
                  Read the sample lessons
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
        <Container className="mt-20 lg:mt-24">
          <div className="relative aspect-[4/3] md:aspect-[21/9] drift-wrap overflow-hidden">
            <Plate plate={plates.cystoseira} no="7" cover priority sizes="(min-width: 1400px) 1320px, 100vw" />
          </div>
        </Container>
      </section>

      {/* CONTENTS */}
      <nav aria-label="On this page" className="mt-20 border-y" style={{ borderColor: 'var(--ink)' }}>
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
                <p className="serif italic text-[44px] leading-none mb-4 lg:mb-8" style={{ color: 'var(--cyan)' }}>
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

      {/* SEASONS: index cards */}
      <section id="seasons" className="pb-32 lg:pb-44 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker="Your microseasons"
              title="Seasons named for what changes where you are."
              intro="The 72 Japanese kō are the model, not the template. A class writes its own: a name, the sign that it has begun, and a prediction for the cells. These are examples of the worksheet, not a list to copy."
            />
          </Reveal>
          <div className="grid md:grid-cols-3 gap-10 lg:gap-14 px-2">
            {localSeasonExamples.map((e, i) => (
              <Reveal key={e.name} delay={i * 0.1}>
                <article className={`index-card ${tilt[i]} px-6 pb-7`}>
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
          </div>
        </Container>
      </section>

      {/* CELL + KIT */}
      <section id="cell" className="ms-dark py-28 lg:py-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              dark
              kicker="The cell"
              title="One panel: a jar of mud and two electrodes."
              intro="Bacteria in the mud break down their food and pass the electrons to the buried electrode. The electrons travel through the wire to the electrode in the water, where oxygen takes them up. The energy comes from the food in the mud."
            />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-6 gap-y-14">
            <Reveal className="col-span-12 lg:col-span-6">
              <MudCell />
              <p className="label mt-4" style={{ color: 'var(--bone-2)' }}>
                Drawn as a blueprint. Blueprints were cyanotypes too.
              </p>
            </Reveal>
            <Reveal delay={0.1} className="col-span-12 min-w-0 lg:col-span-6">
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
          <div className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {cellExpectations.map((e, i) => (
              <Reveal key={e.label} delay={i * 0.05} className="grid grid-cols-12 gap-x-6 gap-y-2 py-8 border-b border-[color:var(--rule)]">
                <p className="col-span-12 md:col-span-3 label pt-3" style={{ color: 'var(--ink-3)' }}>
                  {e.label}
                </p>
                <p className="col-span-12 md:col-span-4 display text-[clamp(1.9rem,3vw,2.7rem)] !leading-[1.05]">{e.value}</p>
                <p className="col-span-12 md:col-span-5 text-[15px] leading-[1.75] md:pt-1" style={{ color: 'var(--ink-2)' }}>
                  {e.note}
                </p>
              </Reveal>
            ))}
          </div>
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
              intro="Each has a goal, a materials list, timed steps, a prediction to make before measuring and a short quiz with answers. Open one to teach from it."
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

      {/* TERM */}
      <section id="term" className="pb-28 lg:pb-40 scroll-mt-20">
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
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 border-t" style={{ borderColor: 'var(--ink)' }}>
            {safety.map((s, i) => (
              <li
                key={s}
                className={`pt-6 pb-8 pr-6 text-[15px] leading-[1.7] border-[color:var(--rule)] ${i > 0 ? 'lg:border-l lg:pl-6' : ''}`}
                style={{ color: 'var(--ink-2)' }}
              >
                <span className="block label mb-5" style={{ color: 'var(--ink-3)' }}>
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ul>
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
          <Fold title="Sources" note="Four published studies: Reimers 2001, Bond 2002, Logan 2006, Tender 2008.">
            <ol className="max-w-[80ch] space-y-3 text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              {sources.map((s) => (
                <li key={s.doi}>
                  {s.cite}{' '}
                  <a href={`https://doi.org/${s.doi}`} className="mono text-[12px] link-u [overflow-wrap:anywhere]">
                    doi:{s.doi}
                  </a>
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
