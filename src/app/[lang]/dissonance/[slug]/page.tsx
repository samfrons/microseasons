/**
 * /dissonance/<slug> — one record: what used to hold, what is changing, what
 * follows from it in three steps, and how firm each claim is. Built ahead of
 * time for every record in src/data/dissonance/.
 *
 * Two things are never folded away: where the evidence ends, and where the
 * word "rhythm" does not fit the case.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { Container, SiteFooter } from '@/components/Commons/ui';
import { KindChip, LevelStrip, Pill, SystemTag } from '@/components/Dissonance/marks';
import { IntentLink } from '@/components/Navigation/IntentLink';
import { ACTORS, PACES, REACHES, TEMPOS, bySlug, dissonances, systemOf, type Claim, type Dissonance, type Reference } from '@/lib/dissonance';
import { makerHref, placeViewOf } from '@/lib/dissonanceLinks';

export const dynamicParams = false;

export function generateStaticParams() {
  return dissonances.map((d) => ({ slug: d.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const d = bySlug(params.slug);
  if (!d) return {};
  return { title: `${d.name} | Out of step | Microseasons`, description: d.oneLine };
}

/** A pale wash of a colour, for the ground of a card. */
const wash = (hex: string, pct = 14) => `color-mix(in srgb, ${hex} ${pct}%, #fff)`;

/** The works a claim rests on, as short links to the list at the foot of the page. */
function Cites({ keys, refs }: { keys: string[]; refs: Reference[] }) {
  const found = keys.map((k) => refs.find((r) => r.key === k)).filter((r): r is Reference => Boolean(r));
  if (!found.length) return null;
  return (
    <span className="label block [overflow-wrap:anywhere]" style={{ color: 'var(--ink-2)' }}>
      {found.map((r, i) => (
        <span key={r.key}>
          {i > 0 && ' · '}
          <a href={`#ref-${r.key}`} className="link-u">
            {r.authors} {r.year}
          </a>
        </span>
      ))}
    </span>
  );
}

function Step({ label, claim, refs, colour, pct }: { label: string; claim: Claim; refs: Reference[]; colour: string; pct: number }) {
  return (
    <li className="flex min-w-0 flex-col rounded-2xl p-6" style={{ background: wash(colour, pct) }}>
      <p className="label">{label}</p>
      <p className="serif mt-4 text-[20px] leading-[1.25]">{claim.text}</p>
      <div className="mt-auto space-y-2 pt-6">
        <LevelStrip level={claim.level} />
        <Cites keys={claim.refs} refs={refs} />
      </div>
    </li>
  );
}

function Block({ label, children, tone }: { label: string; children: React.ReactNode; tone?: string }) {
  return (
    <div className="min-w-0 rounded-2xl p-6" style={{ background: tone ?? 'var(--paper-2)' }}>
      <p className="label mb-3" style={{ color: 'var(--ink-2)' }}>
        {label}
      </p>
      <div className="text-[16px] leading-[1.6]">{children}</div>
    </div>
  );
}

function Head({ kicker, title }: { kicker: string; title: string }) {
  return (
    <header className="mb-10">
      <p className="label mb-4 flex items-center gap-3" style={{ color: 'var(--ink-3)' }}>
        <span className="inline-block h-px w-8" style={{ background: 'currentColor' }} />
        {kicker}
      </p>
      <h2 className="display text-[clamp(2rem,4.2vw,3.6rem)]">{title}</h2>
    </header>
  );
}

function Neighbour({ d, dir }: { d: Dissonance; dir: 'Before' | 'Next' }) {
  return (
    <IntentLink href={`/dissonance/${d.slug}`} className={`group block min-w-0 rounded-2xl p-6 ${dir === 'Next' ? 'md:text-right' : ''}`} style={{ border: '1px solid var(--rule)' }}>
      <span className="label block" style={{ color: 'var(--ink-2)' }}>
        {dir} · {d.id}
      </span>
      <span className="serif mt-2 block text-[20px] leading-[1.2] group-hover:underline">{d.name}</span>
    </IntentLink>
  );
}

export default function DissonanceRecord({ params }: { params: { slug: string } }) {
  const d = bySlug(params.slug);
  if (!d) notFound();
  const s = systemOf(d.system);
  const i = dissonances.indexOf(d);
  const before = dissonances[i - 1];
  const next = dissonances[i + 1];
  const pace = PACES.find((p) => p.id === d.pace)!.name;
  const reach = REACHES.find((r) => r.id === d.reach)!.name;
  // The calendar maker works a few of these out for any place a visitor names.
  const view = placeViewOf(d.slug);

  return (
    <main className="ms overflow-x-clip">
      {/* HEAD */}
      <section className="pb-14 pt-28 lg:pb-20 lg:pt-36">
        <Container>
          <p className="label mb-8 flex flex-wrap items-center gap-x-4 gap-y-2" style={{ color: 'var(--ink-2)' }}>
            <IntentLink href="/dissonance#records" className="link-u inline-flex min-h-[44px] items-center" style={{ color: 'var(--ink)' }}>
              All {dissonances.length} records
            </IntentLink>
            <span aria-hidden="true">/</span>
            <span>{d.id}</span>
            <SystemTag system={d.system} />
          </p>
          <div className="grid grid-cols-12 items-end gap-x-4 gap-y-10 lg:gap-x-8">
            <div className="col-span-12 min-w-0 lg:col-span-7">
              <h1 className="display max-w-[16ch] text-[clamp(2.4rem,5.6vw,5.2rem)]">{d.name}</h1>
              <p className="lead mt-7 max-w-[40ch] text-[clamp(1.2rem,2vw,1.7rem)]">{d.oneLine}</p>
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <KindChip kind={d.kind} />
                <Pill>{TEMPOS[d.tempo]}</Pill>
                <Pill>Shows over {pace.toLowerCase()}</Pill>
                <Pill>Reaches {reach.toLowerCase()}</Pill>
              </div>
            </div>
            <div className="col-span-12 min-w-0 lg:col-span-5">
              {d.figure && (
                <div className="rounded-2xl p-6 lg:p-8" style={{ background: 'var(--acid)' }}>
                  <p className="serif text-[clamp(2.8rem,6vw,4.6rem)] leading-none">{d.figure.value}</p>
                  <p className="mt-4 text-[16px] leading-[1.5]">{d.figure.label}</p>
                  <div className="mt-5 space-y-2">
                    <LevelStrip level={d.figure.level} />
                    <Cites keys={[d.figure.ref]} refs={d.references} />
                  </div>
                </div>
              )}
              <div className="mt-3 flex flex-col gap-2 rounded-2xl p-5" style={{ background: 'var(--paper-2)' }}>
                <LevelStrip level={d.core} prefix="That it is happening" />
                <LevelStrip level={d.harm} prefix="That it does harm" />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* IN STEP, OUT OF STEP */}
      <section id="change" className="scroll-mt-24 py-20 lg:py-28" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <Head kicker="1 · What held, and what is moving" title="In step, then out of step" />
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="min-w-0 rounded-2xl bg-white p-6 lg:p-8">
              <p className="label mb-4" style={{ color: 'var(--ink-2)' }}>
                In step
              </p>
              <p className="text-[17px] leading-[1.65]">{d.inStep}</p>
              <p className="label mb-2 mt-6" style={{ color: 'var(--ink-2)' }}>
                Kept there by
              </p>
              <p className="text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                {d.keptBy}
              </p>
            </div>
            <div className="min-w-0 rounded-2xl p-6 lg:p-8" style={{ background: wash(s.colour, 16) }}>
              <p className="label mb-4">Out of step</p>
              <p className="text-[17px] leading-[1.65]">{d.outOfStep}</p>
              <p className="label mb-2 mt-6">Driven by</p>
              <ul className="flex flex-wrap gap-2">
                {d.drivers.map((x) => (
                  <li key={x} className="rounded-full bg-white px-3 py-1.5 text-[14px] leading-[1.3]">
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      {/* WHAT FOLLOWS */}
      <section id="follows" className="scroll-mt-24 py-20 lg:py-28">
        <Container>
          <Head kicker="2 · What follows" title="Three steps out from the change" />
          <ol className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <Step label="First" claim={d.cascade.first} refs={d.references} colour={s.colour} pct={30} />
            <Step label="Then" claim={d.cascade.second} refs={d.references} colour={s.colour} pct={18} />
            <Step label="Further on" claim={d.cascade.third} refs={d.references} colour={s.colour} pct={8} />
          </ol>
          <p className="mt-4 max-w-[70ch] text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
            The bars under each step say how firm that step is. They usually get weaker from left to right, and the colour fades with them.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <Block label="Makes it worse">{d.amplifies}</Block>
            <Block label="Holds it back">{d.dampens}</Block>
            <Block label="Who and what is affected">{d.affected}</Block>
            <Block label="How it travels">{d.travels}</Block>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            <Block label="A point of no easy return?">{d.tipping ?? 'None is documented for this record.'}</Block>
            <Block label="The unexpected part" tone="var(--acid)">
              {d.surprise}
            </Block>
          </div>
        </Container>
      </section>

      {/* HOW FIRM */}
      <section id="evidence" className="scroll-mt-24 py-20 lg:py-28" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <Head kicker="3 · How firm" title="What is seen, what is shown, what is guessed" />
          <div className="grid grid-cols-12 gap-x-4 gap-y-3 lg:gap-x-8">
            <ul className="col-span-12 min-w-0 rounded-2xl bg-white px-6 lg:col-span-7 lg:px-8">
              {d.claims.map((c, k) => (
                <li key={k} className={`py-5 ${k ? 'border-t' : ''}`} style={{ borderColor: 'var(--rule)' }}>
                  <p className="text-[16px] leading-[1.55]">{c.text}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <LevelStrip level={c.level} />
                    <Cites keys={c.refs} refs={d.references} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="col-span-12 min-w-0 space-y-3 lg:col-span-5">
              <div className="rounded-2xl p-6 lg:p-8" style={{ background: '#000', color: '#fff' }}>
                <p className="label mb-3" style={{ color: 'var(--acid)' }}>
                  Where the evidence ends
                </p>
                <p className="text-[17px] leading-[1.6]">{d.evidenceEnds}</p>
              </div>
              <div className="rounded-2xl bg-white p-6 lg:p-8" style={{ border: '1.5px solid var(--ink)' }}>
                <p className="label mb-3">Where “out of rhythm” does not fit</p>
                <p className="text-[16px] leading-[1.6]">{d.weakFit}</p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* WHERE TO LOOK */}
      <section id="look" className="scroll-mt-24 py-20 lg:py-28">
        <Container>
          <Head kicker="4 · Where to look" title="From Berlin, and from further off" />
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Block label={d.berlin.visible ? 'Can be seen from Berlin' : 'Cannot be seen from Berlin'} tone={d.berlin.visible ? wash(s.colour, 16) : undefined}>
              {d.berlin.note}
            </Block>
            <div className="min-w-0 rounded-2xl p-6" style={{ background: 'var(--paper-2)' }}>
              <p className="label mb-3" style={{ color: 'var(--ink-2)' }}>
                Ties to distant places
              </p>
              {d.distant.length === 0 ? (
                <p className="text-[16px] leading-[1.6]">No tie to a distant place is documented for this record.</p>
              ) : (
                <ul className="space-y-4">
                  {d.distant.map((x) => (
                    <li key={x.place}>
                      <p className="text-[16px] leading-[1.55]">
                        <span className="serif">{x.place}.</span> {x.text}
                      </p>
                      <p className="mt-1.5">
                        <LevelStrip level={x.level} />
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          {view && (
            <div id="for-a-place" className="mt-3 grid min-w-0 scroll-mt-24 grid-cols-1 items-center gap-x-8 gap-y-5 rounded-2xl bg-white p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:p-8" style={{ border: '1.5px solid var(--ink)' }}>
              <div className="min-w-0">
                <p className="label mb-3 flex flex-wrap items-center gap-2" style={{ color: 'var(--ink-2)' }}>
                  See it for a place <Pill>Modelled by this project, not measured</Pill>
                </p>
                <p className="serif text-[22px] leading-[1.2]">{view.title}</p>
                <p className="mt-3 max-w-[70ch] text-[16px] leading-[1.6]">{view.text}</p>
                <p className="mt-2 text-[14px] leading-[1.5]" style={{ color: 'var(--ink-2)' }}>
                  It opens on Berlin, or on the place you last picked there.
                </p>
              </div>
              <IntentLink href={makerHref(view.part)} className="label inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-6" style={{ background: 'var(--acid)', color: '#000', border: '1px solid var(--ink)' }}>
                Open it on the calendar maker <span aria-hidden="true">→</span>
              </IntentLink>
            </div>
          )}
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Block label="What a visitor could be shown that normally stays unseen">{d.perceptible}</Block>
            <div className="min-w-0 rounded-2xl p-6" style={{ border: '1px solid var(--rule)' }}>
              <p className="label mb-3 flex flex-wrap items-center gap-2" style={{ color: 'var(--ink-2)' }}>
                A first pointer towards action <Pill>Not assessed yet</Pill>
              </p>
              <p className="text-[16px] leading-[1.6]">{d.lead.text}</p>
              <p className="label mt-3" style={{ color: 'var(--ink-2)' }}>
                Who could act · {ACTORS[d.lead.actor]}
              </p>
            </div>
          </div>

          <FoldList className="mt-10">
            <Fold id="records" title={`${d.datasets.length} open ${d.datasets.length === 1 ? 'record' : 'records'} to watch it in`} note="What each measures and how to get it" open>
              <ul>
                {d.datasets.map((x, k) => (
                  <li key={x.name} className={`grid grid-cols-1 gap-x-8 gap-y-1 py-4 md:grid-cols-3 ${k ? 'border-t' : ''}`} style={{ borderColor: 'var(--rule)' }}>
                    <p className="min-w-0 [overflow-wrap:anywhere]">
                      <a href={x.url} className="link-u serif text-[18px]" rel="noopener noreferrer" target="_blank">
                        {x.name}
                      </a>
                    </p>
                    <p className="min-w-0 text-[15px] leading-[1.55]">{x.measures}</p>
                    <p className="min-w-0 text-[15px] leading-[1.55]" style={{ color: 'var(--ink-2)' }}>
                      {x.access}
                      {x.api && (
                        <>
                          {' '}
                          <a href={x.api} className="link-u" rel="noopener noreferrer" target="_blank">
                            Can be read by a program
                          </a>
                        </>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            </Fold>
            <Fold id="sources" title={`${d.references.length} ${d.references.length === 1 ? 'source' : 'sources'} for this record`}>
              <ul>
                {d.references.map((r) => (
                  <li key={r.key} id={`ref-${r.key}`} className="scroll-mt-24 border-t py-3 text-[14px] leading-[1.55] [overflow-wrap:anywhere]" style={{ borderColor: 'var(--rule)' }}>
                    {r.authors} ({r.year}). {r.title}. <span style={{ color: 'var(--ink-2)' }}>{r.venue}.</span>{' '}
                    <a href={r.doi ? `https://doi.org/${r.doi}` : r.url} className="link-u" rel="noopener noreferrer" target="_blank">
                      {r.doi ? `doi:${r.doi}` : 'Source'}
                    </a>
                    {!r.verified && (
                      <span className="label ml-2" style={{ color: 'var(--ink-2)' }}>
                        Link not opened
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </Fold>
          </FoldList>

          <nav aria-label="Other records" className="mt-14 grid grid-cols-1 gap-3 md:grid-cols-2">
            {before ? <Neighbour d={before} dir="Before" /> : <span />}
            {next ? <Neighbour d={next} dir="Next" /> : <span />}
          </nav>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
