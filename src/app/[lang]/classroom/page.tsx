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
import { MudCell } from '@/components/Commons/MudCell';
import { Plate } from '@/components/Commons/Plate';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import { sensorIdeas, sources } from '@/data/classroom';
import { plates } from '@/data/plates';
import { EnglishNote } from '@/i18n/EnglishNote';
import { everyLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionary';
import { fill } from '@/i18n/format';
import { alternatesFor } from '@/i18n/paths';

const CONTACT = 'contact@microseasons.xyz';

type Params = { params: { lang: Locale } };

export const generateStaticParams = everyLocale;

export function generateMetadata({ params: { lang } }: Params): Metadata {
  return { ...getDictionary(lang).classroom.meta, alternates: alternatesFor(lang, '/classroom') };
}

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

/** Where each lesson can be tried on the page: an activity, or a switch on the model. The words are in the dictionary. */
const tryLinks: Record<string, string> = {
  'lesson-mud-battery': '#try-clip',
  'lesson-sun-powered': '#cell',
  'lesson-best-load': '#try-load',
  'lesson-uncertainty': '#try-twins',
};

export default function ClassroomPage({ params: { lang } }: Params) {
  const { classroom: t, common } = getDictionary(lang);
  const cards = common.cardLabels;
  const PILOT_MAIL = `mailto:${CONTACT}?subject=${encodeURIComponent(t.pilotSubject)}`;
  const toc = Object.entries(t.toc);
  // The sensor ideas keep their ids, levels and file columns; their words follow the page's language.
  const sensors = sensorIdeas.map((s, i) => ({ ...s, ...t.sensorWords[i] }));
  return (
    <main className="ms overflow-x-clip">
      {/* TITLE PAGE */}
      <section className="pt-32 lg:pt-40">
        <Container>
          <div className="flex flex-wrap justify-between gap-4 label pb-10 border-b" style={{ color: 'var(--ink-3)', borderColor: 'var(--rule)' }}>
            <span>{t.top.status}</span>
            <span>{t.top.who}</span>
          </div>
          <div className="grid grid-cols-12 gap-x-6 gap-y-10 pt-12 lg:pt-16">
            <h1 className="col-span-12 lg:col-span-10 display text-[clamp(3.2rem,8vw,8.4rem)] reveal in">
              {t.top.title}
            </h1>
            <div className="col-span-12 md:col-span-7 lg:col-span-6">
              <p className="lead text-[clamp(1.3rem,2vw,1.7rem)]" style={{ color: 'var(--ink-2)' }}>
                {t.top.lead}
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                <PrimaryLink href="#pilot">{t.top.register}</PrimaryLink>
                <TextLink href="#try" className="min-h-[44px]">
                  {t.top.tryIt}
                </TextLink>
                <TextLink href="#kit" className="min-h-[44px]">
                  {t.top.kit}
                </TextLink>
              </div>
            </div>
            <aside className="col-span-12 md:col-span-4 md:col-start-9 self-end border-t pt-5" style={{ borderColor: 'var(--ink)' }}>
              <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                {t.top.statusLabel}
              </p>
              <p className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                {t.status}
              </p>
            </aside>
          </div>
        </Container>
      </section>

      {/* CONTENTS */}
      <nav aria-label={t.tocLabel} className="mt-14 border-y" style={{ borderColor: 'var(--ink)' }}>
        <Container>
          <ol className="flex gap-8 overflow-x-auto py-4 label whitespace-nowrap" style={{ color: 'var(--ink-2)' }}>
            {toc.map(([id, label], i) => (
              <li key={id}>
                <a href={`#${id}`} className="hover:text-[color:var(--ink-2)] transition-colors">
                  <span style={{ color: 'var(--ink-3)' }}>{i + 1}</span>&nbsp; {label}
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
              kicker={t.cell.kicker}
              title={t.cell.title}
              intro={t.cell.intro}
            />
          </Reveal>
          <JarStage lang={lang} text={t.jar} parts={common.mudCell.parts} />
        </Container>
      </section>
      <section className="ms-dark py-24 lg:py-32">
        <Container>
          <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-12">
            <Reveal className="col-span-12 min-w-0 lg:col-span-6">
              <p className="label mb-6 flex items-center gap-3" style={{ color: 'var(--bone-2)' }}>
                <span className="inline-block w-8 h-px" style={{ background: 'currentColor' }} />
                {t.cell.drawing}
              </p>
              <MudCell text={common.mudCell} />
            </Reveal>
            <Reveal delay={0.1} className="col-span-12 min-w-0 lg:col-span-5 lg:col-start-8 lg:self-center">
              <ol className="mb-8">
                {common.mudCell.parts.map((words, i) => ({ n: i + 1, ...words })).map((p) => (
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
                title={t.cell.kitTitle}
                note={t.cell.kitNote}
                bodyClassName="!pt-4"
              >
                <Table head={t.cell.kitHead} rows={t.kitParts.map((p) => [p.part, p.role])} />
              </Fold>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* HOW */}
      <section id="how" className="py-28 lg:py-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead kicker={t.how.kicker} title={t.how.title} />
          </Reveal>
          <ol className="grid md:grid-cols-2 lg:grid-cols-4 border-t" style={{ borderColor: 'var(--ink)' }}>
            {t.steps.map((s, i) => (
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

      {/* BORROWED AND OURS */}
      <section id="ours" className="pb-32 lg:pb-44 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker={t.ours.kicker}
              title={t.ours.title}
              intro={t.ours.intro}
            />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-14">
            <ol className="col-span-12 min-w-0 lg:col-span-7 grid sm:grid-cols-2 gap-x-8 border-t" style={{ borderColor: 'var(--ink)' }}>
              {t.oursList.map((o, i) => (
                <Reveal as="li" key={o.title} delay={i * 0.06} className="min-w-0 border-b py-7 border-[color:var(--rule)]">
                  <span className="label inline-block rounded-full px-2 py-0.5 mb-4" style={{ background: 'var(--acid)' }}>
                    {fill(t.ours.tag, { n: i + 1 })}
                  </span>
                  <h3 className="display text-[clamp(1.5rem,2.1vw,1.9rem)] !leading-[1.08]">{o.title}</h3>
                  <p className="mt-3 text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                    {o.body}
                  </p>
                </Reveal>
              ))}
            </ol>
            <Reveal className="col-span-12 min-w-0 lg:col-span-4 lg:col-start-9" delay={0.1}>
              <p className="label mb-4" style={{ color: 'var(--ink-3)' }}>
                {t.ours.borrowedLabel}
              </p>
              <dl className="border-t" style={{ borderColor: 'var(--ink)' }}>
                {t.borrowed.map((b) => (
                  <div key={b.what} className="border-b py-3 border-[color:var(--rule)]">
                    <dt className="text-[16px] leading-snug">{b.what}</dt>
                    <dd className="mt-1 text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {b.from}
                    </dd>
                  </div>
                ))}
              </dl>
              <TextLink href="#sources" className="mt-5 min-h-[44px]">
                {fill(t.ours.allSources, { n: sources.length })}
              </TextLink>
            </Reveal>
          </div>
          <p className="mt-12 max-w-[70ch] border-l-2 pl-4 text-[15px] leading-[1.7]" style={{ borderColor: 'var(--ink)', color: 'var(--ink-2)' }}>
            {t.oursCheck}
          </p>
        </Container>
      </section>

      {/* SEASONS: index cards */}
      <section id="seasons" className="pb-32 lg:pb-44 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker={t.seasons.kicker}
              title={t.seasons.title}
              intro={t.seasons.intro}
            />
          </Reveal>
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-6 lg:gap-8">
            {common.seasonCards.map((e, i) => (
              <Reveal key={e.name} delay={i * 0.1}>
                <article className="index-card h-full px-6 pb-7">
                  <div className="h-12 flex items-center justify-between label" style={{ color: 'var(--ink-3)' }}>
                    <span>{fill(cards.number, { n: String(i + 1).padStart(2, '0') })}</span>
                    <span>{cards.school}</span>
                  </div>
                  <h3 className="serif italic text-[24px] leading-[28px] min-h-[56px]">{e.name}</h3>
                  <p className="mt-[28px] text-[15px] leading-[28px]">
                    <span className="mono text-[12px]" style={{ color: 'var(--ink-3)' }}>
                      {cards.begins}{' '}
                    </span>
                    {e.signal}
                  </p>
                  <p className="text-[15px] leading-[28px]">
                    <span className="mono text-[12px]" style={{ color: 'var(--signal)' }}>
                      {cards.predict}{' '}
                    </span>
                    {e.prediction}
                  </p>
                </article>
              </Reveal>
            ))}
            <Reveal delay={0.3}>
              <SeasonCardMaker text={t.maker} />
            </Reveal>
          </div>
        </Container>
      </section>

      {/* EXPECT */}
      <section id="expect" className="py-28 lg:py-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker={t.expect.kicker}
              title={t.expect.title}
              intro={t.expect.intro}
            />
          </Reveal>
          <div className="mb-16 grid grid-cols-1 gap-x-12 gap-y-12 md:grid-cols-2">
            <Reveal as="figure" className="min-w-0">
              <PowerLadder text={t.diagrams} />
              <figcaption className="mt-4 max-w-[48ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                {t.expect.ladder}
              </figcaption>
            </Reveal>
            <Reveal as="figure" delay={0.1} className="min-w-0">
              <TemperatureStudies text={t.diagrams} />
              <figcaption className="mt-4 max-w-[48ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                {t.expect.temperature}
              </figcaption>
            </Reveal>
          </div>
          <div className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {t.cellExpectations.map((e, i) => (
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

      {/* TRY: the lessons on screen */}
      <section id="try" className="pb-28 lg:pb-40 scroll-mt-20">
        <Container>
          <Reveal>
            <SectionHead
              kicker={t.tryIt.kicker}
              title={t.tryIt.title}
              intro={t.tryIt.intro}
            />
          </Reveal>
          <Activities lang={lang} text={t.activities} />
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
                    kicker={t.record.kicker}
                    title={t.record.title}
                    intro={t.record.intro}
                  />
                </Reveal>
              </div>
            </div>
            <Reveal className="col-span-12 lg:col-span-6 lg:col-start-7" delay={0.1}>
              <div className="index-card px-6 md:px-10 pb-10 rotate-[0.4deg]">
                <div className="min-h-12 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 label" style={{ color: 'var(--ink-3)' }}>
                  <span>{t.record.card}</span>
                  <span>{t.record.blanks}</span>
                </div>
                <ol>
                  {t.readingRecord.map((f, i) => (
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
              <Fold className="mt-8" title={t.record.why} bodyClassName="!pb-2">
                <ol>
                  {t.readingRecord.map((f, i) => (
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
              kicker={t.lessons.kicker}
              title={t.lessons.title}
              intro={t.lessons.intro}
            />
          </Reveal>
          <ul className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {t.lessonList.map((l, n) => (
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
                      {/\d/.test(l.ages) ? fill(t.lessons.ages, { ages: l.ages }) : l.ages}
                    </span>
                    <span className="col-span-6 md:col-span-1 label" style={{ color: 'var(--ink-3)' }}>
                      {fill(t.lessons.minutes, { n: l.minutes })}
                    </span>
                    <span className="col-span-12 md:col-span-4 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {l.use}
                      <span className="block label mt-3 whitespace-nowrap" style={{ color: 'var(--cyan)' }}>
                        <span className="group-open/lesson:hidden">{t.lessons.open}</span>
                        <span className="hidden group-open/lesson:inline">{t.lessons.close}</span>
                      </span>
                    </span>
                  </summary>
                  <div className="grid grid-cols-12 gap-x-4 lg:gap-x-6 gap-y-10 pb-14">
                    <div className="col-span-12 md:col-span-5 min-w-0 space-y-10">
                      <div>
                        <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                          {t.lessons.goal}
                        </p>
                        <p className="lead text-[clamp(1.15rem,1.6vw,1.35rem)]">{l.goal}</p>
                        {tryLinks[l.slug] && (
                          <a href={tryLinks[l.slug]} className="label mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-black" style={{ background: 'var(--acid)' }}>
                            {t.lessons.tryLinks[l.slug]}
                          </a>
                        )}
                      </div>
                      <div>
                        <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                          {t.lessons.need}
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
                          {t.lessons.predict}
                        </p>
                        <p className="serif text-[18px] leading-snug">{l.prediction.ask}</p>
                        <details className="mt-4">
                          <summary className="label cursor-pointer min-h-[44px] inline-flex items-center" style={{ color: 'var(--cyan)' }}>
                            {t.lessons.usually}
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
                          {t.lessons.steps}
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
                          {t.lessons.quiz}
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
                                  {t.lessons.answer}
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
              kicker={t.sensors.kicker}
              title={t.sensors.title}
              intro={t.sensors.intro}
            />
          </Reveal>
          <p className="mb-14 max-w-[60ch] border-l-2 pl-4 text-[15px] leading-[1.7]" style={{ borderColor: 'var(--acid)', color: '#d4d4d4' }}>
            {t.sensorStatus}
          </p>
          <LoggerPlanner sensors={sensors} text={t.logger} levels={t.sensors.levels} />

          <div className="mt-20 grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-12">
            <div className="col-span-12 min-w-0 lg:col-span-7">
              <p className="label mb-4" style={{ color: 'var(--bone-2)' }}>
                {fill(t.sensors.count, { n: sensors.length })}
              </p>
              <FoldList>
                {sensors.map((s) => (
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
                          {t.sensors.levels[s.level]}
                        </span>
                      </span>
                    }
                    note={s.measures}
                  >
                    <dl className="grid gap-x-8 gap-y-4 text-[15px] leading-[1.7] md:grid-cols-[8rem_minmax(0,1fr)]" style={{ color: '#d4d4d4' }}>
                      <dt className="label pt-1" style={{ color: 'var(--bone-2)' }}>{t.sensors.part}</dt>
                      <dd className="min-w-0">{s.part}</dd>
                      <dt className="label pt-1" style={{ color: 'var(--bone-2)' }}>{t.sensors.ask}</dt>
                      <dd className="min-w-0">{s.why}</dd>
                      <dt className="label pt-1" style={{ color: 'var(--bone-2)' }}>{t.sensors.watch}</dt>
                      <dd className="min-w-0">{s.watch}</dd>
                      <dt className="label pt-1" style={{ color: 'var(--bone-2)' }}>{t.sensors.follows}</dt>
                      <dd className="min-w-0">{s.after ?? t.sensors.noStudy}</dd>
                    </dl>
                  </Fold>
                ))}
              </FoldList>
            </div>
            <div className="col-span-12 min-w-0 lg:col-span-4 lg:col-start-9">
              <p className="label mb-4" style={{ color: 'var(--bone-2)' }}>
                {t.sensors.before}
              </p>
              <ul>
                {t.sensorNotes.map((n, i) => (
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
            <SectionHead kicker={t.term.kicker} title={t.term.title} />
          </Reveal>
          <Reveal>
            <FoldList>
              {t.termPlan.map((r) => (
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
              <Plate lang={lang} plate={plates.gelidium} no="8" sizes="(min-width: 1024px) 30vw, 100vw" />
            </Reveal>
            <div className="col-span-12 md:col-span-7 lg:col-span-7 lg:col-start-6">
              <Reveal>
                <SectionHead kicker={t.questions.kicker} title={t.questions.title} />
              </Reveal>
              <ul>
                {t.questionList.map((q, i) => (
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
            <SectionHead kicker={t.safetyHead.kicker} title={t.safetyHead.title} />
          </Reveal>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4 border-t" style={{ borderColor: 'var(--ink)' }}>
            {t.safety.map((s, i) => (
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
                {t.pilot.label}
              </p>
              <h2 className="display text-[clamp(2.6rem,5.6vw,5.4rem)]">{t.pilot.title}</h2>
              <p className="mt-8 max-w-[56ch] text-[16px] leading-relaxed" style={{ color: '#d4d4d4' }}>
                {t.pilot.p1}
              </p>
              <p className="mt-5 max-w-[56ch] text-[16px] leading-relaxed" style={{ color: '#d4d4d4' }}>
                {t.pilot.p2}
              </p>
            </div>
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-5 lg:items-end">
              <PrimaryLink href={PILOT_MAIL} tone="bone">
                {t.pilot.mail}
              </PrimaryLink>
              <a href={PILOT_MAIL} className="label normal-case tracking-normal link-u [overflow-wrap:anywhere]" style={{ color: 'var(--bone-2)' }}>
                {CONTACT}
              </a>
              <TextLink href="/installation" className="min-h-[44px]">
                {t.pilot.twin}
                <EnglishNote href="/installation" />
              </TextLink>
            </div>
          </div>
        </Container>
      </section>

      {/* SOURCES */}
      <section className="py-20">
        <Container>
          <Fold id="sources" className="scroll-mt-24" title={fill(t.sourcesFold.title, { n: sources.length })} note={t.sourcesFold.note}>
            <ol className="max-w-[86ch] text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              {sources.map((s, i) => (
                <li key={s.doi ?? s.cite} className={`py-4 ${i > 0 ? 'border-t border-[color:var(--rule)]' : ''}`}>
                  <p lang="en">
                    {s.cite}{' '}
                    {s.doi ? (
                      <a href={`https://doi.org/${s.doi}`} className="mono text-[12px] link-u [overflow-wrap:anywhere]">
                        doi:{s.doi}
                      </a>
                    ) : (
                      <span className="mono text-[12px]" lang={lang}>{t.sourcesFold.noDoi}</span>
                    )}
                  </p>
                  <p className="mt-1" style={{ color: 'var(--ink)' }}>
                    {t.sourceGives[i]}
                  </p>
                  <p className="label mt-1" style={{ color: 'var(--ink-3)' }}>
                    {fill(t.sourcesFold.read, { how: t.sourcesFold.how[s.read] })}
                  </p>
                </li>
              ))}
            </ol>
          </Fold>
        </Container>
      </section>

      <SiteFooter lang={lang} />
    </main>
  );
}
