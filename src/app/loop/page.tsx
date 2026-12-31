/**
 * /loop — the Microseasons cycle: eight stages of looking after a place in
 * small steps, drawn as a wheel. It starts with observing and comes back to
 * observing. The idea pairs the 72 seasons (notice small changes) with
 * kaizen (make small changes).
 *
 * This page is a method, drawn. No cycle has been run: the garden is a
 * made-up example and says so. Colours are a bright set chosen to sit with the
 * site's yellow-green. Plain HTML and SVG, no script of its own.
 */
import type { Metadata } from 'next';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';

export const metadata: Metadata = {
  title: 'The Microseasons cycle: notice small changes, make small changes | Microseasons',
  description:
    'Eight stages of looking after a place in small steps, drawn as a wheel: observe, interpret, identify, co-design, intervene, measure, learn, adapt, and observe again. The 72 seasons meet kaizen.',
};

const ACID = '#dfff3d';
const INK = '#0b0b0b';
const MONO = 'var(--font-plex-mono), ui-monospace, monospace';
const SANS = 'var(--font-hanken), system-ui, sans-serif';
/** A pale wash of a colour, for the ground of a card. */
const wash = (hex: string, pct = 16) => `color-mix(in srgb, ${hex} ${pct}%, #fff)`;

const phases = [
  { name: 'Discover', colour: '#ffc233', ink: '#000' },
  { name: 'Imagine', colour: '#1fbf6b', ink: '#000' },
  { name: 'Act', colour: '#ff5a3c', ink: '#000' },
  { name: 'Evolve', colour: '#22b8e0', ink: '#000' },
];

interface Stage {
  word: string;
  question: string;
  principle: string;
  role: string;
  output: string;
  colour: string;
  ink: string;
  does: string[];
}

const stages: Stage[] = [
  {
    word: 'Observe',
    question: 'What is happening?',
    principle: 'Begin with the place as it is, not with what is assumed about it.',
    role: 'Observers and keepers of local knowledge',
    output: 'A record of how things stand',
    colour: ACID,
    ink: '#000',
    does: ['Watch the weather, the plants, the animals', 'Collect what people there have noticed', 'Look up older records', 'Write down the seasonal events', 'Set down how things stand before anything is changed'],
  },
  {
    word: 'Interpret',
    question: 'What does it mean?',
    principle: 'A record means something only beside other records.',
    role: 'Interpreters who know the setting',
    output: 'A shared reading of what is changing',
    colour: '#ffc233',
    ink: '#000',
    does: ['Compare with earlier years and other places', 'Look for what moves together', 'Ask what might lie underneath', 'Say what is seen, what is guessed and what is established, and keep them apart'],
  },
  {
    word: 'Identify',
    question: 'Where is there a need or an opportunity?',
    principle: 'Make pressures, needs and openings visible.',
    role: 'The people who set the priorities',
    output: 'One agreed aim that can be checked',
    colour: '#9be870',
    ink: '#000',
    does: ['Name the pressures that matter most', 'Ask who and what is affected, people and other living things', 'Note what is already thriving and should be protected', 'Agree what better would look like'],
  },
  {
    word: 'Co-design',
    question: 'What could we do differently?',
    principle: 'Those a change will touch should shape it.',
    role: 'Designers, reviewers and deciders',
    output: 'An agreed plan, with its safeguards',
    colour: '#1fbf6b',
    ink: '#000',
    does: ['Start from suggestions grounded in the records', 'Set the options side by side', 'Weigh risks, costs and upkeep', 'Check each is right for the ground', 'Agree how it will be judged, and get any permission needed'],
  },
  {
    word: 'Intervene',
    question: 'What can we change?',
    principle: 'Turn understanding into one practical, achievable change.',
    role: 'Makers and stewards',
    output: 'One change made and written down',
    colour: '#ff5a3c',
    ink: '#000',
    does: ['Add shade', 'Protect habitat that is already there', 'Turn down lights that need not be on', 'Hold more water in the ground', 'Change how and when the place is mown or cleared'],
  },
  {
    word: 'Measure',
    question: 'What difference did it make?',
    principle: 'Do not mistake being busy for having an effect.',
    role: 'Evaluators, and those meant to benefit',
    output: 'Before and after, with limits stated',
    colour: '#ff9a62',
    ink: '#000',
    does: ['Watch what the change did', 'Compare with the record made at the start', 'Compare with a patch left alone', 'Ask the people who use the place', 'Look for effects nobody intended'],
  },
  {
    word: 'Learn',
    question: 'What have we learnt?',
    principle: 'Every outcome can teach, including a poor one.',
    role: 'Co-authors and critical readers',
    output: 'A written account, checked by the people there',
    colour: '#22b8e0',
    ink: '#000',
    does: ['Set what was expected beside what happened', 'Ask what worked, for whom and why', 'Write down what did not work', 'Share it with other places'],
  },
  {
    word: 'Adapt',
    question: 'What should we change next?',
    principle: 'What was learnt should change what is done.',
    role: 'Stewards who decide together',
    output: 'A revised plan for the next cycle',
    colour: '#86dcf5',
    ink: '#000',
    does: ['Keep what helped', 'Rework what fell short', 'Stop what did harm or did nothing', 'Decide what to watch next'],
  },
];

/**
 * A bright colour for each of the 72 five-day seasons, starting on 4 February:
 * late-winter blue, spring green, summer yellow, autumn orange and red, and
 * back through violet to blue.
 */
const yearColour = (i: number) => {
  const stops = [200, 110, 50, 12, -160];
  const t = (i / 72) * 4;
  const k = Math.min(3, Math.floor(t));
  const hue = stops[k] + (stops[k + 1] - stops[k]) * (t - k);
  return `hsl(${Math.round((hue + 360) % 360)} 88% 58%)`;
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const polar = (cx: number, cy: number, deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))] as const;
};
const arcPath = (cx: number, cy: number, r: number, from: number, to: number) => {
  const [x0, y0] = polar(cx, cy, from, r);
  const [x1, y1] = polar(cx, cy, to, r);
  const big = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${x0} ${y0}A${r} ${r} 0 ${big} ${to > from ? 1 : 0} ${x1} ${y1}`;
};

/**
 * The wheel. From the outside in: the year's 72 five-day seasons, the four
 * phases, the eight stages joined by arrows, and at the centre what it is
 * all for. Observe sits at the top, ringed, as the first stage and the one
 * the last arrow returns to.
 */
function Wheel() {
  const c = 220;
  const R = 124;
  return (
    <svg
      viewBox="0 0 440 440"
      className="block w-full max-w-[min(100%,78svh)]"
      fill="none"
      strokeLinecap="round"
      role="img"
      aria-label="A wheel. At the centre, ecological wellbeing. Around it eight stages joined by arrows in a circle: observe, interpret, identify, co-design, intervene, measure, learn, adapt, and back to observe. Around those, four phases: discover, imagine, act, evolve. Around those, seventy-two coloured marks for the five-day seasons of the year."
    >
      <g strokeWidth={4.5}>
        {Array.from({ length: 72 }, (_, i) => {
          const [x1, y1] = polar(c, c, i * 5 + 2.5, 203);
          const [x2, y2] = polar(c, c, i * 5 + 2.5, 217);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={yearColour(i)} />;
        })}
      </g>
      {phases.map((p, i) => {
        const from = i * 90 - 22.5 + 3;
        const to = i * 90 + 67.5 - 3;
        const flip = i === 1 || i === 2;
        return (
          <g key={p.name}>
            <path id={`loop-phase-${i}`} d={flip ? arcPath(c, c, 181, to, from) : arcPath(c, c, 181, from, to)} stroke={p.colour} strokeWidth={21} strokeLinecap="butt" />
            <text fontSize={11} fill={p.ink} dominantBaseline="central" style={{ fontFamily: MONO, letterSpacing: '0.14em' }}>
              <textPath href={`#loop-phase-${i}`} startOffset="50%" textAnchor="middle">
                {p.name.toUpperCase()}
              </textPath>
            </text>
          </g>
        );
      })}
      <g stroke={INK} strokeWidth={2.2} strokeLinejoin="round">
        {stages.map((_, i) => {
          const to = (i + 1) * 45 - 17.5;
          const [x1, y1] = polar(c, c, to, R);
          const [hx1, hy1] = polar(c, c, to - 4.5, R + 6);
          const [hx2, hy2] = polar(c, c, to - 4.5, R - 6);
          return (
            <g key={i}>
              <path d={arcPath(c, c, R, i * 45 + 17.5, to)} />
              <path d={`M${hx1} ${hy1}L${x1} ${y1}L${hx2} ${hy2}`} />
            </g>
          );
        })}
      </g>
      {stages.map((s, i) => {
        const [x, y] = polar(c, c, i * 45, R);
        return (
          <g key={s.word}>
            {i === 0 && <circle cx={x} cy={y} r={37} stroke={INK} strokeWidth={1.4} strokeDasharray="2 4.5" />}
            <circle cx={x} cy={y} r={31} fill={s.colour} stroke={i === 0 ? INK : 'none'} strokeWidth={1.8} />
            <text x={x} y={y - 7} textAnchor="middle" fontSize={9} fill={s.ink} fillOpacity={0.8} style={{ fontFamily: MONO }}>
              0{i + 1}
            </text>
            <text x={x} y={y + 9} textAnchor="middle" fontSize={12.5} fill={s.ink} style={{ fontFamily: SANS }}>
              {s.word}
            </text>
          </g>
        );
      })}
      <circle cx={c} cy={c} r={56} fill={wash('#1fbf6b', 22)} />
      <circle cx={c} cy={c} r={56} stroke="#1fbf6b" strokeWidth={1.5} />
      <text x={c} y={c - 3} textAnchor="middle" fontSize={14} fill={INK} style={{ fontFamily: SANS }}>
        Ecological
      </text>
      <text x={c} y={c + 15} textAnchor="middle" fontSize={14} fill={INK} style={{ fontFamily: SANS }}>
        wellbeing
      </text>
    </svg>
  );
}

/** Three turns of the wheel wound outward: the same eight stages each time, never from the same place. */
function Spiral() {
  const cx = 200;
  const cy = 200;
  const rAt = (t: number) => 30 + t * 48;
  const seg = (k: number) => {
    let d = '';
    for (let j = 0; j <= 72; j++) {
      const t = k + j / 72;
      const [x, y] = polar(cx, cy, t * 360, rAt(t));
      d += `${j === 0 ? 'M' : 'L'}${x} ${y}`;
    }
    return d;
  };
  const turnColours = ['#d6d6d2', '#bdbdb8', '#9a9a95'];
  return (
    <svg
      viewBox="10 10 380 380"
      className="mx-auto block w-full max-w-[460px]"
      fill="none"
      strokeLinecap="round"
      role="img"
      aria-label="A spiral of three turns. Each turn carries the eight stages as coloured dots. A larger yellow dot, numbered one to four, marks each time the spiral passes the top: the same observation, a cycle later and further out."
    >
      {turnColours.map((col, k) => (
        <path key={k} d={seg(k)} stroke={col} strokeWidth={3.5} />
      ))}
      {Array.from({ length: 24 }, (_, n) => {
        if (n % 8 === 0) return null;
        const t = n / 8;
        const [x, y] = polar(cx, cy, t * 360, rAt(t));
        return <circle key={n} cx={x} cy={y} r={6.5} fill={stages[n % 8].colour} />;
      })}
      {[0, 1, 2, 3].map((k) => {
        const [x, y] = polar(cx, cy, 0, rAt(k));
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={12} fill={ACID} stroke={INK} strokeWidth={1.5} />
            <text x={x} y={y + 4.5} textAnchor="middle" fontSize={12} fill="#000" style={{ fontFamily: MONO }}>
              {k + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const scales = [
  { span: 'Every day', does: 'Look, and note one thing', colour: '#ff5a3c' },
  { span: 'Every five days · one microseason', does: 'Notice what has begun to change', colour: '#ff9a62' },
  { span: 'Every fifteen days · one solar term', does: 'Look back over the pattern forming', colour: '#ffc233' },
  { span: 'Every month', does: 'Meet, and go over needs and suggestions', colour: '#c9ec2f' },
  { span: 'Every season', does: 'Make a change, and judge the last one', colour: '#9be870' },
  { span: 'Every year', does: 'Set this year’s calendar beside the last', colour: '#1fbf6b' },
  { span: 'Over several years', does: 'Ask whether the place is holding up better', colour: '#22b8e0' },
  { span: 'Across generations', does: 'Hand on the knowledge and the care', colour: '#8b7bff' },
];

/** The eight spans of time as rings inside rings: the shortest at the centre. */
function TimeRings() {
  return (
    <svg
      viewBox="0 0 320 320"
      className="mx-auto block w-full max-w-[400px]"
      fill="none"
      role="img"
      aria-label="Eight rings one inside another, each a different colour: a day at the centre, then five days, fifteen days, a month, a season, a year, several years, and generations on the outside."
    >
      {scales.map((s, i) => (
        <circle key={s.span} cx={160} cy={160} r={18 + i * 19} stroke={s.colour} strokeWidth={i === 1 ? 9 : 6} />
      ))}
      <circle cx={160} cy={160} r={6} fill={INK} />
    </svg>
  );
}

const pairs = [
  ['Notice small changes', 'Make small changes'],
  ['Observe continuously', 'Improve continuously'],
  ['Attend to the living world', 'Respond to what is seen'],
  ['See how seasons hang together', 'See how actions lead to outcomes'],
  ['Value subtle differences', 'Value small gains'],
  ['Stay with one place and time', 'Learn by going round again'],
  ['Understand natural rhythms', 'Adjust human habits'],
  ['Grow awareness', 'Grow the power to act'],
];

const units = [
  { what: 'The microseason', is: 'a unit of attention', colour: '#ffc233' },
  { what: 'The small change', is: 'a unit of action', colour: '#ff5a3c' },
  { what: 'The cycle', is: 'a unit of learning', colour: '#22b8e0' },
  { what: 'The living place', is: 'where all three happen', colour: '#1fbf6b' },
];

const pdca = [
  { word: 'Plan', gloss: 'Understand the place and what it needs', from: 0, to: 4, colour: '#ffc233' },
  { word: 'Do', gloss: 'Make the agreed change', from: 4, to: 5, colour: '#ff5a3c' },
  { word: 'Check', gloss: 'See what it did, and why', from: 5, to: 7, colour: '#22b8e0' },
  { word: 'Act', gloss: 'Keep, rework, stop or extend', from: 7, to: 8, colour: '#86dcf5' },
];

const garden = [
  'People note where it gets too hot to sit, and at what hours.',
  'They set heat beside shade, paving and where people gather. A map of the exposed spots.',
  'Older gardeners and volunteers name the gap: no shaded seat that is easy to reach.',
  'The garden weighs moving the benches against putting up shade, and agrees how to judge it.',
  'A shade and seating change that can be taken down again.',
  'Comfort, shade and use of the space, before and after.',
  'Did people feel a difference? What did it cost the plants underneath?',
  'Keep it, move it, alter it, or take it down.',
];

const notMore = ['productive', 'predictable', 'efficient', 'controlled', 'open to people', 'pleasing to look at', 'thickly planted', 'the same all year'];
const needs = ['dormancy', 'decay', 'disturbance', 'darkness', 'variety', 'spare capacity', 'lean times and fat times', 'ground left alone'];
const verbs = ['Protect', 'Observe', 'Wait', 'Reduce', 'Restore', 'Adapt', 'Reconsider', 'Leave undisturbed'];

const rings = [
  ['Centre', 'What it is for', 'Ecological wellbeing'],
  ['Ring 1', 'Who benefits', 'People, plants, animals, soil, water, air, and those not yet born'],
  ['Ring 2', 'The method', 'The eight stages'],
  ['Ring 3', 'The improvement cycle', 'Plan, do, check, act'],
  ['Ring 4', 'The year in 24', 'The solar terms'],
  ['Ring 5', 'The year in 72', 'The microseasons'],
  ['Ring 6', 'Conditions', 'What was observed and measured, season by season'],
  ['Ring 7', 'Action', 'Openings, suggestions and changes made'],
  ['Outer ring', 'Effect', 'What got better, what got worse, what is unsure, what is still emerging'],
];

const manifesto = [
  'Observe the small changes.',
  'Understand the relationships.',
  'Recognise what is being lost.',
  'Protect what is already thriving.',
  'Identify where improvement is possible.',
  'Imagine alternative conditions.',
  'Make appropriate changes together.',
  'Measure their consequences.',
  'Learn from what happens.',
  'Adapt our practices.',
  'Remain attentive.',
  'Begin again.',
];

function Kind({ children }: { children: React.ReactNode }) {
  return (
    <span className="label inline-block whitespace-nowrap rounded-full border bg-white px-2.5 py-1" style={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}>
      {children}
    </span>
  );
}

function Chip({ n, colour, ink }: { n: number; colour: string; ink: string }) {
  return (
    <span
      className="label inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
      style={{ background: colour, color: ink, border: colour === ACID ? '1.5px solid #000' : undefined }}
    >
      0{n}
    </span>
  );
}

export default function LoopPage() {
  return (
    <main className="ms overflow-x-clip">
      {/* HERO */}
      <section className="pb-16 pt-28 lg:pb-24 lg:pt-36">
        <Container>
          <p className="label mb-8" style={{ color: 'var(--ink-3)' }}>
            Microseasons · the cycle
          </p>
          <div className="grid grid-cols-12 items-center gap-x-4 gap-y-12 lg:gap-x-8">
            <div className="col-span-12 min-w-0 lg:col-span-6">
              <h1 className="display max-w-[12ch] text-[clamp(2.6rem,6.6vw,6.4rem)]">Notice small changes. Make small changes.</h1>
              <p className="lead mt-8 max-w-[30ch] text-[clamp(1.35rem,2.3vw,2rem)]">
                Eight stages of looking after a place, drawn as a wheel. It starts with observing and comes back to observing.{' '}
                <span className="rounded-md px-1.5" style={{ background: 'var(--acid)', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}>
                  At the centre is the living place, not the data.
                </span>
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Kind>Designed, not yet tried</Kind>
                <p className="max-w-[46ch] text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                  A method, drawn. No cycle has been run yet, at our sites or anywhere else.
                </p>
              </div>
            </div>
            <div className="col-span-12 flex min-w-0 justify-center lg:col-span-6 lg:justify-end">
              <Wheel />
            </div>
          </div>
        </Container>
      </section>

      {/* 1. THE EIGHT STAGES */}
      <section id="stages" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="1 · The wheel"
              title="Four phases, eight stages, no last stop"
              intro="Each stage asks one question. The eighth hands back to the first: every change made becomes a new condition to observe."
            />
          </Reveal>
          <div className="grid grid-cols-1 gap-x-4 gap-y-10 md:grid-cols-2 xl:grid-cols-4">
            {phases.map((p, pi) => (
              <Reveal key={p.name} delay={pi * 0.05} className="min-w-0">
                <p className="label mb-3 rounded-full px-4 py-2" style={{ background: p.colour, color: p.ink }}>
                  {p.name}
                </p>
                <ol className="space-y-3" start={pi * 2 + 1}>
                  {stages.slice(pi * 2, pi * 2 + 2).map((s, k) => (
                    <li key={s.word} className="flex min-h-[250px] flex-col rounded-2xl bg-white p-6">
                      <p className="flex items-center gap-3">
                        <Chip n={pi * 2 + k + 1} colour={s.colour} ink={s.ink} />
                        <span className="serif text-[24px] leading-none">{s.word}</span>
                      </p>
                      <p className="serif mt-5 text-[19px] leading-[1.2]">{s.question}</p>
                      <p className="mt-3 text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                        {s.principle}
                      </p>
                      <p className="label mt-auto pt-5" style={{ color: 'var(--ink-2)' }}>
                        Leaves behind · {s.output}
                      </p>
                    </li>
                  ))}
                </ol>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl p-6" style={{ background: 'var(--acid)' }}>
              <Chip n={1} colour="#000" ink="#fff" />
              <p className="serif min-w-0 flex-1 text-[clamp(1.2rem,2vw,1.6rem)] leading-[1.2]">
                Then observe again. The same ground, with one thing changed and one cycle’s more knowledge.
              </p>
            </div>
            <FoldList className="mt-10">
              <Fold title="What happens at each of the eight stages" note="The work of each stage, and who in the community does it">
                <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
                  {stages.map((s, i) => (
                    <div key={s.word} className="border-t py-5" style={{ borderColor: 'var(--rule)' }}>
                      <p className="flex items-center gap-3">
                        <Chip n={i + 1} colour={s.colour} ink={s.ink} />
                        <span className="serif text-[19px]">{s.word}</span>
                      </p>
                      <p className="label mt-3" style={{ color: 'var(--ink-2)' }}>
                        The community as · {s.role}
                      </p>
                      <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] leading-[1.55]" style={{ color: 'var(--ink-2)' }}>
                        {s.does.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </Fold>
            </FoldList>
          </Reveal>
        </Container>
      </section>

      {/* 2. TWO TRADITIONS */}
      <section id="kaizen" className="scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead
              kicker="2 · Where the idea comes from"
              title="One notices small changes. The other makes them."
              intro="The 72 seasons train attention on small changes in the living world. Kaizen, the habit of continuous improvement, trains the hand on small changes for the better. The cycle sets the two side by side."
            />
          </Reveal>
          <Reveal>
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0 rounded-2xl p-5 lg:p-8" style={{ background: wash('#ffc233', 38) }}>
                <p className="serif text-[clamp(1.9rem,6vw,4.6rem)] leading-none" lang="ja" style={{ color: '#0b0b0b' }}>
                  七十二候
                </p>
                <p className="label mt-3" style={{ color: 'var(--ink-2)' }}>
                  Shichijūni kō · the 72 seasons
                </p>
                <p className="serif mt-4 text-[clamp(1.05rem,1.8vw,1.5rem)] leading-[1.2]">An invitation to pay attention.</p>
              </div>
              <div className="min-w-0 rounded-2xl p-5 lg:p-8" style={{ background: wash('#22b8e0', 30) }}>
                <p className="serif text-[clamp(1.9rem,6vw,4.6rem)] leading-none" lang="ja" style={{ color: '#0b0b0b' }}>
                  改善
                </p>
                <p className="label mt-3" style={{ color: 'var(--ink-2)' }}>
                  Kaizen · 改 change + 善 good
                </p>
                <p className="serif mt-4 text-[clamp(1.05rem,1.8vw,1.5rem)] leading-[1.2]">An invitation to improve.</p>
              </div>
            </div>
            <ul className="mt-3">
              {pairs.map(([a, b], i) => (
                <li key={a} className="grid grid-cols-2 gap-3 border-b text-[15px] leading-[1.4] lg:text-[17px]" style={{ borderColor: 'var(--rule)' }}>
                  <span className="min-w-0 px-5 py-3 lg:px-8" style={{ fontWeight: i === 0 ? 500 : 400 }}>
                    {a}
                  </span>
                  <span className="min-w-0 px-5 py-3 lg:px-8" style={{ fontWeight: i === 0 ? 500 : 400 }}>
                    {b}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal>
            <ul className="mt-16 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {units.map((u) => (
                <li key={u.what} className="min-w-0 rounded-2xl border-t-[6px] p-6" style={{ borderColor: u.colour, background: 'var(--paper-2)' }}>
                  <p className="label" style={{ color: 'var(--ink-2)' }}>
                    {u.what}
                  </p>
                  <p className="serif mt-3 text-[clamp(1.4rem,2vw,1.8rem)] leading-[1.1]">{u.is}</p>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal>
            <div className="mt-10 grid grid-cols-12 gap-x-4 gap-y-6 lg:gap-x-8">
              <div className="col-span-12 rounded-2xl border p-6 lg:col-span-7 lg:p-8" style={{ borderColor: 'var(--ink)' }}>
                <p className="label mb-3" style={{ color: 'var(--ink-3)' }}>
                  Said plainly
                </p>
                <p className="max-w-[70ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                  Kaizen is known from Japanese workshops and offices, not from ecology; this is a method inspired by it, not an old
                  Japanese way of tending land. The 72 seasons themselves came from an earlier Chinese calendar and were rewritten for
                  Japan. Each place has to rewrite them again for itself, which is what this site does for Berlin.
                </p>
              </div>
              <div className="col-span-12 lg:col-span-5">
                <FoldList>
                  <Fold title="The eight stages in kaizen’s own four words" note="Plan, do, check, act">
                    <ul className="space-y-3">
                      {pdca.map((p) => (
                        <li key={p.word} className="rounded-xl p-4" style={{ background: wash(p.colour, 30) }}>
                          <p className="flex flex-wrap items-baseline gap-x-3">
                            <span className="serif text-[20px]">{p.word}</span>
                            <span className="text-[14px]" style={{ color: 'var(--ink-2)' }}>
                              {p.gloss}
                            </span>
                          </p>
                          <p className="mt-3 flex flex-wrap gap-2">
                            {stages.slice(p.from, p.to).map((s, k) => (
                              <span key={s.word} className="label rounded-full bg-white px-2.5 py-1">
                                0{p.from + k + 1} {s.word}
                              </span>
                            ))}
                          </p>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-4 text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                      Half the wheel is planning. A badly judged change to a living place can do lasting harm, so understanding gets
                      the most room. The same shape is known to land managers as adaptive management: treat each change as a chance
                      to learn while much is unsure.
                    </p>
                  </Fold>
                </FoldList>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* 3. THE SPIRAL AND THE NESTED CYCLES */}
      <section id="spiral" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="3 · Round after round"
              title="The wheel is really a spiral"
              intro="A wheel says the same thing happens again. A spiral says it happens again from somewhere new. The seasons return each year, never to quite the same place: the ground has changed, and so has what is known about it."
            />
          </Reveal>
          <div className="grid grid-cols-12 items-center gap-x-4 gap-y-10 lg:gap-x-8">
            <Reveal className="col-span-12 min-w-0 md:col-span-6">
              <div className="rounded-2xl bg-white p-4 lg:p-8">
                <Spiral />
              </div>
            </Reveal>
            <Reveal className="col-span-12 min-w-0 md:col-span-6 lg:col-span-5 lg:col-start-8" delay={0.1}>
              <p className="lead text-[clamp(1.5rem,2.6vw,2.3rem)]">The seasons are cyclical. Our learning is cumulative. Our responsibility is continuous.</p>
              <p className="mt-6 text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                Three turns, with the eight stages on each. The yellow dots are the same observation, one cycle further out.
              </p>
              <p className="mt-4 rounded-xl border p-4 text-[15px] leading-[1.6]" style={{ borderColor: 'var(--ink)' }}>
                Winding outward does not mean getting better. A place can improve, worsen or swing for reasons no small change touches.
                What builds up along the spiral is learning and responsibility, not guaranteed progress.
              </p>
              <p className="mt-5">
                <Kind>Illustration</Kind>
              </p>
            </Reveal>
          </div>

          <div id="scales" className="mt-24 grid scroll-mt-24 grid-cols-12 items-center gap-x-4 gap-y-10 lg:mt-32 lg:gap-x-8">
            <Reveal className="col-span-12 min-w-0 md:order-2 md:col-span-5 md:col-start-8">
              <TimeRings />
            </Reveal>
            <Reveal className="col-span-12 min-w-0 md:order-1 md:col-span-7" delay={0.1}>
              <p className="label mb-4" style={{ color: 'var(--ink-3)' }}>
                Cycles inside cycles
              </p>
              <p className="lead max-w-[24ch] text-[clamp(1.4rem,2.3vw,2rem)]">Not every change fits in five days. Eight spans of time turn at once.</p>
              <Fold className="mt-6" title="The eight spans, from five days to generations" note={`${scales[0].span} to ${scales[scales.length - 1].span}: what each one is for.`}>
              <ul>
                {scales.map((s) => (
                  <li key={s.span} className="grid grid-cols-[1.25rem_1fr] items-baseline gap-x-3 border-t py-3 sm:grid-cols-[1.25rem_1fr_1.2fr]" style={{ borderColor: 'rgba(0,0,0,0.12)' }}>
                    <span className="inline-block h-3 w-3 translate-y-[1px] rounded-full" style={{ background: s.colour }} />
                    <span className="text-[15px]">{s.span}</span>
                    <span className="col-start-2 text-[15px] leading-[1.5] sm:col-start-3" style={{ color: 'var(--ink-2)' }}>
                      {s.does}
                    </span>
                  </li>
                ))}
              </ul>
              </Fold>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 4. AN EXAMPLE */}
      <section id="example" className="scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead
              kicker="4 · Once round the wheel"
              title="The cooler microseason"
              intro="A community garden wants to know why parts of it become too hot to use in warm spells, and what one small change would do about it."
            />
            <p className="-mt-8 mb-12 flex flex-wrap items-center gap-3 lg:-mt-12">
              <Kind>An example, not yet carried out</Kind>
              <span className="text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                The garden is made up, to show the stages at work.
              </span>
            </p>
          </Reveal>
          <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {stages.map((s, i) => (
              <Reveal as="li" key={s.word} delay={(i % 4) * 0.04} className="min-w-0">
                <div className="flex h-full flex-col rounded-2xl p-6" style={{ background: s.colour === ACID ? ACID : wash(s.colour, 34) }}>
                  <p className="flex items-center gap-3">
                    <Chip n={i + 1} colour={s.colour === ACID ? '#000' : s.colour} ink={s.colour === ACID ? '#fff' : s.ink} />
                    <span className="label">{s.word}</span>
                  </p>
                  <p className="mt-4 text-[16px] leading-[1.5]">{garden[i]}</p>
                </div>
              </Reveal>
            ))}
          </ol>
          <Reveal>
            <div className="mt-3 grid grid-cols-12 gap-3">
              <div className="col-span-12 flex flex-wrap items-center gap-4 rounded-2xl p-6 lg:col-span-5" style={{ background: 'var(--acid)' }}>
                <Chip n={1} colour="#000" ink="#fff" />
                <p className="min-w-0 flex-1 text-[16px] leading-[1.5]">Observe again: watch the same corners through the next warm spell.</p>
              </div>
              <div className="col-span-12 rounded-2xl p-6 lg:col-span-7" style={{ background: 'var(--paper-2)' }}>
                <p className="text-[16px] leading-[1.6]">
                  Suppose the shade helps in the morning and does little by afternoon. That is not a failure. It is the finding the next
                  cycle starts from.
                </p>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* 5. IMPROVEMENT IS NOT OPTIMISATION */}
      <section id="limits" className="scroll-mt-24 py-12 lg:py-16">
        <Container>
          <div className="rounded-3xl p-6 md:p-10 lg:p-16" style={{ background: 'var(--acid)' }}>
            <Reveal>
              <p className="label mb-6" style={{ color: '#000' }}>
                5 · The limit of the idea
              </p>
              <h2 className="display max-w-[16ch] text-[clamp(2.2rem,5.4vw,5rem)]">Improvement is not optimisation</h2>
              <p className="mt-8 max-w-[58ch] text-[17px] leading-[1.7]" style={{ color: '#1a1a1a' }}>
                Kaizen was built to make workshops run better. A living place is not a machine to be tuned, and what looks like waste
                in a workshop, a fallen leaf, a rotting trunk, a puddle that stays, is often what the place lives on.
              </p>
            </Reveal>
            <Reveal>
              <div className="mt-10 grid grid-cols-12 gap-x-4 gap-y-8 lg:gap-x-8">
                <div className="col-span-12 md:col-span-6">
                  <p className="label mb-4" style={{ color: '#000' }}>
                    A healthy place is not always more
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {notMore.map((w) => (
                      <li key={w} className="rounded-full border border-black px-3.5 py-1.5 text-[15px] line-through decoration-1">
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-12 md:col-span-6">
                  <p className="label mb-4" style={{ color: '#000' }}>
                    It may depend on
                  </p>
                  <ul className="flex flex-wrap gap-2">
                    {needs.map((w) => (
                      <li key={w} className="rounded-full bg-white px-3.5 py-1.5 text-[15px]">
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="lead mt-12 max-w-[34ch] text-[clamp(1.4rem,2.5vw,2.2rem)]">
                Sometimes the improvement is knowing when, where and why not to step in.
              </p>
              <p className="label mb-4 mt-10" style={{ color: '#000' }}>
                Eight answers the wheel always allows
              </p>
              <ul className="flex flex-wrap gap-2">
                {verbs.map((v) => (
                  <li key={v} className="label whitespace-nowrap rounded-full bg-black px-4 py-2.5 text-white">
                    {v}
                  </li>
                ))}
              </ul>
              <p className="mt-8 max-w-[62ch] text-[15px] leading-[1.7]" style={{ color: '#1a1a1a' }}>
                A change that helps one creature or one neighbour can cost another, so each is judged for all it touches. And small
                steps sit beside the large changes some problems need; they do not replace them.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 6. WHERE IT STANDS */}
      <section id="status" className="scroll-mt-24 py-24 lg:py-36">
        <Container>
          <div className="grid grid-cols-12 gap-x-4 gap-y-10 lg:gap-x-8">
            <Reveal className="col-span-12 lg:col-span-5">
              <p className="label mb-6" style={{ color: 'var(--ink-3)' }}>
                Where this stands today
              </p>
              <p className="lead text-[clamp(1.4rem,2.3vw,2rem)]">The site does the first stage and part of the second. The other six are a plan.</p>
              <p className="mt-5 text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                The calendar and the Observatory record a place and show how far its seasons have moved. Nothing here yet helps a
                community choose a change, make it, or measure it, and the wheel is not yet a working screen.
              </p>
              <p className="mt-5 flex flex-wrap gap-2">
                <Kind>Working now: observe</Kind>
                <Kind>Designed, not built: the rest</Kind>
              </p>
            </Reveal>
            <Reveal className="col-span-12 min-w-0 lg:col-span-6 lg:col-start-7" delay={0.1}>
              <FoldList>
                <Fold title="The nine rings of the full wheel" note="From its purpose at the centre to its effects at the rim">
                  <dl>
                    {rings.map(([ring, what, holds]) => (
                      <div key={ring} className="grid grid-cols-12 gap-x-4 gap-y-1 border-t py-3" style={{ borderColor: 'var(--rule)' }}>
                        <dt className="label col-span-12 sm:col-span-3" style={{ color: 'var(--ink-2)' }}>
                          {ring}
                        </dt>
                        <dd className="col-span-12 text-[15px] leading-[1.5] sm:col-span-9">
                          {what}
                          <span className="block" style={{ color: 'var(--ink-2)' }}>
                            {holds}
                          </span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-4 text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                    The inner rings are the same everywhere. The outer rings belong to one place and one year. The wheel at the top of
                    this page draws three of them.
                  </p>
                </Fold>
              </FoldList>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* CLOSE */}
      <section className="py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <div className="grid grid-cols-12 gap-x-4 gap-y-12 lg:gap-x-8">
            <Reveal className="col-span-12 lg:col-span-7">
              <p className="label mb-6" style={{ color: 'var(--ink-3)' }}>
                A practice of continuous ecological care
              </p>
              <p className="display max-w-[14ch] text-[clamp(2.4rem,6vw,6rem)]">Notice small changes. Make small changes. Learn continuously.</p>
              <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
                <PrimaryLink href="/observatory">Start by observing</PrimaryLink>
                <TextLink href="/living-rhythms">See what has already moved</TextLink>
                <TextLink href="/generate">Make a calendar for your town</TextLink>
              </div>
            </Reveal>
            <Reveal className="col-span-12 lg:col-span-4 lg:col-start-9" delay={0.1}>
              <ol>
                {manifesto.map((m, i) => (
                  <li
                    key={m}
                    className="grid grid-cols-[2rem_1fr] items-baseline border-t py-2.5 text-[17px] leading-[1.35]"
                    style={{ borderColor: 'rgba(0,0,0,0.14)' }}
                  >
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: i === 11 ? INK : stages[Math.min(7, Math.floor((i * 8) / 11))].colour, outline: i === 0 ? '1px solid #000' : undefined }} />
                    <span style={{ fontWeight: i === 11 ? 500 : 400 }}>{m}</span>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
