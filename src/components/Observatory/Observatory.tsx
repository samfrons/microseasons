'use client';

/**
 * The observatory prototype: pick a place and one of the 72 microseasons and
 * read four layers that are never mixed. From above (a satellite's look, a
 * climate model), from below (soil, and a mud cell that does not exist yet),
 * from here (what people call these days), and what nothing observed. Every
 * item carries a chip saying what kind of thing it is. What a visitor adds
 * stays in their browser.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { microseasons } from '@/data/microseasons';
import { slugOf } from '@/lib/seasons';
import { coverage, lookFor, modelVoltage, observatory, placeKeys, RELIABILITY, V_PLATEAU, voltageBand, type PlaceKey } from '@/lib/observatory';
import type { PlaceAnalysis } from '@/lib/analysis';
import Analysis from './Analysis';
import { Instrument } from './Instrument';
import { CLOSED, detailSegments, parseDetail, type PanelDetail } from '@/lib/panelAddress';

import { Annotate } from './Annotate';
import { PICTURE_ROOT, fineLooks, fineSeen, fineSummary, photoNear, pictureNear, soil, witnessedIn } from '@/lib/place';
import { GROUPS, NOTES_STORE, STANCES, datum, validNote, type Group, type Source, type Stance } from '@/lib/sources';
import sourcesFile from '@/data/observatory/sources.json';
import { berlinSeasons, type LocalSeason } from '@/data/berlin';
import { REPO_URL, status } from '@/data/status';

const SOURCES = sourcesFile.sources as Source[];

/** Places that already have a written draft of their own 72 (shown on /calendar). */
const LOCAL_DRAFTS: Partial<Record<PlaceKey, LocalSeason[]>> = { berlin: berlinSeasons };

const Scales = dynamic(() => import('./Scales'), { ssr: false });
const Time = dynamic(() => import('./Time'), { ssr: false });

type Mode = 'seen' | 'green' | 'temp';
type NoteKind = 'verdict' | 'name' | 'watch' | 'datum';
interface Note {
  place: PlaceKey;
  ko: number;
  kind: NoteKind;
  value: string;
  at: string;
  /** For a note on a piece of data: which one, and the visitor's stance. */
  target?: string;
  stance?: Stance;
}

/** The kind of knowledge a note is about. */
const groupOf = (n: Note): Group => (n.kind === 'datum' ? datum(n.target ?? '')?.group ?? 'measured' : n.kind === 'verdict' ? 'interpretation' : n.kind === 'name' ? 'local' : 'speculation');

const STORE = NOTES_STORE;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso: string, year = false) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}${year ? ` ${y}` : ''}`;
};
const num = (v: number, digits = 1) => v.toFixed(digits).replace('-', '−');
const coord = (lat: number, lon: number) => `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;

/** The three states a shared note would move through. */
const REVIEW = {
  unreviewed: { label: 'Unreviewed', tone: 'ghost', what: 'Posted and signed, visible to everyone, marked as not yet checked.' },
  checked: { label: 'Peer-checked', tone: 'line', what: 'A second person who knows the subject has checked it against a source, and signs that check.' },
  ratified: {
    label: 'Community-ratified',
    tone: 'solid',
    what: 'The people who keep the place agreed in the open to take it into their almanac. Only names and proposals reach this state; a measurement is never put to a vote.',
  },
} as const;

/** Three made-up notes that show the review path. Marked as examples wherever they appear. */
const EXAMPLE_NOTES: { who: string; place: PlaceKey; ko: number; group: Group; on: string; text: string; review: keyof typeof REVIEW; how: string }[] = [
  {
    who: 'An ecologist',
    place: 'berlin',
    ko: 1,
    group: 'model',
    on: 'Soil map | does not match',
    text: 'The soil map gives this cell as mostly sand. Much of the field is levelled ground under turf, and a map built from profiles dug elsewhere may not see that.',
    review: 'checked',
    how: 'In this example a second soil scientist checks it against Berlin’s own soil maps and signs the check. The map’s numbers stay as they are; the dispute sits beside them.',
  },
  {
    who: 'A neighbour',
    place: 'berlin',
    ko: 1,
    group: 'local',
    on: 'Local name',
    text: 'In our corner of the field it is hooded crows, not rooks, that walk the turf in pairs. Call it “Crows walk the frozen turf”.',
    review: 'ratified',
    how: 'In this example neighbours agree at an open season-naming walk to keep it in the Berlin almanac, beside the draft name rather than over it.',
  },
  {
    who: 'An artist',
    place: 'berlin',
    ko: 1,
    group: 'speculation',
    on: 'Something to watch',
    text: 'Record ten minutes of sound at dusk in every microseason. The skylarks should start singing before any satellite sees the grass turn green.',
    review: 'unreviewed',
    how: 'In this example it has just been posted and waits for someone to check it.',
  },
];

const NOTE_LABEL: Record<NoteKind, string> = {
  verdict: 'Interpretation',
  name: 'Local knowledge',
  watch: 'Speculation',
  datum: 'Data',
};

function Chip({ children, tone = 'line' }: { children: React.ReactNode; tone?: 'line' | 'solid' | 'acid' | 'ghost' }) {
  return <span className={`obs-chip obs-label ${tone === 'line' ? '' : tone}`}>{children}</span>;
}

function Row({ k, v, unit }: { k: string; v: string; unit?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b py-2.5" style={{ borderColor: 'var(--obs-line)' }}>
      <span style={{ color: 'var(--obs-2)' }}>{k}</span>
      <span className="tabular-nums">
        {v}
        {unit && <span style={{ color: 'var(--obs-2)' }}> {unit}</span>}
      </span>
    </div>
  );
}

export function Observatory({ analysis, initialKo, initialDetail }: { analysis: Record<PlaceKey, PlaceAnalysis>; initialKo?: number; initialDetail?: PanelDetail }) {
  const [place, setPlace] = useState<PlaceKey>('berlin');
  const [ko, setKo] = useState(initialKo ?? 1);
  // What is open on the hall: told by the instrument as it changes, and sent back to it when Back or Forward moves the address.
  const [detail, setDetail] = useState<PanelDetail>(initialDetail ?? CLOSED);
  const [detailAsked, setDetailAsked] = useState<PanelDetail>(initialDetail ?? CLOSED);
  const [mode, setMode] = useState<Mode>('seen');
  const [notes, setNotes] = useState<Note[]>([]);
  const [groupFilter, setGroupFilter] = useState<Group | 'all'>('all');
  const [draftName, setDraftName] = useState('');
  const [draftWatch, setDraftWatch] = useState('');

  // Open on the microseason that holds today's month and day.
  useEffect(() => {
    const now = new Date();
    const md = (now.getMonth() + 1) * 100 + now.getDate();
    const hit = microseasons.find((m) => {
      const a = m.startDate.month * 100 + m.startDate.day;
      const b = m.endDate.month * 100 + m.endDate.day;
      return a <= b ? md >= a && md <= b : md >= a || md <= b;
    });
    // A season page already names its season. An old link with ?ko= asks for one; otherwise open on today's.
    const asked = Number(new URLSearchParams(window.location.search).get('ko'));
    if (Number.isInteger(asked) && asked >= 1 && asked <= 72) setKo(asked);
    else if (initialKo === undefined && hit) setKo(hit.id);
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? '[]');
      if (Array.isArray(saved)) setNotes(saved);
    } catch {
      /* a blocked or corrupt store just means no saved notes */
    }
  }, []);

  // Keep the address bar on the season being read and on what is open. Moving between seasons
  // rewrites the address in place; opening, closing or changing what is open adds a step to the
  // history, so Back steps out the way the visitor came in.
  const addressReady = useRef(false);
  useEffect(() => {
    if (!addressReady.current) {
      addressReady.current = true;
      return;
    }
    const q = new URLSearchParams(window.location.search);
    q.delete('ko');
    if (place === 'berlin') q.delete('place');
    else q.set('place', place);
    const qs = q.toString();
    const path = ['/observatory', slugOf(microseasons[ko - 1]), ...detailSegments(detail)].join('/');
    const next = `${path}${qs ? `?${qs}` : ''}`;
    if (next === `${window.location.pathname}${window.location.search}`) return;
    // Picking out another part of a panel taken apart rewrites the address too, rather than adding a step for each part.
    const view = (d: PanelDetail) => detailSegments({ ...d, part: null }).join('/');
    const sameDetail = view(parseDetail(window.location.pathname.split('/').slice(3)) ?? CLOSED) === view(detail);
    if (sameDetail) window.history.replaceState(window.history.state, '', `${next}${window.location.hash}`);
    else window.history.pushState(window.history.state, '', next);
  }, [ko, place, detail]);

  // Back and Forward: read the season and what is open from the address.
  useEffect(() => {
    const pop = () => {
      const [, , slug, ...rest] = window.location.pathname.split('/');
      const m = microseasons.find((x) => slugOf(x) === slug);
      if (m) setKo(m.id);
      const d = parseDetail(rest);
      if (d) {
        setDetail(d);
        setDetailAsked({ ...d });
      }
    };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  const save = useCallback((next: Note[]) => {
    setNotes(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* private mode: keep it for this visit only */
    }
  }, []);

  const addNote = (kind: NoteKind, value: string) => {
    const v = value.trim();
    if (!v) return;
    const rest = kind === 'watch' ? notes : notes.filter((n) => !(n.place === place && n.ko === ko && n.kind === kind));
    save([...rest, { place, ko, kind, value: v, at: new Date().toISOString() }]);
  };

  const addDatumNote = (target: string, stance: Stance, text: string) => {
    if (!validNote({ target, stance, text })) return;
    save([...notes, { place, ko, kind: 'datum', value: text.trim(), at: new Date().toISOString(), target, stance }]);
  };
  /** The Annotate control for one datum, counting notes on it here. */
  const annotate = (target: string, dark = false) => (
    <Annotate
      target={target}
      dark={dark}
      count={notes.filter((n) => n.target === target && n.place === place && (!datum(target)?.perKo || n.ko === ko)).length}
      onSave={(stance, text) => addDatumNote(target, stance, text)}
    />
  );

  const p = observatory.places[place];
  const span = p.spans[ko - 1];
  const ms = microseasons[ko - 1];
  const look = useMemo(() => lookFor(p.looks, span.from, span.to), [p, span]);
  const seenCount = useMemo(() => coverage(p), [p]);
  const volts = modelVoltage(span.soilT);
  const voltRange = useMemo(() => voltageBand(span.soilT), [span]);
  const fineKo = useMemo(() => fineSummary(fineLooks(place, span.from, span.to)), [place, span]);
  const fineYear = useMemo(() => fineSeen(place, p.spans), [place, p]);
  const coarseYear = useMemo(() => coverage(p), [p]);
  const seen = witnessedIn(place, ko);
  const ground = soil[place];
  const view = useMemo(() => pictureNear(place, span.from), [place, span]);
  const close = useMemo(() => photoNear(place, ko), [place, ko]);
  const mine = notes.filter((n) => n.place === place && n.ko === ko);
  const verdict = mine.find((n) => n.kind === 'verdict')?.value;
  const localName = mine.find((n) => n.kind === 'name')?.value;
  const watches = mine.filter((n) => n.kind === 'watch');
  const draft = LOCAL_DRAFTS[place]?.[ko - 1];
  const isKyoto = place === 'kyoto';
  const written = useMemo(() => Array.from(new Set(notes.filter((n) => n.place === place).map((n) => n.ko))), [notes, place]);

  const cells = useMemo(() => {
    const ts = p.spans.map((s) => s.tMean);
    const lo = Math.min(...ts);
    const hi = Math.max(...ts);
    return p.spans.map((s) => {
      const l = lookFor(p.looks, s.from, s.to);
      return { s, l, warm: (s.tMean - lo) / (hi - lo) };
    });
  }, [p]);

  const step = (d: number) => setKo((k) => ((k - 1 + d + 72) % 72) + 1);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else return;
    e.preventDefault();
  };

  // Year charts: x by span index, 72 columns.
  const CW = 720;
  const x = (i: number) => ((i + 0.5) / 72) * CW;
  const tMin = Math.min(...p.spans.map((s) => s.tMean));
  const tMax = Math.max(...p.spans.map((s) => s.tMean));
  const ty = (t: number) => 46 - ((t - tMin) / (tMax - tMin)) * 40;
  const t0 = Date.parse(`${observatory.cycle.from}T00:00:00Z`);
  const lx = (iso: string) => ((Date.parse(`${iso}T00:00:00Z`) - t0) / 86_400_000 / 365) * CW;

  return (
    <div className="obs">
      {/* ── The opening: the hall, the records beside it and the long timeline, on one screen ── */}
      <Instrument embedded ko={ko} onKo={setKo} place={place} onPlace={setPlace} written={written} detail={detailAsked} onDetail={setDetail} />

      {/* ── The long read, and the way round it ── */}
      <nav aria-label="On this page" className="obs-label flex flex-wrap gap-x-6 border-b px-5 md:px-10" style={{ borderColor: 'var(--obs-ink)' }}>
        {(
          [
            ['#hall', 'Hall'],
            ['#entry', 'Four columns'],
            ['#instrument', 'All 72'],
            ['#review', 'Review'],
            ['#analysis', 'Cell'],
            ['#time', 'Time'],
            ['#scales', 'Scales'],
            ['#sources', 'Sources'],
            ['/las', 'LAS application'],
            ['/standing-calendar', 'Standing calendar'],
          ] as [string, string][]
        ).map(([href, label]) => (
          <a key={href} href={href} className="inline-flex min-h-[44px] items-center whitespace-nowrap underline-offset-4 hover:underline">
            {label}
          </a>
        ))}
      </nav>

      {/* ── Thesis ── */}
      <section id="thesis" className="scroll-mt-20 px-5 py-24 md:px-10 md:py-36">
        <p className="obs-title max-w-[20ch] text-[clamp(2.2rem,5.6vw,5.4rem)]">Who gets to say what season it is?</p>
        <div className="mt-14 grid grid-cols-12 gap-6">
          <p className="col-span-12 text-[clamp(1.05rem,1.5vw,1.35rem)] leading-[1.5] md:col-span-6 md:col-start-7" style={{ color: 'var(--obs-2)' }}>
            Satellites and climate models decide what counts as observed. An old Japanese almanac did it differently: it cut the year into
            72 spans of about five days and named each for something a person could notice. This observatory sets the two side by side,
            for one place and one span at a time, and keeps a fourth column for what nobody saw.
          </p>
          <p className="col-span-12 text-[clamp(1.05rem,1.5vw,1.35rem)] leading-[1.5] md:col-span-6 md:col-start-7" style={{ color: 'var(--obs-2)' }}>
            It is built for the people a satellite passes over. A neighbour, an ecologist, a scientist and an artist can each add what
            they know, and every addition is labelled as what it is: a measurement, a model, something witnessed, or a guess. The data,
            the code and the models are open, so a place can keep its own almanac on its own machines.
          </p>
        </div>

        {/* One season, read four ways: the gap between the sources, in a glance */}
        <div className="mt-20 border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }} aria-live="polite">
          <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
            Microseason {ko} | {day(span.from)} — {day(span.to, true)} | {p.site}, {p.name}
          </p>
          <p className="obs-title mt-4 max-w-[24ch] text-[clamp(1.8rem,3.4vw,3rem)]">The same five days, four different answers.</p>
          <ol className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {(
              [
                [
                  'Measured | satellite',
                  'solid',
                  look.inSpan
                    ? `The coarse satellite got one usable look, on ${day(look.inSpan.day as string)}: greenness ${num(look.inSpan.ndvi as number, 2)}, for one square ${p.pixelM} m wide.`
                    : `The coarse satellite got no usable look${look.blocked ? `: it saw ${RELIABILITY[look.blocked.reliability].toLowerCase()}` : ''}.`,
                ],
                ['Model | weather model', 'line', `The weather model gave a mean of ${num(span.tMean)} °C for a box about ${p.model?.gridKm ?? 9} km wide. Nobody stood there with a thermometer.`],
                [
                  'Witnessed | people',
                  'acid',
                  seen.species
                    ? `People within 3 km recorded ${seen.species} kind${seen.species === 1 ? '' : 's'} of organism, most often ${seen.top
                        .slice(0, 2)
                        .map((t) => t.common ?? t.name)
                        .join(' and ')}.`
                    : 'Nobody shared a sighting within 3 km.',
                ],
                ['Not measured', 'ghost', `Nobody measured the soil. The mud-cell reading, ${num(volts, 2)} V, is a model: no jar has been built yet.`],
              ] as [string, 'solid' | 'line' | 'acid' | 'ghost', string][]
            ).map(([chip, tone, text]) => (
              <li key={chip} className="obs-card min-w-0" style={tone === 'ghost' ? { background: '#fff', border: '1px dashed var(--obs-ink)' } : undefined}>
                <Chip tone={tone}>{chip}</Chip>
                <p className="mt-4 leading-[1.45]">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-2">
            <a href="#entry" className="obs-btn obs-label">
              Read all four columns ↓
            </a>
            <a href="#review" className="obs-btn obs-label">
              How a note is reviewed ↓
            </a>
          </div>
        </div>
      </section>

      {/* ── Instrument ── */}
      <section id="instrument" className="scroll-mt-20 px-5 pb-24 md:px-10" onKeyDown={onKey}>
        <div className="flex flex-wrap items-end justify-between gap-6 border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
          <h2 className="obs-title text-[clamp(2rem,4.4vw,4rem)]">
            {p.name}
            <sup className="count">72</sup>
          </h2>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Place">
            {placeKeys.map((key) => (
              <button key={key} className="obs-btn acid obs-label" aria-pressed={key === place} onClick={() => setPlace(key)}>
                {observatory.places[key].name}
              </button>
            ))}
          </div>
        </div>
        <p className="obs-label mt-3" style={{ color: 'var(--obs-2)' }}>
          {p.site} | {coord(p.lat, p.lon)}
          {p.kind === 'mine' && p.closed && ` | Coal mine, closed ${day(p.closed, true)}`}
        </p>

        <p className="mt-12 max-w-[30ch] text-[clamp(1.4rem,2.6vw,2.4rem)] leading-[1.15] tracking-[-0.02em]">
          The satellite got a usable look in <span className="whitespace-nowrap" style={{ background: 'var(--obs-acid)' }}>&nbsp;{seenCount} of 72&nbsp;</span>{' '}
          microseasons here.
        </p>

        {/* year charts */}
        <div className="mt-12 hidden md:block">
          <svg viewBox={`0 0 ${CW} 150`} className="w-full" role="img" aria-label={`Three year-long series for ${p.name}: modelled air temperature, satellite greenness, and a modelled mud-cell voltage.`}>
            <rect x={x(ko - 1) - CW / 144} y={0} width={CW / 72} height={150} fill="var(--obs-acid)" />
            <polyline fill="none" stroke="var(--obs-ink)" strokeWidth={1} points={p.spans.map((s, i) => `${x(i)},${ty(s.tMean)}`).join(' ')} />
            {p.looks
              .filter((l) => l.day && l.ndvi !== null && lx(l.day) >= 0 && lx(l.day) <= CW)
              .map((l) => {
                const cy = 98 - (l.ndvi as number) * 40;
                const cx = lx(l.day as string);
                if (l.reliability >= 2) return <path key={l.window} d={`M${cx - 3} ${cy - 3}l6 6m0 -6l-6 6`} stroke="var(--obs-3)" strokeWidth={1} />;
                return <circle key={l.window} cx={cx} cy={cy} r={3} fill={l.reliability === 0 ? 'var(--obs-ink)' : '#fff'} stroke="var(--obs-ink)" strokeWidth={1} />;
              })}
            <polyline
              fill="none"
              stroke="var(--obs-3)"
              strokeWidth={1}
              strokeDasharray="3 3"
              points={p.spans.map((s, i) => `${x(i)},${146 - (modelVoltage(s.soilT) / V_PLATEAU) * 34}`).join(' ')}
            />
          </svg>
          <div className="obs-label mt-2 grid grid-cols-3 gap-4" style={{ color: 'var(--obs-2)' }}>
            <span>— Air temperature | model</span>
            <span>● Greenness, good ○ marginal × cloud or snow | satellite</span>
            <span>┄ Mud cell voltage | model, not measured</span>
          </div>
        </div>

        {/* the 72 */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Colour the cells by">
            {(
              [
                ['seen', 'What the satellite saw'],
                ['green', 'Greenness'],
                ['temp', 'Temperature'],
              ] as [Mode, string][]
            ).map(([m, label]) => (
              <button key={m} className="obs-btn obs-label" aria-pressed={mode === m} onClick={() => setMode(m)}>
                {label}
              </button>
            ))}
          </div>
          <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
            {mode === 'seen' && '■ usable look  ▨ looked, saw cloud or snow  □ no look'}
            {mode === 'green' && 'Darker = greener. Empty = no usable look.'}
            {mode === 'temp' && 'Darker = warmer (model). Dot = mean below 0 °C.'}
          </p>
        </div>
        <div className="mt-4 grid grid-cols-12 gap-1 md:grid-cols-[repeat(36,minmax(0,1fr))] md:gap-1.5" role="group" aria-label="The 72 microseasons">
          {cells.map(({ s, l, warm }) => {
            let bg = '#fff';
            let hatch = false;
            if (mode === 'seen') {
              if (l.inSpan) bg = 'var(--obs-ink)';
              else if (l.blocked) hatch = true;
            } else if (mode === 'green') {
              if (l.inSpan?.ndvi != null) bg = `rgba(11,11,11,${Math.max(0.08, Math.min(1, (l.inSpan.ndvi - 0.15) / 0.75))})`;
            } else bg = `rgba(11,11,11,${0.06 + warm * 0.94})`;
            return (
              <button
                key={s.id}
                className={`obs-cell ${hatch ? 'obs-hatch' : ''}`}
                style={hatch ? undefined : { background: bg }}
                aria-pressed={s.id === ko}
                aria-label={`Microseason ${s.id}, ${microseasons[s.id - 1].nameEn}, ${day(s.from)} to ${day(s.to)}`}
                title={`${s.id} · ${microseasons[s.id - 1].nameEn}`}
                onClick={() => setKo(s.id)}
              >
                {mode === 'temp' && s.tMean < 0 && <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" />}
              </button>
            );
          })}
        </div>
        <div className="obs-label mt-2 hidden grid-cols-2 md:grid" style={{ color: 'var(--obs-3)' }}>
          <span>1—36 spring, summer | face A of the object</span>
          <span className="text-right">face B | autumn, winter 37—72</span>
        </div>

        {/* the entry */}
        <div id="entry" className="mt-16 grid scroll-mt-20 grid-cols-12 items-end gap-6 border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }} aria-live="polite">
          <div className="col-span-12 md:col-span-8">
            <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
              Microseason {ko} of 72 | {day(span.from)} — {day(span.to, true)} | {p.name}
            </p>
            <h3 className="obs-title mt-3 text-[clamp(2.2rem,5vw,4.6rem)]">{ms.nameEn}</h3>
          </div>
          <div className="col-span-12 flex items-center gap-3 md:col-span-4 md:justify-end">
            <span className="mr-3 text-[clamp(1.4rem,2.2vw,2rem)]" lang="ja">
              {ms.nameJa}
            </span>
            <button className="obs-btn obs-label" onClick={() => step(-1)} aria-label="Previous microseason">
              ←
            </button>
            <button className="obs-btn obs-label" onClick={() => step(1)} aria-label="Next microseason">
              →
            </button>
          </div>
        </div>

        {/* the place itself, at three distances */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {(
            [
              ['Macro', '11 km', PICTURE_ROOT + view.picture.wide, `${p.name} from orbit, ${day(view.picture.day)}`, 'Sentinel-2, true colour. Contains modified Copernicus Sentinel data.', null, 'Measured'],
              ['Meso', '1.2 km', PICTURE_ROOT + view.picture.near, `${p.site}, ${day(view.picture.day)}`, `Sentinel-2 at 10 m. The coarse satellite sees a ${p.pixelM} m square of this as one number.`, null, 'Measured'],
              close
                ? ['Close', 'One organism', close.photo.url, `${close.photo.common ?? close.photo.name}, ${day(close.photo.on)}`, `${close.ko === ko ? 'Photographed in these five days' : `No shareable photograph in these five days; this is from microseason ${close.ko}`}, within 3 km. ${close.photo.credit}`, close.photo.page, 'Witnessed']
                : null,
            ] as ([string, string, string, string, string, string | null, string] | null)[]
          ).map(
            (c) =>
              c && (
                <figure key={c[0]}>
                  <div className="relative aspect-[4/3] overflow-hidden" style={{ borderRadius: 10, background: 'var(--obs-ink)' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c[2]} alt={c[3]} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                    <span className="obs-label absolute left-3 top-3 rounded-full px-2.5 py-1" style={{ background: c[6] === 'Measured' ? 'var(--obs-acid)' : '#fff', color: '#000' }}>
                      {c[0]} | {c[1]}
                    </span>
                    <span className="obs-label absolute bottom-3 right-3 rounded-full px-2.5 py-1" style={{ background: 'rgba(0,0,0,0.7)', color: '#fff' }}>
                      {c[6]}
                    </span>
                  </div>
                  <figcaption className="mt-3">
                    <p>{c[3]}</p>
                    <p className="obs-label mt-1" style={{ color: 'var(--obs-3)', textTransform: 'none' }}>
                      {c[4]}
                      {c[5] && (
                        <>
                          {' '}
                          <a href={c[5]} target="_blank" rel="noreferrer" className="underline">
                            Record
                          </a>
                        </>
                      )}
                    </p>
                  </figcaption>
                </figure>
              ),
          )}
        </div>
        <p className="obs-label mt-4" style={{ color: 'var(--obs-3)' }}>
          The fourth distance, micro, is inside a cell that does not exist yet. <a href="#scales" className="underline">See it drawn</a>
        </p>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {/* 1 from above */}
          <article className="obs-card">
            <p className="obs-label">01 | From above</p>
            <div className="mt-6">
              <Chip tone="solid">Measured | satellite</Chip>
              {look.inSpan ? (
                <>
                  <p className="mt-4 text-[2.6rem] leading-none tracking-[-0.03em] tabular-nums">{num(look.inSpan.ndvi as number, 2)}</p>
                  <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                    Greenness (NDVI, 0 to 1) on {day(look.inSpan.day as string)}. Quality: {RELIABILITY[look.inSpan.reliability].toLowerCase()}. One
                    pixel, {p.pixelM} m wide.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-4 text-[2.6rem] leading-none tracking-[-0.03em]" style={{ color: 'var(--obs-3)' }}>
                    No look
                  </p>
                  <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                    {look.blocked
                      ? `It looked on ${day(look.blocked.day as string)} and saw ${RELIABILITY[look.blocked.reliability].toLowerCase()}.`
                      : 'No usable pass of this pixel in these days.'}{' '}
                    {look.nearest &&
                      `Nearest: ${num(look.nearest.look.ndvi as number, 2)}, ${Math.abs(look.nearest.days)} day${Math.abs(look.nearest.days) === 1 ? '' : 's'} ${look.nearest.days < 0 ? 'before' : 'after'}.`}
                  </p>
                </>
              )}
              {annotate('satellite.pixel')}
            </div>
            <div className="mt-8">
              <Chip tone="solid">Measured | finer satellite</Chip>
              <p className="mt-4 text-[1.7rem] leading-none tracking-[-0.02em] tabular-nums" style={{ color: fineKo.ndvi === null ? 'var(--obs-3)' : undefined }}>
                {fineKo.ndvi === null ? 'No clear look' : num(fineKo.ndvi, 2)}
              </p>
              <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                Sentinel-2, 10 m pixels, averaged over the same {p.pixelM} m square. It passed {fineKo.passes} time{fineKo.passes === 1 ? '' : 's'} in these days and saw the
                ground {fineKo.clear === 0 ? 'on none of them' : `on ${fineKo.clear}`}. Over the year it got a clear look in {fineYear} of 72 microseasons; the coarse
                satellite's 16-day product in {coarseYear}.
              </p>
              {annotate('satellite.fine')}
            </div>
            <div className="mt-8">
              <Chip>Model | weather model</Chip>
              <div className="mt-3">
                <Row k="Air, mean" v={num(span.tMean)} unit="°C" />
                <Row k="Air, lowest" v={num(span.tMin)} unit="°C" />
                <Row k="Rain and snow" v={num(span.precip)} unit="mm" />
                <Row k="Snowfall" v={num(span.snow)} unit="cm" />
                <Row k="Cloud cover" v={String(span.cloud)} unit="%" />
              </div>
              <p className="obs-label mt-3" style={{ color: 'var(--obs-3)' }}>
                {p.model ? `${p.model.label} | ` : ''}Grid cell at {coord(p.modelGrid.lat, p.modelGrid.lon)}, about {p.model?.gridKm ?? 9} km wide
              </p>
              {p.model && (
                <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                  {p.model.note}
                </p>
              )}
              {annotate('model.weather')}
            </div>
          </article>

          {/* 2 from below */}
          <article className="obs-card">
            <p className="obs-label">02 | From below</p>
            <div className="mt-6">
              <Chip tone="ghost">Not measured</Chip>
              <p className="mt-4 text-[2.6rem] leading-none tracking-[-0.03em] tabular-nums" style={{ color: 'var(--obs-3)' }}>
                {num(volts, 2)} V
              </p>
              <p className="mt-2 tabular-nums" style={{ color: 'var(--obs-2)' }}>
                Somewhere between {num(voltRange.p05, 2)} and {num(voltRange.p95, 2)} V
              </p>
              <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                What a jar of {p.name} mud might read: bacteria on a buried electrode, giving a small voltage. A best guess from soil
                temperature alone, and the range nine answers in ten fall in. No jar has been built here.
              </p>
              <p className="obs-label mt-3" style={{ color: 'var(--obs-3)' }}>
                {V_PLATEAU} V at its best, 1.6 times less per 10 °C below 30 °C | ranges from published cells |{' '}
                <Link href="/methodology#cell" className="border-b">
                  Method
                </Link>
              </p>
              {annotate('model.voltage')}
            </div>
            <div className="mt-8">
              <Chip>Model | weather model</Chip>
              <div className="mt-3">
                <Row k={p.model ? 'Soil, 0 to 10 cm' : 'Soil, 0 to 7 cm'} v={num(span.soilT)} unit="°C" />
                <Row k="Soil water" v={num(span.soilM, 2)} unit="m³/m³" />
              </div>
              {annotate('model.soil')}
            </div>
            <div className="mt-8">
              <Chip>Model | soil map</Chip>
              <div className="mt-3">
                {(['sand', 'clay', 'soc', 'phh2o'] as const).map((k) => {
                  const d = ground.layers[k].depths[0];
                  const name = { sand: 'Sand', clay: 'Clay', soc: 'Organic carbon', phh2o: 'pH' }[k];
                  if (d.mean === null) return <Row key={k} k={name} v="Not mapped" />;
                  return <Row key={k} k={name} v={`${d.mean}`} unit={`${{ sand: '%', clay: '%', soc: 'g/kg', phh2o: '' }[k]} (${d.lo} to ${d.hi})`} />;
                })}
              </div>
              <p className="obs-label mt-3" style={{ color: 'var(--obs-3)' }}>
                Top 5 cm, SoilGrids, {ground.cellM} m cell | in brackets the map's own 5% to 95% range | the same all year
              </p>
              {ground.layers.sand.depths[0].mean === null && (
                <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                  The soil map makes no prediction for this cell: it leaves built-up and industrial ground blank.
                </p>
              )}
              {annotate('soil.map')}
            </div>
          </article>

          {/* 3 from here */}
          <article className="obs-card">
            <p className="obs-label">03 | From here</p>
            <div className="mt-6">
              <Chip tone="solid">Local knowledge | {isKyoto ? 'Japanese almanac' : 'from Japan'}</Chip>
              <p className="mt-4 text-[1.7rem] leading-[1.1] tracking-[-0.02em]">“{ms.nameEn}”</p>
              <p className="mt-3" style={{ color: 'var(--obs-2)' }}>
                {isKyoto ? 'Did it hold in Kyoto this year?' : `Written for Japan. Does it hold in ${p.name}?`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Your reading">
                {['Held', 'Did not', "Can't tell"].map((v) => (
                  <button key={v} className="obs-btn acid obs-label" aria-pressed={verdict === v} onClick={() => addNote('verdict', v)}>
                    {v}
                  </button>
                ))}
              </div>
              {verdict && (
                <p className="mt-3">
                  <Chip tone="acid">Interpretation | yours</Chip>
                </p>
              )}
            </div>
            <div className="mt-8">
              <Chip tone="solid">Witnessed | iNaturalist</Chip>
              <p className="mt-4 text-[1.7rem] leading-none tracking-[-0.02em] tabular-nums" style={{ color: seen.species ? undefined : 'var(--obs-3)' }}>
                {seen.species ? `${seen.species} kind${seen.species === 1 ? '' : 's'} of organism` : 'Nothing recorded'}
              </p>
              <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                {seen.species
                  ? `Recorded by people within 3 km in these five days, in ${seen.observations} records. Most often: ${seen.top.slice(0, 3).map((t) => t.common ?? t.name).join(', ')}.`
                  : 'Nobody shared a record within 3 km in these five days.'}{' '}
                Presence only: it follows where people walk.
              </p>
              {annotate('witnessed.species')}
            </div>
            {draft && (
              <div className="mt-8">
                <Chip>Local draft | 2025–26</Chip>
                <p className="mt-4 text-[1.7rem] leading-[1.1] tracking-[-0.02em]">“{draft.name}”</p>
                <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                  {draft.line}
                </p>
                <p className="obs-label mt-3" style={{ color: 'var(--obs-3)', textTransform: 'none' }}>
                  Rests on: {draft.basis}. Written for this site from one year&apos;s records; not yet reviewed by people who know the field.{' '}
                  <Link href={`/calendar#${slugOf(ms)}`} className="border-b">
                    All 72
                  </Link>
                </p>
              </div>
            )}
            <div className="mt-8">
              <Chip tone={localName ? 'acid' : 'ghost'}>{localName ? 'Local knowledge | yours' : draft ? 'Your name for it' : 'Not written yet'}</Chip>
              {localName && <p className="mt-4 text-[1.7rem] leading-[1.1] tracking-[-0.02em]">“{localName}”</p>}
              <form
                className="mt-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  addNote('name', draftName);
                  setDraftName('');
                }}
              >
                <label className="block" style={{ color: 'var(--obs-2)' }}>
                  {draft ? 'Propose another name for these five days' : `What would ${p.name} call these five days?`}
                  <input className="obs-input mt-1" value={draftName} onChange={(e) => setDraftName(e.target.value)} placeholder="First frost on the airfield" maxLength={80} />
                </label>
              </form>
            </div>
          </article>

          {/* 4 not seen */}
          <article className="obs-card" style={{ background: '#fff', border: '1px dashed var(--obs-ink)' }}>
            <p className="obs-label">04 | Not seen</p>
            <ul className="mt-6 space-y-3">
              {!look.inSpan && <li>The ground from orbit{look.blocked ? `: ${RELIABILITY[look.blocked.reliability].toLowerCase()} was in the way` : ''}.</li>}
              <li>Anything smaller than 10 m from orbit: one tree, a puddle, a jar.</li>
              <li>The soil itself. Its temperature and water are modelled, its texture mapped from profiles dug elsewhere; nobody put a probe in.</li>
              <li>Whatever nobody photographed. Records show presence, never absence.</li>
              <li>Life in the soil. No mud cell, no count, no sample.</li>
              {!localName &&
                (draft ? (
                  <li>What people who know the field would call these days. The name in column 03 is one reading of one year&apos;s records; nobody else has checked it.</li>
                ) : (
                  <li>What people in {p.name} noticed. No one has written this entry.</li>
                ))}
            </ul>
            <div className="mt-8">
              <Chip tone={watches.length ? 'acid' : 'ghost'}>Speculation{watches.length ? ' | yours' : ''}</Chip>
              {watches.map((w) => (
                <p key={w.at} className="mt-3">
                  {w.value}
                </p>
              ))}
              <form
                className="mt-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  addNote('watch', draftWatch);
                  setDraftWatch('');
                }}
              >
                <label className="block" style={{ color: 'var(--obs-2)' }}>
                  What should be watched here?
                  <input className="obs-input mt-1" value={draftWatch} onChange={(e) => setDraftWatch(e.target.value)} placeholder="When the skylarks start" maxLength={120} />
                </label>
              </form>
            </div>
          </article>
        </div>
      </section>

      {/* ── Your annotations ── */}
      <section className="px-5 pb-24 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
          <h2 className="obs-title text-[clamp(2rem,4.4vw,4rem)]">
            Your annotations
            <sup className="count">{notes.length}</sup>
          </h2>
          {notes.length > 0 && (
            <div className="flex gap-2">
              <a
                className="obs-btn obs-label"
                download="microseasons-annotations.json"
                href={`data:application/json;charset=utf-8,${encodeURIComponent(
                  JSON.stringify(
                    notes.map((n) => {
                      const src = SOURCES.find((x) => x.id === datum(n.target ?? '')?.source);
                      return { ...n, group: groupOf(n), review: 'unreviewed', source: src ? { id: src.id, citation: src.citation, doi: src.doi } : null };
                    }),
                    null,
                    2
                  )
                )}`}
              >
                Export JSON
              </a>
              <button className="obs-btn obs-label" onClick={() => save([])}>
                Clear
              </button>
            </div>
          )}
        </div>
        {notes.length === 0 ? (
          <p className="mt-8 max-w-[52ch] text-[clamp(1.05rem,1.5vw,1.35rem)] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
            Nothing yet. Annotate any measurement, model value or picture on this page, judge a borrowed season, name one of your own, or propose something to watch. Each is stored in this browser
            only, with its kind.
          </p>
        ) : (
          <>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Show notes about">
            {(['all', ...(Object.keys(GROUPS) as Group[])] as (Group | 'all')[]).map((gk) => {
              const count = gk === 'all' ? notes.length : notes.filter((n) => groupOf(n) === gk).length;
              if (gk !== 'all' && count === 0) return null;
              return (
                <button key={gk} className="obs-btn acid obs-label" aria-pressed={groupFilter === gk} onClick={() => setGroupFilter(gk)}>
                  {gk === 'all' ? 'All' : GROUPS[gk].label}
                  <sup className="ml-1">{count}</sup>
                </button>
              );
            })}
          </div>
          <ul className="mt-4">
            {[...notes].reverse().filter((n) => groupFilter === 'all' || groupOf(n) === groupFilter).map((n) => (
              <li key={`${n.at}${n.kind}`} className="grid grid-cols-12 items-baseline gap-4 border-b py-4" style={{ borderColor: 'var(--obs-line)' }}>
                <span className="col-span-12 md:col-span-3">
                  <Chip tone="acid">{GROUPS[groupOf(n)].label}</Chip>
                  {n.kind === 'datum' && n.stance && (
                    <span className="obs-label mt-2 block" style={{ color: 'var(--obs-2)' }}>
                      {STANCES[n.stance]} | not yet reviewed
                    </span>
                  )}
                </span>
                <button className="col-span-12 text-left text-[1.25rem] tracking-[-0.01em] md:col-span-6" onClick={() => { setPlace(n.place); setKo(n.ko); }}>
                  {n.kind === 'verdict' ? `“${microseasons[n.ko - 1].nameEn}”: ${n.value.toLowerCase()}` : n.value}
                  {n.kind === 'datum' && (
                    <span className="obs-label mt-1 block" style={{ color: 'var(--obs-2)' }}>
                      On: {datum(n.target ?? '')?.label}
                    </span>
                  )}
                </button>
                <span className="obs-label col-span-12 md:col-span-3 md:text-right" style={{ color: 'var(--obs-2)' }}>
                  {observatory.places[n.place].name} | microseason {n.ko}
                </span>
              </li>
            ))}
          </ul>
          </>
        )}
        <p className="obs-label mt-6 max-w-[80ch]" style={{ color: 'var(--obs-3)' }}>
          In the full observatory these would be public, signed and open to review, and would never be merged with instrument data.
        </p>
      </section>

      {/* ── How a note is reviewed: three examples ── */}
      <section id="review" className="scroll-mt-20 px-5 pb-24 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
          <h2 className="obs-title text-[clamp(2rem,4.4vw,4rem)]">How a note is reviewed</h2>
          <Link href="/methodology#review" className="obs-btn obs-label">
            Who reviews what →
          </Link>
        </div>
        <p className="mt-6 max-w-[62ch] text-[clamp(1.05rem,1.5vw,1.35rem)] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
          In the full observatory a note is public and signed, and moves through three states. It never changes the instrument data: a disputed
          number keeps its value, with the dispute shown beside it. The three notes below are examples written by the project to show the path.
          Nobody has reviewed them.
        </p>
        <ol className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-3">
          {(Object.keys(REVIEW) as (keyof typeof REVIEW)[]).map((k, i) => (
            <li key={k} className="border-t pt-4" style={{ borderColor: 'var(--obs-line)' }}>
              <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
                0{i + 1}
              </p>
              <p className="mt-2">
                <Chip tone={REVIEW[k].tone}>{REVIEW[k].label}</Chip>
              </p>
              <p className="mt-3 leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
                {REVIEW[k].what}
              </p>
            </li>
          ))}
        </ol>
        <ul className="mt-10">
          {EXAMPLE_NOTES.map((n) => (
            <li key={n.text} className="grid grid-cols-12 items-baseline gap-x-4 gap-y-3 border-b py-5" style={{ borderColor: 'var(--obs-line)' }}>
              <span className="col-span-12 flex flex-wrap gap-2 md:col-span-3">
                <Chip tone="ghost">Example</Chip>
                <Chip tone="acid">{GROUPS[n.group].label}</Chip>
              </span>
              <div className="col-span-12 min-w-0 md:col-span-6">
                <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
                  {n.who} | on: {n.on}
                </p>
                <p className="mt-1 text-[1.2rem] leading-[1.35] tracking-[-0.01em]">{n.text}</p>
                <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                  {n.how}
                </p>
              </div>
              <span className="col-span-12 flex flex-wrap items-center gap-2 md:col-span-3 md:justify-end">
                <Chip tone={REVIEW[n.review].tone}>{REVIEW[n.review].label}</Chip>
                <button
                  className="obs-label inline-flex min-h-[44px] items-center underline underline-offset-4"
                  onClick={() => {
                    setPlace(n.place);
                    setKo(n.ko);
                    document.getElementById('entry')?.scrollIntoView();
                  }}
                >
                  {observatory.places[n.place].name} | microseason {n.ko}
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <Analysis place={p} ko={ko} setKo={setKo} data={analysis[place]} />

      <Time placeKey={place} place={p} ko={ko} setKo={setKo} annotate={(target) => annotate(target)} />

      <Scales placeKey={place} place={p} ko={ko} annotate={(target) => annotate(target, true)} />

      {/* ── Scales ── */}
      <section className="px-5 pb-24 md:px-10">
        <h2 className="obs-title border-t pt-6 text-[clamp(2rem,4.4vw,4rem)]" style={{ borderColor: 'var(--obs-ink)' }}>
          Four ways of seeing
          <sup className="count">4</sup>
        </h2>
        <div className="mt-10 overflow-x-auto">
          <svg viewBox="0 0 1000 150" className="min-w-[680px] w-full" role="img" aria-label="A logarithmic ruler from 10 centimetres to 100 kilometres with four marks: a jar at 0.1 metres, a fine satellite pixel at 10 metres, the pixel used here at 232 metres, and a weather model cell at about 9 kilometres.">
            <line x1={20} x2={980} y1={90} y2={90} stroke="var(--obs-ink)" />
            {[0.1, 1, 10, 100, 1000, 10000, 100000].map((m, i) => (
              <g key={m}>
                <line x1={20 + i * 160} x2={20 + i * 160} y1={84} y2={96} stroke="var(--obs-ink)" />
                <text x={20 + i * 160} y={116} className="obs-label" fontSize={11} textAnchor={i === 0 ? 'start' : i === 6 ? 'end' : 'middle'} fill="var(--obs-2)">
                  {m < 1 ? '10 CM' : m < 1000 ? `${m} M` : `${m / 1000} KM`}
                </text>
              </g>
            ))}
            {(
              [
                [0.1, 0.1, 'A JAR OF MUD', true],
                [10, 10, 'FINE SATELLITE PIXEL', false],
                [232, 232, 'PIXEL USED HERE', false],
                [9000, 9000, 'MODEL CELL', false],
              ] as [number, number, string, boolean][]
            ).map(([a, b, label, planned]) => {
              const px = (m: number) => 20 + (Math.log10(m) + 1) * 160;
              return (
                <g key={label}>
                  <rect x={px(a) - 5} y={62} width={Math.max(10, px(b) - px(a) + 10)} height={22} rx={5} fill={planned ? '#fff' : 'var(--obs-acid)'} stroke="var(--obs-ink)" strokeDasharray={planned ? '3 3' : undefined} />
                  <text x={px(a) - 5} y={50} className="obs-label" fontSize={11} fill="var(--obs-ink)">
                    {label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="mt-8 grid grid-cols-1 md:grid-cols-4">
          {[
            ['Weather model', `About ${p.model?.gridKm ?? 9} km`, 'Every hour, everywhere', 'Model', 'In this prototype'],
            ['Satellite, coarse', '232 m', 'One best look per 16 days', 'Measured by instrument', 'In this prototype'],
            ['Satellite, fine', '10 m', `Every 2 to 5 days; clear in ${fineYear} of 72 microseasons`, 'Measured by instrument', 'In this prototype'],
            ['Jar and neighbour', '10 cm, and one person', 'Once per microseason', 'Measured, local knowledge', 'Planned'],
          ].map(([name, size, often, kind, status]) => (
            <div key={name} className="border-t py-5 md:border-l md:border-t-0 md:px-5 md:first:border-l-0 md:first:pl-0" style={{ borderColor: 'var(--obs-line)' }}>
              <p className="text-[1.35rem] tracking-[-0.02em]">{name}</p>
              <p className="mt-3">{size}</p>
              <p style={{ color: 'var(--obs-2)' }}>{often}</p>
              <p className="obs-label mt-4">{kind}</p>
              <p className="obs-label" style={{ color: 'var(--obs-3)' }}>
                {status}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Sources: the full list, with raw data for every place, is on the methodology page ── */}
      <section id="sources" className="px-5 pb-24 md:px-10">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
          <h2 className="obs-title text-[clamp(1.6rem,3vw,2.4rem)]">
            Sources
            <sup className="count">{SOURCES.length}</sup>
          </h2>
          <Link href="/methodology#sources" className="obs-btn obs-label">
            Every source, licence and raw data link →
          </Link>
        </div>
        <p className="mt-4 max-w-[60ch]" style={{ color: 'var(--obs-2)' }}>
          {SOURCES.map((src) => src.provider).filter((v, i, a) => a.indexOf(v) === i).join(' · ')}. Citations and licences checked on {sourcesFile.accessed}.
        </p>
      </section>

      {/* ── Colophon ── */}
      <footer className="px-5 py-12 md:px-10">
        <div className="obs-label grid grid-cols-12 gap-6" style={{ color: 'var(--obs-2)' }}>
          <p className="col-span-12 md:col-span-4">
            {status.working.short}: this page runs on open data.{' '}
            {status.design.label}: the mud cells and the installation, so nothing here is measured by the project. Model values are not
            measurements.{' '}
            <a className="border-b" href={REPO_URL}>
              Code and data
            </a>
          </p>
          <p className="col-span-12 md:col-span-5">
            Satellite: NASA MODIS MOD13Q1 v6.1, via the{' '}
            <a className="border-b" href="https://modis.ornl.gov/data/modis_webservice.html">
              ORNL DAAC subset service
            </a>
            . <a className="border-b" href="https://open-meteo.com/">
              Weather data by Open-Meteo.com
            </a>{' '}
            (CC BY 4.0; daily values averaged or summed per microseason). Europe terrain data produced using Copernicus data and information
            funded by the European Union, EU-DEM layers; global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Season
            names: the Japanese 72 kō. Full citations under{' '}
            <a className="border-b" href="#sources">
              Sources
            </a>
            .
          </p>
          <p className="col-span-12 md:col-span-3 md:text-right">
            <Link href="/" className="border-b">
              Microseasons
            </Link>{' '}
            | 七十二候
          </p>
        </div>
      </footer>
    </div>
  );
}
