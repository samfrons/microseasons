/**
 * /loop — a way of looking after a place in small steps, borrowed from
 * kaizen: observe, change one small thing, observe again. The round starts
 * and ends with looking, and the second look is the first step of the next
 * round.
 *
 * This page is a method, drawn. No round has been run and nothing on it was
 * measured at our sites: the oak wood is an example, with each arrow marked
 * by how much is known about it, and the one set of numbers is quoted from a
 * published study. Colours are the calendar's own season colours
 * (src/lib/succession.ts). It is plain HTML and SVG; the only script is the
 * picker on the oak-wood ring, and the ring reads without it.
 */
import type { Metadata } from 'next';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import { LoopFigure, type Lever, type LoopStep } from '@/components/Loop/LoopFigure';
import { succession } from '@/lib/succession';

export const metadata: Metadata = {
  title: 'The loop: observe, change one small thing, observe again | Microseasons',
  description:
    'A way of looking after a place in small steps, borrowed from kaizen. It begins with five days of looking and ends with the same five days a year later. Drawn as a ring, with an oak wood as the example.',
};

/** The season colours this page draws with, named for what they do here. */
const C = {
  rose: '#c9837a',
  sand: '#bdb48a',
  ochre: '#b08d3c',
  leaf: '#6f9a2e',
  green: '#3f7a35',
  teal: '#3f7d7a',
  rust: '#a83a22',
  clay: '#c98566',
};
/** A pale wash of a colour, for the ground of a card. */
const wash = (hex: string, pct = 14) => `color-mix(in srgb, ${hex} ${pct}%, #fff)`;

function Kind({ children }: { children: React.ReactNode }) {
  return (
    <span className="label inline-block whitespace-nowrap rounded-full border bg-white px-2.5 py-1" style={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}>
      {children}
    </span>
  );
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const polar = (cx: number, cy: number, deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))] as const;
};

const round = [
  {
    word: 'Observe',
    colour: '#dfff3d',
    ink: '#000',
    body: 'Five days, one piece of ground. Write down what is there: what flowered, what flew, what the weather did. This is the calendar.',
  },
  {
    word: 'Compare',
    colour: C.ochre,
    ink: '#000',
    body: 'Set it beside the same five days in earlier years. What came early, what came late, what did not come.',
  },
  {
    word: 'Trace',
    colour: C.leaf,
    ink: '#000',
    body: 'Follow the gap. What depends on the thing that moved, and does the change die out or come round again?',
  },
  {
    word: 'Choose',
    colour: C.teal,
    ink: '#fff',
    body: 'Pick one small thing that can be changed here, by the people here. One, so that its effect can be told apart.',
  },
  {
    word: 'Try',
    colour: C.rust,
    ink: '#fff',
    body: 'Do it on one patch for one year. Leave the patch beside it alone, to compare with.',
  },
];

/**
 * The round as a ring. Outside: the year's 72 five-day seasons in the
 * calendar's colours. Inside: five stations, with Observe at the top as both
 * the first and the last, so the arrow that leaves it comes home to it.
 */
function RoundRing() {
  const cx = 220;
  const cy = 220;
  const R = 122;
  const ticks = succession.map((s, i) => {
    const [x1, y1] = polar(cx, cy, i * 5 + 2.5, 190);
    const [x2, y2] = polar(cx, cy, i * 5 + 2.5, 212);
    return { x1, y1, x2, y2, c: s.organism.bright };
  });
  const station = (i: number) => polar(cx, cy, i * 72, R);
  return (
    <svg
      viewBox="0 0 440 440"
      className="block w-full max-w-[min(100%,62svh)]"
      fill="none"
      strokeLinecap="round"
      role="img"
      aria-label="A ring of seventy-two coloured marks, one for each five-day season. Inside it, five stations joined by arrows in a circle: Observe at the top, then Compare, Trace, Choose and Try, and from Try an arrow back to Observe."
    >
      <g strokeWidth={5}>
        {ticks.map((t, i) => (
          <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke={t.c} />
        ))}
      </g>
      <g strokeWidth={3.5} strokeLinejoin="round">
        {round.map((s, i) => {
          const pad = i === 0 ? 24 : 19;
          const end = i === round.length - 1 ? 24 : 19;
          const [x0, y0] = polar(cx, cy, i * 72 + pad, R);
          const [x1, y1] = polar(cx, cy, (i + 1) * 72 - end, R);
          const [hx1, hy1] = polar(cx, cy, (i + 1) * 72 - end - 6, R + 8);
          const [hx2, hy2] = polar(cx, cy, (i + 1) * 72 - end - 6, R - 8);
          return (
            <g key={s.word} stroke={i === round.length - 1 ? '#0b0b0b' : s.colour === '#dfff3d' ? '#0b0b0b' : s.colour}>
              <path d={`M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}`} />
              <path d={`M${hx1} ${hy1}L${x1} ${y1}L${hx2} ${hy2}`} />
            </g>
          );
        })}
      </g>
      {round.map((s, i) => {
        const [x, y] = station(i);
        const first = i === 0;
        return (
          <g key={s.word}>
            {first && <circle cx={x} cy={y} r={43} stroke="#0b0b0b" strokeWidth={1.5} strokeDasharray="2 5" />}
            <circle cx={x} cy={y} r={first ? 36 : 32} fill={s.colour} stroke={first ? '#0b0b0b' : 'none'} strokeWidth={2} />
            <text x={x} y={y + 5} textAnchor="middle" fontSize={first ? 14 : 12.5} fill={s.ink} style={{ fontFamily: 'var(--font-plex-mono), ui-monospace, monospace', letterSpacing: '0.02em' }}>
              {s.word.toUpperCase()}
            </text>
          </g>
        );
      })}
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize={15} fill="#5c5c5c" style={{ fontFamily: 'var(--font-plex-mono), ui-monospace, monospace' }}>
        START
      </text>
      <text x={cx} y={cy + 16} textAnchor="middle" fontSize={15} fill="#5c5c5c" style={{ fontFamily: 'var(--font-plex-mono), ui-monospace, monospace' }}>
        AND END
      </text>
      <path d={`M${cx} ${cy - 26}V${cy - 52}M${cx - 6} ${cy - 44}L${cx} ${cy - 53}L${cx + 6} ${cy - 44}`} stroke="#5c5c5c" strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}

/** Round after round: a spiral of three turns. Each turn ends on a look, and that look begins the next. */
function Rounds() {
  const cx = 300;
  const cy = 150;
  const turns = 3;
  const seg = (k: number) => {
    let d = '';
    for (let j = 0; j <= 60; j++) {
      const t = k + j / 60;
      const r = 34 + t * 30;
      const [x, y] = polar(cx, cy, t * 360, r);
      d += `${j === 0 ? 'M' : 'L'}${x} ${y}`;
    }
    return d;
  };
  const cols = [C.ochre, C.leaf, C.teal];
  return (
    <svg
      viewBox="150 14 300 272"
      className="mx-auto block w-full max-w-[420px]"
      fill="none"
      strokeLinecap="round"
      role="img"
      aria-label="A spiral of three turns, each a different colour. A yellow dot marks the top of every turn: four looks, numbered year one to year four."
    >
      {cols.map((c, k) => (
        <path key={k} d={seg(k)} stroke={c} strokeWidth={5} />
      ))}
      {Array.from({ length: turns + 1 }, (_, k) => {
        const [x, y] = polar(cx, cy, 0, 34 + k * 30);
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={11} fill="#dfff3d" stroke="#0b0b0b" strokeWidth={1.5} />
            <text x={x} y={y + 4.5} textAnchor="middle" fontSize={12} fill="#000" style={{ fontFamily: 'var(--font-plex-mono), ui-monospace, monospace' }}>
              {k + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A small curve over time: one that runs away, or one that settles. */
function Curve({ kind, colour }: { kind: 'grows' | 'settles'; colour: string }) {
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
      <line x1="16" x2="224" y1="100" y2="100" stroke="#0b0b0b" strokeOpacity={0.3} />
      {kind === 'settles' && <line x1="16" x2="224" y1="34" y2="34" stroke="#0b0b0b" strokeOpacity={0.35} strokeDasharray="2 5" />}
      <path d={`${pts}L224 100L16 100Z`} fill={colour} fillOpacity={0.18} />
      <path d={pts} stroke={colour} strokeWidth={3.5} />
    </svg>
  );
}

/**
 * The shape of a tipping point: as the push grows the place holds (1), then
 * drops to a different state (2), and easing the push back to where it
 * dropped is not enough to return (3). Numbers on the drawing, words beside.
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
      aria-label="A green line runs level along the top, then drops straight down to a lower, red line. A second arrow climbs back up to the green line, but much further to the left than where the first fell."
    >
      <path d="M30 14V212H346" stroke="#0b0b0b" strokeOpacity={0.35} />
      <path d="M30 56C120 58 200 64 262 84V212H30Z" fill={C.green} fillOpacity={0.12} />
      <path d="M118 170C200 178 280 184 346 186V212H118Z" fill={C.rust} fillOpacity={0.14} />
      <path d="M30 56C120 58 200 64 262 84" stroke={C.green} strokeWidth={4} />
      <path d="M118 170C200 178 280 184 346 186" stroke={C.rust} strokeWidth={4} />
      <path d="M262 84C240 120 150 130 118 170" stroke="#0b0b0b" strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="2 6" />
      <g stroke="#0b0b0b" strokeWidth={2}>
        <path d="M262 94V164M255 154L262 165L269 154" />
        <path d="M118 160V72M111 82L118 71L125 82" />
      </g>
      {num(170, 36, 1)}
      {num(288, 128, 2)}
      {num(92, 116, 3)}
    </svg>
  );
}

const borrowed = [
  {
    ja: '改善',
    romaji: 'kaizen',
    title: 'Change for the better, in small steps',
    body: 'A habit from Japanese workshops: improve by many small changes, each one checked, in place of one large plan. Here the small step is one change on one patch of ground.',
    colour: C.leaf,
  },
  {
    ja: '現場',
    romaji: 'genba',
    title: 'Go to the real place and look',
    body: 'Decide from what is seen where the work happens, not from a report about it. Here that is five days of looking at one field, written down by the people who walk it.',
    colour: C.ochre,
  },
  {
    ja: '標準',
    romaji: 'hyōjun',
    title: 'Write down how things stand',
    body: 'Without a written record of today there is nothing to measure a change against. Here the record is the calendar, and earlier calendars are kept, never written over.',
    colour: C.teal,
  },
  {
    ja: '確認',
    romaji: 'kakunin',
    title: 'The check is part of the work',
    body: 'A change nobody looks at again is not finished. Here every round ends with the same looking it began with, and that look opens the next round.',
    colour: C.rose,
  },
];

const steps: LoopStep[] = [
  { title: 'Leaves open earlier', body: 'A warmer spring brings the oaks into leaf some days sooner.', next: 'published', colour: C.leaf, ink: '#000' },
  { title: 'Caterpillars peak earlier', body: 'They hatch to meet the soft new leaves, so their short glut moves with the trees.', next: 'published', colour: C.green, ink: '#fff' },
  {
    title: 'The birds come almost when they always did',
    body: 'A bird that winters in Africa sets off by the length of the day there. It cannot see the oak.',
    next: 'published',
    colour: C.teal,
    ink: '#fff',
  },
  { title: 'Fewer chicks are fed', body: 'The nestlings are hungriest after the glut has passed. Fewer are raised, year after year.', next: 'guess', colour: C.ochre, ink: '#000' },
  { title: 'Fewer birds, more leaves eaten', body: 'With fewer beaks in the wood, more caterpillars may live to strip the trees.', next: 'guess', colour: C.clay, ink: '#000' },
  {
    title: 'A different wood',
    body: 'Trees that are eaten hard grow and seed less. Others may take their place, and they keep a different spring.',
    next: 'unknown',
    colour: C.rust,
    ink: '#fff',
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
    body: 'Changes nothing by itself, and nothing else works without it. A gap seen when it is five days wide can still be acted on; the same gap found after the birds have gone cannot. This is the first and last step of every round.',
    scale: 'Anyone with a window · from today',
    steps: [],
    links: [0, 1, 2, 3, 4, 5],
  },
];

const kinds = [
  {
    kind: 'grows' as const,
    colour: C.rust,
    name: 'A loop that feeds itself',
    line: 'More leads to more.',
    body: 'A long drought kills trees. With the shade gone the ground runs hotter and dries faster, and the next drought bites deeper. Each turn makes the next one larger.',
    tell: 'How to spot one: the change speeds up though the push has not.',
  },
  {
    kind: 'settles' as const,
    colour: C.teal,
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

const certainty: { name: string; body: string; dash?: string; colour: string; width: number }[] = [
  { name: 'Seen to move', body: 'A ringed bird found in both places; a tagged animal followed.', width: 6, colour: C.green },
  { name: 'Measured, here', body: 'A study of this place found that one thing drives the other.', width: 4, colour: C.leaf },
  { name: 'Measured, elsewhere', body: 'Found in another wood or another country. It may not hold here.', width: 4, dash: '14 7', colour: C.teal },
  { name: 'Worked out by a model', body: 'A calculation says so; nobody has watched it happen.', width: 4, dash: '7 7', colour: C.ochre },
  { name: 'A reasonable guess', body: 'It would make sense. No one has checked.', width: 4, dash: '2 8', colour: C.clay },
  { name: 'Not known', body: 'Drawn so the gap can be seen, and perhaps filled.', width: 4, dash: '0.1 10', colour: C.rose },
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
  'A good year after a change is not taken as proof that the change did it.',
  'A finding from one wood is not shown as a measurement of another.',
  'A chain of guesses does not become surer because it is long.',
  'A place that has changed is not assumed to be broken. Some new arrangements work.',
  'Not every shift is put down to the climate. Paving, light, noise, drainage, farming and how many people were watching all move the record too.',
];

export default function LoopPage() {
  return (
    <main className="ms overflow-x-clip">
      {/* HERO */}
      <section className="pb-16 pt-28 lg:pb-24 lg:pt-36">
        <Container>
          <p className="label mb-8" style={{ color: 'var(--ink-3)' }}>
            Microseasons · the loop
          </p>
          <div className="grid grid-cols-12 items-center gap-x-4 gap-y-12 lg:gap-x-8">
            <div className="col-span-12 min-w-0 lg:col-span-6">
              <h1 className="display max-w-[11ch] text-[clamp(2.7rem,7.2vw,7rem)]">Begin by looking. End by looking again.</h1>
              <p className="lead mt-8 max-w-[30ch] text-[clamp(1.35rem,2.3vw,2rem)]">
                A way of looking after a place in small steps, borrowed from kaizen: observe, change one small thing, observe again.{' '}
                <span className="rounded-md px-1.5" style={{ background: 'var(--acid)', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}>
                  The second look starts the next round.
                </span>
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Kind>Designed, not yet tried</Kind>
                <p className="max-w-[46ch] text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                  A method, drawn. No round has been run, and nothing on this page was measured at our sites.
                </p>
              </div>
            </div>
            <div className="col-span-12 flex min-w-0 justify-center lg:col-span-6 lg:justify-end">
              <RoundRing />
            </div>
          </div>
        </Container>
      </section>

      {/* 1. THE ROUND */}
      <section id="round" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="1 · One round"
              title="Five steps, and the first comes twice"
              intro="A round takes a year. It opens with five days of looking and closes with the same five days, on the same ground, a year later. Everything between exists to make that second look worth comparing with the first."
            />
          </Reveal>
          <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {[...round, { ...round[0], word: 'Observe again', body: 'Same ground, same five days, a year on. Keep what helped, undo what did not, and write both down. This look is the first step of the next round.' }].map(
              (s, i) => (
                <Reveal as="li" key={s.word} delay={i * 0.04} className="min-w-0">
                  <div className="flex h-full flex-col rounded-2xl p-6 lg:p-8" style={{ background: s.colour === '#dfff3d' ? 'var(--acid)' : '#fff' }}>
                    <p className="flex items-center gap-3">
                      <span
                        className="label inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                        style={{ background: s.colour === '#dfff3d' ? '#0b0b0b' : s.colour, color: s.colour === '#dfff3d' ? '#fff' : s.ink }}
                      >
                        {i === 5 ? '1' : i + 1}
                      </span>
                      <span className="label" style={{ color: s.colour === '#dfff3d' ? '#000' : 'var(--ink-3)' }}>
                        {i === 0 ? 'Start' : i === 5 ? 'End, and start' : `Step ${i + 1}`}
                      </span>
                    </p>
                    <h3 className="serif mt-5 text-[clamp(1.6rem,2.4vw,2.1rem)] leading-[1.1]">{s.word}</h3>
                    <p className="mt-3 text-[15px] leading-[1.65]" style={{ color: s.colour === '#dfff3d' ? '#1a1a1a' : 'var(--ink-2)' }}>
                      {s.body}
                    </p>
                  </div>
                </Reveal>
              ),
            )}
          </ol>

          <div className="mt-20 grid grid-cols-12 items-center gap-x-4 gap-y-10 lg:mt-28 lg:gap-x-8">
            <Reveal className="col-span-12 min-w-0 md:col-span-5">
              <Rounds />
            </Reveal>
            <Reveal className="col-span-12 min-w-0 md:col-span-6 md:col-start-7" delay={0.1}>
              <p className="label mb-5" style={{ color: 'var(--ink-3)' }}>
                Round after round
              </p>
              <p className="lead text-[clamp(1.4rem,2.3vw,2rem)]">Three rounds, four looks. Each yellow dot is the same five days, one year on.</p>
              <p className="mt-5 max-w-[56ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                The ring does not close on itself; it winds outward. Each round starts from what the last one saw, and every look is kept
                beside the ones before it. If the first look were replaced by the latest, a place could change beyond recognition and
                every round would still call it normal.
              </p>
              <p className="mt-5">
                <Kind>Illustration</Kind>
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 2. KAIZEN */}
      <section id="kaizen" className="scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead
              kicker="2 · Where the idea comes from"
              title="Four habits borrowed from kaizen"
              intro="Kaizen means change for the better. In Japanese workshops it names a way of working: look at the real thing, change one small thing, check, and keep what worked. The 72 seasons already cut the year small enough to work this way."
            />
          </Reveal>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {borrowed.map((b, i) => (
              <Reveal as="li" key={b.romaji} delay={i * 0.05} className="min-w-0">
                <div className="flex h-full flex-col rounded-2xl p-6 lg:p-8" style={{ background: wash(b.colour, 20) }}>
                  <p className="serif text-[clamp(2.6rem,4vw,3.4rem)] leading-none" lang="ja" style={{ color: `color-mix(in srgb, ${b.colour} 55%, #000)` }}>
                    {b.ja}
                  </p>
                  <p className="label mt-3" style={{ color: 'var(--ink-2)' }}>
                    {b.romaji}
                  </p>
                  <h3 className="serif mt-6 text-[21px] leading-[1.2]">{b.title}</h3>
                  <p className="mt-3 text-[15px] leading-[1.65]" style={{ color: '#3a3a3a' }}>
                    {b.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </ul>
          <Reveal>
            <div className="mt-10 grid grid-cols-12 gap-x-4 gap-y-6 lg:gap-x-8">
              <div className="col-span-12 rounded-2xl border p-6 lg:col-span-8 lg:p-8" style={{ borderColor: 'var(--ink)' }}>
                <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                  What does not carry over
                </p>
                <p className="max-w-[72ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                  Kaizen was made for a workshop, where the same job runs again tomorrow and a change shows by the end of the week. A
                  field gives one try a year, no two years have the same weather, and a good year after a change does not prove the
                  change did it. So rounds here are slow, each needs an untouched patch beside it, and what comes back is reported as
                  seen, not as proven.
                </p>
              </div>
              <div className="col-span-12 lg:col-span-4">
                <FoldList>
                  <Fold title="The same round in kaizen’s own four words" note="Plan, do, check, act">
                    <p className="text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                      Workshops teach the round as plan, do, check, act. Observe and Compare come before the plan, because here the
                      place has to be read first. Trace and Choose are the plan. Try is the doing. Observe again is the check, and
                      keeping or undoing the change is the act.
                    </p>
                  </Fold>
                </FoldList>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* 3. TRACE AND CHOOSE: THE OAK WOOD */}
      <section id="ring" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="3 · Steps three and four, in an oak wood"
              title="Trace the loop, then choose a way in"
              intro="What tracing looks like, as an example. One early spring leads on through six steps until it changes the wood that makes the spring. The first half of this ring was measured in the Netherlands; the second half is a guess; the arrow that closes it, nobody knows."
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

      {/* 4. TWO KINDS OF LOOP, AND WHERE ONE TIPS */}
      <section id="kinds" className="scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead
              kicker="4 · What tracing is looking for"
              title="Does it grow, or does it settle?"
              intro="Every loop does one of two things to a change that enters it: it passes the change on larger, or it passes it on smaller. Which kind it is decides whether to step in at all, and how soon."
            />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-4 gap-y-4 lg:gap-x-8">
            {kinds.map((k, i) => (
              <Reveal key={k.name} className="col-span-12 min-w-0 md:col-span-6" delay={i * 0.08}>
                <article className="flex h-full flex-col rounded-2xl p-6 lg:p-10" style={{ background: wash(k.colour) }}>
                  <p className="label" style={{ color: 'var(--ink-2)' }}>
                    {k.line}
                  </p>
                  <h3 className="serif mt-3 text-[clamp(1.6rem,2.6vw,2.3rem)] leading-[1.1]">{k.name}</h3>
                  <div className="my-8">
                    <Curve kind={k.kind} colour={k.colour} />
                    <p className="label mt-2 flex justify-between" style={{ color: 'var(--ink-2)' }}>
                      <span>Now</span>
                      <span>Later</span>
                    </p>
                  </div>
                  <p className="text-[15px] leading-[1.7]" style={{ color: '#3a3a3a' }}>
                    {k.body}
                  </p>
                  <p className="mt-auto pt-6 text-[15px] leading-[1.6]">{k.tell}</p>
                </article>
              </Reveal>
            ))}
          </div>

          <div id="tipping" className="mt-4 scroll-mt-24 rounded-2xl p-6 lg:p-10" style={{ background: 'var(--acid)' }}>
            <div className="grid grid-cols-12 items-center gap-x-4 gap-y-10 lg:gap-x-8">
              <Reveal className="col-span-12 min-w-0 lg:col-span-6">
                <p className="label" style={{ color: '#000' }}>
                  Where a loop tips
                </p>
                <h3 className="serif mt-3 max-w-[16ch] text-[clamp(1.8rem,3.2vw,2.8rem)] leading-[1.05]">The way back is longer than the way there</h3>
                <div className="mt-8 rounded-xl bg-white p-4 lg:p-6">
                  <TippingCurve />
                  <p className="label mt-2 flex justify-between" style={{ color: 'var(--ink-2)' }}>
                    <span>Less push</span>
                    <span>More push</span>
                  </p>
                </div>
              </Reveal>
              <Reveal className="col-span-12 min-w-0 lg:col-span-5 lg:col-start-8" delay={0.1}>
                <ol>
                  {[
                    ['It holds', 'The push grows and the place barely changes. From the outside nothing seems to be happening.'],
                    ['It drops', 'A little more, and it falls to a different state: other plants, other animals, another calendar.'],
                    ['It does not climb back at the same point', 'Easing the push to where it fell changes nothing. It has to be eased much further before the old state returns, if it does.'],
                  ].map(([t, b], i) => (
                    <li key={t} className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-t py-4" style={{ borderColor: 'rgba(0,0,0,0.3)' }}>
                      <span className="label inline-flex h-7 w-7 items-center justify-center rounded-full bg-black text-white">{i + 1}</span>
                      <span>
                        <span className="serif block text-[19px] leading-[1.25]">{t}</span>
                        <span className="mt-1 block text-[15px] leading-[1.6]" style={{ color: '#1a1a1a' }}>
                          {b}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
                <p className="mt-5 text-[15px] leading-[1.7]" style={{ color: '#1a1a1a' }}>
                  This is the case for small steps taken early: before the drop a small easing is enough; after it, a large one may not
                  be.
                </p>
                <p className="mt-5 flex flex-wrap items-center gap-3">
                  <Kind>Illustration</Kind>
                  <span className="text-[14px] leading-[1.6]" style={{ color: '#1a1a1a' }}>
                    The shape of the idea. No site of ours has been shown to have such a point.
                  </span>
                </p>
              </Reveal>
            </div>
          </div>

          <Reveal>
            <FoldList className="mt-10">
              <Fold title="Twelve words for a place that is changing" note="From mismatch to extinction debt, each in one line">
                <dl className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
                  {terms.map(([t, d]) => (
                    <div key={t} className="border-t py-4" style={{ borderColor: 'var(--rule)' }}>
                      <dt className="serif text-[18px]">{t}</dt>
                      <dd className="mt-1 text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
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

      {/* 5. HOW SURE */}
      <section id="sure" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="5 · How sure is each arrow"
              title="Six kinds of line"
              intro="A drawing of a loop is dangerous if every arrow looks equally certain. So each arrow is drawn by what stands behind it, and an arrow nobody can vouch for is still drawn, faintly, so the gap shows."
            />
          </Reveal>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {certainty.map((c, i) => (
              <Reveal as="li" key={c.name} delay={i * 0.04} className="min-w-0">
                <div className="h-full rounded-2xl bg-white p-6">
                  <svg viewBox="0 0 240 12" className="block h-3 w-full" preserveAspectRatio="none" aria-hidden="true">
                    <line x1="4" x2="236" y1="6" y2="6" stroke={c.colour} strokeWidth={c.width} strokeLinecap="round" strokeDasharray={c.dash} />
                  </svg>
                  <p className="serif mt-5 text-[20px] leading-[1.2]">{c.name}</p>
                  <p className="mt-1 text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                    {c.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </ul>
          <Reveal>
            <div className="mt-14 grid grid-cols-12 gap-x-4 gap-y-8 lg:gap-x-8">
              <div className="col-span-12 lg:col-span-5">
                <p className="lead text-[clamp(1.4rem,2.3vw,2rem)]">No score, no percentage, no verdict.</p>
                <p className="mt-5 text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                  The loop is a way to ask better questions of a place and to try small answers. It does not say how close that place
                  is to tipping, and nothing on this site will.
                </p>
                <p className="mt-5 flex flex-wrap items-center gap-3">
                  <Kind>Designed, not yet built</Kind>
                </p>
                <p className="mt-3 text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                  The Observatory does not draw loops or these six lines yet. Today it does the first two steps: it records, and it
                  shows how far single seasons have moved.
                </p>
              </div>
              <div className="col-span-12 min-w-0 lg:col-span-6 lg:col-start-7">
                <FoldList>
                  <Fold title="Eight things this way of working never does" note="The rules that keep a drawing from passing as a finding">
                    <ul>
                      {never.map((n) => (
                        <li key={n} className="border-t py-3 text-[15px] leading-[1.6]" style={{ borderColor: 'var(--rule)', color: 'var(--ink-2)' }}>
                          {n}
                        </li>
                      ))}
                    </ul>
                  </Fold>
                  <Fold title="Eleven things that can be counted without guessing" note="What each look is compared on, all worked out from dated records">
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
      <section className="py-24 lg:py-36">
        <Container>
          <Reveal>
            <p className="display max-w-[16ch] text-[clamp(2.4rem,6.4vw,6.4rem)]">Look. Change one small thing. Look again.</p>
            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
              <PrimaryLink href="/observatory">Start with the records</PrimaryLink>
              <TextLink href="/living-rhythms">See what has already moved</TextLink>
              <TextLink href="/generate">Make a calendar for your town</TextLink>
            </div>
          </Reveal>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
