/**
 * /classroom — the classroom edition of the calendar: a class builds mud cells
 * from its own ground, names its own microseasons and reads the cells once per
 * microseason, sending the readings to an open record. Every sentence and
 * number lives in src/data/classroom.ts (tested there); this file only lays it
 * out, in the commons design system shared with the home page.
 */
import type { Metadata } from 'next';
import { MudCell } from '@/components/Commons/MudCell';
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

export const metadata: Metadata = {
  title: 'Classroom edition | Microseasons',
  description:
    'A living calendar a class builds from its own ground: mud cells read once per local microseason, with the readings shared in an open record.',
};

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto -mx-6 px-6 md:mx-0 md:px-0">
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
  ['cell', 'The cell'],
  ['expect', 'What to expect'],
  ['record', 'Each reading'],
  ['lessons', 'Lessons'],
  ['term', 'A term'],
  ['safety', 'Safety'],
];

export default function ClassroomPage() {
  return (
    <main className="ms overflow-x-clip">
      {/* HERO */}
      <section className="grain pt-28 lg:pt-36 pb-20 lg:pb-28">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-4 pb-10 lg:pb-14 border-b" style={{ borderColor: 'var(--rule)' }}>
            <p className="label" style={{ color: 'var(--ink-3)' }}>
              Microseasons · classroom edition · blueprint v0
            </p>
            <p className="label inline-flex items-center gap-2" style={{ color: 'var(--ink-2)' }}>
              <span className="pulse inline-block w-2 h-2" style={{ background: 'var(--signal)' }} />
              Ages 11–18 · one school year · one jar per group
            </p>
          </div>
          <div className="grid grid-cols-12 gap-x-6 gap-y-12 pt-12 lg:pt-16">
            <div className="col-span-12 lg:col-span-9 rise">
              <h1 className="display text-[clamp(3.2rem,7.6vw,7.8rem)]">
                A living calendar your class builds from its{' '}
                <em className="italic" style={{ color: 'var(--signal)' }}>
                  own ground.
                </em>
              </h1>
            </div>
            <div className="col-span-12 lg:col-span-7">
              <p className="font-serif text-[clamp(1.3rem,2vw,1.7rem)] leading-[1.35]" style={{ color: 'var(--ink-2)' }}>
                Each panel is a jar of local mud in which bacteria make a small, measurable current. The class names its own microseasons, reads
                every cell once per season, and shares what it measured with the scientists who study these systems.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                <PrimaryLink href="https://messai.io/collaborate">Pilot it with your class</PrimaryLink>
                <TextLink href="#kit">Jump to the kit</TextLink>
              </div>
            </div>
            <aside className="col-span-12 lg:col-span-4 lg:col-start-9 self-end border-t pt-6" style={{ borderColor: 'var(--signal)' }}>
              <p className="label mb-3" style={{ color: 'var(--signal)' }}>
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
      <nav aria-label="On this page" className="border-y" style={{ borderColor: 'var(--ink)' }}>
        <Container>
          <ol className="flex gap-8 overflow-x-auto py-4 label whitespace-nowrap" style={{ color: 'var(--ink-2)' }}>
            {toc.map(([id, t], i) => (
              <li key={id}>
                <a href={`#${id}`} className="link-u">
                  <span style={{ color: 'var(--signal)' }}>{String(i + 1).padStart(2, '0')}</span> {t}
                </a>
              </li>
            ))}
          </ol>
        </Container>
      </nav>

      {/* HOW */}
      <section id="how" className="py-28 lg:py-36 scroll-mt-20">
        <Container>
          <SectionHead index="01" label="How it works" title={<>Four steps, <em className="italic">one school year.</em></>} />
          <ol className="grid md:grid-cols-2 lg:grid-cols-4 border-t" style={{ borderColor: 'var(--ink)' }}>
            {steps.map((s, i) => (
              <li
                key={s.title}
                className={`pt-8 pb-10 lg:pr-8 ${i > 0 ? 'lg:border-l lg:pl-8' : ''} ${i % 2 === 1 ? 'md:border-l md:pl-8' : ''}`}
                style={{ borderColor: 'var(--rule)' }}
              >
                <p className="display text-[64px] mb-8" style={{ color: 'var(--signal)' }}>
                  {i + 1}
                </p>
                <h3 className="font-serif text-[26px] leading-tight mb-4">{s.title}</h3>
                <p className="text-[15px] leading-[1.65]" style={{ color: 'var(--ink-2)' }}>
                  {s.body}
                </p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* SEASONS */}
      <section id="seasons" className="pb-28 lg:pb-36 scroll-mt-20">
        <Container>
          <SectionHead
            index="02"
            label="Your microseasons"
            title={<>Seasons named for what changes <em className="italic">where you are.</em></>}
            intro="The 72 Japanese kō are the model, not the template. A class writes its own: a name, the sign that it has begun, and a prediction for the cells. These are examples of the worksheet, not a list to copy."
          />
          <div className="grid md:grid-cols-3 gap-px" style={{ background: 'var(--rule)' }}>
            {localSeasonExamples.map((e, i) => (
              <article key={e.name} className="p-8 lg:p-10 flex flex-col" style={{ background: 'var(--paper)' }}>
                <p className="label mb-12" style={{ color: 'var(--ink-3)' }}>
                  Worksheet · season {String(i + 1).padStart(2, '0')}
                </p>
                <h3 className="font-serif text-[30px] leading-[1.1] mb-8">{e.name}</h3>
                <dl className="mt-auto space-y-4 text-[15px]">
                  <div>
                    <dt className="label mb-1" style={{ color: 'var(--ink-3)' }}>
                      How you know it began
                    </dt>
                    <dd style={{ color: 'var(--ink-2)' }}>{e.signal}</dd>
                  </div>
                  <div>
                    <dt className="label mb-1" style={{ color: 'var(--signal)' }}>
                      What the class predicts
                    </dt>
                    <dd style={{ color: 'var(--ink-2)' }}>{e.prediction}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* CELL + KIT */}
      <section id="cell" className="ms-dark grain py-28 lg:py-36 scroll-mt-20">
        <Container>
          <SectionHead
            dark
            index="03"
            label="The cell"
            title={<>One panel: a jar of mud and <em className="italic" style={{ color: 'var(--signal)' }}>two electrodes.</em></>}
            intro="Bacteria in the mud break down their food and pass the electrons to the buried electrode. The electrons travel through the wire to the electrode in the water, where oxygen takes them up. The energy comes from the food in the mud."
          />
          <div className="grid grid-cols-12 gap-x-6 gap-y-14">
            <div className="col-span-12 lg:col-span-6">
              <MudCell />
            </div>
            <div id="kit" className="col-span-12 lg:col-span-6 scroll-mt-24">
              <p className="label mb-6" style={{ color: '#a89c8c' }}>
                The kit · per panel
              </p>
              <Table head={['Part', 'What it does']} rows={kitParts.map((p) => [p.part, p.role])} />
            </div>
          </div>
        </Container>
      </section>

      {/* EXPECT */}
      <section id="expect" className="py-28 lg:py-36 scroll-mt-20">
        <Container>
          <SectionHead
            index="04"
            label="What to expect"
            title={<>Small numbers, <em className="italic">honestly.</em></>}
            intro="From published sediment-cell studies. Your class's readings are the point: they will vary, and that variation is what you are measuring."
          />
          <div className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {cellExpectations.map((e) => (
              <div key={e.label} className="grid grid-cols-12 gap-x-6 gap-y-2 py-8 border-b" style={{ borderColor: 'var(--rule)' }}>
                <p className="col-span-12 md:col-span-3 label pt-2" style={{ color: 'var(--ink-3)' }}>
                  {e.label}
                </p>
                <p className="col-span-12 md:col-span-4 display text-[clamp(1.9rem,3vw,2.6rem)]">{e.value}</p>
                <p className="col-span-12 md:col-span-5 text-[15px] leading-[1.65]" style={{ color: 'var(--ink-2)' }}>
                  {e.note}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* RECORD */}
      <section id="record" className="pb-28 lg:pb-36 scroll-mt-20">
        <Container>
          <SectionHead
            index="05"
            label="Each reading"
            title={<>Eight facts that make a reading <em className="italic">comparable.</em></>}
            intro="The same short record every time. It mirrors what MESSAI asks of published research: a number on its own cannot be compared, a number with its conditions can."
          />
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px" style={{ background: 'var(--rule)' }}>
            {readingRecord.map((f, i) => (
              <li key={f.field} className="p-6 lg:p-8 flex flex-col min-h-[220px]" style={{ background: 'var(--paper)' }}>
                <div className="flex items-baseline justify-between mb-8">
                  <span className="label" style={{ color: 'var(--signal)' }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="mono text-[13px]" style={{ color: 'var(--ink-3)' }}>
                    {f.unit || '—'}
                  </span>
                </div>
                <h3 className="font-serif text-[22px] leading-tight mb-3">{f.field}</h3>
                <p className="text-[14px] leading-relaxed mt-auto" style={{ color: 'var(--ink-2)' }}>
                  {f.why}
                </p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* LESSONS */}
      <section id="lessons" className="pb-28 lg:pb-36 scroll-mt-20">
        <Container>
          <SectionHead
            index="06"
            label="Lessons"
            title={<>Taught with MESSAI&rsquo;s <em className="italic">open lessons.</em></>}
            intro="Free lessons at messai.io, each with a model to explore, a prediction to make and a short quiz."
          />
          <ul className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {classroomLessons.map((l) => (
              <li key={l.title} className="border-b" style={{ borderColor: 'var(--rule)' }}>
                <a href={l.href} className="group grid grid-cols-12 gap-x-6 gap-y-2 py-7 items-baseline">
                  <span className="col-span-12 md:col-span-4 font-serif text-[26px] leading-tight">
                    <span className="link-u">{l.title}</span>
                  </span>
                  <span className="col-span-6 md:col-span-2 label" style={{ color: 'var(--ink-3)' }}>
                    Ages {l.ages}
                  </span>
                  <span className="col-span-6 md:col-span-1 label" style={{ color: 'var(--ink-3)' }}>
                    {l.minutes} min
                  </span>
                  <span className="col-span-12 md:col-span-5 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                    {l.use}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* TERM */}
      <section id="term" className="pb-28 lg:pb-36 scroll-mt-20">
        <Container>
          <SectionHead index="07" label="A term" title={<>From building <em className="italic">to sharing.</em></>} />
          <ol className="relative">
            {termPlan.map((r, i) => (
              <li key={r.when} className="grid grid-cols-12 gap-x-6 gap-y-3 py-8 border-t" style={{ borderColor: i === 0 ? 'var(--ink)' : 'var(--rule)' }}>
                <p className="col-span-12 md:col-span-3 label pt-2" style={{ color: 'var(--signal)' }}>
                  {r.when}
                </p>
                <h3 className="col-span-12 md:col-span-3 font-serif text-[26px] leading-tight">{r.focus}</h3>
                <p className="col-span-12 md:col-span-3 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                  {r.activity}
                </p>
                <p className="col-span-12 md:col-span-3 text-[15px] leading-relaxed italic font-serif" style={{ color: 'var(--ink)' }}>
                  {r.outcome}
                </p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* QUESTIONS */}
      <section className="ms-dark grain py-28 lg:py-36">
        <Container>
          <SectionHead dark index="08" label="Questions" title={<>What a class <em className="italic" style={{ color: 'var(--signal)' }}>can find out.</em></>} />
          <ul className="grid md:grid-cols-2 gap-x-16">
            {questions.map((q, i) => (
              <li key={q} className="py-8 border-t flex gap-6" style={{ borderColor: '#3a3229' }}>
                <span className="label pt-3" style={{ color: 'var(--signal)' }}>
                  Q{i + 1}
                </span>
                <span className="font-serif text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.2]">{q}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* SAFETY */}
      <section id="safety" className="py-28 lg:py-36 scroll-mt-20">
        <Container>
          <SectionHead index="09" label="Safety" title={<>Mud, <em className="italic">handled carefully.</em></>} />
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 border-t" style={{ borderColor: 'var(--ink)' }}>
            {safety.map((s, i) => (
              <li
                key={s}
                className={`pt-6 pb-8 pr-6 text-[15px] leading-[1.65] ${i > 0 ? 'lg:border-l lg:pl-6' : ''}`}
                style={{ borderColor: 'var(--rule)', color: 'var(--ink-2)' }}
              >
                <span className="block label mb-4" style={{ color: 'var(--signal)' }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                {s}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* FULL CALENDAR + SOURCES */}
      <section id="full" className="pb-28 lg:pb-36">
        <Container>
          <div className="grid grid-cols-12 gap-6 items-end p-8 md:p-14 lg:p-20" style={{ background: 'var(--signal)', color: 'var(--paper)' }}>
            <div className="col-span-12 lg:col-span-8">
              <p className="label mb-8" style={{ opacity: 0.85 }}>
                Part of the 72-panel calendar
              </p>
              <h2 className="display text-[clamp(2.4rem,5vw,4.8rem)]">Classroom readings would be its first measured values.</h2>
              <p className="mt-6 max-w-[56ch] text-[16px] leading-relaxed" style={{ opacity: 0.9 }}>
                The classroom panels use the same spec as the full calendar&rsquo;s digital twin, where every number is marked as design, literature,
                vendor, assumed or measured.
              </p>
            </div>
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-5 lg:items-end">
              <a href="https://messai.io/collaborate" className="inline-flex items-center gap-3 px-6 py-4 text-[15px]" style={{ background: 'var(--ink)', color: 'var(--paper)' }}>
                Interested in piloting it? Get in touch
              </a>
              <a href="/twin" className="link-u text-[15px]">
                See the digital twin
              </a>
            </div>
          </div>

          <div className="mt-20 grid grid-cols-12 gap-6">
            <p className="col-span-12 lg:col-span-3 label" style={{ color: 'var(--ink-3)' }}>
              Sources
            </p>
            <ol className="col-span-12 lg:col-span-9 space-y-3 text-[13px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              {sources.map((s) => (
                <li key={s.doi}>
                  {s.cite}{' '}
                  <a href={`https://doi.org/${s.doi}`} className="mono underline underline-offset-2">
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
