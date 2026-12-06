/**
 * /classroom — the classroom edition of the calendar: a class builds mud cells
 * from its own ground, names its own microseasons and reads the cells once per
 * microseason, sending the readings to an open record. Every sentence and
 * number lives in src/data/classroom.ts (tested there); this file only lays it out.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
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

const ink = { color: 'var(--color-textPrimary)' };
const soft = { color: 'var(--color-textSecondary)' };
const rule = { borderColor: 'var(--color-border)' };

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs uppercase tracking-[0.18em] mb-3" style={{ color: 'var(--color-textAccent)' }}>
      {children}
    </p>
  );
}

function Section({ id, eyebrow, title, intro, children }: { id: string; eyebrow: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="py-14 border-t" style={rule}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="font-serif text-3xl lg:text-4xl mb-4" style={ink}>
        {title}
      </h2>
      {intro && (
        <p className="max-w-3xl text-base leading-relaxed mb-8" style={soft}>
          {intro}
        </p>
      )}
      {children}
    </section>
  );
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className="text-left font-medium py-2 pr-6 border-b" style={{ ...soft, ...rule }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className="align-top py-3 pr-6 border-b leading-relaxed" style={{ ...(j === 0 ? ink : soft), ...rule }}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ClassroomPage() {
  return (
    <main className="min-h-screen pt-24 lg:pt-32 pb-16" style={{ backgroundColor: 'var(--color-bgPrimary)' }}>
      <div className="container mx-auto px-6 lg:px-20 max-w-[1100px]">
        <header className="pb-12">
          <Eyebrow>Microseasons · classroom edition</Eyebrow>
          <h1 className="font-serif text-4xl lg:text-6xl leading-tight mb-6" style={ink}>
            A living calendar your class builds from its own ground
          </h1>
          <p className="max-w-3xl text-lg leading-relaxed mb-6" style={soft}>
            Each panel is a jar of local mud in which bacteria make a small, measurable current. The class names its own
            microseasons, reads every cell once per season, and shares what it measured with the scientists who study these
            systems.
          </p>
          <p className="max-w-3xl text-sm leading-relaxed border-l-2 pl-4" style={{ ...soft, borderColor: 'var(--color-accent)' }}>
            {classroomStatus}
          </p>
        </header>

        <Section id="how" eyebrow="How it works" title="Four steps, one school year">
          <ol className="grid gap-8 md:grid-cols-2">
            {steps.map((s, i) => (
              <li key={s.title}>
                <p className="font-serif text-2xl mb-2" style={ink}>
                  <span style={{ color: 'var(--color-textAccent)' }}>{i + 1}.</span> {s.title}
                </p>
                <p className="leading-relaxed" style={soft}>
                  {s.body}
                </p>
              </li>
            ))}
          </ol>
        </Section>

        <Section
          id="seasons"
          eyebrow="Your microseasons"
          title="Seasons named for what changes where you are"
          intro="The 72 Japanese kō are the model, not the template. A class writes its own: a name, the sign that it has begun, and a prediction for the cells. These are examples of the worksheet, not a list to copy."
        >
          <Table
            head={['Microseason', 'How you know it began', 'What the class predicts']}
            rows={localSeasonExamples.map((e) => [e.name, e.signal, e.prediction])}
          />
        </Section>

        <Section
          id="cell"
          eyebrow="The cell"
          title="One panel: a jar of mud and two electrodes"
          intro="Bacteria in the mud break down their food and pass the electrons to the buried electrode. The electrons travel through the wire to the electrode in the water, where oxygen takes them up. The energy comes from the food in the mud."
        >
          <Table head={['Part', 'What it does']} rows={kitParts.map((p) => [p.part, p.role])} />
        </Section>

        <Section
          id="expect"
          eyebrow="What to expect"
          title="Small numbers, honestly"
          intro="From published sediment-cell studies. Your class's readings are the point: they will vary, and that variation is what you are measuring."
        >
          <Table head={['', 'Typical', 'Why']} rows={cellExpectations.map((e) => [e.label, e.value, e.note])} />
        </Section>

        <Section
          id="record"
          eyebrow="Each reading"
          title="Eight facts that make a reading comparable"
          intro="The same short record every time. It mirrors what MESSAI asks of published research: a number on its own cannot be compared, a number with its conditions can."
        >
          <Table
            head={['Record', 'Unit', 'Why it matters']}
            rows={readingRecord.map((f) => [f.field, f.unit || '—', f.why])}
          />
        </Section>

        <Section
          id="lessons"
          eyebrow="Lessons"
          title="Taught with MESSAI's open lessons"
          intro="Free lessons at messai.io, each with a model to explore, a prediction to make and a short quiz."
        >
          <Table
            head={['Lesson', 'Ages', 'Minutes', 'Where it fits']}
            rows={classroomLessons.map((l) => [
              <a key={l.title} href={l.href} className="underline underline-offset-4" style={ink}>
                {l.title}
              </a>,
              l.ages,
              String(l.minutes),
              l.use,
            ])}
          />
        </Section>

        <Section id="term" eyebrow="A term" title="From building to sharing">
          <Table
            head={['When', 'Focus', 'Activity', 'Outcome']}
            rows={termPlan.map((r) => [r.when, r.focus, r.activity, r.outcome])}
          />
        </Section>

        <Section id="questions" eyebrow="Questions" title="What a class can find out">
          <ul className="grid gap-3 md:grid-cols-2">
            {questions.map((q) => (
              <li key={q} className="font-serif text-xl leading-snug" style={ink}>
                {q}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="safety" eyebrow="Safety" title="Mud, handled carefully">
          <ul className="list-disc pl-5 grid gap-2">
            {safety.map((s) => (
              <li key={s} className="leading-relaxed" style={soft}>
                {s}
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="full"
          eyebrow="The full calendar"
          title="Part of the 72-panel calendar"
          intro="The classroom panels use the same spec as the full calendar's digital twin, where every number is marked as design, literature, vendor, assumed or measured. Classroom readings would be its first measured values."
        >
          <div className="flex flex-wrap gap-4">
            <Link href="/twin" className="px-5 py-3 border text-sm" style={{ ...ink, borderColor: 'var(--color-borderAccent)' }}>
              See the digital twin
            </Link>
            <a href="https://messai.io/collaborate" className="px-5 py-3 text-sm text-white" style={{ backgroundColor: 'var(--color-accent)' }}>
              Interested in piloting it? Get in touch
            </a>
          </div>
        </Section>

        <footer className="pt-10 border-t text-xs leading-relaxed" style={{ ...soft, ...rule }}>
          <p className="mb-2 uppercase tracking-[0.18em]">Sources</p>
          <ul className="grid gap-1">
            {sources.map((s) => (
              <li key={s.doi}>
                {s.cite}{' '}
                <a href={`https://doi.org/${s.doi}`} className="underline underline-offset-2">
                  doi:{s.doi}
                </a>
              </li>
            ))}
          </ul>
        </footer>
      </div>
    </main>
  );
}
