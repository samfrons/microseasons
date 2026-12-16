/**
 * /dissonance — research notes for the project, as a page to browse: the ways
 * the living world is falling out of step, what follows from each, and how
 * firm the evidence is. Each record has its own page (/dissonance/<slug>).
 *
 * Everything here is read from other people's published work; nothing was
 * measured by this project. The records are in src/data/dissonance/ and the
 * notes they were written from in docs/research/. What could be done about
 * any of it has not been assessed yet, and the page says so.
 *
 * Plain HTML and SVG, drawn on the server; only the list's switches run in
 * the browser, and they carry a short summary of each record, not the record.
 */
import type { Metadata } from 'next';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import { Browser } from '@/components/Dissonance/Browser';
import { KindMark, LevelStrip, Pill } from '@/components/Dissonance/marks';
import { IntentLink } from '@/components/Navigation/IntentLink';
import { KINDS, LEVELS, PACES, REACHES, SYSTEMS, allReferences, bySlug, dissonances, overview, systemOf, tiles, type Dissonance } from '@/lib/dissonance';
import { PLACE_VIEWS, makerHref } from '@/lib/dissonanceLinks';

export const metadata: Metadata = {
  title: 'Out of step: where the living world is losing its timing | Microseasons',
  description:
    'Research notes for the Microseasons project: relationships in the living world that are coming apart, what follows from each, and how firm the evidence is. Read from published studies, with every claim marked observed, modelled or speculative.',
};

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** How large a mark is drawn, by how far the consequences are documented to reach. */
const SIZE: Record<Dissonance['reach'], number> = { site: 44, region: 50, continent: 58, planet: 66 };

/** One record on the chart: a disc in its system's colour, filled when it is a true mismatch of timing. */
function Mark({ d }: { d: Dissonance }) {
  const colour = SYSTEMS.find((s) => s.id === d.system)!.colour;
  const filled = d.kind === 'timing';
  const size = SIZE[d.reach];
  return (
    <IntentLink
      href={`/dissonance/${d.slug}`}
      title={d.name}
      aria-label={`${d.id}: ${d.name}`}
      className="label inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, background: filled ? colour : '#fff', color: filled ? '#fff' : '#000', border: `2px solid ${colour}` }}
    >
      {d.n}
    </IntentLink>
  );
}

export default function DissonancePage() {
  const all = dissonances;
  const n = all.length;
  const timing = all.filter((d) => d.kind === 'timing').length;
  const berlin = all.filter((d) => d.berlin.visible).length;
  const refs = allReferences();
  const unopened = refs.filter((r) => !r.verified).length;
  const has = { overview: overview.summary.length > 0, records: n > 0 };

  return (
    <main className="ms overflow-x-clip">
      {/* HERO */}
      <section className="pb-16 pt-28 lg:pb-24 lg:pt-36">
        <Container>
          <p className="label mb-8" style={{ color: 'var(--ink-3)' }}>
            Microseasons · research notes
          </p>
          <div className="grid grid-cols-12 items-end gap-x-4 gap-y-12 lg:gap-x-8">
            <div className="col-span-12 min-w-0 lg:col-span-7">
              <h1 className="display max-w-[13ch] text-[clamp(2.6rem,6.6vw,6.4rem)]">Where the living world falls out of step.</h1>
              <p className="lead mt-8 max-w-[34ch] text-[clamp(1.35rem,2.3vw,2rem)]">
                {n} records of change in the living world, {timing} of them a true mismatch of timing: what follows from each, and{' '}
                <span className="rounded-md px-1.5" style={{ background: 'var(--acid)', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}>
                  how firm the evidence is.
                </span>
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Pill>Read from published studies</Pill>
                <Pill>Nothing measured by us</Pill>
                <p className="max-w-[52ch] text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                  Sources opened on {day(overview.checkedOn)}. What could be done about any of this has not been assessed yet.
                </p>
              </div>
            </div>
            {has.records && (
              <dl className="col-span-12 grid min-w-0 grid-cols-3 gap-3 lg:col-span-5">
                {[
                  [n, 'records'],
                  [timing, 'are a mismatch of timing in the strict sense'],
                  [berlin, 'can be seen from Berlin'],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-2xl p-5" style={{ background: 'var(--paper-2)' }}>
                    <dt className="serif text-[clamp(2.2rem,4.4vw,3.6rem)] leading-none">{value}</dt>
                    <dd className="mt-3 text-[13px] leading-[1.45]" style={{ color: 'var(--ink-2)' }}>
                      {label}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </Container>
      </section>

      {/* 1. THE CHART */}
      {has.records && (
        <section id="chart" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
          <Container>
            <Reveal>
              <SectionHead
                kicker="1 · All of them at once"
                title="How fast, and how far"
                intro={`Each disc is one record. Left to right: how long the change takes to show. Size: how far its consequences are documented to reach. A filled disc is a true mismatch of timing; an outlined one is something else filed under the same word, and ${n - timing} of ${n} are outlined.`}
              />
            </Reveal>
            <div className="overflow-x-auto rounded-2xl bg-white p-4 md:p-6">
              <div className="grid min-w-[720px] gap-x-3" style={{ gridTemplateColumns: `150px repeat(${PACES.length}, minmax(0, 1fr))` }}>
                <span />
                {PACES.map((p) => (
                  <p key={p.id} className="label pb-3" style={{ color: 'var(--ink-2)' }}>
                    {p.name}
                  </p>
                ))}
                {SYSTEMS.map((s) => (
                  <div key={s.id} className="contents">
                    <p className="label flex items-center gap-2 border-t py-4 pr-2" style={{ borderColor: 'var(--rule)' }}>
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.colour }} aria-hidden="true" />
                      <span className="whitespace-normal">{s.short}</span>
                    </p>
                    {PACES.map((p) => (
                      <div key={p.id} className="flex min-h-[84px] flex-wrap content-center items-center gap-2 border-t py-4" style={{ borderColor: 'var(--rule)' }}>
                        {all
                          .filter((d) => d.system === s.id && d.pace === p.id)
                          .map((d) => (
                            <Mark key={d.id} d={d} />
                          ))}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-[14px]" style={{ color: 'var(--ink-2)' }}>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-5 w-5 rounded-full" style={{ background: 'var(--ink)' }} aria-hidden="true" /> Mismatch of timing
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-5 w-5 rounded-full bg-white" style={{ border: '2px solid var(--ink)' }} aria-hidden="true" /> Trend, store, threshold or pressure
              </span>
              <span className="inline-flex items-center gap-2">
                {REACHES.slice()
                  .reverse()
                  .map((r) => (
                    <span key={r.id} className="inline-block rounded-full" style={{ width: SIZE[r.id] / 3, height: SIZE[r.id] / 3, border: '1.5px solid var(--ink)' }} aria-hidden="true" />
                  ))}
                One place, a region, a continent, the planet
              </span>
            </div>
          </Container>
        </section>
      )}

      {/* 2. THE LIST */}
      {has.records && (
        <section id="records" className="scroll-mt-24 py-24 lg:py-36">
          <Container>
            <Reveal>
              <SectionHead
                kicker="2 · One by one"
                title={`The ${n} records`}
                intro="Each has two bars. The first says how firm it is that the change is happening. The second says how firm it is that the change does harm further along. They are often not the same."
              />
            </Reveal>
            <Browser items={tiles()} />
            <FoldList className="mt-12">
              <Fold title="What the six evidence labels mean" note="From measured directly down to a scenario with no direct evidence">
                <ul className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
                  {LEVELS.map((l) => (
                    <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t py-4" style={{ borderColor: 'var(--rule)' }}>
                      <LevelStrip level={l.id} />
                      <span className="min-w-0 flex-1 basis-[220px] text-[15px]" style={{ color: 'var(--ink-2)' }}>
                        {l.gloss}
                      </span>
                    </li>
                  ))}
                </ul>
              </Fold>
              <Fold title="The five sorts of change" note="Only the first is two things drifting apart in time">
                <ul>
                  {KINDS.map((k) => (
                    <li key={k.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t py-4" style={{ borderColor: 'var(--rule)' }}>
                      <span className="label inline-flex w-[220px] items-center gap-2">
                        <KindMark kind={k.id} />
                        {k.name} · {all.filter((d) => d.kind === k.id).length}
                      </span>
                      <span className="min-w-0 flex-1 basis-[240px] text-[15px]" style={{ color: 'var(--ink-2)' }}>
                        {k.gloss}
                      </span>
                    </li>
                  ))}
                </ul>
              </Fold>
            </FoldList>

            {/* The few records the calendar maker works out for any place: the way from these notes to a real place and back. */}
            <div id="for-a-place" className="mt-16 scroll-mt-24">
              <p className="label mb-4" style={{ color: 'var(--ink-2)' }}>
                {PLACE_VIEWS.length} of the {n} can be looked at for a place
              </p>
              <h3 className="serif max-w-[26ch] text-[clamp(1.5rem,2.6vw,2.2rem)] leading-[1.15]">The calendar maker works these out for Berlin, or for any place you name.</h3>
              <p className="mt-4 max-w-[66ch] text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                A record here is someone else’s published finding, usually from one studied place. The maker’s version is this project’s own working, from open bird sightings and NASA’s weather model: modelled, not measured. It opens on Berlin.
              </p>
              <ul className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                {PLACE_VIEWS.map((v) => {
                  const d = bySlug(v.slug);
                  if (!d) return null;
                  const s = systemOf(d.system);
                  return (
                    <li key={v.slug} className="flex min-w-0 flex-col rounded-2xl bg-white p-6" style={{ border: '1px solid var(--ink)' }}>
                      <p className="label flex items-center gap-2" style={{ color: 'var(--ink-2)' }}>
                        <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.colour }} aria-hidden="true" />
                        {d.id} · the record
                      </p>
                      <IntentLink href={`/dissonance/${v.slug}`} className="serif mt-3 inline-flex min-h-[44px] items-center text-[20px] leading-[1.2] hover:underline">
                        {v.name}
                      </IntentLink>
                      <p className="label mb-2 mt-auto pt-6" style={{ color: 'var(--ink-2)' }}>
                        For a place
                      </p>
                      <IntentLink
                        href={makerHref(v.part)}
                        className="inline-flex min-h-[48px] items-center justify-between gap-3 rounded-2xl px-4 py-2 text-[15px] leading-[1.25]"
                        style={{ background: 'var(--acid)', color: '#000', border: '1px solid var(--ink)' }}
                      >
                        <span className="min-w-0">{v.title}</span>
                        <span aria-hidden="true">→</span>
                      </IntentLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Container>
        </section>
      )}

      {/* 3. THE LANDSCAPE */}
      {has.overview && (
        <section id="landscape" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
          <Container>
            <Reveal>
              <SectionHead kicker="3 · The whole picture" title="What the research says, and where it stops" />
            </Reveal>
            <div className="grid grid-cols-12 gap-x-4 gap-y-10 lg:gap-x-8">
              <div className="col-span-12 min-w-0 lg:col-span-5">
                <p className="serif text-[clamp(1.25rem,2vw,1.6rem)] leading-[1.3]">{overview.summary[0]}</p>
                {overview.summary.length > 1 && (
                  <FoldList className="mt-8">
                  <Fold title="The rest of the summary" note="How consequences travel, whether help spreads the way harm does, and what that means for the project">
                    <div className="space-y-5">
                      {overview.summary.slice(1).map((p, i) => (
                        <p key={i} className="text-[16px] leading-[1.7]">
                          {p}
                        </p>
                      ))}
                    </div>
                  </Fold>
                  </FoldList>
                )}
              </div>
              <ol className="col-span-12 grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-7">
                {overview.findings.map((f, i) => (
                  <li key={f.title} className="rounded-2xl bg-white p-6">
                    <p className="label" style={{ color: 'var(--ink-2)' }}>
                      Finding {i + 1}
                    </p>
                    <p className="serif mt-3 text-[21px] leading-[1.15]">{f.title}</p>
                    <p className="mt-3 text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                      {f.text}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
            <FoldList className="mt-12">
              {overview.critique.length > 0 && (
                <Fold id="critique" title={`${overview.critique.length} objections a sceptical reviewer would raise`} note="Each with what an honest reply has to concede">
                  <ul>
                    {overview.critique.map((c, i) => (
                      <li key={i} className="grid grid-cols-1 gap-x-8 gap-y-3 border-t py-6 md:grid-cols-3" style={{ borderColor: 'var(--rule)' }}>
                        <div className="min-w-0">
                          <p className="label mb-2" style={{ color: 'var(--ink-2)' }}>
                            The project assumes
                          </p>
                          <p className="serif text-[18px] leading-[1.25]">{c.assumption}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="label mb-2" style={{ color: 'var(--ink-2)' }}>
                            The objection
                          </p>
                          <p className="text-[15px] leading-[1.6]">{c.objection}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="label mb-2" style={{ color: 'var(--ink-2)' }}>
                            What to concede
                          </p>
                          <p className="text-[15px] leading-[1.6]">{c.concede}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Fold>
              )}
              {overview.frameworks.length > 0 && (
                <Fold id="frameworks" title={`The ${overview.frameworks.length} bodies of theory behind the idea`} note="What each claims, where it is weak, and what it is good for here">
                  <ul>
                    {overview.frameworks.map((f) => (
                      <li key={f.name} className="grid grid-cols-1 gap-x-8 gap-y-3 border-t py-6 md:grid-cols-4" style={{ borderColor: 'var(--rule)' }}>
                        <p className="serif min-w-0 text-[18px] leading-[1.25]">{f.name}</p>
                        {[
                          ['It claims', f.claim],
                          ['Its limits', f.limits],
                          ['Its use here', f.use],
                        ].map(([label, text]) => (
                          <div key={label} className="min-w-0">
                            <p className="label mb-2" style={{ color: 'var(--ink-2)' }}>
                              {label}
                            </p>
                            <p className="text-[15px] leading-[1.6]">{text}</p>
                          </div>
                        ))}
                      </li>
                    ))}
                  </ul>
                </Fold>
              )}
              {overview.openQuestions.length > 0 && (
                <Fold id="open-questions" title={`${overview.openQuestions.length} questions the research leaves open`}>
                  <ol className="list-decimal space-y-3 pl-5 text-[16px] leading-[1.6]">
                    {overview.openQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ol>
                </Fold>
              )}
            </FoldList>
          </Container>
        </section>
      )}

      {/* 4. RECORDS AND SOURCES */}
      <section id="sources" className="scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead
              kicker="4 · Check it yourself"
              title="Open records and sources"
              intro={`${refs.length} published works are cited across the records${unopened ? `; ${unopened} could not be opened when the notes were written and are marked` : ''}. The open records are the ones a small team can use without an institution behind it.`}
            />
          </Reveal>
          <FoldList>
            {overview.datasets.length > 0 && (
              <Fold id="open-records" title={`All ${overview.datasets.length} open records`} note="What each measures, how far back, how fine, and whether it can be read by a program">
                <div className="overflow-x-auto">
                  <table className="ms-table min-w-[980px]">
                    <thead>
                      <tr>
                        <th>Record</th>
                        <th>Measures</th>
                        <th>Covers</th>
                        <th>Since</th>
                        <th>Detail</th>
                        <th>Access</th>
                        <th>Best for</th>
                        <th>Limits</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.datasets.map((d) => (
                        <tr key={d.name} className="align-top">
                          <td>
                            <a href={d.url} className="link-u" rel="noopener noreferrer" target="_blank">
                              {d.name}
                            </a>
                          </td>
                          <td>{d.measures}</td>
                          <td>{d.coverage}</td>
                          <td>{d.history}</td>
                          <td>
                            {d.resolution}; {d.update}
                          </td>
                          <td>
                            {d.access}
                            {d.api && (
                              <>
                                {' '}
                                <a href={d.api} className="link-u" rel="noopener noreferrer" target="_blank">
                                  Read by program
                                </a>
                              </>
                            )}
                          </td>
                          <td>{d.use === 'detect' ? 'Spotting a change' : d.use === 'evaluate' ? 'Judging whether an action worked' : 'Both'}</td>
                          <td>{d.limits}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Fold>
            )}
            <Fold id="not-here-yet" title="What is not here yet" note="The second half of the research">
              <ul className="list-disc space-y-2 pl-5 text-[16px] leading-[1.6]">
                <li>What could be done about each record, who could do it, and how anyone would know it had worked.</li>
                <li>A fair comparison of microbial fuel cells with simpler means.</li>
                <li>Scores and rankings. None have been given: every bar on this page is a label for evidence, not a rating.</li>
                <li>Each record carries one first pointer towards action. It is a pointer, not a recommendation.</li>
              </ul>
            </Fold>
          </FoldList>
          <p className="mt-10 max-w-[60ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
            <TextLink href="/dissonance/sources">All {refs.length} sources on one page</TextLink>. Each record’s page lists its own. The method these notes are meant to feed is drawn on <TextLink href="/loop">the Microseasons cycle</TextLink>. What the project has worked out itself from public records (it has measured nothing of its own) is in{' '}
            <TextLink href="/living-rhythms">A world out of sync</TextLink>.
          </p>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
