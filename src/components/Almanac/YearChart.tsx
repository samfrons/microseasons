'use client';

/**
 * A place's usual year in its 72 five-day windows: temperature above (the
 * range between the usual night low and day high, with the mean as a line)
 * and rain below. Two panels on one time axis, never two scales on one panel.
 * Pointing at a window, tapping it or using the arrow keys reads out its
 * numbers; the same numbers are available as a table.
 */
import { useEffect, useState, type KeyboardEvent } from 'react';
import { FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import type { Climate, SpanInfo } from '@/lib/almanac/types';
import { measures, type Units } from '@/lib/almanac/units';
import { MONTHS, fromFeb4, label, spanOn } from './ui';

const W = 640;
const LEFT = 40;
const RIGHT = 632;
const T_TOP = 12;
const T_BOTTOM = 150;
const R_TOP = 182;
const R_BOTTOM = 262;
const STEP = (RIGHT - LEFT) / 72;

/** Round steps for an axis: at most five lines between lo and hi. */
function ticks(lo: number, hi: number): number[] {
  const step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => (hi - lo) / s <= 4) ?? 1000;
  const out: number[] = [];
  for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + 1e-9; i++) out.push(Number((i * step).toFixed(1)));
  return out;
}

const axisText = { fontFamily: FONT_MONO, fontSize: 10, fill: INK_2 } as const;

export function YearChart({ spans, climate, units = 'metric' }: { spans: SpanInfo[]; climate: Climate; units?: Units }) {
  // Drawn in the measures the place uses: °F and inches for an American town, °C and mm elsewhere.
  const m = measures(units);
  const us = units === 'us';
  const c = climate.spans.map((s) => ({ ...s, t: m.temp(s.t), lo: m.temp(s.lo), hi: m.temp(s.hi), rain: m.rain(s.rain) }));
  const freezing = us ? 32 : 0;
  const rainText = (v: number) => (us ? v.toFixed(2) : v.toFixed(0));
  const [active, setActive] = useState<number | null>(null);
  const [today, setToday] = useState(1);
  const [table, setTable] = useState(false);
  useEffect(() => setToday(spanOn(spans, new Date())), [spans]);

  const tBy = us ? 10 : 5;
  const rBy = us ? 0.5 : 10;
  const tLo = Math.floor(Math.min(...c.map((s) => s.lo)) / tBy) * tBy;
  const tHi = Math.ceil(Math.max(...c.map((s) => s.hi)) / tBy) * tBy;
  const rHi = Math.max(rBy, Math.ceil(Math.max(...c.map((s) => s.rain)) / rBy) * rBy);
  const x = (i: number) => Number((LEFT + (i + 0.5) * STEP).toFixed(2));
  const r2 = (v: number) => Number(v.toFixed(2));
  const yT = (v: number) => r2(T_BOTTOM - ((v - tLo) / (tHi - tLo)) * (T_BOTTOM - T_TOP));
  const yR = (v: number) => r2(R_BOTTOM - (v / rHi) * (R_BOTTOM - R_TOP));

  const band = `M${c.map((s, i) => `${x(i).toFixed(1)} ${yT(s.hi).toFixed(1)}`).join('L')}L${[...c].reverse().map((s, i) => `${x(71 - i).toFixed(1)} ${yT(s.lo).toFixed(1)}`).join('L')}Z`;
  const mean = `M${c.map((s, i) => `${x(i).toFixed(1)} ${yT(s.t).toFixed(1)}`).join('L')}`;

  const shown = active ?? today;
  const s = c[shown - 1];
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    setActive(((shown - 1 + step + 72) % 72) + 1);
  };

  return (
    <figure style={{ margin: 0 }} className="min-w-0">
      <p className="tabular-nums" style={{ ...label, color: INK, margin: 0, minHeight: 36 }}>
        <span style={{ color: INK_2 }}>{shown === today && active === null ? 'These days · ' : ''}</span>
        {spans[shown - 1].dates} · {s.t.toFixed(1)} {m.tempUnit} ({Math.round(s.lo)} to {Math.round(s.hi)}) · {rainText(s.rain)} {m.rainUnit} rain · {s.light.toFixed(1)} h of daylight
      </p>
      <div className="overflow-x-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
        <svg
          viewBox={`0 0 ${W} 290`}
          role="img"
          tabIndex={0}
          aria-label={`Usual temperature and rain through the year, ${climate.fromYear} to ${climate.toYear}, in 72 five-day windows starting on 4 February. Use the left and right arrow keys to read each window.`}
          onKeyDown={onKey}
          onPointerLeave={() => setActive(null)}
          style={{ display: 'block', width: '100%', minWidth: 560, height: 'auto', touchAction: 'pan-x' }}
        >
          {/* Temperature panel. */}
          <text x={LEFT} y={8} style={axisText}>{m.tempUnit}</text>
          {ticks(tLo, tHi).map((v) => (
            <g key={`t${v}`}>
              <line x1={LEFT} x2={RIGHT} y1={yT(v)} y2={yT(v)} stroke={LINE} />
              <text x={LEFT - 6} y={yT(v)} textAnchor="end" dominantBaseline="central" style={axisText}>{v}</text>
            </g>
          ))}
          {/* Freezing, where the year reaches it. */}
          {freezing > tLo && freezing < tHi && <line x1={LEFT} x2={RIGHT} y1={yT(freezing)} y2={yT(freezing)} stroke={INK_2} strokeWidth={0.8} strokeDasharray="2 3" />}
          <path d={band} fill="#e9e9e6" />
          <path d={mean} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {/* Rain panel. */}
          <text x={LEFT} y={R_TOP - 8} style={axisText}>{us ? 'inches' : 'mm'} of rain in five days</text>
          {ticks(0, rHi).map((v) => (
            <g key={`r${v}`}>
              <line x1={LEFT} x2={RIGHT} y1={yR(v)} y2={yR(v)} stroke={LINE} />
              <text x={LEFT - 6} y={yR(v)} textAnchor="end" dominantBaseline="central" style={axisText}>{v}</text>
            </g>
          ))}
          {c.map((d, i) => {
            const h = R_BOTTOM - yR(d.rain);
            return h > 0.5 ? <rect key={d.id} x={Number((LEFT + i * STEP + 1).toFixed(2))} y={yR(d.rain)} width={Number((STEP - 2).toFixed(2))} height={Number(h.toFixed(2))} rx={Math.min(2, h / 2)} fill={INK} /> : null;
          })}

          {/* Months along the bottom, each at its 1st. */}
          {MONTHS.map((m, i) => {
            const mx = Number((LEFT + (fromFeb4(i + 1, 1) / 365) * (RIGHT - LEFT)).toFixed(2));
            return (
              <g key={m}>
                <line x1={mx} x2={mx} y1={R_BOTTOM} y2={R_BOTTOM + 5} stroke={INK_2} strokeWidth={0.8} />
                {/* 1 February falls three days before the end of the cycle: no room for its name. */}
                {mx < RIGHT - 26 && <text x={mx + 3} y={R_BOTTOM + 16} style={{ ...axisText, letterSpacing: '0.06em' }}>{m.toUpperCase()}</text>}
              </g>
            );
          })}

          {/* The window being read. */}
          <g pointerEvents="none">
            <rect x={Number((LEFT + (shown - 1) * STEP).toFixed(2))} y={T_TOP} width={Number(STEP.toFixed(2))} height={R_BOTTOM - T_TOP} fill={INK} opacity={0.07} />
            <circle cx={x(shown - 1)} cy={yT(s.t)} r={4.5} fill={INK} stroke="#fff" strokeWidth={2} />
          </g>
          {c.map((d, i) => (
            <rect key={d.id} x={Number((LEFT + i * STEP).toFixed(2))} y={0} width={Number(STEP.toFixed(2))} height={R_BOTTOM + 6} fill="transparent" onPointerEnter={() => setActive(d.id)} onPointerDown={() => setActive(d.id)} />
          ))}
        </svg>
      </div>
      <figcaption style={{ margin: '10px 0 0', fontSize: 14, lineHeight: 1.5, color: INK_2 }}>
        The grey band runs from the usual night low to the usual day high; the line is the mean{freezing > tLo && freezing < tHi ? ', and the dashed line is freezing' : ''}. Averages of {climate.fromYear} to {climate.toYear}.{' '}
        <button type="button" onClick={() => setTable((v) => !v)} aria-expanded={table} className="underline underline-offset-4" style={{ color: INK, minHeight: 44, cursor: 'pointer', background: 'none', border: 0, padding: 0, font: 'inherit' }}>
          {table ? 'Hide the table' : 'Show as a table'}
        </button>
      </figcaption>
      {table && (
        <div className="mt-3 max-h-[420px] overflow-auto" style={{ border: `1px solid ${LINE}`, borderRadius: 12 }}>
          <table className="w-full tabular-nums" style={{ borderCollapse: 'collapse', fontSize: 14, minWidth: 480 }}>
            <thead>
              <tr>
                {['Days', `Mean ${m.tempUnit}`, 'Low', 'High', `Rain ${m.rainUnit}`, 'Daylight h'].map((h, i) => (
                  <th key={h} scope="col" style={{ ...label, color: INK_2, textAlign: i ? 'right' : 'left', padding: '10px 12px', position: 'sticky', top: 0, background: '#fff', borderBottom: `1px solid ${LINE}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {c.map((d, i) => (
                <tr key={d.id}>
                  <th scope="row" style={{ textAlign: 'left', fontWeight: 400, padding: '6px 12px', whiteSpace: 'nowrap' }}>{spans[i].dates}</th>
                  {[d.t.toFixed(1), d.lo.toFixed(1), d.hi.toFixed(1), rainText(d.rain), d.light.toFixed(1)].map((v, j) => (
                    <td key={j} style={{ textAlign: 'right', padding: '6px 12px' }}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}
