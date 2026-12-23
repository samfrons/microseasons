'use client';

/**
 * The observatory as one screen. Choose a place, a year and a microseason;
 * the wheel, the readout and the lanes of evidence all answer to the same
 * three choices. Nothing scrolls on a desktop.
 *
 * Every figure carries what kind of thing it is: Measured, Witnessed,
 * Reconstructed, Inferred or Projected. Where no record reaches, it says so.
 */
import dynamic from 'next/dynamic';
import { AnimatePresence, motion, useReducedMotion as useStill } from 'framer-motion';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { usePlace } from './usePlace';
import { microseasons } from '@/data/microseasons';
import { ACID, FONT_MONO, FONT_TITLE, INK, INK_2, INK_3, LINE, SOFT } from '@/lib/design';
import type { DeepPlace, Lane } from '@/lib/deeptime';
import { observatory } from '@/lib/observatory';
import { describeRecipe, panelRecipes, type HallLayout, type LitMode } from '@/lib/hall';
import ModelFrame from '@/components/Model/ModelFrame';
import { describeSuccession, succession } from '@/lib/succession';
import { PARTS, part } from '@/lib/twin/fabrication';
import { PartCard } from '@/components/Schematics/PartCard';
import { PanelSlider } from './PanelSlider';
import PanelDetail from './PanelDetail';
import { dateRange } from '@/lib/seasons';
import { sized } from '@/lib/img';
import { CLOSED, detailSegments, type PanelDetail as OpenDetail } from '@/lib/panelAddress';

// ModelFrame shows a still while the hall loads, and fetches it early when the page is idle.
const loadHall = () => import('./Hall');
const Hall = dynamic(() => import('./Hall'), { ssr: false });
// The same panel model the schematics page uses, for taking one panel apart in place.
const loadPanel = () => import('@/components/Schematics/PanelModel');
const PanelModel = dynamic(() => import('@/components/Schematics/PanelModel'), { ssr: false });
// One panel on its own, with its oak base and small screen: what the stage shows once a panel is opened.
const SeasonPanel = dynamic(() => import('./SeasonPanel'), { ssr: false });
// The long records are fetched once a panel is opened or the year wheel shown; the closed cover needs none of them.
type Records = typeof import('./instrumentRecords');
let recordsCache: Records | null = null;
const loadRecords = () => import('./instrumentRecords').then((r) => (recordsCache = r));
/** The last year any record or projection reaches; the year box allows up to here before the records arrive. */
const Y1 = 2044;
const ALL_PARTS = PARTS.map((p) => p.id);

// Marl and Wainscott have no long record of a seasonal sign, so the instrument does not offer them.
const PLACES: DeepPlace[] = ['berlin', 'leipzig', 'kyoto'];
const Y0 = 801;
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' };
/** The same button on the dark stage. */
const darkPill = (on: boolean): CSSProperties => ({ ...mono, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 44, border: '1px solid #fff', borderRadius: 999, padding: '7px 12px', transition: 'background .25s, color .25s', background: on ? ACID : 'rgba(0,0,0,0.55)', color: on ? INK : '#fff', cursor: 'pointer', whiteSpace: 'nowrap' });
type View = HallLayout | 'wheel';
const pill = (on: boolean): CSSProperties => ({ ...mono, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, minWidth: 44, border: `1px solid ${INK}`, borderRadius: 999, padding: '5px 11px', transition: 'background .25s, color .25s', background: on ? ACID : '#fff', color: INK, cursor: 'pointer' });
type Kind = 'Measured' | 'Witnessed' | 'Reconstructed' | 'Inferred' | 'Projected';
const chip = (k: Kind): CSSProperties => ({ ...mono, fontSize: 9, border: `1px solid ${INK}`, borderRadius: 999, padding: '1px 6px', marginLeft: 6, background: k === 'Measured' || k === 'Witnessed' ? INK : '#fff', color: k === 'Measured' || k === 'Witnessed' ? '#fff' : INK, whiteSpace: 'nowrap' });

/** The time axis is stretched towards the present: a third each for 801 to 1500, 1500 to 1900, and 1900 on. */
function axis(y1: number) {
  const knots: [number, number][] = [[Y0, 0], [1500, 0.3], [1900, 0.6], [y1, 1]];
  const x = (year: number) => {
    const y = Math.max(Y0, Math.min(y1, year));
    for (let i = 1; i < knots.length; i++) if (y <= knots[i][0]) return knots[i - 1][1] + ((y - knots[i - 1][0]) / (knots[i][0] - knots[i - 1][0])) * (knots[i][1] - knots[i - 1][1]);
    return 1;
  };
  const year = (f: number) => {
    const t = Math.max(0, Math.min(1, f));
    for (let i = 1; i < knots.length; i++) if (t <= knots[i][1]) return Math.round(knots[i - 1][0] + ((t - knots[i - 1][1]) / (knots[i][1] - knots[i - 1][1])) * (knots[i][0] - knots[i - 1][0]));
    return y1;
  };
  return { x, year };
}

function lanesFor(rec: Records, place: DeepPlace): Lane[] {
  const { history, CHERRY, CEU, blackthorn } = rec;
  const h = history[place];
  const out: Lane[] = [];
  if (place === 'kyoto') out.push({ key: 'sign', label: 'Cherry diaries', from: CHERRY[0], to: CHERRY[1], broken: true });
  else {
    // From documents until 1759, from instruments after: the readout says which.
    out.push({ key: 'documents', label: 'Central Europe temperature', from: CEU.from, to: CEU.to });
    out.push({ key: 'sign', label: 'Blackthorn reports', from: blackthorn[place].from, to: blackthorn[place].to });
  }
  out.push({ key: 'station', label: `Station, ${h.station.name}`, from: h.from, to: h.to });
  out.push({ key: 'satellite', label: 'Satellite greenness', from: h.green.from, to: h.to });
  out.push({ key: 'people', label: 'Species sightings', from: h.records.from, to: h.to });
  if (h.future.to > h.to) out.push({ key: 'models', label: 'Climate models', from: h.to + 1, to: h.future.to });
  return out;
}

const warm = (a: number) => {
  const t = Math.max(-1, Math.min(1, a / 5));
  const k = Math.abs(t);
  const c = t < 0 ? [96, 140, 196] : [214, 120, 60];
  return `rgb(${c.map((v) => Math.round(38 + (v - 38) * (0.25 + 0.75 * k))).join(',')})`;
};

function wedge(i: number, r0: number, r1: number) {
  const a0 = ((i + 0.06) / 72) * 2 * Math.PI - Math.PI / 2;
  const a1 = ((i + 0.94) / 72) * 2 * Math.PI - Math.PI / 2;
  const p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  return `M${p(r0, a0)} L${p(r1, a0)} A${r1} ${r1} 0 0 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`;
}
/** Angle of a day of the year on the wheel, which starts at 4 February at the top. */
const angleOfDoy = (doy: number) => (((doy - 35 + 365) % 365) / 365) * 2 * Math.PI - Math.PI / 2;

interface InstrumentProps {
  /** True when this is the opening of the observatory page rather than a page of its own. */
  embedded?: boolean;
  /** When given, the microseason and place are held by the page around it, so the entries below follow. */
  ko?: number;
  onKo?: (ko: number) => void;
  place?: string;
  onPlace?: (place: DeepPlace) => void;
  /** Microseasons the visitor has written on, for lighting the hall by them. */
  written?: number[];
  /** True on the homepage, where the essay and the entries are not below: the links to them, and the extra switches, are left out. */
  home?: boolean;
  /** The long records, when the page has them already (the Instrument's own page); otherwise they are fetched when needed. */
  records?: Records;
  /** What the address asks to have open: a panel and how it is shown. A new object re-applies it (Back, Forward). */
  detail?: OpenDetail;
  /** Told whenever what is open changes, so the page can keep the address on it. */
  onDetail?: (d: OpenDetail) => void;
}


export function Instrument({ embedded = false, ko: koIn, onKo, place: placeIn, onPlace, written, home = false, records, detail: asked, onDetail }: InstrumentProps = {}) {
  const [placeOwn, setPlaceOwn] = usePlace<DeepPlace>();
  const place = placeIn && (PLACES as string[]).includes(placeIn) ? (placeIn as DeepPlace) : placeOwn;
  const setPlace = (k: DeepPlace) => {
    setPlaceOwn(k);
    onPlace?.(k);
  };
  const [year, setYear] = useState(embedded ? 2025 : 1812);
  const [koOwn, setKoOwn] = useState(14);
  const ko = koIn ?? koOwn;
  const setKo = (v: number | ((k: number) => number)) => {
    const n = typeof v === 'function' ? v(ko) : v;
    setKoOwn(n);
    onKo?.(n);
  };
  // The stage shows the hall hung one of two ways, or the year as a flat ring.
  const [view, setView] = useState<View>('rings');
  const [layout, setLayout] = useState<HallLayout>('rings');
  const [lit, setLit] = useState<LitMode>('all');
  const [walking, setWalking] = useState(!!asked?.open);
  // The stage can show one panel pulled apart in place of the hall.
  const [apart, setApart] = useState(asked?.open ? asked.show === 'apart' : false);
  const [explode, setExplode] = useState(0.55);
  const [cut, setCut] = useState(false);
  const [balloons, setBalloons] = useState(true);
  const [sel, setSel] = useState<string | null>(asked?.open ? asked.part : null);
  const chosen = sel ? part(sel) : null;
  // On the observatory's opening the hall stands alone; the records, the details and the timeline open when a panel is clicked.
  const [open, setOpen] = useState(asked ? asked.open || !embedded : !embedded);
  // What the details card shows. The season comes first; the panel and the long record are a click away.
  const [tab, setTab] = useState<'season' | 'time'>(asked?.open ? asked.tab : 'season');
  // An opened panel is shown on its own; the visitor can ask to see it where it hangs instead.
  const [inHall, setInHall] = useState(asked?.open ? asked.show === 'hall' : false);
  const [drawing, setDrawing] = useState(asked?.open ? asked.show === 'drawing' : false);
  const panelRef = useRef<HTMLElement>(null);
  // A new tab or a new panel starts at the top of the card, not wherever the last one was scrolled to.
  const asideRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (asideRef.current) asideRef.current.scrollTop = 0;
  }, [tab, ko]);
  const takeApart = () => setApart(true);
  // One way out of an opened panel, back to the hall as it was: the Back button, the cross, or the Escape key.
  const rootRef = useRef<HTMLDivElement>(null);
  const closePanel = useCallback(() => {
    // On a phone the details lie below the stage: come back up to it rather than be left where the page collapses.
    const el = rootRef.current;
    if (el && el.getBoundingClientRect().top < -4) el.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setOpen(false);
    setWalking(false);
    setApart(false);
    setInHall(false);
    setDrawing(false);
    setTab('season');
  }, []);
  useEffect(() => {
    if (!open || !embedded) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Escape first closes the Display menu if it is open, and only then the panel.
      const menu = rootRef.current?.querySelector('details.obs-display[open]');
      if (menu) menu.removeAttribute('open');
      else closePanel();
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, embedded, closePanel]);
  // Opening a panel first walks the camera up to it in the hall; only once it has arrived does the panel on its own take over.
  const [arrived, setArrived] = useState(!!asked?.open);
  const wantSolo = open && embedded && view !== 'wheel' && !apart && !inHall;
  useEffect(() => {
    if (!open) return setArrived(false);
    if (!wantSolo || arrived) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = window.setTimeout(() => setArrived(true), still ? 0 : 2400);
    return () => window.clearTimeout(id);
  }, [open, wantSolo, arrived]);
  const solo = wantSolo && arrived;

  // Tell the page what is open, so the address follows each click.
  const shown: OpenDetail = useMemo(
    () => (open && embedded ? { open: true, show: apart ? 'apart' : inHall ? 'hall' : drawing ? 'drawing' : 'own', part: apart ? sel : null, tab } : CLOSED),
    [open, embedded, apart, inHall, drawing, sel, tab]
  );
  const shownKey = detailSegments(shown).join('/');
  useEffect(() => {
    onDetail?.(shown);
    // shownKey stands for shown; onDetail is a state setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownKey]);
  // Open what the address asks for when Back or Forward changes it. On first load the states above already hold it.
  const firstAsk = useRef(asked);
  useEffect(() => {
    if (!asked || asked === firstAsk.current) return;
    if (!asked.open) return closePanel();
    setOpen(true);
    // The year wheel has no address of its own: leave it for the hall, or the panel asked for would stay hidden behind it.
    setView((v) => (v === 'wheel' ? layout : v));
    setWalking(true);
    setArrived(true);
    setApart(asked.show === 'apart');
    setInHall(asked.show === 'hall');
    setDrawing(asked.show === 'drawing');
    setSel(asked.part);
    setTab(asked.tab);
    // layout is read as it stands when the address changes; a change of layout alone must not re-apply the address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, closePanel]);
  // The columns' contents are loaded the first time a panel is opened, and kept, so they can slide away and back.
  const [everOpen, setEverOpen] = useState(!embedded || !!asked?.open);
  useEffect(() => {
    if (open) setEverOpen(true);
  }, [open]);
  // A click anywhere else closes the Display menu.
  useEffect(() => {
    const away = (e: PointerEvent) => {
      rootRef.current?.querySelectorAll('details.obs-display[open]').forEach((d) => !d.contains(e.target as Node) && d.removeAttribute('open'));
    };
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
  }, []);
  // Once reached, the single panel stays loaded while its details are open, so going to another view and back does not load it again.
  const panelUp = open && embedded && view !== 'wheel' && arrived;
  // The hall stays loaded under whatever lies over it, but stops drawing.
  const hallCovered = solo || apart;
  const still = useStill();
  const fade = { duration: still ? 0 : 0.6, ease: [0.2, 0.7, 0.2, 1] as [number, number, number, number] };
  // The words beside the panel ease in when the panel, the tab or the view changes.
  const leftBody = useRef<HTMLDivElement>(null);
  const rightBody = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (still || !open) return;
    for (const el of [leftBody.current, rightBody.current]) el?.animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'ease-out' });
  }, [ko, tab, apart, place, open, still]);
  const choose = (v: View) => {
    setView(v);
    if (v !== 'wheel') setLayout(v);
    // Asked for while one panel fills the stage: show the hall, where the change can be seen.
    if (v !== 'wheel' && solo) {
      setInHall(true);
      setWalking(true);
    }
  };
  const light = (v: LitMode) => {
    setLit(v);
    if (solo) {
      setInHall(true);
      setWalking(true);
    }
  };
  const [off, setOff] = useState<Set<Lane['key']>>(new Set());
  // A panel in the hall links here with its place, year and microseason.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const pl = q.get('place');
    const k = Number(q.get('ko'));
    const y = Number(q.get('year'));
    if (pl && (PLACES as string[]).includes(pl)) setPlace(pl as DeepPlace);
    if (q.get('ko') && Number.isInteger(k) && k >= 1 && k <= 72) setKo(k);
    if (q.get('year') && Number.isInteger(y) && y >= 801 && y <= 2044) setYear(y);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [recLoaded, setRecLoaded] = useState<Records | null>(recordsCache);
  const rec = records ?? recLoaded;
  const wantRecords = everOpen || view === 'wheel';
  const fetchRecords = useCallback(() => {
    if (!rec) loadRecords().then(setRecLoaded, () => {});
  }, [rec]);
  useEffect(() => {
    if (wantRecords) fetchRecords();
  }, [wantRecords, fetchRecords]);
  // Everything below that reads the records is shown only once they have arrived (each use is behind `rec`).
  const { CEU, asSeasons, ceuAt, dateOfDoy, monthOfKo, PICTURE_ROOT, witnessed, berlinSeasons } = rec ?? ({} as Records);
  const h = rec?.history[place] as Records['history'][DeepPlace];
  const y1 = rec ? Math.max(...PLACES.map((k) => Math.max(rec.history[k].to, rec.history[k].future.to))) : Y1;
  const ax = useMemo(() => axis(y1), [y1]);
  const lanes = useMemo(() => (rec ? lanesFor(rec, place) : []), [rec, place]);
  const ms = microseasons[ko - 1];
  const sign = useMemo(() => rec?.signFor(place, year), [rec, place, year]) as ReturnType<Records['signFor']>;
  const m = useMemo(() => (rec ? rec.moment(h, ko, year) : null), [rec, h, ko, year]) as ReturnType<Records['moment']>;
  const recipes = useMemo(() => panelRecipes(observatory.places[place]), [place]);
  const su = succession[ko - 1];
  // What the finer satellite saw in these days, and the picture nearest to them.
  const seen = useMemo(() => rec?.ringPanels(place), [rec, place])?.[ko - 1] as ReturnType<Records['ringPanels']>[number];
  const pictures = useMemo(() => rec?.pictureFiles(place) ?? [], [rec, place]);
  const dm = (iso: string) => `${+iso.slice(8, 10)}.${+iso.slice(5, 7)}.`;
  const cover = embedded && !open;
  // On a phone the closed cover is stacked: the words at the top, the hall in a clear band of its own, the panel controls below.
  // The band is the gap left between the two blocks, so nothing can lie over the hall; the blocks are measured and the hall layer is inset by them.
  const [phone, setPhone] = useState(false);
  const [band, setBand] = useState<{ top: number; bottom: number; h: number } | null>(null);
  const [bandOn, setBandOn] = useState(false);
  const coverRef = useRef<HTMLDivElement>(null);
  const coverTop = useRef<HTMLDivElement>(null);
  const coverBottom = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  const stacked = cover && phone;
  useLayoutEffect(() => {
    if (!stacked) return;
    const measure = () => {
      const root = coverRef.current, top = coverTop.current, bottom = coverBottom.current;
      if (!root || !top || !bottom) return;
      const cs = getComputedStyle(top.parentElement ?? root);
      const w = root.clientWidth;
      const h = Math.round(Math.min(w * 0.7, 340));
      const next = { top: Math.round(parseFloat(cs.paddingTop) + top.offsetHeight + 8), bottom: Math.round(parseFloat(cs.paddingBottom) + bottom.offsetHeight + 8), h };
      setBand((b) => (b && b.top === next.top && b.bottom === next.bottom && b.h === next.h ? b : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    [coverRef.current, coverTop.current, coverBottom.current].forEach((el) => el && ro.observe(el));
    const raf = requestAnimationFrame(() => setBandOn(true));
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [stacked, place, ko, view]);
  const inset = stacked && band ? band : null;
  // Who was seen in these days, and how often the satellite saw the ground.
  const seenBy = rec?.witnessedIn(place, ko);
  const topSeen = seenBy?.top.find((t) => t.common) ?? seenBy?.top[0];
  const seenYear = observatory.places[place].spans[ko - 1].from.slice(0, 4);
  const narrow = open && embedded && view !== 'wheel' && !apart && !inHall;
  const grouped = open && embedded && view !== 'wheel';
  const displayMenu = (style: CSSProperties) => (
    <details className="obs-display" style={style}>
      <summary style={{ ...darkPill(false), display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, listStyle: 'none' }}>Display ▾</summary>
      {/* A choice closes the menu, so the change it made can be seen. */}
      <div onClick={(e) => (e.target as HTMLElement).closest('button') && e.currentTarget.closest('details')?.removeAttribute('open')} style={{ ...(grouped ? { position: 'absolute', left: 0, top: 44, zIndex: 6, width: 'max-content', maxWidth: '100%', pointerEvents: 'auto' } : {}), marginTop: 6, padding: 10, borderRadius: 12, background: '#0b0b0b', border: '1px solid #333', display: 'grid', gap: 8 }}>
        <div role="group" aria-label="Show the year as" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <span style={{ ...mono, color: '#9a9a9a', width: '100%' }}>Hang the panels as</span>
          {([['rings', 'Three rings'], ['serpentine', 'Serpentine'], ...(home ? [] : [['wheel', 'Year wheel']])] as [View, string][]).map(([v, label]) => (
            <button key={v} style={{ ...darkPill(view === v), minHeight: 44 }} aria-pressed={view === v} onClick={() => choose(v)}>{label}</button>
          ))}
        </div>
        {view !== 'wheel' && !home && (
          <div role="group" aria-label="Light the panels by" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span style={{ ...mono, color: '#9a9a9a', width: '100%' }}>Light the panels by</span>
            {([['all', 'Every panel'], ['seen', 'What the satellite saw'], ...(written ? [['yours', 'What you wrote']] : [])] as [LitMode, string][]).map(([v, label]) => (
              <button key={v} style={{ ...darkPill(lit === v), minHeight: 44 }} aria-pressed={lit === v} onClick={() => light(v)}>{label}</button>
            ))}
          </div>
        )}
      </div>
    </details>
  );
  const month = rec ? monthOfKo(ko) : 0;
  const ceu = !rec || place === 'kyoto' ? null : ceuAt(year, month);
  const show = (k: Lane['key']) => !off.has(k);

  // One colour for each of the 72 seasons of the chosen year, where anything was measured or projected.
  const ring = useMemo(() => (rec ? Array.from({ length: 72 }, (_, i) => rec.moment(h, i + 1, year)) : []), [rec, h, year]);
  const coloured = ring.some((r) => r.anomaly !== null);

  const track = useRef<HTMLDivElement>(null);
  const seek = useCallback(
    (e: RPointerEvent) => {
      const r = track.current?.getBoundingClientRect();
      if (r) setYear(ax.year((e.clientX - r.left) / r.width));
    },
    [ax]
  );
  const toggle = (k: Lane['key']) => setOff((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const days = sign?.days ?? null;
  const kindOfSign: Kind | null = sign?.kind === 'observed' ? 'Witnessed' : sign?.kind === 'window' ? 'Reconstructed' : sign?.kind === 'inferred' ? 'Inferred' : null;
  const stageNote = !rec ? '' :
    m.kind === 'measured' ? `${year}: measured at ${h.station.name}` : m.kind === 'projected' ? `${year}: projected by ${h.future.models} climate models` : sign.kind === 'none' && !ceu ? `${year}: no record reaches this year here` : `${year}: before any instrument here`;

  const Row = ({ k, v, kind, none }: { k: string; v?: string; kind?: Kind; none?: string }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline', padding: '7px 0', borderBottom: `1px solid ${LINE}` }}>
      <span>{k}</span>
      {v ? (
        <span style={{ textAlign: 'right' }}>
          {v}
          {kind && <span style={chip(kind)}>{kind}</span>}
        </span>
      ) : (
        <span style={{ color: INK_3, textAlign: 'right' }}>{none}</span>
      )}
    </div>
  );

  return (
    <div ref={rootRef} onPointerDownCapture={fetchRecords} id={embedded ? 'hall' : undefined} className={`obs lg:h-[100svh] ${phone && embedded && bandOn ? 'transition-[min-height] duration-500 motion-reduce:transition-none' : ''}`} style={{ minHeight: stacked && band ? 0 : '100svh', display: 'flex', flexDirection: 'column', background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
      {/* Room for the site header, which is fixed over the top of every page. */}
      <div aria-hidden className={`shrink-0 transition-[height] duration-500 motion-reduce:transition-none ${cover ? 'h-0' : 'h-16 lg:h-20'}`} style={{ background: embedded ? '#0b0b0b' : undefined }} />
      {/* The header, the columns and the timeline slide open when a panel is opened and away when it is closed, so the hall is never jolted. */}
      <div className="grid shrink-0 transition-[grid-template-rows] duration-500 motion-reduce:transition-none" style={{ gridTemplateRows: cover ? '0fr' : '1fr' }} aria-hidden={cover} {...(cover ? ({ inert: '' } as object) : {})}>
      <header style={{ minHeight: 0, overflow: 'hidden', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '10px 16px', borderTop: cover ? 0 : `1px solid ${LINE}`, borderBottom: cover ? 0 : `1px solid ${LINE}`, paddingBlock: cover ? 0 : 10, transition: 'padding .5s' }}>
        {embedded ? (
          /* On a phone the site's own bar already carries the name; the room goes to the place and year instead. */
          <h1 className="sr-only sm:not-sr-only" style={{ fontSize: 19, letterSpacing: '-0.02em', margin: 0, marginRight: 6, lineHeight: 1.1 }}>Microseasons Observatory</h1>
        ) : (
          <Link href="/observatory" style={{ ...mono, marginRight: 6 }}>Microseasons Observatory</Link>
        )}
        <span className="hidden sm:inline" style={{ ...mono, color: INK_2 }}>{embedded ? 'A year you can walk between' : 'Instrument'}</span>
        <span className="hidden sm:block" style={{ flex: 1 }} />
        {PLACES.map((k) => (
          <button key={k} style={pill(place === k)} aria-pressed={place === k} onClick={() => setPlace(k)}>
            {observatory.places[k].name}
          </button>
        ))}
        <span style={{ display: open ? 'inline-flex' : 'none', alignItems: 'center', gap: 4, marginLeft: 8 }}>
          <button style={pill(false)} onClick={() => setYear((y) => Math.max(Y0, y - 1))} aria-label="One year earlier">−</button>
          <label style={{ ...mono, display: 'inline-flex', alignItems: 'center', gap: 6, border: `1px solid ${INK}`, borderRadius: 999, padding: '3px 10px' }}>
            Year
            <input type="number" min={Y0} max={y1} value={year} onChange={(e) => setYear(Math.max(Y0, Math.min(y1, +e.target.value || Y0)))} style={{ ...mono, fontSize: 12, width: 52, border: 0, outline: 'none', background: 'transparent', color: INK }} />
          </label>
          <button style={pill(false)} onClick={() => setYear((y) => Math.min(y1, y + 1))} aria-label="One year later">+</button>
        </span>
        {home ? null : embedded ? <a href="#thesis" style={pill(false)}>The long read ↓</a> : <Link href="/observatory" style={pill(false)}>The long read</Link>}
      </header>
      </div>

      {/* Side by side on a wide screen. With one panel on the stage the stage is narrow and the columns take the room; it widens again for the hall. */}
      <div className="grid flex-1 grid-cols-1 lg:flex lg:flex-row" style={{ minHeight: 0 }}>
        {/* Left of the panel: the season it stands for, and the same days through the centuries. */}
        <aside ref={asideRef} className={`order-2 min-w-0 lg:order-none lg:block lg:shrink-0 lg:overflow-x-hidden lg:transition-[flex-basis,flex-grow,opacity] lg:duration-500 motion-reduce:transition-none ${open ? `block lg:basis-[300px] xl:basis-[340px] ${narrow ? 'xl:grow' : 'lg:grow-0'}` : 'hidden lg:grow-0 lg:basis-0 lg:opacity-0'}`} aria-hidden={!open} {...(open ? {} : ({ inert: '' } as object))} aria-label={`Panel ${ko}: ${ms.nameEn}`} style={{ minHeight: 0, borderRight: open ? `1px solid ${LINE}` : 0, borderBottom: `1px solid ${LINE}`, fontSize: 14, overflowY: 'auto' }}>
          {/* Held at its full width while the column slides, so the words do not re-wrap on the way. */}
          <div className="lg:min-w-[300px] xl:min-w-[340px]">
          {everOpen && rec && (<>
          <div style={{ padding: '14px 16px 0', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <p style={{ ...mono, color: INK_2, margin: 0 }}>
                  Panel {ko} of 72 · {dateRange(ms)}
                </p>
                <h2 style={{ fontSize: 24, fontWeight: 400, letterSpacing: '-0.02em', margin: '4px 0 0', lineHeight: 1.1 }}>{ms.nameEn}</h2>
              </div>
              <span style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button style={{ ...pill(false), minWidth: 44, minHeight: 44 }} onClick={() => setKo((k) => ((k + 70) % 72) + 1)} aria-label="Previous panel">←</button>
                <button style={{ ...pill(false), minWidth: 44, minHeight: 44 }} onClick={() => setKo((k) => (k % 72) + 1)} aria-label="Next panel">→</button>
                {embedded && (
                  <button style={{ ...pill(false), minWidth: 44, minHeight: 44 }} aria-label="Close the details" onClick={closePanel}>
                    ×
                  </button>
                )}
              </span>
            </div>
            <div role="tablist" aria-label="Details" style={{ display: 'flex', gap: 0, marginTop: 12, borderBottom: `1px solid ${INK}` }}>
              {([['season', 'This season'], ['time', 'Through time']] as ['season' | 'time', string][]).map(([k, label]) => (
                <button
                  key={k}
                  role="tab"
                  id={`tab-${k}`}
                  aria-selected={tab === k}
                  aria-controls={`tabpanel-${k}`}
                  onClick={() => setTab(k)}
                  style={{ ...mono, flex: 1, minHeight: 44, border: 0, borderBottom: `3px solid ${tab === k ? INK : 'transparent'}`, marginBottom: -1, background: 'transparent', color: tab === k ? INK : INK_2, cursor: 'pointer', whiteSpace: 'nowrap' }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div ref={leftBody} role="tabpanel" id={`tabpanel-${tab}`} aria-labelledby={`tab-${tab}`} style={{ padding: '14px 16px 18px' }}>
          {tab === 'season' && (
            <>
              {/* Three readings for these days, each saying what kind of thing it is. */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                {(
                  [
                    ['Air', m.temp !== null ? `${m.temp.toFixed(1)}°` : '—', m.kind === 'projected' ? 'Projected' : 'Measured', m.anomaly !== null ? `${m.anomaly > 0 ? '+' : '−'}${Math.abs(m.anomaly).toFixed(1)}° vs 1961–90` : `${year}`],
                    ['Greenness', seen.ndvi !== null ? seen.ndvi.toFixed(2) : '—', 'Measured', seen.clear === 0 ? 'ground hidden' : `${seen.clear} clear look${seen.clear === 1 ? '' : 's'}`],
                    ['Sightings', m.records !== null ? String(m.records) : '—', 'Witnessed', `species, ${year}`],
                  ] as [string, string, Kind, string][]
                ).map(([k, v, kind, sub]) => (
                  <div key={k} style={{ background: SOFT, borderRadius: 12, padding: '10px 10px 9px', minWidth: 0 }}>
                    <p style={{ ...mono, fontSize: 9.5, color: INK_2, margin: 0 }}>{k}</p>
                    <p style={{ fontSize: 26, letterSpacing: '-0.03em', margin: '4px 0 2px', lineHeight: 1 }} className="tabular-nums">{v}</p>
                    <p style={{ ...mono, fontSize: 9, margin: 0, color: INK_2, textTransform: 'none', letterSpacing: '.02em', overflowWrap: 'anywhere' }}>{sub}</p>
                    <span style={{ ...chip(kind), marginLeft: 0, marginTop: 6, display: 'inline-block' }}>{kind}</span>
                  </div>
                ))}
              </div>

              {place === 'berlin' && (
                <div style={{ marginTop: 14, padding: '12px 0', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
                  <p style={{ ...mono, color: INK_2, margin: 0 }}>
                    Berlin’s microseason<span style={chip('Inferred')}>Interpretation</span>
                  </p>
                  <p style={{ fontSize: 18, letterSpacing: '-0.02em', margin: '6px 0 2px', lineHeight: 1.2 }}>{berlinSeasons[ko - 1].name}</p>
                  <p style={{ margin: 0, color: INK_2, lineHeight: 1.45 }}>{berlinSeasons[ko - 1].line}</p>
                </div>
              )}

              <div style={{ marginTop: 14, paddingTop: 12, borderTop: place === 'berlin' ? undefined : `1px solid ${LINE}` }}>
                <p style={{ ...mono, color: INK_2, margin: 0 }}>The Japanese calendar says</p>
                <p style={{ margin: '6px 0 0', lineHeight: 1.5 }}>{ms.description}</p>
              </div>

              <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${LINE}` }}>
                <p style={{ ...mono, color: INK_2, margin: 0 }}>
                  Who was seen<span style={chip('Witnessed')}>Witnessed</span>
                </p>
                <p style={{ margin: '6px 0 0', lineHeight: 1.5 }}>
                  {seenBy && seenBy.species > 0 && topSeen ? (
                    <>
                      In these days of {seenYear}, people recorded {seenBy.species} species within {witnessed[place].radiusKm} km of the site. Seen most often: {topSeen.common ?? topSeen.name}
                      {topSeen.common ? <> <i>{topSeen.name}</i></> : null}, {topSeen.count === 1 ? 'once' : `${topSeen.count} times`}.
                    </>
                  ) : (
                    <>Nobody recorded a species within {witnessed[place].radiusKm} km of the site in these days of {seenYear}. An empty record is a result too.</>
                  )}
                </p>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 14, paddingTop: 12, borderTop: `1px solid ${LINE}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...sized(PICTURE_ROOT + pictures[seen.picture], '96px')} alt={`${observatory.places[place].name} from orbit on ${dm(seen.pictureDay)}`} loading="lazy" decoding="async" style={{ flex: '0 0 96px', width: 96, height: 96, objectFit: 'cover', borderRadius: 8, opacity: seen.clear === 0 ? 0.45 : 1 }} />
                <div style={{ minWidth: 0 }}>
                  <p style={{ ...mono, color: INK_2, margin: 0 }}>
                    On the glass, from orbit<span style={chip('Measured')}>Measured</span>
                  </p>
                  <p style={{ margin: '4px 0 0', color: INK_2, lineHeight: 1.45 }}>
                    The Sentinel-2 satellite passed {seen.passes} {seen.passes === 1 ? 'time' : 'times'} in these days and saw the ground {seen.clear === 0 ? 'in none of them' : `${seen.clear} ${seen.clear === 1 ? 'time' : 'times'}`}
                    {seen.ndvi !== null ? `; greenness ${seen.ndvi.toFixed(2)}` : ''}. {seen.pictureWithin ? `The picture was ${seen.pictureText}.` : `The picture beside this is not from these days: it is the nearest of the four kept for this place, ${seen.pictureText}.`}
                  </p>
                </div>
              </div>

              {lit !== 'all' && view !== 'wheel' && (
                <p style={{ margin: '12px 0 0', lineHeight: 1.45 }}>
                  {lit === 'seen'
                    ? seen.clear > 0
                      ? `In the hall this panel is lit: the satellite saw this ground ${seen.clear === 1 ? 'once' : `${seen.clear} times`} in these days.`
                      : seen.passes > 0
                        ? 'In the hall this panel is faint: the satellite looked and the ground was hidden each time.'
                        : 'In the hall this panel is dark: no satellite passed over in these days.'
                    : (written ?? []).includes(ko)
                      ? 'In the hall this panel is lit: you wrote on this one.'
                      : 'In the hall this panel stays dark until someone here writes on it.'}
                </p>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>
                {embedded && !home && (
                  <a href="#instrument" style={{ ...pill(true), display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 16px', textDecoration: 'none' }}>Read the full entry ↓</a>
                )}
                {home && (
                  <Link href={`/observatory?place=${place}&ko=${ko}`} style={{ ...pill(true), display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 16px', textDecoration: 'none' }}>Open this panel in the Observatory →</Link>
                )}
                <button className="lg:hidden" style={{ ...pill(false), minHeight: 44, padding: '0 16px' }} onClick={() => panelRef.current?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })}>What the panel is made of ↓</button>
                <button style={{ ...pill(false), minHeight: 44, padding: '0 16px' }} onClick={() => setTab('time')}>These days through time</button>
              </div>
            </>
          )}

          {tab === 'time' && (
            <>
              <p style={{ margin: '0 0 10px', color: INK_2, lineHeight: 1.5 }}>
                Pick a year with the timeline at the foot of the page, or the year box at the top. Records for {observatory.places[place].name} reach back to {Math.min(...lanes.map((l) => l.from))}{h.future.to > h.to ? ` and climate models run to ${h.future.to}` : ''}.
              </p>
          {show('station') && <Row k="Temperature" v={m.temp !== null ? `${m.temp.toFixed(1)} °C` : undefined} kind={m.kind === 'projected' ? 'Projected' : 'Measured'} none={`none before ${h.from}`} />}
          {show('station') && m.anomaly !== null && <Row k="Against 1961–90" v={`${m.anomaly > 0 ? '+' : '−'}${Math.abs(m.anomaly).toFixed(1)} °C`} />}
          {place !== 'kyoto' && show('documents') && (
            <Row k={`${MONTH[month]}, Central Europe`} v={ceu ? `${ceu.anom > 0 ? '+' : '−'}${Math.abs(ceu.anom).toFixed(1)} °C${ceu.se !== null ? ` ± ${(2 * ceu.se).toFixed(1)}` : ''}` : undefined} kind={ceu?.kind === 'documents' ? 'Reconstructed' : 'Measured'} none={year < CEU.from ? `none before ${CEU.from}` : `ends ${CEU.to}`} />
          )}
          {show('satellite') && <Row k="Greenness (NDVI)" v={m.green === 'hidden' ? 'ground hidden' : m.green !== null ? m.green.toFixed(2) : undefined} kind="Measured" none={year < h.green.from ? `none before ${h.green.from}` : 'no look in these days'} />}
          {show('people') && <Row k="Species sightings" v={m.records !== null ? String(m.records) : undefined} kind="Witnessed" none={year < h.records.from ? `none before ${h.records.from}` : 'none'} />}

          {show('sign') && (
            <div style={{ background: SOFT, borderRadius: 14, padding: 12, marginTop: 12 }}>
              <p style={{ ...mono, color: INK_2, margin: 0 }}>
                {sign.name}
                {kindOfSign && <span style={chip(kindOfSign)}>{kindOfSign}</span>}
              </p>
              {sign.doy !== null && days !== null ? (
                <>
                  <p style={{ fontSize: 30, letterSpacing: '-0.03em', margin: '6px 0 2px', lineHeight: 1 }}>
                    {Math.abs(days) < 0.5 ? 'Same day as now' : `${Math.abs(Math.round(days))} days ${days > 0 ? 'later' : 'earlier'}`}
                  </p>
                  <p style={{ margin: '0 0 6px', color: INK_2 }}>
                    {dateOfDoy(sign.doy)}
                    {sign.spread !== null ? ` ± ${Math.round(sign.spread)} days` : ''}, in season {sign.ko}. Now ({sign.now.span[0]}–{String(sign.now.span[1]).slice(-2)}): {dateOfDoy(sign.now.doy)}, season {sign.now.ko}. That is {Math.abs(asSeasons(days)).toFixed(1)} microseasons{sign.spread !== null ? `, give or take ${asSeasons(sign.spread).toFixed(1)}` : ''}.
                  </p>
                  <button style={pill(false)} onClick={() => sign.ko && setKo(sign.ko)}>Go to season {sign.ko}</button>
                </>
              ) : (
                <p style={{ fontSize: 19, letterSpacing: '-0.02em', margin: '6px 0 4px' }}>Nothing to go on</p>
              )}
              <p style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', lineHeight: 1.55, color: INK_2, margin: '8px 0 0' }}>{sign.note}</p>
            </div>
          )}
          <p style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', lineHeight: 1.55, color: INK_2, marginTop: 10 }}>
            One sign is one sign. It says when {place === 'kyoto' ? 'cherry flowered' : 'blackthorn flowered'}, not how the other 71 seasons moved.
          </p>
              <div style={{ marginTop: 18, paddingTop: 12, borderTop: `1px solid ${INK}` }}>
          <p style={{ ...mono, color: INK_2, margin: '0 0 8px' }}>Records for {observatory.places[place].name}</p>
          {lanes.map((l) => {
            const there = year >= l.from && year <= l.to;
            return (
              <button key={l.key} onClick={() => toggle(l.key)} aria-pressed={show(l.key)} style={{ display: 'flex', width: '100%', minHeight: 44, justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '6px 0', border: 0, borderBottom: `1px solid ${LINE}`, background: 'transparent', textAlign: 'left', cursor: 'pointer', color: there ? INK : INK_3, fontSize: 13.5 }}>
                <span style={{ minWidth: 0 }}>{l.label}</span>
                <span style={{ ...mono, fontSize: 9, border: `1px solid ${there ? INK : INK_3}`, borderRadius: 999, padding: '1px 6px', background: show(l.key) && there ? ACID : '#fff', whiteSpace: 'nowrap' }}>{!there ? `${l.from}–${l.to > 2030 ? l.to : String(l.to).slice(-2)}` : show(l.key) ? 'on' : 'off'}</span>
              </button>
            );
          })}
          <p style={{ ...mono, color: INK_2, textTransform: 'none', letterSpacing: '.02em', lineHeight: 1.6, marginTop: 12 }}>Grey rows hold nothing for {year}; the tag gives the years they cover. Change the year at the top, or on the timeline at the foot of the page.</p>
              </div>

            </>
          )}
          </div>
          </>)}
          </div>
        </aside>

        {/* stage */}
        <section className={`order-1 min-w-0 lg:order-none lg:min-h-0 lg:grow lg:basis-0 ${phone && !bandOn ? '' : 'transition-[min-height,flex-basis,flex-grow]'} duration-500 motion-reduce:transition-none ${open ? `min-h-[62svh] ${narrow ? 'xl:grow-0 xl:basis-[560px]' : ''}` : 'min-h-[100svh]'}`} style={{ ...(inset ? { minHeight: inset.top + inset.h + inset.bottom } : {}), position: 'relative', background: '#0b0b0b', color: '#fff', overflow: 'hidden', borderBottom: `1px solid ${LINE}` }}>
          <style>{'@keyframes ms-fade{from{opacity:0}to{opacity:1}}.ms-fade{animation:ms-fade .5s ease both}@media(prefers-reduced-motion:reduce){.ms-fade{animation:none}}'}</style>
          {/* The hall is always underneath. The single panel, its drawing and the panel taken apart fade in over it and out again, so no change of view cuts. */}
          <AnimatePresence initial={false}>
          {view !== 'wheel' && (
            <motion.div key="hall" data-hero-hall className={bandOn ? 'transition-[top,bottom] duration-500 motion-reduce:transition-none' : ''} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.45 }} style={{ position: 'absolute', left: 0, right: 0, top: inset ? inset.top : 0, bottom: inset ? inset.bottom : 0 }}>
            <ModelFrame preload={loadHall} paused={hallCovered} priority={embedded} poster="/images/models/hall.jpg" posterPortrait="/images/models/hall-portrait.jpg" alt="A dark hall with 72 glass panels hung in three rings, each a cell of algae above patterned mud, with visitors standing among them" style={{ position: 'absolute', inset: 0 }}>
              {(api) => (
                <Hall
                  {...api}
                  place={observatory.places[place]}
                  ko={ko}
                  mode={lit}
                  written={written ?? []}
                  walking={walking}
                  layout={layout}
                  onPick={(id) => {
                    // A click walks up to the panel; its details fill the column beside the hall.
                    setKo(id);
                    setWalking(true);
                    setOpen(true);
                  }}
                />
              )}
            </ModelFrame>
            </motion.div>
          )}
          </AnimatePresence>
          <AnimatePresence>
            {panelUp && (
              <motion.div
                key="panel"
                initial={{ opacity: 0, scale: still ? 1 : 1.12 }}
                animate={{ opacity: solo ? 1 : 0, scale: solo || still ? 1 : 1.05 }}
                exit={{ opacity: 0, scale: still ? 1 : 1.05 }}
                transition={fade}
                style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: solo ? 'auto' : 'none' }}
                aria-hidden={!solo}
                {...(solo ? {} : ({ inert: '' } as object))}
              >
                <SeasonPanel place={place} ko={ko} paused={!solo || drawing} frame={{ top: 108, bottom: 50 }} style={{ position: 'absolute', inset: 0 }} />
                <AnimatePresence>
                  {drawing && (
                    <motion.div key="drawing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.45 }} style={{ position: 'absolute', inset: 0 }}>
                      <SeasonPanel place={place} ko={ko} drawing style={{ position: 'absolute', inset: 0, padding: '112px 12px 76px' }} />
                    </motion.div>
                  )}
                </AnimatePresence>
                {!drawing && (<span className="hidden sm:inline" style={{ ...mono, fontSize: 9.5, position: 'absolute', right: 14, bottom: 64, zIndex: 3, color: INK, background: 'rgba(255,255,255,0.85)', borderRadius: 999, padding: '4px 9px', pointerEvents: 'none' }}>Design model, not built | drag to turn</span>)}
              </motion.div>
            )}
          </AnimatePresence>
          {!embedded && apart && (
            <button style={{ ...darkPill(false), minHeight: 44, position: 'absolute', left: 12, top: 10, zIndex: 4 }} onClick={() => setApart(false)}>← Back to the hall</button>
          )}
          {grouped && (
            <div className="ms-fade" style={{ position: 'absolute', left: 12, right: 12, top: 10, zIndex: 4, display: 'grid', gap: 6, pointerEvents: 'none' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, pointerEvents: 'auto', width: 'fit-content', maxWidth: '100%' }}>
                <button style={{ ...darkPill(false), minHeight: 44, background: '#fff', color: INK, borderColor: INK }} onClick={closePanel}>← Back to all 72</button>
                {displayMenu({})}
              </div>
              {/* One joined switch that always fits on one line; shorter words on a phone. */}
              <div role="group" aria-label="Show the panel" style={{ display: 'flex', pointerEvents: 'auto', width: 'fit-content', maxWidth: '100%', border: '1px solid #fff', borderRadius: 999, background: 'rgba(0,0,0,0.6)', padding: 2, gap: 2 }}>
                {(
                  [
                    ['On its own', 'Model', !apart && !inHall && !drawing, () => { setApart(false); setInHall(false); setDrawing(false); }],
                    ['Drawing', 'Drawing', !apart && !inHall && drawing, () => { setApart(false); setInHall(false); setDrawing(true); }],
                    ['Taken apart', 'Parts', apart, () => { setInHall(false); setApart(true); }],
                    ['In the hall', 'Hall', inHall && !apart, () => { setApart(false); setInHall(true); setWalking(true); }],
                  ] as [string, string, boolean, () => void][]
                ).map(([label, short, on, go]) => (
                  <button key={label} className="px-[9px] sm:px-[13px]" style={{ ...darkPill(on), border: 0, background: on ? ACID : 'transparent', minHeight: 40, minWidth: 0, flex: '1 1 auto', paddingBlock: 0 }} aria-pressed={on} aria-label={label} onClick={go}>
                    <span className="sm:hidden">{short}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <AnimatePresence>
          {apart && view !== 'wheel' && (
            <motion.div key="apart" initial={{ opacity: 0, scale: still ? 1 : 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: still ? 1 : 0.97 }} transition={fade} style={{ position: 'absolute', inset: 0, zIndex: 2, display: 'flex', flexDirection: 'column', gap: 8, padding: `${embedded ? 112 : 56}px 10px 10px`, background: '#0b0b0b' }}>
              {/* The model is drawn for a pale ground, so it keeps a light stage inside the dark section. */}
              <div style={{ position: 'relative', flex: '1 1 0', minHeight: 0, borderRadius: 14, overflow: 'hidden', background: 'radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f1f2ee 70%, #e6e8e2 100%)' }}>
                <ModelFrame preload={loadPanel} poster="/images/models/panel-apart.jpg" alt="One panel pulled apart into its parts" style={{ position: 'absolute', inset: 0 }}>
                  {(api) => <PanelModel {...api} present={ALL_PARTS} explode={explode} cut={cut} selected={sel} onSelect={setSel} balloons={balloons} />}
                </ModelFrame>
                <div style={{ position: 'absolute', left: 10, right: 10, bottom: 10, display: 'flex', justifyContent: 'flex-end', pointerEvents: 'none' }}>
                  <span style={{ ...mono, fontSize: 9.5, color: INK, background: 'rgba(255,255,255,0.85)', borderRadius: 999, padding: '4px 9px', textAlign: 'right' }}>Panel {ko} taken apart | design model, not built</span>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <label style={{ ...mono, display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 220px', minWidth: 0, minHeight: 44, color: '#fff' }}>
                  Assembled
                  <input type="range" min={0} max={1} step={0.01} value={explode} onChange={(e) => setExplode(+e.target.value)} aria-label="Pull the panel apart" style={{ flex: 1, minWidth: 0, width: '100%', minHeight: 44, accentColor: ACID }} />
                  Apart
                </label>
                <button style={{ ...darkPill(cut), minHeight: 44 }} aria-pressed={cut} onClick={() => setCut((c) => !c)}>Cut in half</button>
                <button style={{ ...darkPill(balloons), minHeight: 44 }} aria-pressed={balloons} onClick={() => setBalloons((b) => !b)}>Numbers</button>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
          <AnimatePresence initial={false}>
          {cover && (
            <motion.div key="cover" ref={coverRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.4 }} style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none' }}>
              {/* Keeps the words readable when a lit panel sits behind them. */}
              {inset ? (
                <>
                  <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: inset.top, height: 28, zIndex: 1, pointerEvents: 'none', background: 'linear-gradient(to bottom, #0b0b0b, rgba(11,11,11,0))' }} />
                  <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: inset.bottom, height: 28, zIndex: 1, pointerEvents: 'none', background: 'linear-gradient(to top, #0b0b0b, rgba(11,11,11,0))' }} />
                </>
              ) : (
              <div aria-hidden style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none', background: 'linear-gradient(to bottom, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 54%, rgba(0,0,0,0.88) 100%)' }} />
              )}
              <div className="p-5 pt-20 md:p-10 md:pt-24 lg:pt-28" style={{ position: 'absolute', inset: 0, zIndex: 2, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', pointerEvents: 'none' }}>
                <div ref={coverTop} data-hero-top className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p style={{ ...mono, margin: 0 }}>Microseasons Observatory | installation, concept render | {observatory.places[place].name}</p>
                    <h1 className="text-[clamp(2.2rem,5.6vw,5.4rem)]" style={{ letterSpacing: '-0.035em', lineHeight: 0.98, margin: '12px 0 0', fontWeight: 400 }}>
                      A year you can
                      <br />
                      walk between.
                    </h1>
                  </div>
                  <div className="flex flex-col gap-2 md:items-end" style={{ pointerEvents: 'auto' }}>
                    <div role="group" aria-label="Show the year as" className="flex flex-wrap gap-1.5 md:justify-end">
                      {/* The homepage offers the two ways the panels hang; the flat year wheel stays on the Observatory page. */}
                      {([['rings', 'Three rings'], ['serpentine', 'Serpentine'], ...(home ? [] : [['wheel', 'Year wheel']])] as [View, string][]).map(([v, label]) => (
                    <button key={v} style={darkPill(view === v)} aria-pressed={view === v} onClick={() => choose(v)}>{label}</button>
                  ))}
                    </div>
                    {view !== 'wheel' && !home && (
                      <div role="group" aria-label="Light the panels by" className="hidden flex-wrap gap-1.5 sm:flex md:justify-end">
                        {([['all', 'Every panel'], ['seen', 'What the satellite saw'], ...(written ? [['yours', 'What you wrote']] : [])] as [LitMode, string][]).map(([v, label]) => (
                    <button key={v} style={darkPill(lit === v)} aria-pressed={lit === v} onClick={() => setLit(v)}>{label}</button>
                  ))}
                      </div>
                    )}
                    <div role="group" aria-label="Place" className="flex flex-wrap gap-1.5 md:justify-end">
                      {PLACES.map((k) => (
                        <button key={k} style={darkPill(place === k)} aria-pressed={place === k} onClick={() => setPlace(k)}>{observatory.places[k].name}</button>
                      ))}
                    </div>
                  </div>
                </div>
                <div ref={coverBottom} className="grid grid-cols-12 items-end gap-x-4 gap-y-4 lg:gap-x-8">
                  <div className="col-span-12 min-w-0 md:col-span-7" aria-live="polite">
                    <p style={{ ...mono, margin: 0 }}>
                      Panel {ko} of 72 · {dateRange(ms)}
                    </p>
                    <p className="text-[clamp(1.5rem,2.8vw,2.6rem)]" style={{ letterSpacing: '-0.03em', lineHeight: 1.05, margin: '8px 0 0' }}>{ms.nameEn}</p>
                    <p className="hidden sm:block" style={{ margin: '8px 0 0', maxWidth: '52ch', color: '#b5b5b5', lineHeight: 1.45 }}>
                      {describeSuccession(su)} {describeRecipe(recipes[ko - 1])}
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16, pointerEvents: 'auto' }}>
                      <button style={darkPill(false)} onClick={() => setKo((k) => ((k + 70) % 72) + 1)} aria-label="Previous panel">←</button>
                      <button style={darkPill(false)} onClick={() => setKo((k) => (k % 72) + 1)} aria-label="Next panel">→</button>
                      {view !== 'wheel' && !home && <button style={darkPill(false)} onClick={() => setWalking((w) => !w)}>{walking ? 'Step back' : 'Walk up'}</button>}
                      <button style={darkPill(true)} onClick={() => { setOpen(true); if (view !== 'wheel') setWalking(true); }}>Open this panel →</button>
                      {!home && <a href="#thesis" style={{ ...darkPill(false), textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>The long read ↓</a>}
                    </div>
                    {view !== 'wheel' && (
                      <div style={{ marginTop: 14, pointerEvents: 'auto' }}>
                        <PanelSlider ko={ko} onKo={setKo} />
                      </div>
                    )}
                  </div>
                  <p className="col-span-12 hidden md:col-span-5 md:block" style={{ ...mono, margin: 0, color: '#8a8a8a', textAlign: 'right', lineHeight: 1.7 }}>
                    Click a panel to walk up and open its details. Drag to look round.
                    <br />
                    The light is a mains backlight. The algae and mud are alive; the light is not theirs.
                    <br />
                    Each panel&apos;s texture is drawn from that microseason&apos;s modelled weather. Its colours follow the organisms proposed to lead those days: a design proposal, not a measured succession.
                    <br />
                    72 panels, 55 by 86 cm, in 24 solar terms of three. 72 visitors for scale. The installation is not built yet.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
          {!cover && !apart && (
            <>
          {!grouped && displayMenu({ position: 'absolute', left: 14, top: 12, zIndex: 3, maxWidth: 'calc(100% - 28px)' })}
          {view !== 'wheel' && (
            <div className={`ms-fade ${solo ? 'bottom-[10px]' : open ? 'bottom-[66px]' : 'bottom-[112px] md:bottom-[66px]'}`} style={{ position: 'absolute', left: 14, right: 14, zIndex: 2, transition: 'bottom .5s' }}>
              <PanelSlider ko={ko} onKo={setKo} />
            </div>
          )}
          {view !== 'wheel' && !solo && (
            <div className="ms-fade" style={{ position: 'absolute', left: 14, right: 14, bottom: 12, zIndex: 2, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', pointerEvents: 'none' }}>
              <span style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
                {!open && <button style={darkPill(false)} onClick={() => setKo((k) => ((k + 70) % 72) + 1)} aria-label="Previous panel">←</button>}
                {!open && <button style={darkPill(false)} onClick={() => setKo((k) => (k % 72) + 1)} aria-label="Next panel">→</button>}
                <button style={darkPill(false)} onClick={() => setWalking((w) => !w)}>{walking ? 'Step back' : 'Walk up'}</button>
              </span>
              {open ? (
                <span className="hidden xl:block" style={{ ...mono, color: '#8a8a8a', textAlign: 'right' }}>Concept render | installation not built yet</span>
              ) : (
                <span style={{ ...mono, color: '#d0d0d0', textAlign: 'right', pointerEvents: 'auto', display: 'inline-flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'flex-end' }}>
                  <span aria-live="polite">Panel {ko} | {ms.nameEn}</span>
                  <button style={darkPill(false)} onClick={() => setOpen(true)}>Open its details</button>
                </span>
              )}
            </div>
          )}
            </>
          )}
          {view === 'wheel' && rec && (
            <>
          <svg className="ms-fade" viewBox="-130 -130 260 260" style={{ position: 'absolute', inset: '48px 0 34px 0', width: '100%', height: 'calc(100% - 82px)' }} role="img" aria-label={`The 72 microseasons of ${year} in ${observatory.places[place].name}`}>
            {ring.map((r, i) => {
              const on = i + 1 === ko;
              const fill = show('station') && r.anomaly !== null ? warm(r.anomaly) : '#1d1d1d';
              return (
                <path key={i} d={wedge(i, 78, on ? 108 : 102)} fill={fill} stroke={on ? ACID : r.kind === 'projected' ? '#777' : 'none'} strokeWidth={on ? 1.6 : 0.5} strokeDasharray={!on && r.kind === 'projected' ? '1.5 1.5' : undefined} style={{ cursor: 'pointer' }} onClick={() => setKo(i + 1)}>
                  <title>{`${i + 1}. ${microseasons[i].nameEn}`}</title>
                </path>
              );
            })}
            {/* the sign: where it falls now, and where it fell then */}
            {show('sign') && (() => {
              const tick = (doy: number, colour: string, r0: number, r1: number, w: number) => {
                const a = angleOfDoy(doy);
                return <line x1={r0 * Math.cos(a)} y1={r0 * Math.sin(a)} x2={r1 * Math.cos(a)} y2={r1 * Math.sin(a)} stroke={colour} strokeWidth={w} />;
              };
              const arc = (d0: number, d1: number, r: number) => {
                const a0 = angleOfDoy(Math.min(d0, d1));
                const a1 = angleOfDoy(Math.max(d0, d1));
                return `M${r * Math.cos(a0)} ${r * Math.sin(a0)} A${r} ${r} 0 0 1 ${r * Math.cos(a1)} ${r * Math.sin(a1)}`;
              };
              return (
                <g>
                  {sign.doy !== null && sign.spread !== null && <path d={arc(sign.doy - sign.spread, sign.doy + sign.spread, 117)} fill="none" stroke={ACID} strokeOpacity={0.35} strokeWidth={5} />}
                  {sign.doy !== null && <path d={arc(sign.now.doy, sign.doy, 117)} fill="none" stroke="#fff" strokeWidth={0.6} strokeDasharray="1.5 1.5" />}
                  {tick(sign.now.doy, '#fff', 110, 124, 1)}
                  {sign.doy !== null && tick(sign.doy, ACID, 108, 126, 2)}
                </g>
              );
            })()}
            <text textAnchor="middle" y={-6} fill="#fff" style={{ fontFamily: FONT_TITLE, fontSize: 34, letterSpacing: '-0.04em' }}>{year}</text>
            <text textAnchor="middle" y={12} fill="#9a9a9a" style={{ fontFamily: FONT_MONO, fontSize: 5.2, letterSpacing: '.08em' }}>{observatory.places[place].name.toUpperCase()}</text>
            {!coloured && <text textAnchor="middle" y={26} fill="#9a9a9a" style={{ fontFamily: FONT_MONO, fontSize: 4.6, letterSpacing: '.06em' }}>NO DAILY RECORD: RING LEFT DARK</text>}
          </svg>
          <span style={{ ...mono, position: 'absolute', left: 14, bottom: 12, color: m.kind === 'measured' ? '#fff' : ACID }}>{stageNote}</span>
          <span className="hidden md:flex" style={{ ...mono, position: 'absolute', right: 14, bottom: 12, alignItems: 'center', gap: 6 }}>
            <i style={{ width: 10, height: 10, background: warm(-5), display: 'inline-block' }} />colder
            <i style={{ width: 10, height: 10, background: warm(5), display: 'inline-block', marginLeft: 6 }} />warmer than 1961–90
          </span>
          <span className="top-[52px]" style={{ ...mono, position: 'absolute', right: 14, textAlign: 'right' }}>
            <i style={{ width: 10, height: 2, background: '#fff', display: 'inline-block', verticalAlign: 'middle', marginRight: 5 }} />now
            <i style={{ width: 10, height: 3, background: ACID, display: 'inline-block', verticalAlign: 'middle', margin: '0 5px 0 10px' }} />{year}
          </span>
            </>
          )}
        </section>

        {/* Right of the panel: what it is made of. */}
        <aside ref={panelRef} className={`order-3 min-w-0 lg:order-none lg:block lg:shrink-0 lg:overflow-x-hidden lg:transition-[flex-basis,flex-grow,opacity] lg:duration-500 motion-reduce:transition-none ${open ? `block lg:basis-[340px] xl:basis-[400px] ${narrow ? 'xl:grow' : 'lg:grow-0'}` : 'hidden lg:grow-0 lg:basis-0 lg:opacity-0'}`} aria-hidden={!open} {...(open ? {} : ({ inert: '' } as object))} aria-label={`Panel ${ko}: what it is made of`} style={{ minHeight: 0, borderLeft: open ? `1px solid ${LINE}` : 0, borderBottom: `1px solid ${LINE}`, fontSize: 14, overflowY: 'auto', scrollMarginTop: 80 }}>
          <div className="lg:min-w-[340px] xl:min-w-[400px]">
          {everOpen && rec && (<>
          <div style={{ padding: '14px 16px 12px', borderBottom: `1px solid ${LINE}`, position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
            <p style={{ ...mono, color: INK_2, margin: 0 }}>Panel {ko} of 72 · concept, nothing built</p>
            <h2 style={{ fontSize: 22, fontWeight: 400, letterSpacing: '-0.02em', margin: '4px 0 0', lineHeight: 1.15 }}>{apart ? 'The parts of the panel' : 'What the panel is made of'}</h2>
          </div>
          <div ref={rightBody} style={{ padding: '14px 16px 18px' }}>
          {apart ? (

            <div style={{ marginTop: 10 }}>
              {chosen ? (
                <PartCard chosen={chosen} stepHref="/installation#build" />
              ) : (
                <p style={{ ...mono, color: INK_2, margin: '0 0 12px', textTransform: 'none', letterSpacing: '.02em' }}>Click a part or a number on the model.</p>
              )}
              <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: `1px solid ${INK}` }} aria-label="Parts list">
                {PARTS.map((p) => {
                  const on = sel === p.id;
                  return (
                    <li key={p.id}>
                      <button onClick={() => setSel(on ? null : p.id)} aria-pressed={on} style={{ display: 'grid', gridTemplateColumns: '26px minmax(0,1fr) auto', gap: 8, width: '100%', minHeight: 36, textAlign: 'left', padding: '5px 6px', border: 0, borderBottom: `1px solid ${LINE}`, background: on ? ACID : 'transparent', color: INK, cursor: 'pointer', alignItems: 'baseline', fontSize: 13 }}>
                        <span style={mono}>{String(p.n).padStart(2, '0')}</span>
                        <span style={{ overflowWrap: 'anywhere' }}>{p.name}</span>
                        <span style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', fontSize: 9.5, color: on ? INK : INK_2, textAlign: 'right', maxWidth: 120, overflowWrap: 'anywhere' }}>{p.material}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : (
            <PanelDetail
              su={su}
              recipe={recipes[ko - 1]}
              span={observatory.places[place].spans[ko - 1]}
              place={place}
              placeName={observatory.places[place].name}
              describe={`${describeSuccession(su)} ${describeRecipe(recipes[ko - 1])}`}
              greenMeasured={seen.greenMeasured}
              canTakeApart={view !== 'wheel'}
              onTakeApart={(id) => {
                setSel(id ?? null);
                takeApart();
              }}
            />
          )}

          </div>
          </>)}
          </div>
        </aside>
      </div>

      {/* evidence */}
      {/* The timeline lies along the foot whenever a panel is open, whichever tab is showing. */}
      <div className="grid shrink-0 transition-[grid-template-rows] duration-500 motion-reduce:transition-none" style={{ gridTemplateRows: open ? '1fr' : '0fr' }} aria-hidden={!open} {...(open ? {} : ({ inert: '' } as object))}>
      <footer style={{ minHeight: 0, overflow: 'hidden', padding: open ? '10px 16px 12px' : '0 16px', transition: 'padding .5s' }}>
        <p style={{ ...mono, color: INK_2, margin: '0 0 6px' }}>What exists, by year | drag to choose | the scale opens up at 1500 and again at 1900</p>
        {rec && (
        <div className="grid grid-cols-[120px_1fr] md:grid-cols-[190px_1fr]" style={{ columnGap: 8 }}>
          <div>
            {lanes.map((l) => (
              <div key={l.key} style={{ ...mono, height: 15, lineHeight: '15px', color: show(l.key) ? INK : INK_3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.label}</div>
            ))}
          </div>
          <div ref={track} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seek(e); }} onPointerMove={(e) => e.buttons === 1 && seek(e)} style={{ position: 'relative', cursor: 'ew-resize', touchAction: 'none' }} role="slider" aria-label="Year" aria-valuemin={Y0} aria-valuemax={y1} aria-valuenow={year} tabIndex={0} onKeyDown={(e) => { if (e.key === 'ArrowLeft') setYear((y) => Math.max(Y0, y - (e.shiftKey ? 10 : 1))); if (e.key === 'ArrowRight') setYear((y) => Math.min(y1, y + (e.shiftKey ? 10 : 1))); }}>
            {lanes.map((l) => (
              <div key={l.key} style={{ position: 'relative', height: 15 }}>
                <div
                  style={{
                    position: 'absolute', top: 3, height: 9, borderRadius: 3, left: `${ax.x(l.from) * 100}%`, width: `${Math.max(0.4, (ax.x(l.to) - ax.x(l.from)) * 100)}%`, opacity: show(l.key) ? 1 : 0.25,
                    background: l.broken ? `repeating-linear-gradient(90deg, ${INK} 0 5px, transparent 5px 7px)` : l.key === 'documents' ? INK_2 : l.key === 'models' ? 'transparent' : l.key === 'satellite' ? ACID : INK,
                    border: l.key === 'models' ? `1px dashed ${INK}` : l.key === 'satellite' ? `1px solid ${INK}` : undefined,
                  }}
                />
              </div>
            ))}
            <div style={{ position: 'absolute', top: -3, bottom: -3, left: `${ax.x(year) * 100}%`, width: 2, marginLeft: -1, background: INK }}>
              <span style={{ ...mono, position: 'absolute', top: -14, left: '50%', transform: 'translateX(-50%)', background: ACID, padding: '0 5px', borderRadius: 999 }}>{year}</span>
            </div>
            <div style={{ position: 'relative', height: 14, marginTop: 2 }}>
              {[Y0, 1000, 1250, 1500, 1600, 1700, 1800, 1900, 1950, 2000, y1].map((y) => (
                <span key={y} className={[Y0, 1500, 1900, y1].includes(y) ? undefined : 'hidden md:inline'} style={{ ...mono, color: INK_2, position: 'absolute', left: `${ax.x(y) * 100}%`, transform: y === y1 ? 'translateX(-100%)' : y === Y0 ? undefined : 'translateX(-50%)' }}>{y}</span>
              ))}
            </div>
          </div>
        </div>
        )}
      </footer>
      </div>
    </div>
  );
}
