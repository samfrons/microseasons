/**
 * /living-rhythms — the idea of the whole project on one page: the seasons
 * are moving, and not everything moves together.
 *
 * Every figure and chart is worked out here, on the server, from the records
 * the Observatory already holds (src/lib/drift.ts). Three findings from other
 * people's published studies are quoted and marked as such; nothing about
 * them was measured at our sites. The page is plain HTML and SVG: it needs no
 * script to be read.
 */
import type { Metadata } from 'next';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import { microseasons } from '@/data/microseasons';
import { REPO_URL } from '@/data/status';
import { THF_FLIGHTS, THF_LAST_FLIGHT, THF_SKYLARKS } from '@/data/tempelhofRecord';
import { dateOfDoy } from '@/lib/deeptime';
import {
  AUTUMN,
  CHERRY_NOW,
  CHERRY_POINTS,
  CHERRY_THEN,
  SPRING,
  cherryDrift,
  cherryRunning,
  frostSeasons,
  inSeasons,
  lifeCalendar,
  thornDrift,
  warmthDrift,
  warmthShifts,
  type SignDrift,
} from '@/lib/drift';
import { BASE, RECENT, history } from '@/lib/history';
import { observatory } from '@/lib/observatory';
import { witnessed } from '@/lib/place';
import { KO_DAYS } from '@/lib/seasons';
import { TONE, yearColour } from '@/lib/yearColour';

export const metadata: Metadata = {
  title: 'Mapping the living rhythms of a changing planet | Microseasons',
  description:
    'The seasons are moving, and not everything moves together. Twelve centuries of cherry blossom, ninety years of blackthorn and a closed airport, read on one calendar of 72 five-day seasons.',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const koDates = (ko: number) => {
  const m = microseasons[ko - 1];
  return `${m.startDate.day} ${MONTHS[m.startDate.month - 1]} to ${m.endDate.day} ${MONTHS[m.endDate.month - 1]}`;
};
/** January comes before February in a winter, though it sits at the end of the 72. */
const winterOrder = (kos: number[]) => [...kos].sort((a, b) => ((a + 36) % 72) - ((b + 36) % 72));
const whole = (n: number) => Math.round(Math.abs(n));
const oneDp = (n: number) => Math.abs(n).toFixed(1);
const way = (days: number) => (days < 0 ? 'earlier' : 'later');
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** One colour for each kind of knowing, used for the dot on every tag and in the key at the foot of the page. */
const KIND_TONE: [string, string][] = [
  ['Measured', TONE.deepTeal],
  ['Witnessed', TONE.green],
  ['Interpretation', TONE.orange],
  ['Published', TONE.lilac],
  ['Model', TONE.periwinkle],
  ['Not recorded', TONE.ice],
];
const toneOf = (label: string) => KIND_TONE.find(([k]) => label.startsWith(k))?.[1] ?? TONE.ice;

/** A small tag saying what kind of knowledge a figure is, in the Observatory's own words. */
function Kind({ children, dark = false }: { children: string; dark?: boolean }) {
  return (
    <span
      className="label inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1"
      style={{ borderColor: dark ? 'rgba(255,255,255,0.4)' : 'var(--ink)', color: dark ? '#fff' : 'var(--ink)' }}
    >
      <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full" style={{ background: toneOf(children) }} />
      {children}
    </span>
  );
}

/** The year as a ribbon of its 72 colours. */
function YearRibbon({ className = '' }: { className?: string }) {
  return (
    <div className={`grid grid-cols-[repeat(72,minmax(0,1fr))] ${className}`} aria-hidden="true">
      {Array.from({ length: 72 }, (_, i) => (
        <span key={i} className="block h-full" style={{ background: yearColour(i + 1) }} />
      ))}
    </div>
  );
}

function Figure({ n, unit, note, dark = false }: { n: string; unit: string; note: string; dark?: boolean }) {
  return (
    <div className="border-t pt-5" style={{ borderColor: dark ? 'rgba(255,255,255,0.35)' : 'var(--ink)' }}>
      <p className="display text-[clamp(2.8rem,6vw,5rem)]">{n}</p>
      <p className="label mt-2" style={{ color: dark ? 'var(--bone-2)' : 'var(--ink-3)' }}>
        {unit}
      </p>
      <p className="mt-3 text-[15px] leading-[1.6]" style={{ color: dark ? '#d4d4d4' : 'var(--ink-2)' }}>
        {note}
      </p>
    </div>
  );
}

/**
 * Berlin's year, pulled out of line. Top row: the 72 five-day seasons where
 * they sit on the calendar. Bottom row: where the warmth each one had in
 * 1961–1990 falls in 1996–2025. A leaning line is a season that has moved.
 */
function PulledYear({ shifts }: { shifts: (number | null)[] }) {
  const W = 720;
  const cell = W / 72;
  const x = (i: number) => cell * (i + 0.5);
  // Where each season's warmth now falls; null where no answer can be given. What all the marks share is said once on a group,
  // because the page sends its markup twice (once to show, once for its script) and every repeated word counts double.
  const to = shifts.map((d, i) => (d === null ? null : Math.round((x(i) + (d / KO_DAYS) * cell) * 100) / 100));
  return (
    <svg viewBox={`0 -4 ${W} 108`} preserveAspectRatio="none" className="h-[120px] w-full md:h-[170px] [&_*]:[vector-effect:non-scaling-stroke]" fill="none" strokeLinecap="round" role="img" aria-label="Seventy-two lines, one for each five-day season of Berlin's year. Most lean: left in spring, where warmth now comes earlier, and right in autumn, where it now stays later." style={{ display: 'block' }}>
      {/* Each season keeps its own colour of the year from top to bottom; widths and transparency are said once for each row. */}
      <g strokeWidth={2}>
        {shifts.map((_, i) => (
          <line key={i} x1={x(i)} x2={x(i)} y1={0} y2={14} stroke={yearColour(i + 1)} />
        ))}
      </g>
      <g strokeWidth={1} strokeOpacity={0.9}>
        {to.map((t, i) => t !== null && <line key={i} x1={x(i)} x2={t} y1={14} y2={86} stroke={yearColour(i + 1)} />)}
      </g>
      {/* The bottom row stays in the order of the seasons, so where two marks land on one spot the later season lies on top. */}
      <g strokeWidth={2}>
        {to.map((t, i) =>
          t === null ? (
            <line key={i} x1={x(i)} x2={x(i)} y1={86} y2={100} stroke={yearColour(i + 1)} strokeWidth={1.4} strokeDasharray="1.5 3" strokeOpacity={0.6} />
          ) : (
            <line key={i} x1={t} x2={t} y1={86} y2={100} stroke={yearColour(i + 1)} />
          ),
        )}
      </g>
    </svg>
  );
}

/** Every Kyoto cherry record since 812, with the five-day seasons as bands behind it. */
function CherryChart({ drift }: { drift: SignDrift }) {
  const W = 960;
  const H = 400;
  const L = 64;
  const R = 16;
  const T = 16;
  const B = 34;
  const y0 = 82;
  const y1 = 132;
  const x0 = 800;
  const x1 = 2020;
  const px = (year: number) => L + ((year - x0) / (x1 - x0)) * (W - L - R);
  const py = (doy: number) => T + ((y1 - doy) / (y1 - y0)) * (H - T - B);
  const run = cherryRunning();
  // Break the running line wherever the record has a gap.
  let path = '';
  run.forEach((p, i) => {
    path += `${i === 0 || p.year - run[i - 1].year > 1 ? 'M' : 'L'}${px(p.year).toFixed(1)} ${py(p.doy).toFixed(1)}`;
  });
  const bands = microseasons
    .map((m, i) => ({ i, start: [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m.startDate.month - 1] + m.startDate.day }))
    .filter((b) => b.start + 5 > y0 && b.start < y1);
  const span = (s: typeof drift.then) => (
    <g>
      <rect x={px(s.span[0])} width={px(s.span[1]) - px(s.span[0])} y={py(s.doy) - 7} height={14} fill="#dfff3d" />
      <line x1={px(s.span[0])} x2={px(s.span[1])} y1={py(s.doy)} y2={py(s.doy)} stroke="#000" strokeWidth={2} />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Each dot is one year's day of full cherry flower in Kyoto, from 812 to ${CHERRY_POINTS[CHERRY_POINTS.length - 1][0]}. The dots hold between early and late April for a thousand years, then fall towards late March after about 1850.`} style={{ display: 'block' }}>
      {bands.map((b) => (
        <g key={b.i}>
          <rect x={L} width={W - L - R} y={py(Math.min(y1, b.start + 5))} height={py(Math.max(y0, b.start)) - py(Math.min(y1, b.start + 5))} fill={yearColour(b.i + 1, b.i % 2 === 0 ? 0.38 : 0.2)} />
          <text x={L - 8} y={py(b.start) + 4} textAnchor="end" fontSize={11} fill="#767676" style={{ fontFamily: 'var(--font-plex-mono), monospace' }}>
            {dateOfDoy(b.start).replace(/^(\d+ \w{3}).*/, '$1')}
          </text>
        </g>
      ))}
      {[900, 1100, 1300, 1500, 1700, 1900].map((yr) => (
        <g key={yr}>
          <line x1={px(yr)} x2={px(yr)} y1={T} y2={H - B} stroke="rgba(11,11,11,0.12)" />
          <text x={px(yr)} y={H - 12} textAnchor="middle" fontSize={11} fill="#767676" style={{ fontFamily: 'var(--font-plex-mono), monospace' }}>
            {yr}
          </text>
        </g>
      ))}
      {span(drift.then)}
      {span(drift.now)}
      {/* Colour and transparency are said once for all 785 dots; each dot is still see-through by itself, so years on top of one another show darker. */}
      <g fill="#0b0b0b" fillOpacity={0.42}>
        {CHERRY_POINTS.map(([yr, d]) => (
          <circle key={yr} cx={Math.round(px(yr) * 10) / 10} cy={Math.round(py(d) * 10) / 10} r={1.7} />
        ))}
      </g>
      <path d={path} fill="none" stroke="#0b0b0b" strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
  );
}

/** One row of the moving calendar: a bar from zero to the days moved, earlier to the left. */
function DriftRow({ label, sub, kind, days, max }: { label: string; sub: string; kind: string; days: number; max: number }) {
  const w = Math.min(50, (Math.abs(days) / max) * 50);
  return (
    <li className="grid grid-cols-12 items-center gap-x-4 gap-y-3 border-t py-5 lg:gap-x-8" style={{ borderColor: 'var(--rule)' }}>
      <div className="col-span-12 min-w-0 md:col-span-4">
        <p className="serif text-[19px] leading-snug">{label}</p>
        <p className="mt-1 text-[13px] leading-[1.5]" style={{ color: 'var(--ink-3)' }}>
          {sub}
        </p>
      </div>
      <div className="col-span-12 min-w-0 md:col-span-5">
        <div className="relative h-7" aria-hidden="true">
          <span className="absolute inset-y-0 left-1/2 w-px" style={{ background: 'var(--ink)' }} />
          <span
            className="absolute inset-y-1.5"
            style={{ background: days < 0 ? TONE.red : TONE.deepTeal, width: `${w}%`, ...(days < 0 ? { right: '50%' } : { left: '50%' }) }}
          />
        </div>
      </div>
      <div className="col-span-12 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 md:col-span-3">
        <p className="mono text-[15px] whitespace-nowrap">
          {whole(days)} days {way(days)}
          <span style={{ color: 'var(--ink-3)' }}> · {oneDp(inSeasons(days))} seasons</span>
        </p>
        <Kind>{kind}</Kind>
      </div>
    </li>
  );
}

/** Seventy-two cells, one per five-day season; darker where more was recorded. */
function Strip({ values, label, note, tone }: { values: number[]; label: string; note: string; tone: string }) {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(tone.slice(k, k + 2), 16));
  const max = Math.max(1, ...values);
  return (
    <div className="grid grid-cols-12 items-center gap-x-4 gap-y-2 lg:gap-x-8">
      <div className="col-span-12 md:col-span-3">
        <p className="serif flex items-center gap-2.5 text-[17px]">
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full" style={{ background: tone }} />
          {label}
        </p>
        <p className="text-[13px]" style={{ color: 'var(--ink-3)' }}>
          {note}
        </p>
      </div>
      <div className="col-span-12 grid min-w-0 grid-cols-[repeat(72,minmax(0,1fr))] gap-px md:col-span-9 [&>span]:block [&>span]:h-9 [&>span]:border [&>span]:border-transparent" aria-hidden="true">
        {values.map((v, i) => (
          <span key={i} title={`${koDates(i + 1)}: ${v}`} style={v > 0 ? { background: `rgba(${r},${g},${b},${(0.2 + 0.8 * Math.sqrt(v / max)).toFixed(2)})` } : { borderColor: 'var(--rule)' }} />
        ))}
      </div>
    </div>
  );
}

function SeasonAxis() {
  return (
    <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8">
      <div className="col-span-12 grid grid-cols-4 label md:col-span-9 md:col-start-4" style={{ color: 'var(--ink-3)' }}>
        <span>Feb</span>
        <span>May</span>
        <span>Aug</span>
        <span>Nov</span>
      </div>
    </div>
  );
}

/** Flights at Tempelhof and skylark territories on the same field, one above the other on one time line. */
function FieldRecord() {
  const W = 720;
  const L = 58;
  const R = 12;
  const from = 1994.5;
  const to = 2025.9;
  const px = (yr: number) => L + ((yr - from) / (to - from)) * (W - L - R);
  const bar = ((W - L - R) / (to - from)) * 0.62;
  const fTop = 26;
  const fBase = 150;
  const lTop = 196;
  const lBase = 320;
  const fMax = 45000;
  const lMax = 260;
  const font = { fontFamily: 'var(--font-plex-mono), monospace' };
  return (
    <svg viewBox={`0 0 ${W} 350`} width="100%" role="img" aria-label="Above: aircraft movements at Tempelhof each year from 1995 until the last flight in October 2008. Below: skylark territories counted on the field, from 95 in 2005 to a peak of 252 in 2020 and 145 in 2025." style={{ display: 'block' }}>
      <text x={L} y={14} fontSize={11} fill="#767676" style={font}>
        AIRCRAFT TAKING OFF AND LANDING, PER YEAR
      </text>
      {[0, 20000, 40000].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={fBase - (v / fMax) * (fBase - fTop)} y2={fBase - (v / fMax) * (fBase - fTop)} stroke="#e4e4e4" />
          <text x={L - 8} y={fBase - (v / fMax) * (fBase - fTop) + 4} textAnchor="end" fontSize={11} fill="#767676" style={font}>
            {v.toLocaleString('en-GB')}
          </text>
        </g>
      ))}
      {THF_FLIGHTS.map((f) => (
        <rect key={f.year} x={px(f.year) - bar / 2} width={bar} y={fBase - (f.movements / fMax) * (fBase - fTop)} height={(f.movements / fMax) * (fBase - fTop)} fill={TONE.navy} opacity={f.scan ? 0.55 : 1} />
      ))}
      <text x={L} y={lTop - 14} fontSize={11} fill="#767676" style={font}>
        SKYLARK TERRITORIES COUNTED ON THE FIELD
      </text>
      {[0, 100, 200].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={lBase - (v / lMax) * (lBase - lTop)} y2={lBase - (v / lMax) * (lBase - lTop)} stroke="#e4e4e4" />
          <text x={L - 8} y={lBase - (v / lMax) * (lBase - lTop) + 4} textAnchor="end" fontSize={11} fill="#767676" style={font}>
            {v}
          </text>
        </g>
      ))}
      {THF_SKYLARKS.map((s) => {
        const y = lBase - (s.territories / lMax) * (lBase - lTop);
        return (
          <g key={s.year}>
            <line x1={px(s.year)} x2={px(s.year)} y1={lBase} y2={y} stroke={TONE.green} strokeWidth={1.5} />
            <circle cx={px(s.year)} cy={y} r={4.5} fill={TONE.green} />
          </g>
        );
      })}
      <line x1={px(THF_LAST_FLIGHT)} x2={px(THF_LAST_FLIGHT)} y1={fTop - 6} y2={lBase} stroke="#0b0b0b" strokeDasharray="3 4" />
      <rect x={px(THF_LAST_FLIGHT) + 6} y={fTop - 8} width={132} height={18} fill="#dfff3d" />
      <text x={px(THF_LAST_FLIGHT) + 12} y={fTop + 5} fontSize={11} fill="#000" style={font}>
        LAST FLIGHT, 2008
      </text>
      {[1995, 2000, 2005, 2010, 2015, 2020, 2025].map((yr) => (
        <text key={yr} x={px(yr)} y={342} textAnchor="middle" fontSize={11} fill="#767676" style={font}>
          {yr}
        </text>
      ))}
    </svg>
  );
}

/** The 72 seasons as one row, with the ones that averaged below freezing filled in. */
function FrostRow({ label, on }: { label: string; on: number[] }) {
  return (
    <div className="grid grid-cols-12 items-center gap-x-4 gap-y-2">
      <p className="label col-span-12 md:col-span-3" style={{ color: 'var(--bone-2)' }}>
        {label}
      </p>
      <div className="col-span-12 grid min-w-0 grid-cols-[repeat(72,minmax(0,1fr))] gap-px md:col-span-9 [&>span]:block [&>span]:h-8 [&>span]:border [&>span]:border-white/[0.28]" aria-hidden="true">
        {Array.from({ length: 72 }, (_, i) => (
          <span key={i} style={{ borderColor: on.includes(i + 1) ? TONE.ice : yearColour(i + 1, 0.9), background: on.includes(i + 1) ? TONE.ice : yearColour(i + 1, 0.38) }} />
        ))}
      </div>
    </div>
  );
}

/** Plants, insects, birds, fungi, amphibians. */
const LIFE_TONE = [TONE.deepGreen, TONE.orange, TONE.deepTeal, TONE.red, TONE.teal];

/** A colour and its pale wash for each of the three published findings. */
const CARD_TONE = [
  [TONE.yellow, '#fdf6dd'],
  [TONE.green, '#e7f3e6'],
  [TONE.pink, '#f8e4ef'],
];

const published = [
  {
    where: 'The Netherlands',
    title: 'A bird that arrives on time for a meal that has moved',
    body: 'Pied flycatchers fly in from West Africa to raise their young on a short glut of caterpillars. Where that glut now comes earliest, the birds declined by about 90% in two decades; where it comes latest, by about 10%.',
    cite: 'Both, Bouwhuis, Lessells & Visser 2006, Nature',
    doi: '10.1038/nature04539',
  },
  {
    where: 'Thirteen European woods',
    title: 'Plants that need a lift north, from birds flying south',
    body: 'As it warms, plants would need to spread towards cooler ground. Of the plants whose seeds birds carry, 86% fruit when the birds are heading south to warmer places; only 35% are carried by birds heading north, and a few bird species do most of that work.',
    cite: 'González-Varo and others 2021, Nature',
    doi: '10.1038/s41586-021-03665-2',
  },
  {
    where: 'Kyoto',
    title: 'Half of it the planet, half of it the city',
    body: 'A study of the Kyoto cherry record puts full flower about eleven days earlier than it would be without people, with close to half of that owed to the warmth of the city itself rather than the wider climate. In 2021, after our copy of the record ends, the trees flowered on 26 March: the earliest in more than 1,200 years.',
    cite: 'Christidis, Aono & Stott 2022, Environmental Research Letters',
    doi: '10.1088/1748-9326/ac6bb4',
  },
];

const questions = [
  ['What season is it where you live?', 'The calendar: 72 five-day seasons, named from what was recorded on one piece of ground.'],
  ['What season did it use to be?', 'The long records: diaries, volunteers and weather stations, kept under the present calendar and never written over.'],
  ['Who is arriving early, and who late?', 'The same signs set side by side, so the gaps opening between them can be seen and measured.'],
  ['Who is no longer arriving?', 'Seasons that have stopped being reliable, kept on the calendar and marked as lost.'],
  ['What happens somewhere else because of it?', 'Places joined only where a record or a published study joins them. Today, on this site, none is.'],
];

const kinds = [
  ['Measured', 'Recorded by an instrument: the weather stations, the satellites.'],
  ['Witnessed', 'Seen and written down by a person: the cherry diaries, the blackthorn reports, sightings.'],
  ['Interpretation', 'Our reading of a record, such as how many days a season has moved.'],
  ['Published elsewhere', 'Someone else’s finding about another place. Never shown as ours.'],
  ['Not recorded', 'Nobody looked, or nothing survives. Left empty and said so.'],
];

const exists = [
  ['Working', 'The Observatory for five places, the long records on this page, the Berlin calendar, and a tool that drafts 72 seasons for any town from ten years of weather and wildlife records.', '/observatory'],
  ['Open', 'Every script, data file, model and drawing of ours is public and free to copy. The records come from public sources with their own terms, and the calendar tool’s first draft is written by a commercial language model.', REPO_URL],
  ['Proposed', 'Memories and notes from the people who live in a place, kept beside the instruments. Paired records of things that depend on each other. Lines between places. A room of 72 living panels.', '/about'],
];

export default function LivingRhythmsPage() {
  const cherry = cherryDrift()!;
  const thornB = thornDrift('berlin')!;
  const thornL = thornDrift('leipzig')!;
  const springB = warmthDrift('berlin', 'Berlin', SPRING)!;
  const springL = warmthDrift('leipzig', 'Leipzig', SPRING)!;
  const autumnB = warmthDrift('berlin', 'Berlin', AUTUMN)!;
  const autumnL = warmthDrift('leipzig', 'Leipzig', AUTUMN)!;
  const noWarmth = (['kyoto', 'marl', 'wainscott'] as const).filter((k) => !warmthDrift(k, k, SPRING)).map((k) => observatory.places[k].name);
  const shifts = warmthShifts(history.berlin);
  const life = lifeCalendar('berlin');
  const plants = life[0];
  const insects = life[1];
  const frostB = frostSeasons('berlin')!;
  const frostL = frostSeasons('leipzig')!;
  const coldest = observatory.places.berlin.spans.reduce((a, s) => (s.tMean < a.tMean ? s : a));
  const cycle = `${observatory.places.berlin.spans[0].from.slice(0, 4)}–${observatory.places.berlin.spans[71].to.slice(2, 4)}`;
  const earliest = CHERRY_POINTS.reduce((a, p) => (p[1] < a[1] ? p : a));
  const firstLark = THF_SKYLARKS[0];
  const topLark = THF_SKYLARKS.reduce((a, s) => (s.territories > a.territories ? s : a));
  const lastLark = THF_SKYLARKS[THF_SKYLARKS.length - 1];
  const barMax = 20;
  const span = (s: [number, number]) => `${s[0]}–${s[1]}`;

  return (
    <main className="ms overflow-x-clip">
      {/* HERO */}
      <section className="ms-dark relative flex min-h-[100svh] flex-col">
        <Container className="pt-28 lg:pt-32">
          <p className="label" style={{ color: 'var(--bone-2)' }}>
            Microseasons · the idea in one page
          </p>
        </Container>
        <Container className="mt-auto pt-16">
          <h1 className="display max-w-[14ch] text-[clamp(2.7rem,8.6vw,9rem)]">Mapping the living rhythms of a changing planet</h1>
          <p className="lead mt-8 max-w-[26ch] text-[clamp(1.5rem,3vw,2.6rem)]">
            The seasons are moving. <span style={{ color: 'var(--acid)' }}>But not everything moves together.</span>
          </p>
        </Container>
        <Container className="pb-10 pt-12 lg:pb-14 lg:pt-16">
          <PulledYear shifts={shifts} />
          <div className="mt-4 grid grid-cols-12 gap-x-4 gap-y-4 lg:gap-x-8">
            <p className="col-span-12 max-w-[64ch] text-[14px] leading-[1.6] md:col-span-8" style={{ color: '#d4d4d4' }}>
              Berlin’s year, pulled out of line. Each mark along the top is one of the 72 five-day seasons, in its colour of the year. The mark below it is where the warmth
              those five days had in {span(BASE)} falls in {span(RECENT)}, at the {history.berlin.station.name} weather station. Spring
              leans early; autumn leans late. Dotted marks: no answer can be given.
            </p>
            <p className="col-span-12 md:col-span-4 md:text-right">
              <Kind dark>Interpretation</Kind>
            </p>
          </div>
        </Container>
      </section>

      {/* The year in its 72 colours, between the hero and the page. */}
      <YearRibbon className="h-3 lg:h-4" />

      {/* THE PROPOSITION */}
      <section className="py-24 lg:py-36">
        <Container>
          <div className="grid grid-cols-12 gap-x-4 gap-y-12 lg:gap-x-8">
            <Reveal className="col-span-12 lg:col-span-7">
              <p className="label mb-6" style={{ color: 'var(--ink-3)' }}>
                The artwork
              </p>
              <p className="lead text-[clamp(1.5rem,2.9vw,2.6rem)]">
                A distributed ecological artwork weaving human memories, multispecies observations and planetary datasets into living
                calendars that make visible the growing desynchronisation of biological, cultural and climatic rhythms across our
                planet.
              </p>
            </Reveal>
            <Reveal className="col-span-12 lg:col-span-4 lg:col-start-9" delay={0.1}>
              <p className="label mb-6" style={{ color: 'var(--ink-3)' }}>
                The tool
              </p>
              <p className="text-[17px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                An open-source platform combining community memories, historical records, satellite imagery and environmental data to
                create living, location-specific calendars revealing how climate change disrupts seasonal relationships between
                species, people and places worldwide.
              </p>
              <p className="mt-6 text-[15px] leading-[1.7]" style={{ color: 'var(--ink-3)' }}>
                Japan’s old almanac cuts the year into 72 seasons of about five days. Five days is small enough to notice from a
                window. A climate that is a degree warmer is hard to feel; a spring that comes three seasons before the birds that
                need it is not.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 1. DRIFT */}
      <section id="moving" className="scroll-mt-24 border-t py-24 lg:py-36" style={{ borderColor: 'var(--ink)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="1 · The seasons are moving"
              title="Twelve centuries of one tree"
              intro={
                <>
                  Since the year {CHERRY_POINTS[0][0]}, somebody in Kyoto has written down the day the cherries came into full flower: at
                  first courtiers in their diaries, lately the weather service. {CHERRY_POINTS.length} of those years survive. It is one of
                  the longest records of a season anywhere.
                </>
              }
            />
          </Reveal>
          <Reveal>
            {/* Opens at its right-hand end, where the recent years are; the rest is a swipe away. */}
            <div className="overflow-x-auto" dir="rtl">
              <div className="min-w-[720px]" dir="ltr">
                <CherryChart drift={cherry} />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
              <p className="max-w-[78ch] text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                <span className="md:hidden">Swipe the chart sideways to go back in time. </span>
                One dot for each year with a record; later in spring is higher. The coloured bands are the five-day seasons, each in its colour of the year. The line
                is the middle of the records within fifteen years, broken where too few survive. Yellow bars mark the two spans compared
                below. This copy of the record ends in {CHERRY_POINTS[CHERRY_POINTS.length - 1][0]}.
              </p>
              <Kind>Witnessed</Kind>
            </div>
          </Reveal>
          <div className="mt-16 grid grid-cols-12 gap-x-4 gap-y-10 lg:mt-20 lg:gap-x-8">
            <Reveal className="col-span-12 md:col-span-4">
              <Figure
                n={dateOfDoy(cherry.then.doy).replace(/(\w{3})\w*$/, '$1')}
                unit={`Middle day of full flower, ${span(CHERRY_THEN)}`}
                note={`From ${cherry.then.n} years with a surviving record. The same week, give or take, for three hundred years.`}
              />
            </Reveal>
            <Reveal className="col-span-12 md:col-span-4" delay={0.08}>
              <Figure
                n={dateOfDoy(cherry.now.doy).replace(/(\w{3})\w*$/, '$1')}
                unit={`Middle day of full flower, ${span(CHERRY_NOW)}`}
                note={`From ${cherry.now.n} years. The earliest in this copy of the record is ${dateOfDoy(earliest[1])} ${earliest[0]}.`}
              />
            </Reveal>
            <Reveal className="col-span-12 md:col-span-4" delay={0.16}>
              <Figure
                n={oneDp(inSeasons(cherry.days))}
                unit={`Five-day seasons ${way(cherry.days)} · ${whole(cherry.days)} days`}
                note={`The flowering has left the season it kept for centuries, number ${cherry.then.ko} of the 72, and now falls in number ${cherry.now.ko}.`}
              />
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 2. NOT TOGETHER */}
      <section id="apart" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="2 · But not everything moves together"
              title="The same years, different distances"
              intro="Set the signs we hold side by side and they have not moved as one. In both German cities the blackthorn has gone further than the warmth of spring, and the two ends of the year have moved in opposite directions."
            />
          </Reveal>
          <Reveal>
            <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8">
              <div className="col-span-12 hidden grid-cols-2 label md:col-span-5 md:col-start-5 md:grid" style={{ color: 'var(--ink-3)' }}>
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true" className="inline-block h-2.5 w-2.5" style={{ background: TONE.red }} />← earlier
                </span>
                <span className="inline-flex items-center justify-end gap-2">
                  later →<span aria-hidden="true" className="inline-block h-2.5 w-2.5" style={{ background: TONE.deepTeal }} />
                </span>
              </div>
            </div>
            <ul className="border-b" style={{ borderColor: 'var(--rule)' }}>
              {[thornL, thornB, cherry].map((d) => (
                <DriftRow
                  key={d.key}
                  label={`${d.sign}, ${d.place}`}
                  sub={`${d.by}. ${span(d.then.span)} against ${span(d.now.span)}.`}
                  kind="Witnessed"
                  days={d.days}
                  max={barMax}
                />
              ))}
              {[springB, springL].map((d) => (
                <DriftRow
                  key={`s${d.place}`}
                  label={`The warmth of spring, ${d.place}`}
                  sub={`${d.station} weather station, February to early May. ${span(BASE)} against ${span(RECENT)}.`}
                  kind="Interpretation"
                  days={d.days}
                  max={barMax}
                />
              ))}
              {[autumnB, autumnL].map((d) => (
                <DriftRow
                  key={`a${d.place}`}
                  label={`The cool of autumn, ${d.place}`}
                  sub={`${d.station} weather station, August to early November. ${span(BASE)} against ${span(RECENT)}.`}
                  kind="Interpretation"
                  days={d.days}
                  max={barMax}
                />
              ))}
            </ul>
          </Reveal>
          <div className="mt-12 grid grid-cols-12 gap-x-4 gap-y-8 lg:gap-x-8">
            <Reveal className="col-span-12 md:col-span-6">
              <p className="lead text-[clamp(1.3rem,2.1vw,1.8rem)]">
                In Berlin the blackthorn now opens {whole(thornB.days)} days sooner. The warmth of spring has come forward by{' '}
                {whole(springB.days)}, and the cool of autumn has fallen back by {whole(autumnB.days)}. Nothing has kept its old place,
                and no two things have moved the same distance.
              </p>
            </Reveal>
            <Reveal className="col-span-12 md:col-span-5 md:col-start-8" delay={0.1}>
              <p className="text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                What this does and does not show. A flowering day is something people saw. The warmth rows are our own reading of a
                thermometer: how many days sooner or later the old temperature now turns up. The spans of years differ from row to row
                because the records do, and each is named. {list(noWarmth)} are missing from the warmth rows: their weather stations do
                not have enough years in both spans. None of this says what caused what.
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 3. TOGETHER */}
      <section id="together" className="scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead
              kicker="3 · What a season is made of"
              title="A season is a meeting"
              intro="A flower is in season when its bee is flying. A nest is in season when the caterpillars are fat. Move one and not the other and each still happens, but the meeting does not. That gap, more than any single date, is what this project is built to show."
            />
          </Reveal>
          <Reveal>
            <p className="label mb-6" style={{ color: 'var(--ink-3)' }}>
              Tempelhofer Feld, Berlin · what people recorded within {witnessed.berlin.radiusKm} km in each five-day season of {cycle}
            </p>
            <div className="space-y-4">
              {life.map((r, i) => (
                <Strip key={r.label} tone={LIFE_TONE[i]} values={r.counts} label={r.label} note={`${r.total.toLocaleString('en-GB')} records · ${r.seasons} of 72 seasons`} />
              ))}
              <SeasonAxis />
            </div>
            <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
              <p className="max-w-[78ch] text-[14px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                Five calendars on one field, each in its own colour and strongest where most was recorded.{' '}
                {plants.peak === insects.peak
                  ? `Plants and insects are both strongest around ${koDates(plants.peak)}: the week the city goes out to count, not the week most is alive.`
                  : `Plants were recorded most around ${koDates(plants.peak)}, insects around ${koDates(insects.peak)}.`}{' '}
                This is one year of sightings sent in by passers-by. It shows when people saw things, which also depends on when people go
                out; an empty cell is not an absence. To see two of these calendars slide
                apart takes the same watching, kept up for many years.
              </p>
              <Kind>Witnessed</Kind>
            </div>
          </Reveal>

          <div className="mt-20 grid grid-cols-12 gap-x-4 gap-y-6 lg:mt-28 lg:gap-x-8">
            <Reveal className="col-span-12">
              <p className="label" style={{ color: 'var(--ink-3)' }}>
                What others have already measured, elsewhere
              </p>
            </Reveal>
            {published.map((p, i) => (
              <Reveal key={p.doi} className="col-span-12 md:col-span-4" delay={i * 0.08}>
                <article className="flex h-full flex-col rounded-2xl border-t-[6px] p-6 lg:p-8" style={{ background: CARD_TONE[i][1], borderColor: CARD_TONE[i][0] }}>
                  <p className="label" style={{ color: 'var(--ink-3)' }}>
                    {p.where}
                  </p>
                  <h3 className="serif mt-4 text-[clamp(1.35rem,1.9vw,1.7rem)] leading-[1.15]">{p.title}</h3>
                  <p className="mt-4 text-[15px] leading-[1.65]" style={{ color: 'var(--ink-2)' }}>
                    {p.body}
                  </p>
                  <p className="mt-auto pt-6 text-[13px] leading-[1.5]" style={{ color: 'var(--ink-3)' }}>
                    {p.cite}.{' '}
                    <a className="link-u [overflow-wrap:anywhere]" href={`https://doi.org/${p.doi}`}>
                      doi.org/{p.doi}
                    </a>
                  </p>
                  <p className="mt-4">
                    <Kind>Published elsewhere</Kind>
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <p className="mt-10 max-w-[70ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
              These are other people’s findings about other places, quoted here because they show what a missed meeting costs, and how a
              change in one country reaches into another. We have measured nothing like them at our four sites, and we draw no lines
              between those sites: no record joins them yet.
            </p>
          </Reveal>
        </Container>
      </section>

      {/* 4. PEOPLE */}
      <section id="people" className="scroll-mt-24 border-t py-24 lg:py-36" style={{ borderColor: 'var(--ink)' }}>
        <Container>
          <Reveal>
            <SectionHead
              kicker="4 · People keep time too"
              title="The day the airport fell silent"
              intro="Flight timetables, school holidays, harvests and rush hours are rhythms as real to a skylark as frost. Tempelhofer Feld in Berlin was an airport until 30 October 2008. It is now a public park where skylarks nest in the grass."
            />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-4 gap-y-10 lg:gap-x-8">
            <Reveal className="col-span-12 min-w-0 lg:col-span-8">
              <div className="overflow-x-auto">
                <div className="min-w-[560px]">
                  <FieldRecord />
                </div>
              </div>
              <p className="mt-3 text-[13px] sm:hidden" style={{ color: 'var(--ink-3)' }}>
                Swipe the chart sideways to see the later years.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Kind>Measured: the flights</Kind>
                <Kind>Witnessed: the larks</Kind>
              </div>
            </Reveal>
            <Reveal className="col-span-12 lg:col-span-4" delay={0.1}>
              <p className="lead text-[clamp(1.25rem,1.8vw,1.6rem)]">
                {firstLark.territories} skylark territories in {firstLark.year}, while aircraft still flew. {topLark.territories} in{' '}
                {topLark.year}. {lastLark.territories} in {lastLark.year}.
              </p>
              <p className="mt-6 text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                Two records that were never made for each other. Setting them on one time line proves nothing about cause: the field
                also changed hands, mowing and visitors, and nobody counted larks between {firstLark.year} and {THF_SKYLARKS[1].year}. Faded
                bars were read by eye from scanned pages. The honest question is not “did the larks come back?” but whether they became
                more numerous, easier to hear, or only better counted.
              </p>
              <p className="mt-6">
                <TextLink href="/observatory">The field in the Observatory</TextLink>
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 5. MEMORY */}
      <section id="memory" className="ms-dark scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead
              dark
              kicker="5 · Memory"
              title="The seasons we are losing"
              intro="A calendar written only from the last ten years would quietly forget what the place used to be. Each generation takes the year it grew up with as normal. So the old calendar stays underneath the new one, and a season that stops coming is kept and marked, never deleted."
            />
          </Reveal>
          <Reveal>
            <p className="label mb-6" style={{ color: 'var(--bone-2)' }}>
              Five-day seasons that average below freezing · {history.berlin.station.name} weather station
            </p>
            <div className="space-y-3">
              <FrostRow label={span(BASE)} on={frostB.then} />
              <FrostRow label={span(RECENT)} on={frostB.now} />
            </div>
          </Reveal>
          <div className="mt-14 grid grid-cols-12 gap-x-4 gap-y-10 lg:gap-x-8">
            <Reveal className="col-span-12 md:col-span-4">
              <Figure dark n={`${frostB.then.length} → ${frostB.now.length}`} unit="Frozen seasons in Berlin" note={`In ${span(BASE)}: ${list(winterOrder(frostB.then).map(koDates))}. In ${span(RECENT)}, ${frostB.now.length === 0 ? 'not one' : frostB.now.length}.`} />
            </Reveal>
            <Reveal className="col-span-12 md:col-span-4" delay={0.08}>
              <Figure dark n={`${frostL.then.length} → ${frostL.now.length}`} unit="Frozen seasons in Leipzig" note={`The same count at the ${history.leipzig.station.name} station, whose record begins in ${history.leipzig.from}.`} />
            </Reveal>
            <Reveal className="col-span-12 md:col-span-4" delay={0.16}>
              <div className="border-t pt-5" style={{ borderColor: 'rgba(255,255,255,0.35)' }}>
                <p className="text-[15px] leading-[1.7]" style={{ color: '#d4d4d4' }}>
                  Hard frost still comes: the five days from {coldest.from.slice(8)} {MONTHS[+coldest.from.slice(5, 7) - 1]}{' '}
                  {coldest.from.slice(0, 4)} averaged {coldest.tMean.toFixed(1).replace('-', '−')} °C at the field in the weather model. What
                  has gone is the season you could count on. A calendar should be able to say so: here is a season that used to come
                  every year, and now comes when it likes.
                </p>
                <p className="mt-4 flex flex-wrap gap-2">
                  <Kind dark>Measured</Kind>
                  <Kind dark>Model: the single cold spell</Kind>
                </p>
              </div>
            </Reveal>
          </div>

          <Reveal>
            <div className="mt-20 grid grid-cols-12 gap-x-4 gap-y-8 border-t pt-12 lg:mt-28 lg:gap-x-8" style={{ borderColor: 'rgba(255,255,255,0.35)' }}>
              <div className="col-span-12 md:col-span-7">
                <p className="display text-[clamp(2rem,4.6vw,4.2rem)]">What happens here that the records don’t show?</p>
              </div>
              <div className="col-span-12 md:col-span-5">
                <p className="text-[16px] leading-[1.7]" style={{ color: '#d4d4d4' }}>
                  No satellite knows when the farm stand opens, when the summer people drive home, or that a grandmother remembers the
                  pond freezing every winter. A court diary kept the cherry record alive for a thousand years. The next thousand need
                  the people who live in a place to write down what they see, in their own words, beside the instruments and never
                  mixed up with them.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
                  <PrimaryLink href="/generate" tone="bone">
                    Make a calendar for your place
                  </PrimaryLink>
                  <TextLink href="/classroom">Do it with a class</TextLink>
                </div>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* 6. THE QUESTIONS */}
      <section id="questions" className="scroll-mt-24 py-24 lg:py-36">
        <Container>
          <Reveal>
            <SectionHead kicker="6 · What a living calendar asks" title="Five questions, one calendar" />
          </Reveal>
          <ol>
            {questions.map(([q, a], i) => (
              <Reveal as="li" key={q} delay={i * 0.05} className="grid grid-cols-12 gap-x-4 gap-y-2 border-t border-[color:var(--rule)] py-7 lg:gap-x-8">
                <p className="label col-span-12 md:col-span-1" style={{ color: 'var(--ink-3)' }}>
                  <span aria-hidden="true" className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-[-1px]" style={{ background: yearColour([5, 20, 33, 50, 66][i]) }} />
                  0{i + 1}
                </p>
                <p className="serif col-span-12 text-[clamp(1.4rem,2.4vw,2.1rem)] leading-[1.15] md:col-span-6">{q}</p>
                <p className="col-span-12 text-[15px] leading-[1.7] md:col-span-5" style={{ color: 'var(--ink-2)' }}>
                  {a}
                </p>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>

      {/* 7. HONESTY AND STATUS */}
      <section id="kinds" className="scroll-mt-24 py-24 lg:py-36" style={{ background: 'var(--paper-2)' }}>
        <Container>
          <div className="grid grid-cols-12 gap-x-4 gap-y-16 lg:gap-x-8">
            <Reveal className="col-span-12 lg:col-span-6">
              <p className="label mb-6" style={{ color: 'var(--ink-3)' }}>
                Kinds of knowing, kept apart
              </p>
              <dl>
                {kinds.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-12 gap-x-4 gap-y-1 border-t py-4" style={{ borderColor: 'var(--rule)' }}>
                    <dt className="serif col-span-12 flex items-center gap-2.5 text-[18px] sm:col-span-4">
                      <span aria-hidden="true" className="inline-block h-3 w-3 shrink-0 rounded-full" style={{ background: toneOf(k) }} />
                      {k}
                    </dt>
                    <dd className="col-span-12 text-[15px] leading-[1.6] sm:col-span-8" style={{ color: 'var(--ink-2)' }}>
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6">
                <TextLink href="/methodology">Every source and method</TextLink>
              </p>
            </Reveal>
            <Reveal className="col-span-12 lg:col-span-5 lg:col-start-8" delay={0.1}>
              <p className="label mb-6" style={{ color: 'var(--ink-3)' }}>
                Where it stands today
              </p>
              <ul>
                {exists.map(([state, body, href]) => (
                  <li key={state} className="border-t py-4" style={{ borderColor: 'var(--rule)' }}>
                    <p className="serif text-[18px]">{state}</p>
                    <p className="mt-1 text-[15px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                      {body}
                    </p>
                    {href.startsWith('/') ? (
                      <Link href={href} className="label link-u mt-3 inline-flex min-h-[44px] items-center">
                        {href === '/about' ? 'What comes next' : 'Open the Observatory'}
                      </Link>
                    ) : (
                      <a href={href} className="label link-u mt-3 inline-flex min-h-[44px] items-center">
                        The code on GitHub
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* CLOSE */}
      <section className="py-24 lg:py-36">
        <Container>
          <Reveal>
            <p className="display max-w-[18ch] text-[clamp(2.4rem,6.4vw,6.4rem)]">A project about the meetings that make a season a season.</p>
            <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
              <PrimaryLink href="/observatory">Explore the records</PrimaryLink>
              <TextLink href="/calendar">Read Berlin’s 72 seasons</TextLink>
              <TextLink href="/installation">See the living installation</TextLink>
            </div>
          </Reveal>
        </Container>
      </section>

      <YearRibbon className="h-3 lg:h-4" />
      <SiteFooter />
    </main>
  );
}
