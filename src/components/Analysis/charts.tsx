'use client';

/**
 * The two charts the analysis uses, drawn by hand like every other chart on
 * the site. One series each, so no colour key: ink for the value, a soft
 * fill for its range, and the accent only for what is selected or marked.
 * Both scroll inside their own box on a narrow screen, answer to pointer and
 * keyboard, and carry the same numbers as a table underneath.
 */
import { useState } from 'react';

export interface ChartTheme {
  ink: string;
  /** Secondary text and axis labels. */
  text2: string;
  /** Hairlines. */
  line: string;
  /** Fill of the range. */
  soft: string;
  /** Fill for the selected column; never text. */
  accent: string;
  /** Text drawn on the accent. */
  onAccent: string;
  font: string;
}

export interface BandPoint {
  /** Short name for the column, e.g. "Kō 12 | 31 Mar". */
  label: string;
  lo: number | null;
  mid: number | null;
  hi: number | null;
}

/** Where the four seasons of the kō year sit along 72 columns. */
export const SEASON_TICKS: [number, string][] = [
  [8.5, 'Spring'],
  [26.5, 'Summer'],
  [44.5, 'Autumn'],
  [62.5, 'Winter'],
];

const W = 720;
const PAD = { l: 44, r: 12, t: 14, b: 26 };

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10]) if (v <= m * p) return m * p;
  return 10 * p;
}

function Readout({ children, theme }: { children: React.ReactNode; theme: ChartTheme }) {
  return (
    <p className="mt-2 min-h-[1.5em] tabular-nums" style={{ fontFamily: theme.font, fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', color: theme.text2 }} aria-hidden>
      {children}
    </p>
  );
}

function DataTable({ summary, head, rows, theme }: { summary: string; head: string[]; rows: string[][]; theme: ChartTheme }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer py-3.5" style={{ fontFamily: theme.font, fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', color: theme.text2 }}>
        {summary}
      </summary>
      <div className="max-h-72 overflow-auto" tabIndex={0} role="region" aria-label={summary}>
        <table className="w-full min-w-[420px] text-left tabular-nums" style={{ fontSize: 13 }}>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h} scope="col" className="sticky top-0 py-1.5 pr-4 font-normal" style={{ color: theme.text2, borderBottom: `1px solid ${theme.line}` }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                {r.map((c, i) => (
                  <td key={i} className="py-1 pr-4" style={{ borderBottom: `1px solid ${theme.line}` }}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/**
 * A value through the 72 microseasons with its 5 % to 95 % range. The line is
 * the middle of the range; the fill is the range. Gaps are left as gaps.
 */
export function BandChart({
  points,
  unit,
  digits = 2,
  theme,
  ariaLabel,
  selected,
  onSelect,
  mark,
  ticks,
  height = 220,
  yMax,
  tableSummary = 'Show these numbers as a table',
}: {
  points: BandPoint[];
  unit: string;
  digits?: number;
  theme: ChartTheme;
  ariaLabel: string;
  /** Index of the column to highlight. */
  selected?: number;
  onSelect?: (index: number) => void;
  /** A horizontal reference, e.g. the design figure. */
  mark?: { y: number; label: string };
  /** Labels along the bottom: [index, text]. */
  ticks: [number, string][];
  height?: number;
  yMax?: number;
  tableSummary?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const n = points.length;
  const top = yMax ?? niceMax(Math.max(mark?.y ?? 0, ...points.map((p) => p.hi ?? 0)));
  const iw = W - PAD.l - PAD.r;
  const ih = height - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + ((i + 0.5) / n) * iw;
  const y = (v: number) => PAD.t + ih - (Math.min(v, top) / top) * ih;
  const fmt = (v: number | null) => (v === null ? 'no value' : v.toFixed(digits).replace('-', '−'));

  // Runs of consecutive columns that have a value: a gap in the record is a gap in the drawing.
  const runs: number[][] = [];
  points.forEach((p, i) => {
    if (p.mid === null) return;
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === i - 1) last.push(i);
    else runs.push([i]);
  });
  const active = hover ?? selected ?? null;
  const at = active === null ? null : points[active];
  const colW = iw / n;

  const pick = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - box.left) / box.width) * n)));
    setHover(i);
    return i;
  };

  return (
    <div>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={`${ariaLabel} Scrolls sideways on a narrow screen.`}>
        <svg viewBox={`0 0 ${W} ${height}`} className="w-full min-w-[640px]" role="img" aria-label={ariaLabel}>
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(top * f)} y2={y(top * f)} stroke={theme.line} strokeWidth={1} />
              <text x={PAD.l - 8} y={y(top * f) + 4} textAnchor="end" fontSize={11} fill={theme.text2} style={{ fontFamily: theme.font }}>
                {(top * f).toFixed(top < 1 ? 2 : top < 10 ? 1 : 0)}
              </text>
            </g>
          ))}
          <text x={PAD.l} y={10} fontSize={11} fill={theme.text2} style={{ fontFamily: theme.font, letterSpacing: '0.06em' }}>
            {unit.toUpperCase()}
          </text>
          {selected !== undefined && <rect x={PAD.l + selected * colW} y={PAD.t} width={colW} height={ih} fill={theme.accent} />}
          {runs.map((run) => (
            <g key={run[0]}>
              <path
                d={`M${run.map((i) => `${x(i)},${y(points[i].hi as number)}`).join('L')}L${[...run].reverse().map((i) => `${x(i)},${y(points[i].lo as number)}`).join('L')}Z`}
                fill={theme.soft}
              />
              <polyline fill="none" stroke={theme.ink} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={run.map((i) => `${x(i)},${y(points[i].mid as number)}`).join(' ')} />
            </g>
          ))}
          {mark && (
            <g>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(mark.y)} y2={y(mark.y)} stroke={theme.ink} strokeWidth={1} strokeDasharray="4 4" />
              <text x={W - PAD.r} y={y(mark.y) - 6} textAnchor="end" fontSize={11} fill={theme.ink} style={{ fontFamily: theme.font, letterSpacing: '0.06em' }}>
                {mark.label.toUpperCase()}
              </text>
            </g>
          )}
          {ticks.map(([i, label]) => (
            <text key={label} x={x(i)} y={height - 8} textAnchor="middle" fontSize={11} fill={theme.text2} style={{ fontFamily: theme.font, letterSpacing: '0.06em' }}>
              {label.toUpperCase()}
            </text>
          ))}
          {hover !== null && at && at.mid !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke={theme.ink} strokeWidth={1} />
              <circle cx={x(hover)} cy={y(at.mid)} r={4} fill={theme.ink} stroke={theme.soft} strokeWidth={2} />
            </g>
          )}
          <rect
            x={PAD.l}
            y={PAD.t}
            width={iw}
            height={ih}
            fill="transparent"
            style={{ cursor: onSelect ? 'pointer' : 'crosshair', touchAction: 'pan-x' }}
            onPointerMove={pick}
            onPointerDown={pick}
            onPointerLeave={() => setHover(null)}
            onClick={(e) => onSelect?.(pick(e as unknown as React.PointerEvent<SVGRectElement>))}
          />
        </svg>
      </div>
      <Readout theme={theme}>
        {at ? `${at.label} | ${at.mid === null ? 'no value' : `${fmt(at.mid)} ${unit}, range ${fmt(at.lo)} to ${fmt(at.hi)}`}` : 'Line: middle of the range | Fill: 5% to 95% of the range'}
      </Readout>
      <DataTable
        theme={theme}
        summary={tableSummary}
        head={['Microseason', `Middle, ${unit}`, '5%', '95%']}
        rows={points.map((p) => [p.label, fmt(p.mid), fmt(p.lo), fmt(p.hi)])}
      />
    </div>
  );
}

export interface YearPoint {
  year: number;
  v: number | null;
}

/** One value per year as dots, with an optional marked year and the means either side of it. */
export function YearChart({
  points,
  unit,
  digits = 0,
  theme,
  ariaLabel,
  markYear,
  markLabel,
  means,
  height = 180,
  tableSummary = 'Show these numbers as a table',
}: {
  points: YearPoint[];
  unit: string;
  digits?: number;
  theme: ChartTheme;
  ariaLabel: string;
  markYear?: number;
  markLabel?: string;
  /** Horizontal mean lines over a span of years. */
  means?: { from: number; to: number; v: number }[];
  height?: number;
  tableSummary?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const vals = points.map((p) => p.v).filter((v): v is number => v !== null);
  const y0 = points[0]?.year ?? 0;
  const y1 = points[points.length - 1]?.year ?? 1;
  const top = niceMax(Math.max(...vals, 0));
  const iw = W - PAD.l - PAD.r;
  const ih = height - PAD.t - PAD.b;
  const x = (yr: number) => PAD.l + ((yr - y0 + 0.5) / (y1 - y0 + 1)) * iw;
  const y = (v: number) => PAD.t + ih - (v / top) * ih;
  const fmt = (v: number | null) => (v === null ? 'no value' : v.toFixed(digits));
  const at = hover === null ? null : points[hover];
  const step = y1 - y0 > 30 ? 10 : 5;
  const tickYears = points.map((p) => p.year).filter((yr) => yr % step === 0);

  return (
    <div>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={`${ariaLabel} Scrolls sideways on a narrow screen.`}>
        <svg viewBox={`0 0 ${W} ${height}`} className="w-full min-w-[640px]" role="img" aria-label={ariaLabel}>
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(top * f)} y2={y(top * f)} stroke={theme.line} strokeWidth={1} />
              <text x={PAD.l - 8} y={y(top * f) + 4} textAnchor="end" fontSize={11} fill={theme.text2} style={{ fontFamily: theme.font }}>
                {(top * f).toFixed(top < 1 ? 2 : top < 10 ? 1 : 0)}
              </text>
            </g>
          ))}
          <text x={PAD.l} y={10} fontSize={11} fill={theme.text2} style={{ fontFamily: theme.font, letterSpacing: '0.06em' }}>
            {unit.toUpperCase()}
          </text>
          {markYear !== undefined && (
            <g>
              <rect x={x(markYear) - iw / (y1 - y0 + 1) / 2} y={PAD.t} width={iw / (y1 - y0 + 1)} height={ih} fill={theme.accent} />
              {markLabel && (
                <text x={x(markYear) + 10} y={PAD.t + 12} fontSize={11} fill={theme.ink} style={{ fontFamily: theme.font, letterSpacing: '0.06em' }}>
                  {markLabel.toUpperCase()}
                </text>
              )}
            </g>
          )}
          {means?.map((m) => (
            <line key={m.from} x1={x(m.from) - 4} x2={x(m.to) + 4} y1={y(m.v)} y2={y(m.v)} stroke={theme.ink} strokeWidth={1} strokeDasharray="4 4" />
          ))}
          {points.map((p) => (p.v === null ? null : <circle key={p.year} cx={x(p.year)} cy={y(p.v)} r={4} fill={theme.ink} />))}
          {tickYears.map((yr) => (
            <text key={yr} x={x(yr)} y={height - 8} textAnchor="middle" fontSize={11} fill={theme.text2} style={{ fontFamily: theme.font }}>
              {yr}
            </text>
          ))}
          {at && at.v !== null && (
            <g pointerEvents="none">
              <line x1={x(at.year)} x2={x(at.year)} y1={PAD.t} y2={PAD.t + ih} stroke={theme.ink} strokeWidth={1} />
              <circle cx={x(at.year)} cy={y(at.v)} r={6} fill={theme.ink} stroke={theme.soft} strokeWidth={2} />
            </g>
          )}
          <rect
            x={PAD.l}
            y={PAD.t}
            width={iw}
            height={ih}
            fill="transparent"
            style={{ cursor: 'crosshair', touchAction: 'pan-x' }}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              setHover(Math.max(0, Math.min(points.length - 1, Math.floor(((e.clientX - box.left) / box.width) * points.length))));
            }}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
      </div>
      <Readout theme={theme}>{at ? `${at.year} | ${at.v === null ? 'no value' : `${fmt(at.v)} ${unit}`}` : means ? 'Dot: one year | Dashes: mean of the years they span' : 'Dot: one year'}</Readout>
      <DataTable theme={theme} summary={tableSummary} head={['Year', unit]} rows={points.map((p) => [String(p.year), fmt(p.v)])} />
    </div>
  );
}
