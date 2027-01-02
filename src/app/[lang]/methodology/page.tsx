/**
 * /methodology — where every number on the observatory and twin pages comes
 * from, how it is worked out, and how far it can be trusted. The sources are
 * read from the same registry the observatory uses, the ranges from the same
 * priors the models run on, and the results table is computed when the page
 * is built, so this page cannot drift from the pages it describes.
 */
import type { Metadata } from 'next';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { Container, SectionHead, SiteFooter } from '@/components/Commons/ui';
import sourcesFile from '@/data/observatory/sources.json';
import { LEAF_KO, MIN_YEARS, SOIL_EARLY, SOIL_LATE, calendarAnalysis, closureRecord, mudAnalysis, thinnestAirYears } from '@/lib/analysis';
import { AWAKE, CALENDAR_DESIGN, CALENDAR_PRIORS, MUD_PRIORS, REFERENCES, designChecks, temperatureFactor, warmingFactor, type Prior } from '@/lib/bio';
import { BASE, KO_DAYS, RECENT, history } from '@/lib/history';
import { observatory, placeKeys } from '@/lib/observatory';
import { DATA, GROUPS, rawUrl, type Source } from '@/lib/sources';
import { REPO_URL } from '@/data/status';
import { sized } from '@/lib/img';
import { yearColour } from '@/lib/yearColour';

export const metadata: Metadata = {
  title: 'Sources and methods | Microseasons',
  description:
    'Where every number on the Microseasons observatory and digital twin comes from: the data sources, how days become 72 microseasons, the two temperature models, the ranges they run on, and what none of it can tell you.',
};

const SOURCES = sourcesFile.sources as Source[];
/** A link in a row of small-caps metadata: a full-height tap target with a plain underline. */
const META_LINK = 'inline-flex min-h-[44px] items-center underline underline-offset-[3px]';
const num = (v: number, d = 2) => v.toFixed(d).replace('-', '−');
const signed = (v: number, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`;
const coord = (lat: number, lon: number) => `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(4)}° ${lon >= 0 ? 'E' : 'W'}`;

const toc = [
  ['places', 'Places'],
  ['sources', 'Data sources'],
  ['spans', 'Days into microseasons'],
  ['cell', 'The mud-cell model'],
  ['calendar', 'The calendar model'],
  ['ranges', 'Ranges and runs'],
  ['results', 'Results'],
  ['mine', 'The mine site'],
  ['lineage', 'Where the method came from'],
  ['limits', 'Limits'],
  ['review', 'Review and keeping'],
  ['references', 'References'],
  ['reproduce', 'Reproduce it'],
];

function Table({ head, rows, min = 640 }: { head: string[]; rows: React.ReactNode[][]; min?: number }) {
  return (
    <div className="overflow-x-auto -mx-5 px-5 md:mx-0 md:px-0" tabIndex={0} role="region" aria-label={`Table: ${head.join(', ')}. Scrolls sideways on a narrow screen.`}>
      <table className="ms-table" style={{ minWidth: min }}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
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

function Formula({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-6 overflow-x-auto rounded-2xl px-5 py-4" style={{ background: 'var(--paper-2, #f4f4f2)' }} tabIndex={0} role="group" aria-label="Formula. Scrolls sideways on a narrow screen.">
      <pre className="whitespace-pre text-[13px] leading-[1.7]" style={{ fontFamily: 'var(--font-plex-mono), ui-monospace, monospace', color: 'var(--ink)' }}>
        {children}
      </pre>
    </div>
  );
}

function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-[68ch] space-y-5 text-[17px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
      {children}
    </div>
  );
}

/** The year as 24 solar terms of three microseasons each: 72 marks in the colour of their time of year. */
function YearGrid() {
  return (
    <>
      <div role="img" aria-label="The year drawn as 72 marks in 24 groups of three, coloured from late winter through summer and back" className="grid grid-cols-6 gap-x-3 gap-y-4 rounded-2xl p-5" style={{ border: '1px solid var(--rule)', background: '#fff' }}>
        {Array.from({ length: 24 }, (_, t) => (
          <span key={t} className="flex min-w-0" style={{ gap: 2 }}>
            {[1, 2, 3].map((k) => (
              <span key={k} className="min-w-0 flex-1" style={{ height: 34, borderRadius: 3, background: yearColour(t * 3 + k) }} />
            ))}
          </span>
        ))}
      </div>
      <figcaption className="mt-3 text-[14px] leading-[1.5]" style={{ color: 'var(--ink-2)' }}>
        The 72 spans in order from 4 February, top left: 24 solar terms, each cut in three. Each mark is four to seven days.
      </figcaption>
    </>
  );
}

/** One year of a model as a band: the middle of the runs as a line, and the span 90% of them fall in as a fill. */
function BandFigure({ kos, place, year }: { kos: { band: { p05: number; p50: number; p95: number } | null }[]; place: string; year: string }) {
  const W = 360;
  const H = 200;
  const top = Math.max(0.1, ...kos.map((k) => k.band?.p95 ?? 0));
  const x = (i: number) => +((i / (kos.length - 1)) * W).toFixed(1);
  const y = (v: number) => +(H - (v / top) * (H - 12)).toFixed(1);
  const has = kos.map((k, i) => ({ i, b: k.band })).filter((k): k is { i: number; b: { p05: number; p50: number; p95: number } } => k.b !== null);
  const area = `M${has.map((k) => `${x(k.i)},${y(k.b.p95)}`).join('L')}L${[...has].reverse().map((k) => `${x(k.i)},${y(k.b.p05)}`).join('L')}Z`;
  const line = `M${has.map((k) => `${x(k.i)},${y(k.b.p50)}`).join('L')}`;
  return (
    <>
      <div className="rounded-2xl p-5" style={{ border: '1px solid var(--rule)', background: '#fff' }}>
        <p className="label mb-3" style={{ color: 'var(--ink-2)', fontSize: 10 }}>
          Modelled · mud-cell voltage · {place}, {year}
        </p>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The modelled mud-cell voltage through the 72 microseasons at ${place}: a wide band, highest in summer at up to ${top.toFixed(2)} volts, and zero when the soil freezes`} style={{ display: 'block', width: '100%', height: 'auto', overflow: 'visible' }}>
          <path d={area} fill="var(--acid)" />
          <path d={line} fill="none" stroke="var(--ink)" strokeWidth="1.6" />
          <line x1="0" x2={W} y1={H} y2={H} stroke="var(--ink)" strokeWidth="1" />
        </svg>
        <p className="label mt-2 flex justify-between" style={{ color: 'var(--ink-2)', fontSize: 10 }}>
          <span>4 Feb</span>
          <span>summer</span>
          <span>3 Feb</span>
        </p>
      </div>
      <figcaption className="mt-3 text-[14px] leading-[1.5]" style={{ color: 'var(--ink-2)' }}>
        What a band looks like. The line is the middle of 1,500 runs; nine runs in ten fall inside the fill, which reaches {top.toFixed(2)} V at its widest. A model, not a reading.
      </figcaption>
    </>
  );
}

/** A picture that stands beside a section's text: a model still or a satellite view, with what it is and where the live one sits. */
interface Picture {
  src: string;
  alt: string;
  kind: string;
  caption: string;
  href: string;
  cta: string;
  contain?: boolean;
}

function Section({ id, kicker, title, picture, aside, children }: { id: string; kicker: string; title: string; picture?: Picture; /** A drawn figure that stands beside the text in place of a picture. */ aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t py-20 lg:py-28" style={{ borderColor: 'var(--rule)' }}>
      <Container>
        <SectionHead kicker={kicker} title={title} />
        {picture ? (
          <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="order-2 min-w-0 lg:order-1">{children}</div>
            <figure className="order-1 m-0 min-w-0 self-start lg:sticky lg:top-24 lg:order-2">
              <Link href={picture.href} className="group relative block overflow-hidden rounded-2xl" style={{ border: '1px solid var(--rule)', background: '#efece6', aspectRatio: '4 / 3' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...sized(picture.src, '(min-width: 1024px) 40vw, 100vw')} alt={picture.alt} loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none ${picture.contain ? 'object-contain' : 'object-cover'}`} />
                <span className="label absolute left-3 top-3 rounded-full px-2 py-1" style={{ background: '#fff', border: '1px solid var(--ink)', fontSize: 10 }}>
                  {picture.kind}
                </span>
              </Link>
              <figcaption className="mt-3 text-[14px] leading-[1.5]" style={{ color: 'var(--ink-2)' }}>
                {picture.caption}{' '}
                <Link href={picture.href} className="inline-flex min-h-[44px] items-center underline underline-offset-4" style={{ color: 'var(--ink)' }}>
                  {picture.cta}
                </Link>
              </figcaption>
            </figure>
          </div>
        ) : aside ? (
          <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="order-2 min-w-0 lg:order-1">{children}</div>
            <figure className="order-1 m-0 min-w-0 self-start lg:sticky lg:top-24 lg:order-2">{aside}</figure>
          </div>
        ) : (
          children
        )}
      </Container>
    </section>
  );
}

const distText = (p: Prior) => {
  const d = p.dist;
  const u = p.unit && p.unit !== '×' ? ` ${p.unit}` : p.unit === '×' ? ' ×' : '';
  if (d.kind === 'point') return `${d.value}${u}`;
  if (d.kind === 'uniform') return `${d.lo} to ${d.hi}${u}, any value equally likely`;
  return `${d.lo} to ${d.hi}${u}, most likely ${d.mode}`;
};

const EVIDENCE: Record<Prior['evidence'], string> = {
  measured: 'Measured here',
  literature: 'Published elsewhere',
  vendor: 'Catalogue figure',
  design: 'Design choice',
  assumed: 'Assumed',
};

/** How many of a model's inputs are of each kind, for the line a shut table shows: "3 published elsewhere, 2 assumed". */
const kindTally = (priors: Prior[]) =>
  (Object.keys(EVIDENCE) as Prior['evidence'][])
    .map((k) => [k, priors.filter((p) => p.evidence === k).length] as const)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${n} ${EVIDENCE[k].toLowerCase()}`)
    .join(', ');

/** The three ways a paper was read, each with the heading its part of the reference list is shut under. */
const READ_AS: [(typeof REFERENCES)[number]['read'], string][] = [
  ['full text', 'Papers read in full'],
  ['abstract', 'Papers read as an abstract'],
  ['through another paper', 'Papers read through another paper'],
];

function PriorRows(priors: Prior[]) {
  return priors.map((p) => [
    p.label,
    distText(p),
    EVIDENCE[p.evidence],
    <>
      {p.basis}
      {p.refs.length > 0 && (
        <span className="mt-2 block label" style={{ color: 'var(--ink-3)' }}>
          {p.refs.map((id, i) => (
            <span key={id}>
              {i > 0 && ' · '}
              <a href={`#ref-${id}`} className="link-u">
                {id}
              </a>
            </span>
          ))}
        </span>
      )}
    </>,
  ]);
}

export default function MethodologyPage() {
  const results = placeKeys.map((key) => {
    const p = observatory.places[key];
    const mud = mudAnalysis(key);
    const hall = calendarAnalysis(key, 'hall');
    return { key, p, mud, hall };
  });
  const gallery = calendarAnalysis('berlin', 'gallery');
  const checks = designChecks();
  const marl = observatory.places.marl;
  const noProjections = placeKeys.filter((k) => history[k].future.models === 0).map((k) => observatory.places[k].name);
  const anodeMid = { q10: 1.6, optC: 30, maxC: 47 };
  const cold = warmingFactor(4, anodeMid);
  const cardinalCold = temperatureFactor(4, { minC: 0, optC: 33, maxC: 47 });
  const usedRefs = new Set([...MUD_PRIORS, ...CALENDAR_PRIORS].flatMap((p) => p.refs));
  const groupKeys = Object.keys(GROUPS) as (keyof typeof GROUPS)[];
  const calendarOwnPriors = CALENDAR_PRIORS.filter((p) => !p.id.startsWith('anode.'));

  return (
    <main className="ms overflow-x-clip">
      <section className="pt-32 lg:pt-40">
        <Container>
          <div className="flex flex-wrap justify-between gap-4 label border-b pb-10" style={{ color: 'var(--ink-3)', borderColor: 'var(--rule)' }}>
            <span>Microseasons · sources and methods</span>
            <span>Sources checked {sourcesFile.accessed}</span>
          </div>
          <div className="grid grid-cols-12 gap-x-6 gap-y-10 pt-12 lg:pt-16">
            <h1 className="col-span-12 lg:col-span-10 display text-[clamp(2.8rem,7vw,7.4rem)]">Where every number comes from, and how far to trust it.</h1>
            <div className="col-span-12 md:col-span-7 lg:col-span-6">
              <p className="lead text-[clamp(1.3rem,2vw,1.7rem)]" style={{ color: 'var(--ink-2)' }}>
                The <Link href="/observatory" className="link-u">observatory</Link> and the <Link href="/installation" className="link-u">interactive design model of the installation</Link> show
                measurements, models and design figures side by side. This page says which is which, how each is worked out, and what
                would change the answer.
              </p>
            </div>
            <aside className="col-span-12 self-end border-t pt-5 md:col-span-4 md:col-start-9" style={{ borderColor: 'var(--ink)' }}>
              <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                In one paragraph
              </p>
              <p className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                The observatory is working software; the mud cells and the installation are designs, so nothing about a cell or a panel is measured. The satellite record and the species
                sightings are recorded and open; the weather figures are a weather model&apos;s estimate, also open. The two models turn temperature into a voltage or a power using ranges read from published
                work, and report a band, not a figure. On those ranges the calendar&apos;s fuel cells give well under a tenth of the power
                the design sheet states.
              </p>
            </aside>
          </div>
        </Container>
      </section>

      {/* Three ways in, for three kinds of reader */}
      <section aria-label="Where to start" className="mt-16">
        <Container>
          <ul className="grid gap-6 md:grid-cols-3">
            {[
              ['#names', 'How the Berlin calendar was written', 'Who named the 72 seasons, from which records, and what a name can and cannot claim.'],
              ['#sources', 'Where the records come from', 'The satellites, the weather model, the soil maps and the sightings, each with how far to trust it.'],
              ['#cell', 'How the installation was estimated', 'The two models that turn a temperature into a voltage or a power, and what they say about the design.'],
            ].map(([href, title, what]) => (
              <li key={href} className="border-t pt-5" style={{ borderColor: 'var(--ink)' }}>
                <a href={href} className="group block">
                  <span className="serif block text-[clamp(1.4rem,2vw,1.75rem)] leading-tight underline-offset-4 group-hover:underline">{title}</span>
                  <span className="mt-2 block text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                    {what}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section id="names" className="scroll-mt-24 pt-20 lg:pt-28">
        <Container>
          <SectionHead kicker="Start here · The Berlin names" title="How the Berlin calendar was written." />
          <Prose>
            <p>
              One person wrote the <Link href="/calendar" className="link-u">Berlin calendar</Link>, from what people recorded within 3 km of Tempelhofer Feld in each five days of 2025–26 and from the weather a model
              gives for those days. A name is an interpretation of one year at one place: a first draft, not a rule for every year.
            </p>
          </Prose>
          <FoldList className="mt-10">
            <Fold title="What each Berlin name rests on, and what is the writer’s own" note="Sightings from iNaturalist, weather from ERA5-Land, and wording that is a reading of them.">
              <Prose>
            <p>
              The <Link href="/calendar" className="link-u">Berlin calendar</Link> gives each of the 72 spans of the traditional calendar a new name and one line, in the manner of the Japanese names. One
              person wrote them, for this site. Each rests on what people recorded within 3 km of Tempelhofer Feld in those five days of the 2025–26 cycle (sightings shared on iNaturalist),
              or on the weather a model gives for those days (ERA5-Land), and each entry says which under the words “from the record”.
            </p>
            <p>
              A name is an interpretation. The sighting or the weather figure beside it is the evidence; the wording around it (rooks “walking in pairs”) is the writer&apos;s reading of that record, not a
              separate observation. Where few sightings were shared in a span, the name leans on the weather. It is one year at one place: a first draft, not a rule for every year, and the plan for
              rewriting it with the people the records come from is under <a href="#review" className="link-u">review and keeping</a>.
            </p>
          </Prose>
            </Fold>
            <Fold title="How a make-your-own calendar is written" note="A language model drafts it, a second pass checks it against the records, and the person who asked corrects it.">
              <Prose>
                <p>
                  A calendar made with the <Link href="/generate" className="link-u">make-your-own tool</Link> is written differently: a language model drafts it from ten years of a place&apos;s weather, the length of
                  its days and local sightings, a second pass checks each entry against those records, and the person who asked for it corrects it.
                </p>
              </Prose>
            </Fold>
          </FoldList>
        </Container>
      </section>

      <nav aria-label="On this page" className="mt-20 border-y" style={{ borderColor: 'var(--ink)' }}>
        <Container>
          <ol className="flex gap-8 overflow-x-auto py-4 label whitespace-nowrap" style={{ color: 'var(--ink-2)' }}>
            {toc.map(([id, t], i) => (
              <li key={id}>
                <a href={`#${id}`} className="inline-flex min-h-[44px] items-center">
                  <span style={{ color: 'var(--ink-3)' }}>{i + 1}</span>&nbsp; {t}
                </a>
              </li>
            ))}
          </ol>
        </Container>
      </nav>

      <Section
        id="places"
        kicker="1 · Places"
        title="Four points on the ground."
        picture={{ src: '/images/observatory/s2/berlin-1-wide.jpg', alt: 'Tempelhofer Feld in Berlin seen from orbit, a pale field among streets', kind: 'Recorded · Sentinel-2', caption: 'The Berlin point: Tempelhofer Feld from orbit in June. Every figure for Berlin is taken at the centre of this field.', href: '/observatory#scales', cta: 'See it at twelve scales' }}
      >
        <Prose>
          <p>
            Every series is taken at one point per place: the centre of one satellite pixel, of the weather-model cell that contains it and
            of every square drawn around it. Three are city sites. The fourth is the pit yard of a closed coal mine, added so that the same
            methods can be read against ground whose use ended on a known day. The fifth is a farming hamlet on the Atlantic shore of
            Long Island, where half of every square is sea.
          </p>
        </Prose>
        <FoldList className="mt-10">
          <Fold title="The five points, their weather stations and weather models" note={`${results.map(({ p }) => p.name).join(', ')}: coordinates, weather station and weather model.`}>
            <Table
              head={['Place', 'Site point', 'Weather station', 'Weather model, 2025 cycle']}
              rows={results.map(({ key, p }) => [
                <>
                  {p.name}
                  <span className="mt-1 block text-[14px]" style={{ color: 'var(--ink-2)', fontFamily: 'inherit' }}>
                    {p.site}
                    {p.kind === 'mine' && p.closed ? `. Coal mine, closed ${p.closed}.` : ''}
                  </span>
                </>,
                coord(p.lat, p.lon),
                `${history[key].station.name} (${history[key].station.id}), ${history[key].station.km} km away, record from ${history[key].from}`,
                p.model ? `${p.model.label}, about ${p.model.gridKm} km cell. ${p.model.note}` : 'Open-Meteo archive, about 9 km cell',
              ])}
            />
          </Fold>
          <Fold title="The mine site: Auguste Victoria, Marl" note="Its station history describes the region, not the yard.">
            <Prose>
              <p>
                The mine site is the former Auguste Victoria colliery at Marl in the Ruhr, shafts 3 and 7, which stopped on 18 December 2015 and
                is being rebuilt as an industrial estate. Its point is the centre of the mapped site outline. No long station record lies closer
                than Bochum, so its station history describes the region, not the yard.
              </p>
            </Prose>
          </Fold>
          <Fold title="The shore site: Wainscott, New York" note="Half of every square around it is the Atlantic.">
            <Prose>
              <p>
                Wainscott is a farming hamlet on the south fork of Long Island, New York. Its point is in the fields just north of Wainscott
                Pond, 900 m from the ocean beach, so about half of every square drawn around it is the Atlantic. Satellite pixels over open
                water carry no greenness reading and are left blank. Its long record is the Bridgehampton cooperative station, kept since 1930.
              </p>
            </Prose>
          </Fold>
        </FoldList>
      </Section>

      <Section
        id="sources"
        kicker="2 · Data sources"
        title="What was read, and from whom."
        picture={{ src: '/images/observatory/decades/berlin-1985.jpg', alt: 'Berlin from orbit in 1985, the airfield a pale oval among streets', kind: 'Recorded · satellite', caption: 'One of the sources: Berlin from orbit in 1985, the first of forty years of pictures of the same ground.', href: '/observatory#time', cta: 'See all forty years' }}
      >
        <Prose>
          <p>
            Each source is one of seven kinds of knowledge, and the pages never merge kinds: a measured value and a modelled one are shown
            apart and labelled. These are the {SOURCES.length} sources in the registry the observatory itself reads. Open one for its citation,
            its limits, what it is shown as there, and a link that fetches the same raw data for each place.
          </p>
        </Prose>
        {groupKeys.map((g) => {
          const list = SOURCES.filter((s) => s.group === g);
          return (
            <div key={g} className="mt-12 grid grid-cols-12 gap-x-4 gap-y-5 lg:gap-x-8">
              <div className="col-span-12 min-w-0 md:col-span-4">
                <h3 className="text-[1.35rem] leading-[1.2] tracking-[-0.02em]" style={{ color: 'var(--ink)' }}>
                  {GROUPS[g].label}
                </h3>
                <p className="label mt-2" style={{ color: 'var(--ink-3)' }}>
                  {list.length} {list.length === 1 ? 'source' : 'sources'}
                </p>
                <p className="mt-2 text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                  {GROUPS[g].note}
                </p>
              </div>
              {list.length > 0 && (
                <Fold className="col-span-12 min-w-0 self-start md:col-span-8" title={`${GROUPS[g].label}: ${list.length === 1 ? 'the one source' : `all ${list.length} sources`}`} note={list.length > 2 ? `${list.slice(0, 2).map((x) => x.title).join('; ')}; and ${list.length - 2} more.` : list.map((x) => x.title).join('; ')} bodyClassName="!pt-0">
                <FoldList>
                  {list.map((s) => (
                    <Fold key={s.id} id={`src-${s.id}`} className="scroll-mt-24" title={s.title} note={s.resolution ?? s.provider}>
                      <div className="space-y-2 text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                        <p className="label" style={{ color: 'var(--ink-3)' }}>
                          {GROUPS[s.group].label} · {s.provider}
                        </p>
                        <p className="[overflow-wrap:anywhere]" style={{ color: 'var(--ink)' }}>
                          {s.citation}
                        </p>
                        {s.caveats.map((c) => (
                          <p key={c}>{c}</p>
                        ))}
                        {DATA.some((d) => d.source === s.id) && (
                          <p className="label" style={{ color: 'var(--ink-3)' }}>
                            Shown in the Observatory as: {DATA.filter((d) => d.source === s.id).map((d) => d.label).join(' | ')}
                          </p>
                        )}
                        {rawUrl(s.id, observatory.places[placeKeys[0]]) && (
                          <p className="label flex flex-wrap items-center gap-x-5" style={{ color: 'var(--ink-3)' }}>
                            <span>Raw data for</span>
                            {placeKeys.map((k) => {
                              const raw = rawUrl(s.id, observatory.places[k]);
                              return raw ? (
                                <a key={k} href={raw} className={META_LINK}>
                                  {observatory.places[k].name}
                                </a>
                              ) : null;
                            })}
                          </p>
                        )}
                        <p className="label flex flex-wrap items-center gap-x-5 pt-1" style={{ color: 'var(--ink-3)' }}>
                          {s.doi && (
                            <a href={`https://doi.org/${s.doi}`} className="inline-flex min-h-[44px] items-center break-all" style={{ textTransform: 'none', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                              doi:{s.doi}
                            </a>
                          )}
                          {s.provider !== 'This project' && (
                            <a href={s.url} className={META_LINK}>
                              About this dataset
                            </a>
                          )}
                          {s.licenceUrl ? (
                            <a href={s.licenceUrl} className={META_LINK}>
                              {s.licence}
                            </a>
                          ) : (
                            <span>{s.licence}</span>
                          )}
                          <span>Checked {s.accessed}</span>
                        </p>
                      </div>
                    </Fold>
                  ))}
                </FoldList>
                </Fold>
              )}
            </div>
          );
        })}
      </Section>

      <Section id="spans" kicker="3 · Days into microseasons" title="How 365 days become 72 spans." aside={<YearGrid />}>
        <Prose>
          <p>
            The 72 microseasons keep fixed calendar dates, 4 February to 3 February, each four to seven days long. A cycle year named 2025
            runs from 4 February 2025 to 3 February 2026. The table has no leap day: 29 February is folded into the span that holds the
            28th.
          </p>
        </Prose>
        <FoldList className="mt-10">
          <Fold title="How daily values become one number per span" note="Means or sums, and how many days a span needs to count.">
            <Prose>
              <p>
                Daily values are reduced to one number per span. Temperatures, soil moisture and cloud are means; rain and snowfall are sums; the
                lowest temperature is the lowest daily minimum. In the long station record a span needs values on at least 60% of its days to
                count, and on 99% of them for a rain total, or it is left empty. Station temperature is the mean of the daily maximum and
                minimum.
              </p>
            </Prose>
          </Fold>
          <Fold title="How a span's climate and its trend are worked out" note={`Thirty-year means, ${BASE[0]} to ${BASE[1]} against ${RECENT[0]} to ${RECENT[1]}.`}>
            <Prose>
              <p>
                A span&apos;s climate is its mean over thirty years: {BASE[0]} to {BASE[1]} as the base and {RECENT[0]} to {RECENT[1]} as the
                present, each needing at least twenty of the thirty. Trends are Theil-Sen slopes, the median of the slopes between every pair of
                years, which one freak year cannot move.
              </p>
            </Prose>
          </Fold>
          <Fold title="How far a season has moved, in days" note="An interpretation, and labelled as one.">
            <Prose>
              <p>
                How far a season has moved is an interpretation, and is labelled as one. If a span is now warmer than in the base period, the
                old warmth arrives earlier in spring and leaves later in autumn:
              </p>
            </Prose>
            <Formula>{`days moved = − (present mean − base mean) ÷ (how fast the base-period year warms or cools at this span, °C per day)

the rate is taken across the two spans before and the two after, ${(3 * KO_DAYS).toFixed(1)} days apart;
where it is under 0.06 °C per day (midsummer, midwinter) no answer is given`}</Formula>
          </Fold>
          <Fold title="Where the projections come from" note="Seven climate models. They are climate, not a forecast of any year.">
            <Prose>
              <p>
                Projections are seven climate models of the CMIP6 HighResMIP set. Each is shifted so that its 1991 to 2020 mean for a span
                equals the station&apos;s, then smoothed over eleven years; the page shows the lowest, middle and highest of the seven. They are
                climate, not a forecast of any year.
                {noProjections.length > 0 && ` ${noProjections.join(' and ')} ${noProjections.length === 1 ? 'has' : 'have'} none yet: the projection service did not answer on the day the place was built.`}
              </p>
            </Prose>
          </Fold>
          <Fold title="Which satellite looks and species records count" note="Cloud, snow and fill are never filled in. Sightings say nothing about what was absent.">
            <Prose>
              <p>
                A satellite look counts only if the product&apos;s own reliability flag is good or marginal; cloud, snow and fill are shown as
                looked-and-saw-nothing, never filled in. The finer satellite counts a pass where at least 70% of the site box is classified
                clear, with greenness (B08 − B04) ÷ (B08 + B04 − 2000) after removing the offset its reflectances carry. Species records are
                everything verifiable within 3 km: they show that someone was there and looked, and say nothing about what was absent.
              </p>
            </Prose>
          </Fold>
        </FoldList>
      </Section>

      <Section
        id="cell"
        kicker="4 · The mud-cell model"
        title="A voltage from soil temperature."
        picture={{ src: '/images/models/jar.jpg', alt: 'A glass jar of layered mud cut open, with one electrode buried, one near the air, and a meter', kind: '3D model · design', caption: 'The cell the model stands for: a jar of wet soil, one electrode buried and one near the air.', href: '/classroom#cell', cta: 'Turn the model', contain: true }}
      >
        <Prose>
          <p>
            A mud cell is a jar of wet soil with one electrode buried and one near the air. Bacteria on the buried electrode pass it
            electrons, and a resistor between the two shows a small voltage. The classroom edition will measure this. Until it does, the
            observatory shows what such a cell might read, from soil temperature alone.
          </p>
          <p>The model assumes three things that a real cell may not honour:</p>
        </Prose>
        <ul className="mt-6 max-w-[68ch] list-disc space-y-3 pl-5 text-[17px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
          <li>The microbes set the current. A cell held back by its wiring, its resistor or its food supply answers less to temperature.</li>
          <li>The cell is settled. A new cell takes weeks to reach its plateau, and longer in the cold; several studies found cells started cold never caught up.</li>
          <li>The soil temperature is that of the top 7 to 10 cm from a weather model or reanalysis, not of a jar on a windowsill or in a bed.</li>
        </ul>
        <FoldList className="mt-10">
          <Fold title="The formula: voltage from soil temperature" note="Zero at or below 0 °C; otherwise a plateau times a response to temperature.">
            <Formula>{`voltage = 0                                   if the soil is at or below 0 °C
voltage = plateau × response(T)               otherwise

response(T) = q ^ ((T − optimum) ÷ 10)        below the optimum
response(T) = (limit − T) ÷ (limit − optimum) between the optimum and the limit
response(T) = 0                               at and above the limit

plateau   the voltage of a settled cell at its best temperature
q         how many times the output rises per 10 °C (a Q10)`}</Formula>
          </Fold>
          <Fold title="What changed since the first version" note="Every figure was assumed; each is now a range with a source.">
            <Prose>
              <p>
                The first version used a flat plateau of 0.35 V, halved for every 10 °C below 25 °C, with every figure assumed. The shape
                stays, because it is what the literature reports, but each figure is now a range with a source (the table under{' '}
                <a href="#ranges" className="link-u">Ranges and runs</a>). The middle of the ranges gives 0.35 V at 30 °C and 1.6 times less per
                10 °C below that.
              </p>
            </Prose>
          </Fold>
          <Fold title="A curve that was tried first and set aside" note="The cardinal temperature model falls away too steeply in the cold.">
            <Prose>
              <p>
                A different curve was tried first and set aside. The cardinal temperature model, standard for microbial growth and used below
                for the algae, falls away too steeply near its minimum: with a minimum at freezing it gives {num(cardinalCold * 100, 0)}% of the
                optimum at 4 °C. Established cells have been measured at 9% to 34% of their warm output at 4 °C. The response above gives{' '}
                {num(cold * 100, 0)}% at its middle values, inside that span.
              </p>
            </Prose>
          </Fold>
          <Fold title="What “awake” means" note={`A span in which the cell is above ${AWAKE * 100}% of its plateau.`}>
            <Prose>
              <p>
                <strong style={{ color: 'var(--ink)' }}>Awake</strong> is this project&apos;s word for a span in which the cell is above{' '}
                {AWAKE * 100}% of its plateau. The count of awake spans in a year is the length of the cell&apos;s own season, and its trend
                through the soil record ({SOIL_EARLY[0]} to {SOIL_LATE[1]}) is the cell&apos;s version of a season moving.
              </p>
            </Prose>
          </Fold>
        </FoldList>
      </Section>

      <Section
        id="calendar"
        kicker="5 · The calendar model"
        title="Watts from a room's temperature."
        picture={{ src: '/images/models/standing-grid.jpg', alt: 'A grid of small glass panels on a steel stand, fed from one vessel of algae', kind: '3D model · design', caption: 'The array the model adds up: 72 panels on one stand, each a fuel cell behind a chamber of algae.', href: '/standing-calendar#model', cta: 'Turn the model', contain: true }}
      >
        <Prose>
          <p>
            Each of the calendar&apos;s {CALENDAR_DESIGN.cells} panels holds a microbial fuel cell fed with acetate, behind a chamber of
            algae that supply its cathode with oxygen. The model asks one question of the design: across a year, in a given room, how much
            electrical power would the array give, and how well would the algae grow?
          </p>
          <p>
            What the model leaves out matters as much as what it holds. It treats the anode as the only thing that answers to temperature.
            It has no light, so the algae&apos;s oxygen supply never limits the cathode, day or night. It has no fouling, no drift in the
            culture and no ageing of the membrane. Each of those can only lower the result.
          </p>
        </Prose>
        <FoldList className="mt-10">
          <Fold title="The formulas: array power, share returned, algal growth" note="Two rooms: conditioned at 18 to 26 °C, or unheated at the outdoor mean plus 0 to 5 °C.">
            <Formula>{`array power = power per m² of anode × ${CALENDAR_DESIGN.anodeAreaM2} m² × ${CALENDAR_DESIGN.cells} cells × response(T)

share returned = array power × converter efficiency ÷ ${CALENDAR_DESIGN.drawW} W

algal growth (share of best) = cardinal(T)

cardinal(T) =            (T − Tmax)(T − Tmin)²
              ─────────────────────────────────────────────────────────────────
              (Topt − Tmin) [ (Topt − Tmin)(T − Topt) − (Topt − Tmax)(Topt + Tmin − 2T) ]

              and 0 at or outside Tmin and Tmax   (Rosso, Lobry & Flandrois 1993)

T = a value between 18 and 26 °C                  in a conditioned room
T = outdoor mean of the span + 0 to 5 °C          in an unheated hall`}</Formula>
            <Prose>
              <p>
                The response is the same one the mud cell uses, since both are anode biofilms. The outdoor mean of each span is the
                station&apos;s {RECENT[0]} to {RECENT[1]} mean, from the years that have a value (at least {MIN_YEARS}).
              </p>
            </Prose>
          </Fold>
        </FoldList>
      </Section>

      <Section id="ranges" kicker="6 · Ranges and runs" title="A band instead of a figure." aside={<BandFigure kos={results[0].mud.cycle.kos} place={results[0].p.name} year={results[0].p.spans[0].from.slice(0, 4)} />}>
        <Prose>
          <p>
            Every uncertain input is a range: the lowest and highest values a careful reader of the sources would defend, and the value
            they point to most often. A model is run 1,500 times; each run draws every input afresh from its range; the page reports the
            value that 5%, 50% and 95% of the runs fall below.
          </p>
          <p>
            A range marked <em>Published elsewhere</em> was read from the papers under{' '}
            <a href="#references" className="link-u">References</a>, where each is marked by how much of it was read. None is marked{' '}
            <em>Measured here</em>.
          </p>
        </Prose>
        <FoldList className="mt-10">
          <Fold title="How the draws are made and the inputs ranked" note="A seeded generator, and a rank correlation to say which unknown matters most.">
            <Prose>
              <p>
                The draws come from a seeded generator, so the same numbers appear on every visit and in the tests.
              </p>
              <p>
                Most ranges are drawn as a smooth bump (a beta-PERT distribution) that peaks at the most likely value. The inputs are drawn
                independently of one another. To say which unknown matters most, the runs are ranked by each input and by the output, and the
                two rankings compared (Spearman&apos;s rank correlation): near 1 or −1 means the output follows that input closely.
              </p>
            </Prose>
          </Fold>
          <Fold title="The mud cell's ranges" note={`${MUD_PRIORS.length} inputs: ${kindTally(MUD_PRIORS)}.`}>
            <Table head={['Input', 'Range', 'Kind', 'Where the range comes from']} rows={PriorRows(MUD_PRIORS)} min={760} />
          </Fold>
          <Fold title="The calendar's ranges" note={`${calendarOwnPriors.length} inputs: ${kindTally(calendarOwnPriors)}. Plus the three anode inputs of the mud cell.`}>
            <Table head={['Input', 'Range', 'Kind', 'Where the range comes from']} rows={PriorRows(calendarOwnPriors)} min={760} />
            <p className="mt-6 max-w-[68ch] text-[15px]" style={{ color: 'var(--ink-3)' }}>
              The calendar also uses the three anode inputs of the mud cell, unchanged.
            </p>
          </Fold>
        </FoldList>
      </Section>

      <Section
        id="results"
        kicker="7 · Results"
        title="What the models say."
        picture={{ src: '/images/overview/instrument.jpg', alt: 'The instrument: a hall of 72 panels with a chart of the year above it', kind: 'Modelled · on screen', caption: 'Every result below can be tried in the instrument: pick a place, a season and a year.', href: '/observatory/instrument', cta: 'Open the instrument' }}
      >
        <Prose>
          <p>
            Computed when this page was built, from the same code the other pages use. Bands are 5% to 95% of the runs. Every row is a model
            result, not a measurement.
          </p>
          <p>
            The power figures on the parameters sheet are the main finding of this exercise. They ask each panel for 5 to 7.5 W per square
            metre of anode. Published two-chamber cells with this membrane and this kind of cathode give 0.04 to 0.38, and the model&apos;s
            range is set a little wider than that. The one published cell that has passed the sheet&apos;s figure, at 8.8, is a different
            design: a gas cathode pressed against an anion-exchange membrane, with no liquid at the cathode. The
            sheet&apos;s figures should be read as a target that the present design does not support, and the parameters table now says so
            on those rows.
          </p>
        </Prose>
        <FoldList className="mt-10">
          <Fold id="checks" className="scroll-mt-24" title="The design sheet's own figures, checked" note={`${checks.length} figures from the sheet, what follows from each, and a verdict.`}>
            <Table min={760} head={['The sheet says', 'What follows', 'Verdict']} rows={checks.map((c) => [c.claim, c.finding, c.label])} />
          </Fold>
          <Fold
            title="The calendar, by place and room"
            note={`Modelled array power in a conditioned room: ${num(gallery.power.p50)} W (${num(gallery.power.p05)} to ${num(gallery.power.p95)}), or ${num(gallery.returned.p50 * 100)}% of the ${CALENDAR_DESIGN.drawW} W draw.`}
          >
            <Table
              min={760}
              head={['Room', 'Array power, mean over the year', 'Share of the 60 W draw returned', 'Algal growth, share of best', `Spans with culture inside ${CALENDAR_DESIGN.cultureWindowC[0]}–${CALENDAR_DESIGN.cultureWindowC[1]} °C`]}
              rows={[
                ['Conditioned room, any place', gallery, null] as const,
                ...results.map(({ key, p, hall }) => [`Unheated hall, ${p.name}`, hall, thinnestAirYears(key)] as const),
              ].map(([label, y, thin]) => [
                <>
                  {label}
                  {thin !== null && thin < 20 && (
                    <span className="mt-1 block text-[13px]" style={{ color: 'var(--ink-3)', fontFamily: 'inherit' }}>
                      Some spans rest on as few as {thin} years of station record.
                    </span>
                  )}
                </>,
                `${num(y.power.p50)} W (${num(y.power.p05)} to ${num(y.power.p95)})`,
                `${num(y.returned.p50 * 100)}% (${num(y.returned.p05 * 100)} to ${num(y.returned.p95 * 100)})`,
                `${Math.round(y.growth.p50 * 100)}% (${Math.round(y.growth.p05 * 100)} to ${Math.round(y.growth.p95 * 100)})`,
                `${y.inWindowCentral} of 72`,
              ])}
            />
          </Fold>
          <Fold title="The mud cell, by place" note={`Modelled voltage and spans awake at ${results.length} places. The band is wide: the yearly mean could be half or one and a half times the middle value.`}>
            <Table
              min={820}
              head={['Place', 'Mean voltage, 2025 cycle', 'Spans awake, 2025 cycle', `Awake, ${SOIL_EARLY[0]}–${SOIL_EARLY[1]} → ${SOIL_LATE[0]}–${SOIL_LATE[1]}`, 'Trend', 'One yearly mean instead of 72 steps']}
              rows={results.map(({ p, mud }) => [
                p.name,
                `${num(mud.cycle.mean.p50)} V (${num(mud.cycle.mean.p05)} to ${num(mud.cycle.mean.p95)})`,
                `${mud.cycle.awakeCentral} (${Math.round(mud.cycle.awake.p05)} to ${Math.round(mud.cycle.awake.p95)})`,
                `${mud.early.awakeCentral} → ${mud.late.awakeCentral}`,
                mud.awakePerDecade === null ? 'None found' : `${signed(mud.awakePerDecade)} spans per decade (${signed(mud.awakePerDecade * KO_DAYS, 0)} days)`,
                mud.cycle.jensen.yearly === null ? '—' : `${signed((mud.cycle.jensen.yearly - 1) * 100, 0)}%`,
              ])}
            />
            <Prose>
              <p className="mt-8">
                Two things stand out. The band is wide: at every place the yearly mean could be half or one and a half times the middle value,
                and most of that width comes from not knowing the plateau, which one built cell would settle. And the step size matters less than
                expected: running the model on a single yearly mean temperature moves the answer by a few percent at most, because the response
                is close to a straight line over the temperatures these soils reach. The 72 steps earn their place by showing <em>when</em>, not
                by correcting <em>how much</em>.
              </p>
            </Prose>
          </Fold>
        </FoldList>
      </Section>

      <Section
        id="mine"
        kicker="8 · The mine site"
        title="One pixel, before and after."
        picture={{ src: '/images/observatory/s2/marl-1-wide.jpg', alt: 'The pit yard of the closed Auguste Victoria mine in Marl seen from orbit', kind: 'Recorded · Sentinel-2', caption: 'The pit yard at Marl from orbit. The figures below follow one square of this ground before and after the mine closed.', href: '/observatory#scales', cta: 'See it in the Observatory' }}
      >
        <Prose>
          <p>
            For the mine site the observatory adds one series: the greenness of the satellite pixel over the pit yard, averaged over the
            leaf season (spans {LEAF_KO[0]} to {LEAF_KO[1]}, early May to early October) of each year since 2000.
          </p>
          {(() => {
            const c = closureRecord('marl');
            if (!c || c.before === null || c.after === null) return null;
            return (
              <p>
                At Marl the pixel averaged {num(c.before)} before {c.closedYear} and {num(c.after)} since
                {c.trendBefore !== null ? `, with a trend of ${signed(c.trendBefore, 2)} per decade before` : ''}
                {c.trendAfter !== null ? ` and ${signed(c.trendAfter, 2)} per decade after` : ''}.
              </p>
            );
          })()}
          <p>
            This is a description, not a finding about recovery. One pixel 232 m wide mixes the yard, its sheds and the trees at its edge.
            Greenness falls when a yard is cleared or roofed and rises when it is left alone, and this yard has seen both. Nothing here
            measures gas, water or soil.
          </p>
        </Prose>
        <FoldList className="mt-10">
          <Fold title="How the before-and-after figures are worked out" note="Only usable looks count, and the year of closure belongs to neither side.">
            <Prose>
              <p>
                Only usable looks count, and a year with fewer than five is left blank. The year of closure belongs to neither side. The page gives the mean before, the
                mean since, and a Theil-Sen trend on each side where there are at least ten years.
              </p>
            </Prose>
          </Fold>
          <Fold
            title="Where this site's layers differ from the cities'"
            note={marl.model ? 'Its 2025 weather comes from a coarser model, and the soil map returns nothing for the point.' : 'The soil map returns nothing for the point: it leaves industrial ground blank.'}
          >
            <Prose>
              <p>
                {marl.model ? (
                  <>
                    Two of the site&apos;s layers differ from the cities&apos;. Its 2025 weather comes from a coarser model (see{' '}
                    <a href="#places" className="link-u">Places</a>), because the usual one had reached its daily request limit; rerunning the
                    fetch script replaces it. And the soil map returns nothing for the point: it leaves industrial ground blank.
                  </>
                ) : (
                  <>
                    One of the site&apos;s layers differs from the cities&apos;: the soil map returns nothing for the point, because it leaves
                    industrial ground blank. Its weather{history.marl.future.models > 0 ? ', station record and projections' : ' and station record'} are built exactly as theirs are.
                  </>
                )}
              </p>
            </Prose>
          </Fold>
        </FoldList>
      </Section>

      <Section id="lineage" kicker="9 · Where the method came from" title="Borrowed, and what was changed.">
        <Prose>
          <p>The models draw on two sister projects, and neither was taken whole.</p>
          <p>
            The mine site itself, Auguste Victoria, is the one Aftermine documents in most detail, which is why it was chosen. No
            emissions, water or regulatory data from either project appears on this site.
          </p>
        </Prose>
        <FoldList className="mt-10">
          <Fold title="From Collapse Earth: the temperature function" note="Used for the algae, rejected for the anode. Nothing of its reactor model is used.">
            <Prose>
              <p>
                <strong style={{ color: 'var(--ink)' }}>Collapse Earth</strong> models a methane-eating biofilter for abandoned coal mines. Its
                cardinal temperature function and its saturating (Monod) term are ported here unchanged, with their tests. The function is used
                for the algae, where the literature supports it, and was rejected for the anode on the evidence given above. Nothing of its
                reactor model, gas-safety envelope or methane figures is used.
              </p>
            </Prose>
          </Fold>
          <Fold title="From Aftermine: ranges, seeded runs and ranked drivers" note="The way of working is adopted here, in a smaller implementation.">
            <Prose>
              <p>
                <strong style={{ color: 'var(--ink)' }}>Aftermine</strong> runs a digital twin of a mine with every parameter carried as a
                distribution with a source and an evidence label, a seeded Monte Carlo, and a rank-correlation table of what drives each
                output. That way of working is adopted here, in a smaller implementation: independent inputs and plain random draws, where
                Aftermine uses correlated inputs and stratified sampling. Aftermine also steps its biofilter through twelve monthly temperatures
                and reports how much a yearly mean misstates the result; the same comparison is made here at 72 steps.
              </p>
            </Prose>
          </Fold>
        </FoldList>
      </Section>

      <Section id="limits" kicker="10 · Limits" title="What none of this can tell you.">
        <ul className="max-w-[68ch] list-disc space-y-4 pl-5 text-[17px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
          <li>
            <strong style={{ color: 'var(--ink)' }}>No model here has met a reading.</strong> A band says how much the sources disagree and how
            little is known. It is not an error bar on a measurement, and the truth is free to fall outside it.
          </li>
          <li>
            <strong style={{ color: 'var(--ink)' }}>The ranges lean on abstracts.</strong> Of {usedRefs.size} papers behind the ranges,{' '}
            {REFERENCES.filter((r) => usedRefs.has(r.id) && r.read !== 'full text').length} were read as an abstract or through another paper.
            The reference list marks each one.
          </li>
          <li>
            <strong style={{ color: 'var(--ink)' }}>The power range is a reading, not a statistic.</strong> It is a reading of five papers on
            cells of this general kind, none of them this cell.
          </li>
          <li>
            <strong style={{ color: 'var(--ink)' }}>Inputs are drawn independently.</strong> In life a cell with a high plateau may also
            answer differently to cold. Ignoring that makes the band a little too wide or too narrow, and nobody knows which.
          </li>
          <li>
            <strong style={{ color: 'var(--ink)' }}>Soil temperature is itself modelled.</strong> The trend in the cell&apos;s season is a
            model of the ground driving a model of the cell.
          </li>
          <li>
            <strong style={{ color: 'var(--ink)' }}>Kyoto&apos;s station record has gaps after 2001.</strong> Some of its spans rest on as few
            as {thinnestAirYears('kyoto')} of the last thirty years.
          </li>
          <li>
            <strong style={{ color: 'var(--ink)' }}>The first readings change everything.</strong> One settled cell read through one year
            replaces the widest range here. The order to measure in is the order of the drivers on each page: the plateau first, then how
            it answers to cold.
          </li>
        </ul>
      </Section>

      <Section id="review" kicker="11 · Review and keeping" title="Who may change what, and who keeps it.">
        <Prose>
          <p>
            A proposal, not yet in force. Today every note a visitor writes stays in their own browser. In the fellowship year the review
            rules are to be written with the people who will use them, starting in Berlin, and published as version 1. This is the starting
            draft they would work from. The <Link href="/observatory#review" className="link-u">observatory shows three example notes</Link>{' '}
            moving through it.
          </p>
          <p>
            <strong style={{ color: 'var(--ink)' }}>What is not decided.</strong> How keepers are chosen and replaced, how a dispute between
            keepers is settled, and who holds the record after the fellowship. A written plan for these is one of the year&apos;s outputs.
          </p>
        </Prose>
        <FoldList className="mt-10">
          <Fold title="The four layers: what is in each, who can change it, and how" note="Instrument data, ground readings, notes, names and proposals.">
            <Table
              head={['Layer', 'What is in it', 'Who can change it', 'How']}
              min={760}
              rows={[
                [
                  'Instrument data',
                  'Satellite pictures, the weather model, the soil map, station records',
                  'Nobody, by hand',
                  'Read again from the source by a script. Every version is kept with the date it was read.',
                ],
                [
                  'Ground readings',
                  'Voltages and temperatures from jars of local mud, once they exist',
                  'The person who took the reading',
                  'Each reading is signed and says how it was taken. A correction is a new entry pointing at the old one; nothing is overwritten.',
                ],
                [
                  'Notes',
                  'Disputes, context, what someone saw',
                  'Anyone, signed',
                  'Added, never edited away. Unreviewed, then peer-checked by someone who knows the subject. A note never changes the number it is about.',
                ],
                [
                  'Names and proposals',
                  'Local season names, things worth watching',
                  'Anyone proposes; the place’s keepers ratify',
                  'Unreviewed, peer-checked, then community-ratified at an open meeting or walk. Earlier names stay in the record beside the new one.',
                ],
              ]}
            />
          </Fold>
          <Fold title="Who reviews" note="A small group of keepers for each place. They cannot edit instrument data or delete a note.">
            <Prose>
              <p>
                <strong style={{ color: 'var(--ink)' }}>Who reviews.</strong> Each place has a small group of keepers: in Berlin, people who use and
                look after Tempelhofer Feld, a field ecologist and a teacher; elsewhere the same mix, found locally. Keepers check notes and run the
                naming. They cannot edit instrument data or delete a note, only mark its state.
              </p>
            </Prose>
          </Fold>
          <Fold title="Where the record lives" note="Plain data files in a public code repository.">
            <Prose>
              <p>
                <strong style={{ color: 'var(--ink)' }}>Where it lives.</strong> The whole record is plain data files in a{' '}
                <a href={REPO_URL} className="link-u">
                  public code repository
                </a>
                , so every change has an author and a date. Anyone can copy the observatory for their own park or watershed and keep it on their
                own machines.
              </p>
            </Prose>
          </Fold>
        </FoldList>
      </Section>

      <Section id="references" kicker="12 · References" title="The papers behind the ranges.">
        <Prose>
          <p>
            {REFERENCES.length} papers, grouped by how much of each was read when the ranges were set.
          </p>
        </Prose>
        <FoldList className="mt-10">
          {READ_AS.map(([read, title]) => {
            const list = REFERENCES.filter((r) => r.read === read);
            if (list.length === 0) return null;
            return (
              <Fold key={read} title={title} note={`${list.length} of ${REFERENCES.length} papers`}>
                <ul>
                  {list.map((r) => (
                    <li key={r.id} id={`ref-${r.id}`} className="grid scroll-mt-24 grid-cols-12 gap-x-4 gap-y-2 border-b py-6 last:border-b-0 lg:gap-x-8" style={{ borderColor: 'var(--rule)' }}>
                      <p className="label col-span-12 min-w-0 md:col-span-3" style={{ color: 'var(--ink-3)' }}>
                        {r.id}
                        <span className="mt-1 block" style={{ color: r.read === 'full text' ? 'var(--ink)' : 'var(--ink-2)' }}>
                          Read: {r.read}
                        </span>
                      </p>
                      <div className="col-span-12 min-w-0 space-y-2 text-[15px] leading-[1.6] md:col-span-9">
                        <p className="[overflow-wrap:anywhere]" style={{ color: 'var(--ink)' }}>
                          {r.citation}{' '}
                          {r.doi && (
                            <a href={`https://doi.org/${r.doi}`} className="link-u break-all">
                              doi:{r.doi}
                            </a>
                          )}
                        </p>
                        <p style={{ color: 'var(--ink-2)' }}>{r.gives}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Fold>
            );
          })}
        </FoldList>
      </Section>

      <Section id="reproduce" kicker="13 · Reproduce it" title="Run it yourself.">
        <Prose>
          <p>
            The data files are built by the scripts in <code>scripts/observatory/</code>, one per source, from a single table of places
            (<code>places.py</code>). Adding a place is one entry there and one run of each script. The models and their tests are in{' '}
            <code>src/lib/bio/</code>; the code that joins them to the records is <code>src/lib/analysis.ts</code>.
          </p>
        </Prose>
        <FoldList className="mt-10">
          <Fold title="The commands, for one place" note="Fetch, build, then run the tests behind every number on this page.">
            <Formula>{`# one place, every source (responses are cached in ./cache)
OBS_PLACES=marl python3 scripts/observatory/fetch.py            # weather + satellite, 2025 cycle
OBS_PLACES=marl python3 scripts/observatory/fetch_history.py src/data/observatory/data.json history-raw.json
python3 scripts/observatory/fetch_modis_history.py marl modis/modis-marl.json
python3 scripts/observatory/build.py . ko72.json
OBS_PLACES=marl python3 scripts/observatory/fetch_decades.py decades-raw.json public/images/observatory/decades
python3 scripts/observatory/build_history.py src/data/observatory/data.json history-raw.json decades-raw.json modis src/data/observatory/history.json
OBS_PLACES=marl python3 scripts/observatory/fetch_inat.py src/data/observatory/data.json src/data/observatory/witnessed.json
OBS_PLACES=marl python3 scripts/observatory/fetch_soil.py src/data/observatory/soil.json
OBS_PLACES=marl python3 scripts/observatory/fetch_s2.py src/data/observatory/sentinel.json public/images/observatory/s2
OBS_PLACES=marl python3 scripts/observatory/fetch_scales.py && python3 scripts/observatory/build_scales.py scales-raw.json src/data/observatory/scales

# the models and every number on this page
npx jest src/lib/bio src/lib/__tests__/analysis.test.ts`}</Formula>
          </Fold>
        </FoldList>
      </Section>

      <SiteFooter />
    </main>
  );
}
