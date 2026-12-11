/**
 * /classroom — the classroom edition of the calendar: a class builds mud cells
 * from its own ground, names its own microseasons and reads the cells once per
 * microseason, sending the readings to an open record. Every sentence and
 * number lives in src/data/classroom.ts (tested there); this file only lays it
 * out, in the almanac design shared with the home page.
 */
import type { Metadata } from 'next';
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
            <span>Microseasons · classroom edition · blueprint v0</span>
            <span>Ages 11–18 · one school year · one jar per group</span>
          </div>
          <div className="grid grid-cols-12 gap-x-6 gap-y-10 pt-12 lg:pt-16">
            <h1 className="col-span-12 lg:col-span-10 display text-[clamp(3.2rem,8vw,8.4rem)] reveal in">
              A living calendar your class builds from its own ground.
            </h1>
            <div className="col-span-12 md:col-span-7 lg:col-span-6">
              <p className="lead text-[clamp(1.3rem,2vw,1.7rem)]" style={{ color: 'var(--ink-2)' }}>
                Each panel is a jar of local mud in which bacteria make a small, measurable current. The class names its own
                microseasons, reads every cell once per season, and shares what it measured with the scientists who study these systems.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                <PrimaryLink href="https://messai.io/collaborate">Pilot it with your class</PrimaryLink>
                <TextLink href="#kit">Jump to the kit</TextLink>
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
                className={`pt-8 pb-10 lg:pr-8 border-[color:var(--rule)] ${i > 0 ? 'lg:border-l lg:pl-8' : ''} ${i % 2 === 1 ? 'md:border-l md:pl-8' : ''}`}
              >
                <p className="serif italic text-[44px] leading-none mb-10" style={{ color: 'var(--cyan)' }}>
                  {['i.', 'ii.', 'iii.', 'iv.'][i]}
                </p>
                <h3 className="display text-[clamp(1.8rem,2.4vw,2.2rem)] !leading-[1.05] mb-5">{s.title}</h3>
                <p className="text-[15px] leading-[1.75]" style={{ color: 'var(--ink-2)' }}>
                  {s.body}
                </p>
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
            <Reveal delay={0.1} className="col-span-12 lg:col-span-6">
              <div id="kit" className="scroll-mt-24">
                <p className="label mb-6" style={{ color: 'var(--bone-2)' }}>
                  The kit, per panel
                </p>
                <Table head={['Part', 'What it does']} rows={kitParts.map((p) => [p.part, p.role])} />
              </div>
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
                    intro="The same short record every time. It mirrors what MESSAI asks of published research: a number on its own cannot be compared, a number with its conditions can."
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
                    <li key={f.field} className="grid grid-cols-[1.8rem_1fr_auto] gap-x-3 leading-[28px] pt-[28px] first:pt-0">
                      <span className="mono text-[12px]" style={{ color: 'var(--ink-3)' }}>
                        {i + 1}
                      </span>
                      <span>
                        <span className="serif text-[19px]">{f.field}</span>
                        <span className="block text-[14px] leading-[28px]" style={{ color: 'var(--ink-2)' }}>
                          {f.why}
                        </span>
                      </span>
                      <span className="mono text-[12px]" style={{ color: 'var(--cyan)' }}>
                        {f.unit || ''}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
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
              title="Taught with MESSAI’s open lessons."
              intro="Free lessons at messai.io, each with a model to explore, a prediction to make and a short quiz."
            />
          </Reveal>
          <ul className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {classroomLessons.map((l) => (
              <li key={l.title} className="border-b" style={{ borderColor: 'var(--rule)' }}>
                <a href={l.href} className="group grid grid-cols-12 gap-x-6 gap-y-2 py-8 items-baseline">
                  <span className="col-span-12 md:col-span-5 serif text-[clamp(1.5rem,2.2vw,2rem)] leading-tight transition-colors duration-300 group-hover:text-[color:var(--ink-2)]">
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
                  </span>
                </a>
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
          <ol>
            {termPlan.map((r, i) => (
              <Reveal
                as="li"
                key={r.when}
                delay={i * 0.05}
                className={`grid grid-cols-12 gap-x-6 gap-y-3 py-9 border-t ${i === 0 ? 'border-[color:var(--ink)]' : 'border-[color:var(--rule)]'}`}
              >
                <p className="col-span-12 md:col-span-2 label pt-2" style={{ color: 'var(--cyan)' }}>
                  {r.when}
                </p>
                <h3 className="col-span-12 md:col-span-4 display text-[clamp(1.7rem,2.4vw,2.2rem)] !leading-[1.05]">{r.focus}</h3>
                <p className="col-span-12 md:col-span-3 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                  {r.activity}
                </p>
                <p className="col-span-12 md:col-span-3 serif italic text-[17px] leading-snug">{r.outcome}</p>
              </Reveal>
            ))}
          </ol>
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
      <section id="full" className="ms-dark py-28 lg:py-36">
        <Container>
          <div className="grid grid-cols-12 gap-6 items-end">
            <div className="col-span-12 lg:col-span-8">
              <p className="label mb-8" style={{ color: 'var(--bone-2)' }}>
                Part of the 72-panel calendar
              </p>
              <h2 className="display text-[clamp(2.6rem,5.6vw,5.4rem)]">Classroom readings would be its first measured values.</h2>
              <p className="mt-8 max-w-[56ch] text-[16px] leading-relaxed" style={{ color: '#d4d4d4' }}>
                The classroom panels use the same spec as the full calendar&rsquo;s digital twin, where every number is marked as design,
                literature, vendor, assumed or measured.
              </p>
            </div>
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-5 lg:items-end">
              <PrimaryLink href="https://messai.io/collaborate" tone="bone">
                Interested in piloting it? Get in touch
              </PrimaryLink>
              <TextLink href="/installation">See the digital twin</TextLink>
            </div>
          </div>
        </Container>
      </section>

      {/* SOURCES */}
      <section className="py-20">
        <Container>
          <div className="grid grid-cols-12 gap-6">
            <p className="col-span-12 lg:col-span-3 label" style={{ color: 'var(--ink-3)' }}>
              Sources
            </p>
            <ol className="col-span-12 lg:col-span-9 space-y-3 text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              {sources.map((s) => (
                <li key={s.doi}>
                  {s.cite}{' '}
                  <a href={`https://doi.org/${s.doi}`} className="mono text-[12px] link-u">
                    doi:{s.doi}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
