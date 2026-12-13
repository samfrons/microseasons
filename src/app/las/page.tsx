/**
 * /las — the Mozilla Fellowship Track I application with LAS Art Foundation,
 * laid out in the observatory's own visual system: the call itself, how the
 * project answers it clause by clause, and every project answer. This is the
 * one page that names the host; the homepage and About do not. Words live in
 * src/data/las.ts; every number about what was or was not observed is
 * computed here from the same data the observatory runs on.
 */
import type { Metadata } from 'next';
import Link from 'next/link';
import { microseasons } from '@/data/microseasons';
import { answers, application, bets, brief, call, rfp, judged, lasQuestions, layers, milestones, nextDoors, outputs, ownership, serves, words } from '@/data/las';
import { lookFor, observatory, placeKeys, type PlaceKey } from '@/lib/observatory';
import { fine, fineLooks, fineSummary, soil, witnessed } from '@/lib/place';
import { history, seasonShift, BASE, RECENT } from '@/lib/history';
import sourcesFile from '@/data/observatory/sources.json';
import { REPO_URL } from '@/data/status';
import { StatusStrip } from '@/components/Commons/StatusStrip';

export const metadata: Metadata = {
  title: 'Microseasons × LAS | Mozilla Fellowship application',
  description:
    'Track I, Embedded Fellow with LAS Art Foundation: a planetary observatory organised by the 72 microseasons. The concept, who it serves, what the prototype found, the year plan, what comes after and every answer.',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY = 86_400_000;
const t = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const dayLabel = (iso: string, year = false) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}${year ? ` ${y}` : ''}`;
};
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;

/** The reviewer's path: each stop is a working part of the site, not a description of one. */
const guide = [
  { title: 'One season, four answers', shows: 'For the season we are in: what the satellite, the weather model and people each reported, and what nobody measured.', href: '/observatory#thesis', where: 'Observatory' },
  { title: 'The four columns', shows: 'From above, from below, from here, not seen. Every item labelled by kind; the Berlin name for the season beside the Japanese one.', href: '/observatory#entry', where: 'Observatory' },
  { title: 'How a note is reviewed', shows: 'Three example notes moving from unreviewed to peer-checked to ratified by the people who keep the place.', href: '/observatory#review', where: 'Observatory' },
  { title: 'Who may change what', shows: 'The proposed rules: instrument data untouchable by hand, notes added and never erased, names ratified in the open.', href: '/methodology#review', where: 'Methodology' },
  { title: 'The design, checked before building', shows: 'The installation’s own figures tested against published cells, with the ones that fail marked as failing.', href: '/installation#checks', where: 'Installation' },
  { title: 'The code and the data', shows: 'Every script, data file and drawing, open to copy.', href: REPO_URL, where: 'GitHub' },
];

/** Per place and per microseason: did each satellite get a usable look? */
function sight(key: PlaceKey) {
  const p = observatory.places[key];
  return p.spans.map((s) => {
    const l = lookFor(p.looks, s.from, s.to);
    const f = fineSummary(fineLooks(key, s.from, s.to));
    return {
      modis: l.inSpan ? 'seen' : l.blocked ? 'blocked' : 'none',
      s2: f.clear > 0 ? 'seen' : f.passes > 0 ? 'blocked' : 'none',
    } as const;
  });
}

function Kicker({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className="obs-label" style={{ color: dark ? '#9a9a9a' : 'var(--obs-2)' }}>
      {children}
    </p>
  );
}

function Strip({ cells, label, count }: { cells: ('seen' | 'blocked' | 'none')[]; label: string; count: number }) {
  return (
    <div className="grid grid-cols-12 items-center gap-3">
      <p className="obs-label col-span-12 md:col-span-3" style={{ color: 'var(--obs-2)' }}>
        {label}
      </p>
      <div className="col-span-10 grid grid-cols-[repeat(36,minmax(0,1fr))] gap-[3px] md:col-span-8 md:grid-cols-[repeat(72,minmax(0,1fr))]">
        {cells.map((c, i) => (
          <span
            key={i}
            title={`${i + 1}. ${microseasons[i].nameEn}: ${c === 'seen' ? 'usable look' : c === 'blocked' ? 'looked, met cloud or snow' : 'no look'}`}
            className={`block aspect-[1/2.2] rounded-[2px] border ${c === 'blocked' ? 'obs-hatch' : ''}`}
            style={{ borderColor: c === 'seen' ? 'var(--obs-ink)' : 'var(--obs-line)', background: c === 'seen' ? 'var(--obs-ink)' : undefined }}
          />
        ))}
      </div>
      <p className="col-span-2 text-right text-[clamp(1.2rem,2vw,1.8rem)] tabular-nums md:col-span-1">
        {count}
        <span className="obs-label" style={{ color: 'var(--obs-2)' }}>
          /72
        </span>
      </p>
    </div>
  );
}

/** How wide one look is, on a log axis, from a jar to a model cell. */
function Footprints() {
  const rows = [
    { name: 'Climate model grid cell', m: 9000, kind: 'Model', note: 'ECMWF IFS via Open-Meteo' },
    { name: 'Citizen records, circle', m: witnessed.berlin.radiusKm * 2000, kind: 'Local knowledge', note: `iNaturalist, ${witnessed.berlin.radiusKm} km radius` },
    { name: 'Soil map cell', m: soil.berlin.cellM, kind: 'Model', note: 'SoilGrids 2.0' },
    { name: 'Coarse satellite pixel', m: observatory.places.berlin.pixelM, kind: 'Measured', note: 'MODIS MOD13Q1, 16-day best look' },
    { name: 'Fine satellite, site box', m: fine.berlin.boxM, kind: 'Measured', note: 'Sentinel-2, 10 m pixels' },
    { name: 'Fine satellite pixel', m: 10, kind: 'Measured', note: 'Sentinel-2 L2A' },
    { name: 'Mud cell', m: 0.1, kind: 'Design', note: 'A jar of local soil. Not built yet' },
  ];
  const lo = Math.log10(0.05);
  const hi = Math.log10(20000);
  const w = (m: number) => ((Math.log10(m) - lo) / (hi - lo)) * 100;
  const ticks = [0.1, 1, 10, 100, 1000, 10000];
  return (
    <figure>
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.name} className="grid grid-cols-12 items-center gap-3">
            <p className="col-span-12 md:col-span-3">
              {r.name}
              <span className="obs-label block" style={{ color: 'var(--obs-2)' }}>
                {r.kind} | {r.note}
              </span>
            </p>
            <div className="relative col-span-12 h-7 md:col-span-9">
              <div
                className={`absolute inset-y-0 left-0 rounded-full ${r.kind === 'Design' ? '' : ''}`}
                style={{
                  width: `${w(r.m)}%`,
                  background: r.kind === 'Measured' ? 'var(--obs-ink)' : r.kind === 'Local knowledge' ? 'var(--obs-acid)' : 'transparent',
                  border: r.kind === 'Design' ? '1px dashed var(--obs-ink)' : '1px solid var(--obs-ink)',
                }}
              />
              <span className="obs-label absolute top-1/2 -translate-y-1/2 pl-2" style={{ left: `${w(r.m)}%` }}>
                {r.m >= 1000 ? `${r.m / 1000} km` : r.m >= 1 ? `${r.m} m` : `${r.m * 100} cm`}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-12 gap-3">
        <div className="relative col-span-12 h-5 border-t md:col-span-9 md:col-start-4" style={{ borderColor: 'var(--obs-line)' }}>
          {ticks.map((m) => (
            <span key={m} className="obs-label absolute -translate-x-1/2 pt-1" style={{ left: `${w(m)}%`, color: 'var(--obs-2)' }}>
              {m >= 1000 ? `${m / 1000} km` : m >= 1 ? `${m} m` : `${m * 100} cm`}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="obs-label mt-6" style={{ color: 'var(--obs-2)', textTransform: 'none' }}>
        Width of one look, log scale, Berlin. Filled: measured by instrument. Outline: model. Acid: what people recorded. Dashed: design, not built.
      </figcaption>
    </figure>
  );
}

/** How much warmer each of the 72 is now than in 1961–1990, at the Berlin station. */
function Warming() {
  const h = history.berlin;
  const v = microseasons.map((m) => seasonShift(h, m.id));
  const max = 3.5;
  const days = v.filter((x) => x?.days != null) as { warming: number; days: number }[];
  const earlier = days.filter((d) => d.days < 0);
  const mean = v.reduce((a, x) => a + (x?.warming ?? 0), 0) / v.filter(Boolean).length;
  return (
    <figure>
      <svg viewBox="0 0 750 140" className="w-full" role="img" aria-label={`Warming for each of the 72 microseasons at ${h.station.name}, ${RECENT[0]}–${RECENT[1]} against ${BASE[0]}–${BASE[1]}.`}>
        {[1, 2, 3].map((g) => (
          <g key={g}>
            <line x1={0} x2={720} y1={90 - (g / max) * 80} y2={90 - (g / max) * 80} stroke="var(--obs-2)" strokeWidth={0.5} strokeDasharray="2 4" />
            <text x={722} y={93 - (g / max) * 80} fontSize={9} className="obs-label" fill="var(--obs-2)">
              +{g} °C
            </text>
          </g>
        ))}
        <line x1={0} x2={720} y1={90} y2={90} stroke="var(--obs-ink)" strokeWidth={1} />
        {v.map((x, i) => {
          if (!x) return null;
          const hgt = (Math.abs(x.warming) / max) * 80;
          return (
            <rect
              key={i}
              x={i * 10 + 1}
              width={8}
              y={x.warming >= 0 ? 90 - hgt : 90}
              height={Math.max(1, hgt)}
              rx={1.5}
              fill={x.warming >= 0 ? 'var(--obs-ink)' : 'none'}
              stroke="var(--obs-ink)"
              strokeWidth={x.warming >= 0 ? 0 : 1}
            >
              <title>{`${i + 1}. ${microseasons[i].nameEn}: ${x.warming >= 0 ? '+' : '−'}${Math.abs(x.warming).toFixed(1)} °C`}</title>
            </rect>
          );
        })}
        {[0, 18, 36, 54].map((i) => (
          <text key={i} x={i * 10 + 1} y={132} fontSize={10} className="obs-label" fill="var(--obs-2)">
            {dayLabel(`2025-${String(microseasons[i].startDate.month).padStart(2, '0')}-${String(microseasons[i].startDate.day).padStart(2, '0')}`)}
          </text>
        ))}
      </svg>
      <figcaption className="obs-label mt-3" style={{ color: 'var(--obs-2)', textTransform: 'none' }}>
        Each bar: one microseason at {h.station.name}, mean of {RECENT[0]}–{RECENT[1]} minus {BASE[0]}–{BASE[1]}. On average {mean.toFixed(1)} °C warmer. In{' '}
        {earlier.length} of 72 the same temperature now arrives earlier. Measured at a station; the shift in days is an interpretation.
      </figcaption>
    </figure>
  );
}

/** The fellowship year with its quarters, marks, and the microseasons that fall in it. */
function YearPlan() {
  const a = t(application.term.from);
  const b = t(application.term.to) + DAY;
  const X = (iso: string) => ((t(iso) - a) / (b - a)) * 100;
  const starts = microseasons
    .map((m) => {
      const y = m.startDate.month >= 6 ? 2027 : 2028;
      return { id: m.id, iso: `${y}-${String(m.startDate.month).padStart(2, '0')}-${String(m.startDate.day).padStart(2, '0')}` };
    })
    .sort((p, q) => t(p.iso) - t(q.iso));
  const monthTicks = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(2027, 5 + i, 1));
    return { iso: d.toISOString().slice(0, 10), m: MONTHS[d.getUTCMonth()], y: d.getUTCFullYear() };
  });
  return (
    <div>
      {/* the axis */}
      <div className="relative h-10">
        {starts.map((s) => (
          <span
            key={s.id}
            title={`${s.id}. ${microseasons[s.id - 1].nameEn}, from ${dayLabel(s.iso, true)}`}
            className="absolute bottom-0 w-px"
            style={{ left: `${X(s.iso)}%`, height: s.id % 3 === 1 ? 28 : 14, background: 'var(--obs-ink)' }}
          />
        ))}
      </div>
      <div className="relative h-6 border-t" style={{ borderColor: 'var(--obs-ink)' }}>
        {monthTicks.map((mt) => (
          <span key={mt.iso} className="obs-label absolute pt-1" style={{ left: `${X(mt.iso)}%`, color: 'var(--obs-2)' }}>
            {mt.m}
            {mt.m === 'Jan' || mt.m === 'Jun' ? ` ${String(mt.y).slice(2)}` : ''}
          </span>
        ))}
      </div>
      <p className="obs-label mt-1" style={{ color: 'var(--obs-2)' }}>
        Ticks: the 72 microseasons as they begin in the fellowship year. Long tick: a solar term.
      </p>

      {/* the quarters */}
      <div className="relative mt-8 hidden h-3 md:block">
        {milestones.map((ms, i) => (
          <span
            key={ms.q}
            className="absolute inset-y-0 rounded-full"
            style={{
              left: `${X(ms.from)}%`,
              width: `calc(${X(ms.to) - X(ms.from) + (DAY / (b - a)) * 100}% - 4px)`,
              background: i === 3 ? 'var(--obs-acid)' : 'var(--obs-ink)',
              border: '1px solid var(--obs-ink)',
            }}
          />
        ))}
        {milestones.flatMap((ms) =>
          (ms.marks ?? []).map((mk) => (
            <span key={mk.label} className="obs-label absolute -top-6 -translate-x-1/2 rounded-full px-2 py-0.5" style={{ left: `${X(mk.day)}%`, background: 'var(--obs-acid)', color: '#000' }}>
              {mk.label}
            </span>
          )),
        )}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-4">
        {milestones.map((ms) => (
          <article key={ms.q} className="obs-card flex flex-col">
            <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
              {ms.q} | {dayLabel(ms.from)} — {dayLabel(ms.to, true)}
            </p>
            <h3 className="obs-title mt-3 text-[1.6rem]">{ms.title}</h3>
            <ul className="mt-4 space-y-2">
              {ms.items.map((it) => (
                <li key={it} className="flex gap-2 leading-snug">
                  <span aria-hidden className="mt-[0.45em] inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: 'var(--obs-ink)' }} />
                  {it}
                </li>
              ))}
            </ul>
            <p className="obs-label mt-auto pt-6" style={{ color: 'var(--obs-2)' }}>
              Microseasons {starts.filter((s) => t(s.iso) >= t(ms.from) && t(s.iso) <= t(ms.to)).length} of 72
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

function Meter({ n, limit }: { n: number; limit: number }) {
  const over = n > limit;
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-1.5 w-28 overflow-hidden rounded-full" style={{ background: 'var(--obs-line)' }}>
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(100, (n / limit) * 100)}%`, background: over ? '#d33' : 'var(--obs-ink)' }} />
      </div>
      <span className="obs-label tabular-nums" style={{ color: over ? '#d33' : 'var(--obs-2)' }}>
        {n} / {limit} words
      </span>
    </div>
  );
}

export default function LasPage() {
  const sights = Object.fromEntries(placeKeys.map((k) => [k, sight(k)])) as Record<PlaceKey, ReturnType<typeof sight>>;
  const count = (k: PlaceKey, which: 'modis' | 's2') => sights[k].filter((c) => c[which] === 'seen').length;
  const berlin = observatory.places.berlin;
  const passes = fine.berlin.looks.filter((l) => l.day >= berlin.spans[0].from && l.day <= berlin.spans[71].to).length;
  const records = (k: PlaceKey) => witnessed[k].spans.reduce((a, s) => a + s.observations, 0);
  const sources = sourcesFile.sources.length;
  const title = answers.find((x) => x.id === 'title')!.draft;
  const m = application.money;

  return (
    <div className="obs">
      {/* ── Hero ── */}
      <section className="obs-dark relative flex min-h-[100svh] flex-col overflow-hidden">
        <header className="relative z-10 flex items-center justify-between px-5 pt-20 md:px-10 lg:pt-24">
          <Link href="/observatory" className="obs-label inline-flex min-h-[44px] items-center whitespace-nowrap">
            ← Microseasons Observatory
          </Link>
          <nav className="obs-label hidden gap-8 whitespace-nowrap lg:flex" aria-label="On this page">
            <a href="#guide">Two minutes</a>
            <a href="#concept">Concept</a>
            <a href="#rfp">The call</a>
            <a href="#serves">Who it serves</a>
            <a href="#evidence">Evidence</a>
            <a href="#year">Year</a>
            <a href="#next">What&apos;s next</a>
            <a href="#answers">Answers</a>
          </nav>
        </header>
        {/* The hall, rendered by the observatory itself */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/observatory/las/hall.jpg"
          alt="The hall: 72 hanging panels of algae and mud in a ring, each lit by its microseason, with the year's satellite record above"
          className="pointer-events-none relative mt-6 aspect-[4/3] w-full object-cover object-[62%_55%] md:absolute md:inset-0 md:mt-0 md:aspect-auto md:h-full md:object-[60%_45%]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 hidden md:block"
          style={{
            background:
              'linear-gradient(to right, rgba(10,11,24,0.7) 0%, rgba(10,11,24,0) 50%), linear-gradient(to bottom, rgba(10,11,24,0.55) 0%, rgba(10,11,24,0) 22%, rgba(10,11,24,0) 45%, rgba(10,11,24,0.92) 88%)',
          }}
        />
        <div className="relative z-10 mt-8 grid grid-cols-12 items-end gap-6 px-5 pb-10 md:mt-auto md:px-10">
          <div className="col-span-12 md:col-span-8">
            <Kicker dark>
              {application.programme} | {application.track}
            </Kicker>
            <h1 className="obs-title mt-5 text-[clamp(2.8rem,8vw,8rem)]">
              Microseasons
              <br />
              <span style={{ color: '#9a9a9a' }}>×</span> LAS
            </h1>
            <p className="mt-6 max-w-[34ch] text-[clamp(1.2rem,2vw,1.7rem)] leading-[1.25]">{title}</p>
            <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
              {[
                ['72', 'panels designed for a ring 16 m across'],
                [`${count('berlin', 'modis')}/72`, 'microseasons a satellite saw in Berlin'],
                [records('berlin').toLocaleString('en-US'), 'things people noticed there'],
                [String(sources), 'cited open sources'],
              ].map(([n, what]) => (
                <div key={what}>
                  <dt className="text-[clamp(1.6rem,2.6vw,2.4rem)] leading-none tabular-nums" style={{ color: 'var(--obs-acid)' }}>
                    {n}
                  </dt>
                  <dd className="obs-label mt-2 max-w-[18ch]" style={{ color: '#b5b5b5' }}>
                    {what}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="col-span-12 flex flex-col gap-4 md:col-span-4 md:items-end">
            <figure className="hidden w-60 overflow-hidden rounded-2xl border md:block" style={{ borderColor: 'rgba(255,255,255,0.18)' }}>
              {/* Hidden on phones; lazy, so phones do not download it at all. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/observatory/las/panel.jpg" alt="One panel, walked up: algae over braided mud, lit for its microseason" width={480} height={480} loading="lazy" decoding="async" className="block aspect-square w-full object-cover" />
              <figcaption className="obs-label bg-[rgba(5,6,14,0.72)] px-3 py-2" style={{ color: '#b5b5b5' }}>
                Panel 61 | Cold sets in, winter begins
              </figcaption>
            </figure>
          <dl className="obs-label grid w-full grid-cols-2 gap-x-6 gap-y-3 gap-x-6 gap-y-3 rounded-2xl bg-[rgba(5,6,14,0.72)] p-4 backdrop-blur-sm md:text-right">
            <dt style={{ color: '#9a9a9a' }}>Host</dt>
            <dd>
              {application.host}, {application.hostPlace}
            </dd>
            <dt style={{ color: '#9a9a9a' }}>Term</dt>
            <dd>
              {dayLabel(application.term.from, true)} — {dayLabel(application.term.to, true)}
            </dd>
            <dt style={{ color: '#9a9a9a' }}>Funding</dt>
            <dd>{usd(m.total)}</dd>
            <dt style={{ color: '#9a9a9a' }}>Status</dt>
            <dd>
              <span className="rounded-full px-2 py-0.5" style={{ background: 'var(--obs-acid)', color: '#000' }}>
                {application.status}
              </span>
            </dd>
          </dl>
          </div>
        </div>
        <p className="obs-label relative z-10 px-5 pb-6 md:px-10" style={{ color: '#7a7a7a', textTransform: 'none' }}>
          The hall as the observatory renders it: Berlin, 4 Feb 2025 – 3 Feb 2026. Concept render; the installation is not built yet.
        </p>
      </section>

      {/* ── For a reviewer with two minutes: where each claim can be seen working ── */}
      <section id="guide" className="scroll-mt-20 px-5 pt-24 md:px-10">
        <Kicker>If you have two minutes | six stops on the live site</Kicker>
        <h2 className="obs-title mt-4 max-w-[22ch] text-[clamp(2rem,4.4vw,4rem)]">What works today, and what is only drawn.</h2>
        <StatusStrip className="mt-8 max-w-[1100px]" />
        <ol className="mt-10 border-t" style={{ borderColor: 'var(--obs-ink)' }}>
          {guide.map((g, i) => (
            <li key={g.href} className="border-b" style={{ borderColor: 'var(--obs-line)' }}>
              <a href={g.href} className="group grid grid-cols-12 items-baseline gap-x-4 gap-y-1 py-5 lg:gap-x-6">
                <span className="obs-label col-span-12 md:col-span-1" style={{ color: 'var(--obs-2)' }}>
                  0{i + 1}
                </span>
                <span className="obs-title col-span-12 min-w-0 text-[1.35rem] group-hover:underline md:col-span-4">{g.title}</span>
                <span className="col-span-12 min-w-0 leading-[1.5] md:col-span-5" style={{ color: 'var(--obs-2)' }}>
                  {g.shows}
                </span>
                <span className="obs-label col-span-12 min-w-0 [overflow-wrap:anywhere] md:col-span-2 md:text-right">{g.where} →</span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Thesis ── */}
      <section id="concept" className="scroll-mt-20 px-5 py-24 md:px-10 md:py-32">
        <p className="obs-title max-w-[20ch] text-[clamp(2.2rem,5.6vw,5.4rem)]">Who gets to say what season it is?</p>
        <div className="mt-14 grid grid-cols-12 gap-6">
          <div className="col-span-12 space-y-5 text-[clamp(1.05rem,1.4vw,1.3rem)] leading-[1.5] md:col-span-6 md:col-start-7" style={{ color: 'var(--obs-2)' }}>
            <p>
              We govern the planet through satellites, sensors and models. They decide what is visible. Small species, living soil and local
              knowledge stay out of view.
            </p>
            <p>
              Japan&apos;s 72 microseasons are an older observing system: the year cut into spans of about five days, each named for something a
              person can notice. &ldquo;East wind melts the ice.&rdquo; &ldquo;Worms surface.&rdquo; Microseasons rebuilds that almanac as a
              shared observatory. Its unit is a span of days in one place, not a pixel.
            </p>
            <p style={{ color: 'var(--obs-ink)' }}>The year of the fellowship is one full turn of the 72. The output is the first complete almanac.</p>
          </div>
        </div>
      </section>

      {/* ── The RFP in short: who is asking, on which track, through which host ── */}
      <section id="rfp" className="scroll-mt-20 px-5 pb-24 md:px-10">
        <div className="border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
          <Kicker>The RFP | {call.source}</Kicker>
        </div>
        <div className="mt-8 grid grid-cols-12 gap-x-4 gap-y-6 lg:gap-x-6">
          <h2 className="obs-title col-span-12 text-[clamp(2rem,4vw,3.6rem)] md:col-span-5">What Mozilla is asking for.</h2>
          <p className="col-span-12 min-w-0 text-[clamp(1.05rem,1.4vw,1.3rem)] leading-[1.5] md:col-span-6 md:col-start-7">{rfp.lead}</p>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-3 md:grid-cols-3">
          {rfp.parts.map((part) => (
            <article key={part.label} className="obs-card flex min-w-0 flex-col">
              <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
                {part.label}
              </p>
              <h3 className="obs-title mt-3 text-[1.7rem]">{part.title}</h3>
              <p className="mt-4 leading-snug">{part.body}</p>
            </article>
          ))}
        </div>
        <div className="mt-10 grid grid-cols-12 gap-x-4 gap-y-4 lg:gap-x-6">
          <p className="obs-label col-span-12 md:col-span-5" style={{ color: 'var(--obs-2)' }}>
            What the RFP says will not fit
          </p>
          <ul className="col-span-12 min-w-0 border-t md:col-span-7" style={{ borderColor: 'var(--obs-ink)' }}>
            {rfp.notFit.map((n) => (
              <li key={n} className="border-b py-3 leading-[1.5]" style={{ borderColor: 'var(--obs-line)' }}>
                {n}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-6 max-w-[60ch] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
          Paraphrased from{' '}
          <a href={rfp.url} className="underline underline-offset-4">
            the full RFP
          </a>{' '}
          and{' '}
          <a href={call.url} className="underline underline-offset-4">
            the call page
          </a>
          . How Mozilla decides, and the dates, are{' '}
          <a href="#judged" className="underline underline-offset-4">
            further down
          </a>
          .
        </p>
      </section>

      {/* ── The call, and the brief clause by clause ── */}
      <section id="call" className="scroll-mt-20 px-5 pb-24 md:px-10">
        <div className="border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
          <Kicker>The call | {application.programme} | {application.track} | set by {application.host}</Kicker>
        </div>
        <div className="mt-8 grid grid-cols-12 gap-x-4 gap-y-6 lg:gap-x-6">
          <h2 className="obs-title col-span-12 text-[clamp(2rem,4vw,3.6rem)] md:col-span-5">What the call asks for.</h2>
          <figure className="col-span-12 min-w-0 md:col-span-6 md:col-start-7">
            <blockquote className="text-[clamp(1.05rem,1.4vw,1.3rem)] leading-[1.5]">&ldquo;{call.problem}&rdquo;</blockquote>
            <figcaption className="obs-label mt-4" style={{ color: 'var(--obs-2)', textTransform: 'none' }}>
              {call.source}.{' '}
              <a href={call.url} className="underline underline-offset-4">
                The call for applications
              </a>
            </figcaption>
          </figure>
        </div>
        <p className="mt-12 max-w-[60ch] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
          The call goes on to describe an experimental planetary observatory. Here is that description clause by clause, in its own words,
          with what the prototype does today and what the fellowship year would add.
        </p>
        <div className="mt-8 border-t" style={{ borderColor: 'var(--obs-ink)' }}>
          {brief.map((b, i) => (
            <div key={b.asks} className="grid grid-cols-12 gap-x-4 gap-y-3 border-b py-6 lg:gap-x-6" style={{ borderColor: 'var(--obs-line)' }}>
              <p className="obs-label col-span-12 md:col-span-1" style={{ color: 'var(--obs-2)' }}>
                0{i + 1}
              </p>
              <p className="obs-title col-span-12 min-w-0 text-[1.35rem] md:col-span-4">&ldquo;{b.asks}&rdquo;</p>
              <p className="col-span-12 min-w-0 leading-[1.5] md:col-span-4">
                <span className="obs-label block" style={{ color: 'var(--obs-2)' }}>
                  Today, in the prototype
                </span>
                {b.today}
              </p>
              <p className="col-span-12 min-w-0 leading-[1.5] md:col-span-3">
                <span className="obs-label block" style={{ color: 'var(--obs-2)' }}>
                  In the fellowship year
                </span>
                {b.year}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-[60ch] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
          The call ends with four hard design questions.{' '}
          <a href="#questions" className="underline underline-offset-4">
            They are answered further down
          </a>
          .
        </p>
      </section>

      {/* ── Four layers ── */}
      <section className="px-5 pb-24 md:px-10">
        <div className="border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
          <Kicker>Every entry | four layers, never mixed</Kicker>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-4">
          {layers.map((l) => (
            <article key={l.n} className="obs-card flex min-h-[260px] flex-col" style={l.tone === 'ghost' ? { background: 'transparent', border: '1px dashed var(--obs-ink)' } : undefined}>
              <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
                {l.n}
              </p>
              <h3 className="obs-title mt-3 text-[2rem]">{l.name}</h3>
              <p className="mt-4 leading-snug">{l.shows}</p>
              <p className="mt-auto pt-6">
                <span className={`obs-chip obs-label max-w-full ${l.tone === 'line' ? '' : l.tone}`} style={{ whiteSpace: 'normal' }}>{l.label}</span>
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Who it serves ── */}
      <section id="serves" className="scroll-mt-20 px-5 pb-24 md:px-10">
        <div className="border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
          <Kicker>Who it serves | the four groups the call names</Kicker>
        </div>
        <div className="mt-8 grid grid-cols-12 gap-x-4 gap-y-6 lg:gap-x-6">
          <h2 className="obs-title col-span-12 text-[clamp(2rem,4vw,3.6rem)] md:col-span-5">Built with the people it observes.</h2>
          <p className="col-span-12 leading-[1.5] md:col-span-6 md:col-start-7" style={{ color: 'var(--obs-2)' }}>
            LAS asks for an observatory that scientists, artists, ecologists and citizens can all annotate and question. Each of the four
            adds something no other can, and each takes something away. Nobody here is only a source of data.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {serves.map((g, i) => (
            <article key={g.who} className="obs-card flex min-w-0 flex-col">
              <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
                0{i + 1}
              </p>
              <h3 className="obs-title mt-3 text-[2rem]">{g.who}</h3>
              <p className="mt-2 leading-snug" style={{ color: 'var(--obs-2)' }}>
                {g.detail}
              </p>
              <dl className="mt-6 space-y-4">
                <div>
                  <dt className="obs-label" style={{ color: 'var(--obs-2)' }}>
                    Brings
                  </dt>
                  <dd className="mt-1 leading-snug">{g.brings}</dd>
                </div>
                <div>
                  <dt className="obs-label" style={{ color: 'var(--obs-2)' }}>
                    Takes away
                  </dt>
                  <dd className="mt-1 leading-snug">{g.gets}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      {/* ── Evidence: what was seen ── */}
      <section id="evidence" className="obs-soft scroll-mt-20 px-5 py-24 md:px-10" style={{ background: 'var(--obs-soft)' }}>
        <Kicker>What the prototype already shows | real open data, one cycle</Kicker>
        <p className="obs-title mt-6 max-w-[22ch] text-[clamp(2rem,4.4vw,4rem)]">
          From orbit, most of the year goes{' '}
          <span className="whitespace-nowrap" style={{ background: 'var(--obs-acid)' }}>
            &nbsp;unseen.&nbsp;
          </span>
        </p>
        <p className="mt-6 max-w-[60ch] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
          For each place and each microseason, did a satellite get a usable look at the ground? The coarse product saw Tempelhofer Feld in{' '}
          {count('berlin', 'modis')} of 72. Sentinel-2 passed over it {passes} times and still got a clear look in only {count('berlin', 's2')}.
          People, meanwhile, recorded {records('berlin').toLocaleString('en-US')} observations within {witnessed.berlin.radiusKm} km.
        </p>
        <div className="mt-12 space-y-10">
          {placeKeys.map((k) => (
            <div key={k}>
              <p className="obs-title text-[1.6rem]">
                {observatory.places[k].name}
                <span className="obs-label ml-3" style={{ color: 'var(--obs-2)' }}>
                  {observatory.places[k].site} | {records(k).toLocaleString('en-US')} citizen records
                </span>
              </p>
              <div className="mt-3 space-y-2">
                <Strip cells={sights[k].map((c) => c.modis)} label="MODIS | 250 m | 16-day" count={count(k, 'modis')} />
                <Strip cells={sights[k].map((c) => c.s2)} label="Sentinel-2 | 10 m | clear box" count={count(k, 's2')} />
              </div>
            </div>
          ))}
        </div>
        <p className="obs-label mt-6" style={{ color: 'var(--obs-2)' }}>
          ■ usable look ▨ passed, met cloud or snow □ no pass | 4 Feb 2025 — 3 Feb 2026, one microseason per cell
        </p>
      </section>

      {/* ── Scales ── */}
      <section className="px-5 py-24 md:px-10">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-4">
            <Kicker>Three scales | macro, meso, micro</Kicker>
            <h2 className="obs-title mt-4 text-[clamp(2rem,4vw,3.6rem)]">Every look has a size.</h2>
            <p className="mt-5 leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
              A model speaks for 9 km at once; a jar of soil for a handful. The observatory states the footprint of every source, so a reader knows
              what a number can and cannot be about.
            </p>
          </div>
          <div className="col-span-12 md:col-span-8">
            <Footprints />
          </div>
        </div>
      </section>

      {/* ── Time ── */}
      <section className="obs-dark px-5 py-24 md:px-10">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-4">
            <Kicker dark>Time | the same five days, every year</Kicker>
            <h2 className="obs-title mt-4 text-[clamp(2rem,4vw,3.6rem)]">The almanac has drifted.</h2>
            <p className="mt-5 leading-[1.5]" style={{ color: '#b5b5b5' }}>
              Each entry reaches back through the station record ({history.berlin.from}–{history.berlin.to} in Berlin) and forward through{' '}
              {history.berlin.future.models} climate models. Measured, interpreted and projected stay three different things.
            </p>
          </div>
          <div className="col-span-12 md:col-span-8" style={{ ['--obs-ink' as string]: '#fff', ['--obs-2' as string]: '#9a9a9a' }}>
            <Warming />
          </div>
        </div>
      </section>

      {/* ── The hall ── */}
      <section className="px-5 py-24 md:px-10">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-5">
            <Kicker>The object | what LAS can commission</Kicker>
            <h2 className="obs-title mt-4 text-[clamp(2rem,4vw,3.6rem)]">A year you can walk between.</h2>
            <p className="mt-5 leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
              72 hanging panels of algae and mud, 55 by 86 cm, in a ring 16 m across. Each panel is one microseason. The hall can be lit by what the
              satellite saw, or by what visitors wrote; an unread season stays dark. The light is a mains backlight; the cells are measured, not used
              for power. The installation is not built yet: the drawing set is on <Link href="/installation" className="underline">microseasons.xyz/installation</Link>.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link href="/observatory#hall" className="obs-btn obs-label">
                Walk the hall →
              </Link>
              <Link href="/installation" className="obs-btn obs-label">
                How a panel is built →
              </Link>
              <Link href="/classroom" className="obs-btn obs-label">
                Classroom edition →
              </Link>
            </div>
          </div>
          <div className="col-span-12 md:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {outputs.map((o) => (
                <div key={o.kind} className="obs-card">
                  <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
                    Output | {o.kind}
                  </p>
                  <p className="mt-3 text-[1.15rem] leading-snug">{o.what}</p>
                </div>
              ))}
              <div className="obs-card" style={{ background: 'var(--obs-acid)' }}>
                <p className="obs-label">Stage</p>
                <p className="mt-3 text-[1.15rem] leading-snug">Prototype: interface and drawings exist; the object and the readings do not.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── LAS's questions ── */}
      <section id="questions" className="scroll-mt-20 px-5 pb-24 md:px-10">
        <div className="border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
          <Kicker>The questions LAS names | and where the observatory answers them</Kicker>
        </div>
        <div className="mt-6">
          {lasQuestions.map((q, i) => (
            <div key={q.asks} className="grid grid-cols-12 gap-6 border-b py-6" style={{ borderColor: 'var(--obs-line)' }}>
              <p className="obs-label col-span-12 md:col-span-1" style={{ color: 'var(--obs-2)' }}>
                0{i + 1}
              </p>
              <p className="obs-title col-span-12 text-[1.5rem] md:col-span-4">{q.asks}</p>
              <p className="col-span-12 leading-[1.5] md:col-span-5">{q.answer}</p>
              <ul className="col-span-12 flex flex-wrap gap-x-4 md:col-span-2 md:flex-col md:items-end">
                {q.links.map((l) => (
                  <li key={l.href + l.label}>
                    <a href={l.href} className="obs-label inline-flex min-h-[44px] items-center underline underline-offset-4 md:text-right">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── The year ── */}
      <section id="year" className="scroll-mt-20 px-5 py-24 md:px-10" style={{ background: 'var(--obs-soft)' }}>
        <Kicker>Milestones | quarterly from June 2027 | refined with LAS in the first weeks</Kicker>
        <h2 className="obs-title mt-4 max-w-[20ch] text-[clamp(2rem,4.4vw,4rem)]">One full turn of the 72.</h2>
        <div className="mt-14">
          <YearPlan />
        </div>
        <div className="mt-14 grid grid-cols-12 items-center gap-6">
          <p className="obs-label col-span-12 md:col-span-3" style={{ color: 'var(--obs-2)' }}>
            Funding | {usd(m.total)}
          </p>
          <div className="col-span-12 flex h-12 overflow-hidden rounded-full border md:col-span-9" style={{ borderColor: 'var(--obs-ink)' }}>
            <div className="obs-label flex items-center px-4" style={{ width: `${(m.stipend / m.total) * 100}%`, background: 'var(--obs-ink)', color: '#fff' }}>
              Stipend {usd(m.stipend)}
            </div>
            <div className="obs-label flex items-center px-4" style={{ width: `${(m.project / m.total) * 100}%`, background: 'var(--obs-acid)' }}>
              Project {usd(m.project)}
            </div>
          </div>
        </div>
      </section>

      {/* ── After the fellowship ── */}
      <section id="next" className="scroll-mt-20 px-5 py-24 md:px-10">
        <Kicker>After the fellowship | the next doors, and who would need to say yes</Kicker>
        <h2 className="obs-title mt-4 max-w-[20ch] text-[clamp(2rem,4.4vw,4rem)]">What the year opens.</h2>
        <p className="mt-6 max-w-[60ch] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
          One almanac for one place is the proof. What follows is the work of carrying it into schools, into research and into the places
          where art and science already meet. These are aims, not agreements: none has been applied for or promised yet.
        </p>
        <div className="mt-10 border-t" style={{ borderColor: 'var(--obs-ink)' }}>
          {nextDoors.map((d) => (
            <div key={d.door} className="grid grid-cols-12 gap-x-4 gap-y-3 border-b py-6 lg:gap-x-6" style={{ borderColor: 'var(--obs-line)' }}>
              <p className="obs-label col-span-12 md:col-span-2" style={{ color: 'var(--obs-2)' }}>
                {d.kind}
                <span className="block">{d.when}</span>
              </p>
              <p className="obs-title col-span-12 text-[1.5rem] md:col-span-4">{d.door}</p>
              <p className="col-span-12 leading-[1.5] md:col-span-3">{d.what}</p>
              <p className="col-span-12 leading-[1.5] md:col-span-3">
                <span className="obs-label block" style={{ color: 'var(--obs-2)' }}>
                  Who says yes
                </span>
                {d.yes}
              </p>
            </div>
          ))}
        </div>
        <div className="obs-card mt-10 grid grid-cols-12 gap-x-4 gap-y-4 lg:gap-x-6" style={{ background: 'var(--obs-acid)' }}>
          <div className="col-span-12 md:col-span-4">
            <p className="obs-label">Beneath all of them | who holds it</p>
            <p className="obs-title mt-3 text-[clamp(1.6rem,2.6vw,2.4rem)]">{ownership.title}</p>
          </div>
          <p className="col-span-12 text-[1.08rem] leading-[1.55] md:col-span-7 md:col-start-6">{ownership.body}</p>
        </div>
      </section>

      {/* ── How the call is judged ── */}
      <section id="judged" className="scroll-mt-20 px-5 py-24 md:px-10" style={{ background: 'var(--obs-soft)' }}>
        <Kicker>How Mozilla decides | its questions about the project, and the short answer to each</Kicker>
        <h2 className="obs-title mt-4 max-w-[20ch] text-[clamp(2rem,4.4vw,4rem)]">Measured against the call.</h2>
        <div className="mt-10 border-t" style={{ borderColor: 'var(--obs-ink)' }}>
          {judged.map((q) => (
            <div key={q.asks} className="grid grid-cols-12 gap-x-4 gap-y-3 border-b py-6 lg:gap-x-6" style={{ borderColor: 'var(--obs-line)' }}>
              <p className="obs-title col-span-12 text-[1.5rem] md:col-span-4">{q.asks}</p>
              <p className="col-span-12 min-w-0 leading-[1.5] md:col-span-6">{q.answer}</p>
              <p className="col-span-12 md:col-span-2 md:text-right">
                <a href={q.where} className="obs-label inline-flex min-h-[44px] items-center underline underline-offset-4">
                  See it on this page
                </a>
              </p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-[60ch] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
          Mozilla&apos;s two other questions, what the applicant brings to the cohort and whether they could become a defining voice, are
          about the person and are answered in the applicant&apos;s own words.
        </p>
        <div className="mt-12 grid grid-cols-1 gap-3 md:grid-cols-3">
          {bets.map((b) => (
            <article key={b.name} className="obs-card min-w-0" style={{ background: '#fff' }}>
              <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
                {b.asks}
              </p>
              <h3 className="obs-title mt-3 text-[1.7rem]">{b.name}</h3>
              <p className="mt-3 leading-snug">{b.answer}</p>
            </article>
          ))}
        </div>
        <dl className="mt-12 grid grid-cols-2 gap-x-4 gap-y-6 border-t pt-6 md:grid-cols-5 lg:gap-x-6" style={{ borderColor: 'var(--obs-ink)' }}>
          {call.dates.map(([what, when]) => (
            <div key={what} className="min-w-0">
              <dt className="obs-label" style={{ color: 'var(--obs-2)' }}>
                {what}
              </dt>
              <dd className="mt-1 text-[1.15rem] tabular-nums">{when}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── Answers ── */}
      <section id="answers" className="scroll-mt-20 px-5 py-24 md:px-10">
        <Kicker>The application | Letter of Intent due {application.loiDue}</Kicker>
        <h2 className="obs-title mt-4 text-[clamp(2rem,4.4vw,4rem)]">Every project answer, within its limit.</h2>
        <p className="mt-6 max-w-[60ch] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
          The form&apos;s questions about the project, in the order it asks them. The three about the applicant (experience, technical
          skills, role in the field) and the list of other funders are written by the applicant and are not shown here.
        </p>
        <div className="mt-12 space-y-3">
          {answers.map((a) => {
            const n = words(a.draft);
            return (
              <article key={a.id} id={a.id} className="grid grid-cols-12 gap-6 border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
                <div className="col-span-12 md:col-span-4">
                  <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
                    {a.section}
                  </p>
                  <h3 className="obs-title mt-2 text-[1.7rem]">{a.question}</h3>
                  <div className="mt-4">
                    <Meter n={n} limit={a.limit} />
                  </div>
                </div>
                <div className="col-span-12 space-y-4 pb-8 text-[1.08rem] leading-[1.6] md:col-span-7">
                  {a.draft.split('\n\n').map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <footer className="obs-dark px-5 py-12 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <p className="obs-label" style={{ color: '#9a9a9a', textTransform: 'none' }}>
            Figures computed from the observatory&apos;s data: {sources} cited sources, one cycle from 4 Feb 2025. Drafts; the final answers are the
            applicant&apos;s own words.
          </p>
          <div className="obs-label flex gap-6">
            <Link href="/observatory">Observatory</Link>
            <Link href="/observatory#sources">Sources</Link>
            <a href="https://github.com/samfrons/microseasons">Code on GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
