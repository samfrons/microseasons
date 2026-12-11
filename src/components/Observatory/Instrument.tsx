'use client';

/**
 * The observatory as one screen. Choose a place, a year and a microseason;
 * the wheel, the readout and the lanes of evidence all answer to the same
 * three choices. Nothing scrolls on a desktop.
 *
 * Every figure carries what kind of thing it is: Measured, Witnessed,
 * Reconstructed, Inferred or Projected. Where no record reaches, it says so.
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { microseasons } from '@/data/microseasons';
import { ACID, FONT_MONO, FONT_TITLE, INK, INK_2, INK_3, LINE, SOFT } from '@/lib/design';
import { CEU, CHERRY, asSeasons, blackthorn, ceuAt, dateOfDoy, monthOfKo, signFor, type DeepPlace, type Lane } from '@/lib/deeptime';
import { history, moment } from '@/lib/history';
import { observatory } from '@/lib/observatory';

// Marl has no long record of a seasonal sign, so the instrument does not offer it.
const PLACES: DeepPlace[] = ['berlin', 'leipzig', 'kyoto'];
const Y0 = 801;
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' };
const pill = (on: boolean): CSSProperties => ({ ...mono, border: `1px solid ${INK}`, borderRadius: 999, padding: '5px 11px', background: on ? ACID : '#fff', color: INK, cursor: 'pointer' });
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

function lanesFor(place: DeepPlace): Lane[] {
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

export function Instrument() {
  const [place, setPlace] = useState<DeepPlace>('berlin');
  const [year, setYear] = useState(1812);
  const [ko, setKo] = useState(14);
  const [off, setOff] = useState<Set<Lane['key']>>(new Set());
  // A panel in the hall links here with its place, year and microseason.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const pl = q.get('place');
    const k = Number(q.get('ko'));
    const y = Number(q.get('year'));
    if (pl && (PLACES as string[]).includes(pl)) setPlace(pl as DeepPlace);
    if (Number.isInteger(k) && k >= 1 && k <= 72) setKo(k);
    if (q.get('year') && Number.isInteger(y) && y >= 801 && y <= 2044) setYear(y);
  }, []);
  const h = history[place];
  const y1 = Math.max(...PLACES.map((k) => Math.max(history[k].to, history[k].future.to)));
  const ax = useMemo(() => axis(y1), [y1]);
  const lanes = useMemo(() => lanesFor(place), [place]);
  const ms = microseasons[ko - 1];
  const sign = useMemo(() => signFor(place, year), [place, year]);
  const m = useMemo(() => moment(h, ko, year), [h, ko, year]);
  const month = monthOfKo(ko);
  const ceu = place === 'kyoto' ? null : ceuAt(year, month);
  const has = (k: Lane['key']) => lanes.some((l) => l.key === k && year >= l.from && year <= l.to);
  const show = (k: Lane['key']) => !off.has(k);

  // One colour for each of the 72 seasons of the chosen year, where anything was measured or projected.
  const ring = useMemo(() => Array.from({ length: 72 }, (_, i) => moment(h, i + 1, year)), [h, year]);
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

  const days = sign.days;
  const kindOfSign: Kind | null = sign.kind === 'observed' ? 'Witnessed' : sign.kind === 'window' ? 'Reconstructed' : sign.kind === 'inferred' ? 'Inferred' : null;
  const stageNote =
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
    <div className="obs" style={{ minHeight: '100svh', display: 'flex', flexDirection: 'column', background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '10px 16px', borderBottom: `1px solid ${LINE}` }}>
        <Link href="/observatory" style={{ ...mono, marginRight: 6 }}>Microseasons Observatory</Link>
        <span style={{ ...mono, color: INK_2 }}>Instrument</span>
        <span style={{ flex: 1 }} />
        {PLACES.map((k) => (
          <button key={k} style={pill(place === k)} aria-pressed={place === k} onClick={() => setPlace(k)}>
            {observatory.places[k].name}
          </button>
        ))}
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 8 }}>
          <button style={pill(false)} onClick={() => setYear((y) => Math.max(Y0, y - 1))} aria-label="One year earlier">−</button>
          <label style={{ ...mono, display: 'inline-flex', alignItems: 'center', gap: 6, border: `1px solid ${INK}`, borderRadius: 999, padding: '3px 10px' }}>
            Year
            <input type="number" min={Y0} max={y1} value={year} onChange={(e) => setYear(Math.max(Y0, Math.min(y1, +e.target.value || Y0)))} style={{ ...mono, fontSize: 12, width: 52, border: 0, outline: 'none', background: 'transparent', color: INK }} />
          </label>
          <button style={pill(false)} onClick={() => setYear((y) => Math.min(y1, y + 1))} aria-label="One year later">+</button>
        </span>
        <Link href="/observatory" style={pill(false)}>The long read</Link>
      </header>

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[210px_minmax(0,1fr)_300px]" style={{ minHeight: 0 }}>
        {/* layers */}
        <aside style={{ padding: 14, borderRight: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
          <p style={{ ...mono, color: INK_2, margin: '0 0 8px' }}>Records for {observatory.places[place].name}</p>
          {lanes.map((l) => {
            const there = year >= l.from && year <= l.to;
            return (
              <button key={l.key} onClick={() => toggle(l.key)} aria-pressed={show(l.key)} style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '7px 0', border: 0, borderBottom: `1px solid ${LINE}`, background: 'transparent', textAlign: 'left', cursor: 'pointer', color: there ? INK : INK_3, fontSize: 13.5 }}>
                <span>{l.label}</span>
                <span style={{ ...mono, fontSize: 9, border: `1px solid ${there ? INK : INK_3}`, borderRadius: 999, padding: '1px 6px', background: show(l.key) && there ? ACID : '#fff' }}>{!there ? `${l.from}–${l.to > 2030 ? l.to : String(l.to).slice(-2)}` : show(l.key) ? 'on' : 'off'}</span>
              </button>
            );
          })}
          <p style={{ ...mono, color: INK_2, textTransform: 'none', letterSpacing: '.02em', lineHeight: 1.6, marginTop: 12 }}>Grey rows hold nothing for {year}; the tag gives the years they cover.</p>
        </aside>

        {/* stage */}
        <section style={{ position: 'relative', background: '#0b0b0b', color: '#fff', minHeight: 380, borderBottom: `1px solid ${LINE}` }}>
          <span style={{ ...mono, position: 'absolute', left: 14, top: 12 }}>The year as a ring of 72 | click a season</span>
          <svg viewBox="-130 -130 260 260" style={{ position: 'absolute', inset: '34px 0 34px 0', width: '100%', height: 'calc(100% - 68px)' }} role="img" aria-label={`The 72 microseasons of ${year} in ${observatory.places[place].name}`}>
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
          <span className="top-[30px] md:top-[12px]" style={{ ...mono, position: 'absolute', right: 14, textAlign: 'right' }}>
            <i style={{ width: 10, height: 2, background: '#fff', display: 'inline-block', verticalAlign: 'middle', marginRight: 5 }} />now
            <i style={{ width: 10, height: 3, background: ACID, display: 'inline-block', verticalAlign: 'middle', margin: '0 5px 0 10px' }} />{year}
          </span>
        </section>

        {/* readout */}
        <aside style={{ padding: 14, borderLeft: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, fontSize: 13.5, overflow: 'auto' }}>
          <p style={{ ...mono, color: INK_2, margin: 0 }}>
            Season {ko} of 72 | {ms.startDate.day}.{ms.startDate.month}. to {ms.endDate.day}.{ms.endDate.month}.
          </p>
          <p style={{ fontSize: 21, letterSpacing: '-0.02em', margin: '4px 0 8px', lineHeight: 1.1 }}>{ms.nameEn}</p>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            <button style={pill(false)} onClick={() => setKo((k) => ((k + 70) % 72) + 1)}>Earlier</button>
            <button style={pill(false)} onClick={() => setKo((k) => (k % 72) + 1)}>Later</button>
          </div>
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
        </aside>
      </div>

      {/* evidence */}
      <footer style={{ padding: '10px 16px 12px' }}>
        <p style={{ ...mono, color: INK_2, margin: '0 0 6px' }}>What exists, by year | drag to choose | the scale opens up at 1500 and again at 1900</p>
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
      </footer>
    </div>
  );
}
