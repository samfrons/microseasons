/**
 * /loop — how a season that has moved can feed back on itself, and the places
 * on that loop where a person could step in.
 *
 * This page is a way of reading, drawn. Nothing on it was measured at our
 * sites: the one loop it walks through is an example, with each arrow marked
 * by how much is known about it, and the one set of numbers is quoted from a
 * published study. It is plain HTML and SVG; the only script is the picker
 * on the ring, and the ring reads without it.
 */
import type { Metadata } from 'next';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import { LoopFigure, type Lever, type LoopStep } from '@/components/Loop/LoopFigure';

export const metadata: Metadata = {
  title: 'The loop: where a moved season feeds back, and where to step in | Microseasons',
  description:
    'A season that moves changes what comes after it. Some changes fade; some come round again, stronger. A drawn guide to the loop, the point where it tips, and four places a person could step in.',
};

function Kind({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className="label inline-block whitespace-nowrap rounded-full border px-2.5 py-1"
      style={{ borderColor: dark ? 'rgba(255,255,255,0.4)' : 'var(--ink)', color: dark ? '#fff' : 'var(--ink)' }}
    >
      {children}
    </span>
  );
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The year as a ring of 72 five-day seasons, with one season's effect travelling round and landing back on itself. */
function YearRing() {
  const C = 200;
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const a = ((i * 5 - 90) * Math.PI) / 180;
    return [r1(C + 150 * Math.cos(a)), r1(C + 150 * Math.sin(a)), r1(C + 172 * Math.cos(a)), r1(C + 172 * Math.sin(a))];
  });
  const p = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${r1(C + r * Math.cos(a))} ${r1(C + r * Math.sin(a))}`;
  };
  return (
    <svg
      viewBox="0 0 400 400"
      className="block w-full max-w-[min(72%,40svh)] lg:max-w-[min(100%,56svh)]"
      fill="none"
      strokeLinecap="round"
      role="img"
      aria-label="A ring of seventy-two marks, one for each five-day season. A yellow line leaves one mark, travels round the inside of the ring and arrives back at the mark it left."
    >
      <g stroke="#fff" strokeWidth={1.4} strokeOpacity={0.7}>
        {ticks.map(([x1, y1, x2, y2], i) => (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
        ))}
      </g>
      <g stroke="#dfff3d" strokeWidth={3}>
        <line x1={p(60, 146).split(' ')[0]} y1={p(60, 146).split(' ')[1]} x2={p(60, 178).split(' ')[0]} y2={p(60, 178).split(' ')[1]} />
        <path d={`M${p(66, 122)}A122 122 0 1 1 ${p(50, 122)}`} strokeWidth={2} />
        <path d={`M${p(44, 112)}L${p(52, 123)}L${p(41, 131)}`} strokeWidth={2} strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** A small curve over time: one that runs away, or one that settles. */
function Curve({ kind }: { kind: 'grows' | 'settles' }) {
  const pts = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const y = kind === 'grows' ? 96 - 4 * Math.exp(3.1 * t) : 96 - 62 * (1 - Math.exp(-4.2 * t)) - 14 * Math.exp(-3 * t) * Math.sin(9 * t);
    return `${i === 0 ? 'M' : 'L'}${r1(16 + t * 208)} ${r1(y)}`;
  }).join('');
  return (
    <svg
      viewBox="0 0 240 112"
      className="block w-full"
      fill="none"
      strokeLinecap="round"
      role="img"
      aria-label={kind === 'grows' ? 'A line that starts flat and climbs faster and faster.' : 'A line that rises, wobbles, and levels off.'}
    >
      <line x1="16" x2="224" y1="100" y2="100" stroke="currentColor" strokeOpacity={0.35} />
      {kind === 'settles' && <line x1="16" x2="224" y1="34" y2="34" stroke="currentColor" strokeOpacity={0.35} strokeDasharray="2 5" />}
      <path d={pts} stroke="currentColor" strokeWidth={2.5} />
    </svg>
  );
}

/**
 * The shape of a tipping point: as the push grows the place holds (1), then
 * drops to a different state (2), and easing the push back to where it
 * dropped is not enough to return (3). Numbers on the drawing, words below.
 */
function TippingCurve() {
  const num = (x: number, y: number, n: number) => (
    <g>
      <circle cx={x} cy={y} r={13} fill="#dfff3d" stroke="#000" />
      <text x={x} y={y + 5.5} textAnchor="middle" fontSize={15} fill="#000" style={{ fontFamily: 'var(--font-plex-mono), ui-monospace, monospace' }}>
        {n}
      </text>
    </g>
  );
  return (
    <svg
      viewBox="0 0 360 240"
      className="block w-full"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="A line runs level along the top, then drops straight down to a lower line. A second arrow climbs back up to the top line, but much further to the left than where the first fell."
    >
      <g stroke="#fff" strokeOpacity={0.4}>
        <path d="M30 14V212H346" />
      </g>
      <g stroke="#fff" strokeWidth={2.5}>
        <path d="M30 56C120 58 200 64 262 84" />
        <path d="M118 170C200 178 280 184 346 186" />
      </g>
      <path d="M262 84C240 120 150 130 118 170" stroke="#fff" strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="2 6" />
      <g stroke="#dfff3d" strokeWidth={2}>
        <path d="M262 92V172M255 162L262 173L269 162" />
        <path d="M118 162V70M111 80L118 69L125 80" />
      </g>
      {num(170, 40, 1)}
      {num(288, 130, 2)}
      {num(92, 118, 3)}
    </svg>
  );
}

const steps: LoopStep[] = [
  {
    title: 'Leaves open earlier',
    body: 'A warmer spring brings the oaks into leaf some days sooner.',
    next: 'published',
  },
  {
    title: 'Caterpillars peak earlier',
    body: 'They hatch to meet the soft new leaves, so their short glut moves with the trees.',
    next: 'published',
  },
  {
    title: 'The birds come almost when they always did',
    body: 'A bird that winters in Africa sets off by the length of the day there. It cannot see the oak.',
    next: 'published',
  },
  {
    title: 'Fewer chicks are fed',
    body: 'The nestlings are hungriest after the glut has passed. Fewer are raised, year after year.',
    next: 'guess',
  },
  {
    title: 'Fewer birds, more leaves eaten',
    body: 'With fewer beaks in the wood, more caterpillars may live to strip the trees.',
    next: 'guess',
  },
  {
    title: 'A different wood',
    body: 'Trees that are eaten hard grow and seed less. Others may take their place, and they keep a different spring.',
    next: 'unknown',
  },
];

const levers: Lever[] = [
  {
    letter: 'A',
    title: 'Ease the push',
    body: 'Whatever moved the first season. The warming of the whole planet, and nearer to hand the things that warm and wake one place early: paving, bare ground, nights lit as bright as dusk.',
    scale: 'From one street to the planet · slow',
    steps: [0],
    links: [],
  },
  {
    letter: 'B',
    title: 'Mend the meeting',
    body: 'Give the late arrival something to arrive to. A wood of many kinds and ages of tree spreads its caterpillars over more weeks than a wood of one kind; a wetland kept on the way lets a bird come fed.',
    scale: 'A wood, a park, a flyway · years',
    steps: [2],
    links: [1, 2],
  },
  {
    letter: 'C',
    title: 'Leave slack',
    body: 'Keep one bad year from becoming the next. Enough ground, joined to other ground, that a thin season can be made up from next door; water held in the soil; nest sites to spare.',
    scale: 'A district, a river · decades',
    steps: [],
    links: [3, 4],
  },
  {
    letter: 'D',
    title: 'Keep watch',
    body: 'Changes nothing by itself, and nothing else works without it. A gap seen when it is five days wide can still be acted on; the same gap found after the birds have gone cannot. This is what the calendar is for.',
    scale: 'Anyone with a window · from today',
    steps: [],
    links: [0, 1, 2, 3, 4, 5],
  },
];

const kinds = [
  {
    kind: 'grows' as const,
    name: 'A loop that feeds itself',
    line: 'More leads to more.',
    body: 'A long drought kills trees. With the shade gone the ground runs hotter and dries faster, and the next drought bites deeper. Each turn makes the next one larger.',
    tell: 'How to spot one: the change speeds up though the push has not.',
  },
  {
    kind: 'settles' as const,
    name: 'A loop that steadies itself',
    line: 'More leads to less.',
    body: 'The food comes early, so the birds that happen to nest early raise the most young, and in time the nesting date follows the food. The gap pulls itself shut.',
    tell: 'How to spot one: after a knock, things drift back towards where they were.',
  },
];

const terms = [
  ['Mismatch', 'Two things that need each other no longer happen at the same time.'],
  ['Coming apart', 'Two things that used to rise and fall together stop doing so.'],
  ['Cascade', 'One change sets off another, which sets off a third.'],
  ['Range shift', 'A plant or animal lives in a different area than it did.'],
  ['New ecosystem', 'A mix of living things and conditions that has not been seen together before.'],
  ['Maladaptation', 'A habit that used to serve an animal or plant now works against it.'],
  ['Ecological trap', 'The old signals lead an animal to choose a poor place to live or breed.'],
  ['Loss of resilience', 'The place takes longer to recover from a knock, or does not.'],
  ['Regime shift', 'The place settles into a markedly different state: wood to scrub, clear lake to green.'],
  ['Tipping point', 'The threshold past which a change carries itself forward without more pushing.'],
  ['Hysteresis', 'Taking the push away again is not enough to bring the old state back.'],
  ['Extinction debt', 'Losses that are already certain but have not happened yet.'],
];

const certainty: { name: string; body: string; dash?: string; opacity?: number; width: number }[] = [
  { name: 'Seen to move', body: 'A ringed bird found in both places; a tagged animal followed.', width: 4 },
  { name: 'Measured, here', body: 'A study of this place found that one thing drives the other.', width: 2.5 },
  { name: 'Measured, elsewhere', body: 'Found in another wood or another country. It may not hold here.', width: 2.5, dash: '14 6' },
  { name: 'Worked out by a model', body: 'A calculation says so; nobody has watched it happen.', width: 2.5, dash: '7 6' },
  { name: 'A reasonable guess', body: 'It would make sense. No one has checked.', width: 2.5, dash: '2 7' },
  { name: 'Not known', body: 'Drawn so the gap can be seen, and perhaps filled.', width: 2.5, dash: '0.1 9', opacity: 0.6 },
];

const measures = [
  ['How far a season has moved', 'The usual date now against the usual date then, in days and in five-day seasons.'],
  ['How fast it is moving', 'Days per ten years.'],
  ['How long it lasts', 'The length of the flowering, the flight, the frost.'],
  ['How steady it is', 'Whether it comes at much the same time each year or jumps about.'],
  ['How often it happens at all', 'In the years when somebody was looking.'],
  ['How much two seasons overlap', 'The days when the flower and its bee are both out.'],
  ['How that overlap has changed', 'More days together than before, or fewer.'],
  ['Where it is recorded', 'Whether the records have moved north, uphill, or into town.'],
  ['What has newly appeared', 'A season that was rare and is now regular.'],
  ['What has stopped', 'A season with good grounds to say it no longer comes, not only that nobody reported it.'],
  ['How good the record is', 'How many years, how many watchers, how many gaps.'],
];

const never = [
  'We give no place a tipping-point score or a percentage. A single number would claim a precision nobody has.',
  'A fast change in one record is never, by itself, called a tipping point.',
  'Two things changing together is not taken to mean one causes the other.',
  'A finding from one wood is not shown as a measurement of another.',
  'A chain of guesses does not become surer because it is long.',
  'A place that has changed is not assumed to be broken. Some new arrangements work.',
  'Not every shift is put down to the climate. Paving, light, noise, drainage, farming and how many people were watching all move the record too.',
];

export default function LoopPage() {
  return (
    <main className="ms overflow-x-clip">
      {/* HERO */}
      <section className="ms-dark relative flex min-h-[100svh] flex-col">
        <Container className="pt-28 lg:pt-32">
          <p className="label" style={{ color: 'var(--bone-2)' }}>
            Microseasons · the loop
          </p>
        </Container>
        <Container className="mt-auto pb-12 pt-10 lg:pb-16">
          <div className="grid grid-cols-12 items-end gap-x-4 gap-y-10 lg:gap-x-8">
            <div className="col-span-12 flex min-w-0 justify-center lg:order-2 lg:col-span-5 lg:justify-end">
              <YearRing />
            </div>
            <div className="col-span-12 min-w-0 lg:order-1 lg:col-span-7">
              <h1 className="display max-w-[12ch] text-[clamp(2.7rem,8.2vw,8.4rem)]">When a season feeds back</h1>
              <p className="lead mt-8 max-w-[28ch] text-[clamp(1.4rem,2.7vw,2.4rem)]">
                A season that moves changes what comes after it. Some changes fade. Some come round again, stronger.{' '}
                <span style={{ color: 'var(--acid)' }}>Where can a hand reach in?</span>
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Kind dark>Illustration</Kind>
                <p className="max-w-[52ch] text-[14px] leading-[1.6]" style={{ color: '#d4d4d4' }}>
                  A way of reading, drawn. Nothing on this page was measured at our sites.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* THE IDEA */}
      <section className="py-24 lg:py-36">
        <Container>
          <div className="grid grid-cols-12 gap-x-4 gap-y-12 lg:gap-x-8">
            <Reveal className="col-span-12 lg:col-span-7">
              <p className="label mb-6" style={{ color: 'var(--ink-3)' }}>
                From a line to a ring
              </p>
              <p className="lead text-[clamp(1.5rem,2.9vw,2.6rem)]">
                A calendar is usually read as a line: this, then this, then this. But the last thing on the line often decides how the
                first thing goes next year. Join the ends and the calendar becomes a loop, and a loop can do what a line cannot: grow
                by itself.
              </p>
            </Reveal>
            <Reveal className="col-span-12 lg:col-span-4 lg:col-start-9" delay={0.1}>
              <p className="text-[17px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                The page before this one,{' '}
                <TextLink href="/living-rhythms" className="!inline-flex align-baseline">
                  A world out of sync
                </TextLink>
                , shows that the seasons are moving and that they do not all move together. This page asks the next question: what
                does a season that has slipped do to the seasons around it, and at which point could that be interrupted?
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 1. THE LOOP AND THE LEVERS */}
      <section id="ring" className="scroll-mt-24 border-t py-24 lg:py-36" style={{ borderColor: 'var(--ink)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="1 · One loop, walked round"
              title="Six steps and four ways in"
              intro="An oak wood in spring, as an example. The first half of the ring was measured in the Netherlands. The second half is a guess, and the last arrow, the one that closes the ring, nobody knows. The line of each arrow says which."
            />
          </Reveal>
          <Reveal>
            <LoopFigure steps={steps} levers={levers} />
          </Reveal>
          <Reveal>
            <div className="mt-12 grid grid-cols-12 gap-x-4 gap-y-6 lg:gap-x-8">
              <div className="col-span-12 lg:col-span-8">
                <p className="max-w-[74ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                  The measured half: pied flycatchers fly from West Africa to Dutch woods to raise their young on a short glut of
                  caterpillars. Where that glut now comes earliest, the birds declined by about 90% in two decades; where it comes
                  latest, by about 10%. Both, Bouwhuis, Lessells &amp; Visser 2006, <em>Nature</em>,{' '}
                  <a className="link-u [overflow-wrap:anywhere]" href="https://doi.org/10.1038/nature04539">
                    doi.org/10.1038/nature04539
                  </a>
                  . What fewer birds then do to the wood is not in that study, and the four ways in have not been tried or tested by
                  us anywhere.
                </p>
              </div>
              <p className="col-span-12 flex flex-wrap items-start gap-2 lg:col-span-4 lg:justify-end">
                <Kind>Illustration</Kind>
                <Kind>Published elsewhere</Kind>
              </p>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* 2. TWO KINDS OF LOOP */}
      <section id="kinds" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="2 · Two kinds of loop"
              title="One grows, one settles"
              intro="Every loop does one of two things to a change that enters it: it passes the change on larger, or it passes it on smaller. Which kind you are looking at decides whether to step in, and how soon."
            />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-4 gap-y-6 lg:gap-x-8">
            {kinds.map((k, i) => (
              <Reveal key={k.name} className="col-span-12 min-w-0 md:col-span-6" delay={i * 0.08}>
                <article className="flex h-full flex-col rounded-2xl bg-white p-6 lg:p-10">
                  <p className="label" style={{ color: 'var(--ink-3)' }}>
                    {k.line}
                  </p>
                  <h3 className="serif mt-3 text-[clamp(1.6rem,2.6vw,2.3rem)] leading-[1.1]">{k.name}</h3>
                  <div className="my-8">
                    <Curve kind={k.kind} />
                    <p className="label mt-2 flex justify-between" style={{ color: 'var(--ink-3)' }}>
                      <span>Now</span>
                      <span>Later</span>
                    </p>
                  </div>
                  <p className="text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                    {k.body}
                  </p>
                  <p className="mt-auto pt-6 text-[15px] leading-[1.6]">{k.tell}</p>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
              <p className="max-w-[74ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                Both examples are the kind of thing that happens, written to show the shape. Neither curve is a record. A real place
                runs many loops of both kinds at once, and the same wood can steady itself against one change while running away
                with another.
              </p>
              <Kind>Illustration</Kind>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* 3. THE TIPPING POINT */}
      <section id="tipping" className="ms-dark scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead
              dark
              kicker="3 · Where it tips"
              title="The way back is longer than the way there"
              intro="A loop that steadies a place can only take so much. Past a certain push the loop that feeds itself takes over, and the place moves to a different state and stays there."
            />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-4 gap-y-10 lg:gap-x-8">
            <Reveal className="col-span-12 min-w-0 lg:col-span-7">
              <TippingCurve />
              <p className="label mt-3 flex justify-between" style={{ color: 'var(--bone-2)' }}>
                <span>Less push</span>
                <span>More push</span>
              </p>
            </Reveal>
            <Reveal className="col-span-12 min-w-0 lg:col-span-5" delay={0.1}>
              <ol>
                {[
                  ['It holds', 'The push grows and the place barely changes. From the outside nothing seems to be happening.'],
                  ['It drops', 'A little more, and it falls to a different state: other plants, other animals, another calendar.'],
                  ['It does not climb back at the same point', 'Easing the push to where it fell changes nothing. It has to be eased much further before the old state returns, if it does.'],
                ].map(([t, b], i) => (
                  <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-t py-4" style={{ borderColor: 'rgba(255,255,255,0.25)' }}>
                    <span className="label inline-flex h-7 w-7 items-center justify-center rounded-full" style={{ background: 'var(--acid)', color: '#000' }}>
                      {i + 1}
                    </span>
                    <span>
                      <span className="serif block text-[19px] leading-[1.25]">{t}</span>
                      <span className="mt-1 block text-[15px] leading-[1.6]" style={{ color: '#d4d4d4' }}>
                        {b}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-6 text-[15px] leading-[1.7]" style={{ color: '#d4d4d4' }}>
                This is why stepping in early is cheap and stepping in late is not: before the drop, a small easing is enough; after
                it, a large one may not be.
              </p>
              <p className="mt-6 flex flex-wrap items-center gap-3">
                <Kind dark>Illustration</Kind>
                <span className="text-[14px] leading-[1.6]" style={{ color: 'var(--bone-2)' }}>
                  The shape of the idea. No site of ours has been shown to have such a point.
                </span>
              </p>
            </Reveal>
          </div>
          <Reveal>
            <FoldList className="mt-16">
              <Fold title="Twelve words for a place that is changing" note="From mismatch to extinction debt, each in one line">
                <dl className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
                  {terms.map(([t, d]) => (
                    <div key={t} className="border-t py-4" style={{ borderColor: 'rgba(255,255,255,0.18)' }}>
                      <dt className="serif text-[18px]">{t}</dt>
                      <dd className="mt-1 text-[15px] leading-[1.6]" style={{ color: '#d4d4d4' }}>
                        {d}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Fold>
            </FoldList>
          </Reveal>
        </Container>
      </section>

      {/* 4. HOW SURE */}
      <section id="sure" className="scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead
              kicker="4 · How sure is each arrow"
              title="Six kinds of line"
              intro="A drawing of a loop is dangerous if every arrow looks equally certain. So each arrow is drawn by what stands behind it, and an arrow nobody can vouch for is still drawn, faintly, so the gap shows."
            />
          </Reveal>
          <ul className="grid grid-cols-1 gap-x-8 md:grid-cols-2 xl:grid-cols-3">
            {certainty.map((c, i) => (
              <Reveal as="li" key={c.name} delay={i * 0.04} className="border-t py-6" >
                <svg viewBox="0 0 240 12" className="block h-3 w-full max-w-[260px]" preserveAspectRatio="none" aria-hidden="true">
                  <line x1="3" x2="237" y1="6" y2="6" stroke="var(--ink)" strokeWidth={c.width} strokeLinecap="round" strokeDasharray={c.dash} strokeOpacity={c.opacity ?? 1} />
                </svg>
                <p className="serif mt-4 text-[20px] leading-[1.2]">{c.name}</p>
                <p className="mt-1 text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                  {c.body}
                </p>
              </Reveal>
            ))}
          </ul>
          <Reveal>
            <div className="mt-14 grid grid-cols-12 gap-x-4 gap-y-8 lg:gap-x-8">
              <div className="col-span-12 lg:col-span-5">
                <p className="lead text-[clamp(1.4rem,2.3vw,2rem)]">No score, no percentage, no verdict.</p>
                <p className="mt-5 text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                  The loop is a way to ask better questions of a place. It does not say how close that place is to tipping, and
                  nothing on this site will.
                </p>
                <p className="mt-5 flex flex-wrap items-center gap-3">
                  <Kind>Designed, not yet built</Kind>
                </p>
                <p className="mt-3 text-[14px] leading-[1.6]" style={{ color: 'var(--ink-3)' }}>
                  The Observatory does not draw loops or these six lines yet. Today it shows how far single seasons have moved.
                </p>
              </div>
              <div className="col-span-12 min-w-0 lg:col-span-6 lg:col-start-7">
                <FoldList>
                  <Fold title="Seven things this way of reading never does" note="The rules that keep a drawing from passing as a finding">
                    <ul>
                      {never.map((n) => (
                        <li key={n} className="border-t py-3 text-[15px] leading-[1.6]" style={{ borderColor: 'var(--rule)', color: 'var(--ink-2)' }}>
                          {n}
                        </li>
                      ))}
                    </ul>
                  </Fold>
                  <Fold title="Eleven things that can be counted without guessing" note="What a loop is checked against, all worked out from dated records">
                    <dl>
                      {measures.map(([t, d]) => (
                        <div key={t} className="grid grid-cols-12 gap-x-4 gap-y-1 border-t py-3" style={{ borderColor: 'var(--rule)' }}>
                          <dt className="col-span-12 text-[15px] sm:col-span-5">{t}</dt>
                          <dd className="col-span-12 text-[15px] leading-[1.6] sm:col-span-7" style={{ color: 'var(--ink-2)' }}>
                            {d}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </Fold>
                </FoldList>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* CLOSE */}
      <section className="border-t py-24 lg:py-36" style={{ borderColor: 'var(--ink)' }}>
        <Container>
          <Reveal>
            <p className="display max-w-[18ch] text-[clamp(2.4rem,6.4vw,6.4rem)]">Find the loop. Learn which kind it is. Reach in early.</p>
            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
              <PrimaryLink href="/living-rhythms">See what has already moved</PrimaryLink>
              <TextLink href="/observatory">Explore the records</TextLink>
              <TextLink href="/methodology">Sources and methods</TextLink>
            </div>
          </Reveal>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
