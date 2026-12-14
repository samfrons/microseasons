'use client';

/**
 * The same five days, every year. A year slider moves one microseason of one
 * place through its whole record: a weather station (measured), satellites
 * (measured, from 1985 and 2000), people's records (witnessed, from 2008) and
 * climate models to the 2040s (projected). Each record starts when its
 * instrument did; before that the page shows the gap, not a guess.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { modelVoltage, type Place } from '@/lib/observatory';
import type { PlaceKey } from '@/lib/place';
import { BASE, DECADE_ROOT, RECENT, climate, history, moment, pictureFor, runningMean, seasonShift, tempSeries, theilSen } from '@/lib/history';
import { sized } from '@/lib/img';

const ACID = '#dfff3d';
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const signed = (v: number, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`;

/** Colder than the base period runs to white, warmer to acid, no change is dark. */
function anomalyColour(a: number | null): string {
  if (a === null) return '#050505';
  const t = clamp(Math.abs(a) / 6, 0, 1) ** 0.8;
  const [r, g, b] = a >= 0 ? [223, 255, 61] : [236, 240, 246];
  const m = (c: number) => Math.round(22 + (c - 22) * t);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}

export default function Time({ placeKey, place, ko, setKo, annotate }: { placeKey: PlaceKey; place: Place; ko: number; setKo: (k: number) => void; annotate?: (target: string) => React.ReactNode }) {
  const h = history[placeKey];
  const first = h.from;
  const hasFuture = h.future.mid.length > 0;
  const last = hasFuture ? h.future.to : h.to;
  const [year, setYear] = useState(h.to);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState<{ year: number; ko: number } | null>(null);
  const grid = useRef<HTMLCanvasElement>(null);
  const span = place.spans[ko - 1];

  useEffect(() => setYear((y) => clamp(y, first, last)), [first, last]);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setYear((y) => (y >= last ? (setPlaying(false), y) : y + 1)), 90);
    return () => clearInterval(id);
  }, [playing, last]);

  const series = useMemo(() => tempSeries(h, ko), [h, ko]);
  const smooth = useMemo(() => runningMean(series.map((s) => s.v)), [series]);
  const base = useMemo(() => climate(h, ko), [h, ko]);
  const shift = useMemo(() => seasonShift(h, ko), [h, ko]);
  const trend = useMemo(() => theilSen(series.filter((s) => s.year >= 1961).map((s) => ({ x: s.year, y: s.v }))), [series]);
  const now = moment(h, ko, year);
  const picture = pictureFor(h, year);
  const firstPicture = Math.min(...h.pictures.map((p) => +p.day.slice(0, 4)));
  const late = moment(h, ko, last);

  // Chart geometry, shared by the temperature plot and the strips under it.
  const W = 1000;
  const L = 44;
  const R = 12;
  const X = (y: number) => L + ((y - first) / (last - first)) * (W - L - R);
  const temps = [...series.map((s) => s.v), ...h.future.lo.map((r) => r[ko - 1]), ...h.future.hi.map((r) => r[ko - 1])].filter((v): v is number => v !== null);
  const lo = Math.floor(Math.min(...temps) - 0.5);
  const hi = Math.ceil(Math.max(...temps) + 0.5);
  const Y = (t: number) => 14 + (1 - (t - lo) / (hi - lo)) * 196;
  const fut = h.future;
  const futYears = Array.from({ length: fut.to - h.to }, (_, i) => h.to + 1 + i);
  const band = futYears.length
    ? `M${futYears.map((y) => `${X(y)},${Y(fut.hi[y - fut.from][ko - 1])}`).join('L')}L${[...futYears].reverse().map((y) => `${X(y)},${Y(fut.lo[y - fut.from][ko - 1])}`).join('L')}Z`
    : '';
  const path = (pts: [number, number | null][]) => {
    let d = '';
    let pen = false;
    for (const [x, v] of pts) {
      if (v === null) pen = false;
      else {
        d += `${pen ? 'L' : 'M'}${x.toFixed(1)},${Y(v).toFixed(1)}`;
        pen = true;
      }
    }
    return d;
  };
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    setYear(clamp(Math.round(first + ((x - L) / (W - L - R)) * (last - first)), first, last));
  };

  // The whole record at once: every microseason (across) of every year (down).
  const years = last - first + 1;
  useEffect(() => {
    const cv = grid.current;
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(cv.clientWidth * dpr);
    const hh = Math.round(cv.clientHeight * dpr);
    cv.width = w;
    cv.height = hh;
    const g = cv.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#050505';
    g.fillRect(0, 0, w, hh);
    const cw = w / 72;
    const ch = hh / years;
    const bases = Array.from({ length: 72 }, (_, k) => climate(h, k + 1));
    for (let y = first; y <= last; y++) {
      for (let k = 0; k < 72; k++) {
        const t = y <= h.to ? h.temp[y - first]?.[k] ?? null : fut.mid[y - fut.from]?.[k] ?? null;
        const b = bases[k];
        g.fillStyle = anomalyColour(t === null || b === null ? null : t - b);
        g.fillRect(Math.floor(k * cw), Math.floor((y - first) * ch), Math.ceil(cw) - (cw > 6 ? 1 : 0), Math.ceil(ch));
      }
    }
    // Where the measuring stops and the models take over.
    g.fillStyle = '#050505';
    g.fillRect(0, Math.floor((h.to + 1 - first) * ch) - dpr, w, 2 * dpr);
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5 * dpr;
    g.strokeRect(Math.floor((ko - 1) * cw) - dpr, Math.floor((year - first) * ch) - dpr, Math.ceil(cw) + 2 * dpr, Math.ceil(ch) + 2 * dpr);
    g.globalAlpha = 0.35;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, (year - first + 0.5) * ch);
    g.lineTo(w, (year - first + 0.5) * ch);
    g.moveTo((ko - 0.5) * cw, 0);
    g.lineTo((ko - 0.5) * cw, hh);
    g.stroke();
    g.globalAlpha = 1;
  }, [h, ko, year, first, last, years, fut]);

  const gridAt = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { ko: clamp(Math.floor(((e.clientX - r.left) / r.width) * 72) + 1, 1, 72), year: clamp(first + Math.floor(((e.clientY - r.top) / r.height) * years), first, last) };
  };
  const hov = hover ? moment(h, hover.ko, hover.year) : null;

  const kindChip =
    now.kind === 'measured' ? ['Measured', `${h.station.name} weather station, ${h.station.km} km from the site`] : now.kind === 'projected' ? ['Projected', `Middle of ${fut.models} climate models, 11-year mean`] : ['No record', 'The station has no usable reading for these days'];
  const volts = now.soilT === null ? null : modelVoltage(now.soilT);
  const rows: [string, string, string][] = [
    ['Rain and melted snow', now.rain === null ? '—' : `${now.rain.toFixed(1)} mm`, year > h.to ? 'Not projected here' : 'Measured, station'],
    ['Snow on the ground', now.snow === null ? '—' : `${now.snow.toFixed(1)} cm`, year > h.to ? 'Not projected here' : now.snow === null ? 'No reading' : 'Measured, station'],
    ['Greenness from orbit', now.green === null ? '—' : now.green === 'hidden' ? 'Hidden' : now.green.toFixed(2), year < h.green.from ? `No such satellite before ${h.green.from}` : year > h.to ? 'Not yet' : now.green === null ? 'No look in these days' : now.green === 'hidden' ? 'It looked; cloud or snow' : 'Measured, 232 m pixel'],
    ['Records by people', now.records === null ? '—' : `${now.records}`, year < h.records.from ? `Nobody was recording before ${h.records.from}` : year > h.to ? 'Not yet' : 'Witnessed; follows how many looked'],
    ['Soil, top layer', now.soilT === null ? '—' : `${now.soilT.toFixed(1)} °C`, year < h.soil.from ? `No estimate before ${h.soil.from}` : year > h.to ? 'Not projected here' : 'Model, reanalysis'],
    ['A mud cell would read', volts === null ? '—' : `${volts.toFixed(2)} V`, volts === null ? 'Needs a soil temperature' : 'Model of a cell that was never built'],
  ];

  return (
    <section id="time" className="scroll-mt-20 px-5 pb-24 md:px-10">
      <div className="border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
        <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
          Microseason {ko} | {span.from.slice(5)} to {span.to.slice(5)} | {place.name} | {first} to {last}
        </p>
        <h2 className="obs-title mt-3 max-w-[18ch] text-[clamp(2rem,4.4vw,4rem)]">
          The same five days, every year.<sup className="count">{last - first + 1}</sup>
        </h2>
      </div>

      {/* the slider */}
      <div className="mt-10 flex items-center gap-4">
        <button className="obs-btn obs-label" onClick={() => (year >= last ? (setYear(first), setPlaying(true)) : setPlaying((p) => !p))} aria-pressed={playing}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <label className="flex-1">
          <span className="sr-only">Year</span>
          <input type="range" min={first} max={last} step={1} value={year} onChange={(e) => (setPlaying(false), setYear(+e.target.value))} className="w-full" style={{ accentColor: 'var(--obs-ink)' }} aria-valuetext={`${year}`} />
        </label>
        <span className="text-[clamp(2.2rem,4vw,3.6rem)] leading-none tracking-[-0.03em] tabular-nums" aria-live="polite">
          {year}
        </span>
      </div>

      <div className="mt-8 grid grid-cols-12 gap-x-6 gap-y-8">
        {/* the place that year */}
        <figure className="col-span-12 md:col-span-4">
          <div className="relative aspect-square overflow-hidden" style={{ borderRadius: 10, background: picture ? 'var(--obs-ink)' : 'transparent', border: picture ? 'none' : '1px dashed var(--obs-ink)' }}>
            {picture ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...sized(DECADE_ROOT + picture.file, '(min-width: 768px) 33vw, 100vw')} alt={`${place.name} from orbit on ${picture.day}`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                <span className="obs-label absolute left-3 top-3 rounded-full px-2.5 py-1" style={{ background: 'var(--obs-acid)', color: '#000' }}>
                  Measured | {picture.day.slice(0, 4)}
                </span>
                <span className="pointer-events-none absolute" style={{ left: '49%', top: '49%', width: '2%', height: '2%', minWidth: 6, minHeight: 6, border: '2px solid #fff' }} />
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col justify-end p-5">
                <p className="text-[1.5rem] leading-[1.1] tracking-[-0.02em]" style={{ color: 'var(--obs-3)' }}>
                  {year > h.to ? 'No picture. It has not happened.' : year < firstPicture - 3 ? 'No picture. Nothing in orbit was taking one.' : 'No picture kept for this year.'}
                </p>
                <p className="obs-label mt-3" style={{ color: 'var(--obs-3)' }}>
                  {year > h.to ? 'A climate model projects temperature, not a view' : `Landsat pictures here start in ${firstPicture}`}
                </p>
              </div>
            )}
          </div>
          <figcaption className="obs-label mt-3" style={{ color: 'var(--obs-3)', textTransform: 'none' }}>
            {picture
              ? `The 11 km square on ${picture.day}, ${picture.platform.replace('landsat-', 'Landsat ')}, 30 m pixels. A summer-half pass, whatever the microseason. Landsat courtesy of the U.S. Geological Survey.`
              : 'One picture is kept every five years, 1985 to 2025.'}
          </figcaption>
        </figure>

        {/* the numbers that year */}
        <div className="col-span-12 md:col-span-8">
          <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
            <p className="text-[clamp(3rem,7vw,6rem)] leading-[0.9] tracking-[-0.04em] tabular-nums" style={{ color: now.kind === 'measured' ? undefined : 'var(--obs-3)' }}>
              {now.temp === null ? '—' : `${now.temp.toFixed(1)} °C`}
            </p>
            <div className="pb-1">
              <span className="obs-label rounded-full px-2.5 py-1" style={now.kind === 'measured' ? { background: 'var(--obs-ink)', color: '#fff' } : { border: '1px dashed var(--obs-ink)' }}>
                {kindChip[0]}
              </span>
              <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
                {kindChip[1]}
                {now.kind === 'projected' && now.lo !== null && now.hi !== null && `; the models span ${now.lo.toFixed(1)} to ${now.hi.toFixed(1)} °C`}.{' '}
                {now.anomaly !== null && base !== null && `${signed(now.anomaly)} °C against these days in ${BASE[0]} to ${BASE[1]} (${base.toFixed(1)} °C).`}
              </p>
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2">
            {rows.map(([k, v, note]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 border-t py-2.5 sm:odd:mr-6" style={{ borderColor: 'var(--obs-line)' }}>
                <dt>
                  {k}
                  <span className="obs-label block" style={{ color: 'var(--obs-3)' }}>
                    {note}
                  </span>
                </dt>
                <dd className="text-[1.35rem] tracking-[-0.02em] tabular-nums" style={{ color: v === '—' ? 'var(--obs-3)' : undefined }}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          {annotate?.('history.station')}
        </div>
      </div>

      {/* one microseason across the years */}
      <div className="mt-12 overflow-x-auto">
        <svg viewBox={`0 0 ${W} 318`} className="min-w-[720px] w-full touch-none select-none" style={{ cursor: 'ew-resize' }} onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), setPlaying(false), pick(e))} onPointerMove={(e) => e.buttons === 1 && pick(e)} role="img" aria-label={`Temperature of microseason ${ko} in ${place.name} for every year from ${first}, with projections to ${last}`}>
          {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
            .filter((t) => t % (hi - lo > 12 ? 4 : 2) === 0)
            .map((t) => (
              <g key={t}>
                <line x1={L} x2={W - R} y1={Y(t)} y2={Y(t)} stroke="var(--obs-line)" />
                <text x={L - 8} y={Y(t) + 4} textAnchor="end" fontSize={11} className="obs-label" fill="var(--obs-3)">
                  {t}°
                </text>
              </g>
            ))}
          {band && <path d={band} fill={ACID} opacity={0.55} />}
          {futYears.length > 0 && <path d={path(futYears.map((y) => [X(y), fut.mid[y - fut.from][ko - 1]]))} fill="none" stroke="var(--obs-ink)" strokeDasharray="4 4" />}
          {base !== null && (
            <>
              <line x1={X(BASE[0])} x2={W - R} y1={Y(base)} y2={Y(base)} stroke="var(--obs-ink)" strokeDasharray="2 5" opacity={0.6} />
              <line x1={X(BASE[0])} x2={X(BASE[1])} y1={Y(base)} y2={Y(base)} stroke="var(--obs-ink)" strokeWidth={3} />
            </>
          )}
          {series.map((s) => s.v !== null && <circle key={s.year} cx={X(s.year)} cy={Y(s.v)} r={2.2} fill="var(--obs-ink)" opacity={0.32} />)}
          <path d={path(series.map((s, i) => [X(s.year), smooth[i]]))} fill="none" stroke="var(--obs-ink)" strokeWidth={2} />
          <line x1={X(year)} x2={X(year)} y1={8} y2={300} stroke="var(--obs-ink)" />
          {now.temp !== null && <circle cx={X(year)} cy={Y(now.temp)} r={6} fill={ACID} stroke="var(--obs-ink)" strokeWidth={1.5} />}
          {/* when each way of knowing begins */}
          {(
            [
              ['PICTURES', firstPicture, h.pictures.map((p) => +p.day.slice(0, 4))],
              ['GREENNESS', h.green.from, null],
              ['PEOPLE', h.records.from, null],
            ] as [string, number, number[] | null][]
          ).map(([name, start, marks], i) => {
            const y = 236 + i * 22;
            return (
              <g key={name}>
                <line x1={L} x2={X(start)} y1={y + 6} y2={y + 6} stroke="var(--obs-ink)" strokeDasharray="1 5" opacity={0.5} />
                <text x={X(start) - 8} y={y + 10} textAnchor="end" fontSize={10} className="obs-label" fill="var(--obs-3)">
                  {name} FROM {start}
                </text>
                {marks
                  ? marks.map((m) => <rect key={m} x={X(m) - 3} y={y} width={6} height={12} fill="var(--obs-ink)" />)
                  : Array.from({ length: h.to - start + 1 }, (_, j) => start + j).map((yy) => {
                      const m = moment(h, ko, yy);
                      if (name === 'GREENNESS') {
                        if (m.green === null) return null;
                        return m.green === 'hidden' ? <rect key={yy} x={X(yy) - 2.5} y={y + 0.5} width={5} height={11} fill="none" stroke="var(--obs-ink)" strokeWidth={0.8} /> : <rect key={yy} x={X(yy) - 3} y={y} width={6} height={12} fill="var(--obs-ink)" opacity={clamp((m.green - 0.1) / 0.7, 0.12, 1)} />;
                      }
                      const n = m.records ?? 0;
                      const hgt = n ? clamp(Math.log10(n + 1) * 5, 1.5, 12) : 0;
                      return <rect key={yy} x={X(yy) - 3} y={y + 12 - hgt} width={6} height={hgt} fill="var(--obs-ink)" />;
                    })}
              </g>
            );
          })}
          {Array.from({ length: Math.floor(last / 20) - Math.ceil(first / 20) + 1 }, (_, i) => (Math.ceil(first / 20) + i) * 20).map((y) => (
            <text key={y} x={X(y)} y={314} textAnchor="middle" fontSize={11} className="obs-label" fill="var(--obs-3)">
              {y}
            </text>
          ))}
          {hasFuture && <text x={X(h.to) + 6} y={22} fontSize={10} className="obs-label" fill="var(--obs-ink)">
            PROJECTED
          </text>}
        </svg>
      </div>
      <p className="obs-label mt-3" style={{ color: 'var(--obs-3)' }}>
        Dots: each year at the station | Line: 11-year mean | Bar: {BASE[0]} to {BASE[1]} mean | {hasFuture ? `Acid band: range of ${fut.models} climate models | ` : ''} Drag to move the year
      </p>

      {/* what it adds up to */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="border-t pt-4" style={{ borderColor: 'var(--obs-ink)' }}>
          <p className="obs-label">Measured | {RECENT[0]} to {RECENT[1]} against {BASE[0]} to {BASE[1]}</p>
          <p className="mt-3 text-[2.2rem] leading-none tracking-[-0.03em] tabular-nums">{shift ? `${signed(shift.warming)} °C` : '—'}</p>
          <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
            How these five days changed at the station between two thirty-year spans.{trend !== null && ` Since 1961 the trend is ${signed(trend * 10, 2)} °C per decade.`}
          </p>
        </div>
        <div className="border-t pt-4" style={{ borderColor: 'var(--obs-ink)' }}>
          <p className="obs-label">Interpretation | the season has moved</p>
          <p className="mt-3 text-[2.2rem] leading-none tracking-[-0.03em] tabular-nums" style={{ color: shift?.days == null ? 'var(--obs-3)' : undefined }}>
            {shift?.days == null ? 'No answer' : `${Math.abs(shift.days).toFixed(0)} days ${shift.days < 0 ? 'earlier' : 'later'}`}
          </p>
          <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
            {shift?.days == null
              ? 'Near midsummer and midwinter the year hardly warms or cools from one week to the next, so a shift in days cannot be read from temperature.'
              : `The warmth these days had in ${BASE[0]} to ${BASE[1]} now ${shift.days < 0 ? 'arrives about that much sooner' : 'lingers about that much longer'}. Read from temperature alone; plants and animals keep their own calendars.`}
          </p>
          {annotate?.('history.shift')}
        </div>
        <div className="border-t pt-4" style={{ borderColor: 'var(--obs-ink)', borderTopStyle: 'dashed' }}>
          <p className="obs-label">Projected | {hasFuture ? `around ${fut.to}` : 'not loaded'}</p>
          <p className="mt-3 text-[2.2rem] leading-none tracking-[-0.03em] tabular-nums" style={{ color: 'var(--obs-3)' }}>
            {!hasFuture || late.anomaly === null ? '—' : `${signed(late.anomaly)} °C`}
          </p>
          <p className="mt-2" style={{ color: 'var(--obs-2)' }}>
            {hasFuture
              ? `Against ${BASE[0]} to ${BASE[1]}, middle of ${fut.models} models${late.lo !== null && late.hi !== null && base !== null ? ` (${signed(late.lo - base)} to ${signed(late.hi - base)})` : ''}. A high-emissions run, coarse grids, shifted to match the station. Climate, not a forecast for any year.`
              : 'The projection service did not answer for this place when the data was fetched. The record stops at the last measured year.'}
          </p>
          {annotate?.('history.future')}
        </div>
      </div>

      {/* every microseason of every year */}
      <div className="obs-dark mt-12 p-5 md:p-8" style={{ borderRadius: 14 }}>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <p className="obs-label">72 microseasons across | {years} years down | warmer or colder than {BASE[0]} to {BASE[1]}</p>
          <p className="obs-label flex items-center gap-2" style={{ color: '#c9c9c9' }}>
            −6 °C
            <span style={{ display: 'inline-block', width: 120, height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${anomalyColour(-6)}, ${anomalyColour(0)}, ${anomalyColour(6)})` }} />
            +6 °C
          </p>
        </div>
        <div className="relative mt-5">
          <canvas
            ref={grid}
            className="block w-full"
            style={{ height: clamp(years * 3.2, 300, 560), cursor: 'crosshair' }}
            role="img"
            aria-label={`Every microseason of every year in ${place.name}, coloured by how much warmer or colder it was than in ${BASE[0]} to ${BASE[1]}`}
            onPointerMove={(e) => setHover(gridAt(e))}
            onPointerLeave={() => setHover(null)}
            onClick={(e) => {
              const c = gridAt(e);
              setPlaying(false);
              setYear(c.year);
              setKo(c.ko);
            }}
          />
          {hasFuture && <span className="obs-label pointer-events-none absolute right-0" style={{ top: `${((h.to + 1 - first) / years) * 100}%`, color: '#fff', background: 'rgba(0,0,0,0.7)', padding: '2px 6px' }}>
            Projected below this line
          </span>}
        </div>
        <p className="obs-label mt-4" style={{ color: '#c9c9c9', minHeight: '1.4em' }}>
          {hov && hover ? `${hover.year} | microseason ${hover.ko} | ${hov.temp === null ? 'no reading' : `${hov.temp.toFixed(1)} °C`}${hov.anomaly === null ? '' : ` | ${signed(hov.anomaly)} °C`}${hov.kind === 'projected' ? ' | projected' : ''} | click to go there` : 'Black: no reading. Point at a cell; click to go to that microseason and year.'}
        </p>
      </div>
    </section>
  );
}
