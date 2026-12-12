'use client';

/**
 * A made calendar as a wheel: its 72 entries round a circle from 4 February
 * at the top, in the calendar's own colours, with its 24 terms inside and the
 * months outside. Pointing at an entry, tapping it or using the arrow keys
 * shows it in the middle. A hand marks today. While a calendar is being
 * written, entries that have not arrived yet are drawn pale.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ACID, FONT_MONO, INK, INK_2, INK_3, LINE } from '@/lib/design';
import type { SpanInfo } from '@/lib/almanac/types';
import { MONTHS, fromFeb4, label, spanOn } from './ui';

export interface WheelEntry {
  name: string;
  colour: string;
}

const R_TERM = [66, 74];
const R_KO = [78, 106];
const R_MONTH = 124;
const TAU = Math.PI * 2;
const angleAt = (f: number) => f * TAU - Math.PI / 2;
/** Two decimals, so the server and the browser print the same number. */
const n = (v: number) => Number(v.toFixed(2));
const pt = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
function arc(f0: number, f1: number, r0: number, r1: number) {
  const a0 = angleAt(f0);
  const a1 = angleAt(f1);
  return `M${pt(r0, a0)} L${pt(r1, a0)} A${r1} ${r1} 0 0 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0} ${r0} 0 0 0 ${pt(r0, a0)}Z`;
}

export function YearWheel({
  spans,
  entries,
  terms,
  accent = ACID,
  anchors = false,
  centre,
}: {
  spans: SpanInfo[];
  /** By span id; a missing entry has not been written yet. */
  entries: (WheelEntry | undefined)[];
  terms?: string[];
  accent?: string;
  /** True when the page has an element with id "s-<n>" for each entry. */
  anchors?: boolean;
  /** Shown in the middle instead of an entry (used while writing). */
  centre?: React.ReactNode;
}) {
  const [today, setToday] = useState<number | null>(null);
  const [todayFrac, setTodayFrac] = useState<number | null>(null);
  const [chosen, setChosen] = useState(1);
  const [pointing, setPointing] = useState<number | null>(null);
  const refs = useRef<(SVGGElement | null)[]>([]);

  useEffect(() => {
    const now = new Date();
    const id = spanOn(spans, now);
    setToday(id);
    setChosen(id);
    setTodayFrac(fromFeb4(now.getMonth() + 1, now.getDate()) / 365);
  }, [spans]);

  const shown = pointing ?? chosen;
  const entry = entries[shown - 1];
  const move = (to: number) => {
    const id = ((to - 1 + 72) % 72) + 1;
    setChosen(id);
    setPointing(null);
    if (document.activeElement?.closest('.cal-wheel svg')) refs.current[id - 1]?.focus();
  };
  const onKey = (e: KeyboardEvent, id: number) => {
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 3, PageUp: -3 };
    if (e.key in step) {
      e.preventDefault();
      move(id + step[e.key]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'End') {
      e.preventDefault();
      move(72);
    }
  };
  const ta = todayFrac === null ? null : angleAt(todayFrac);
  const termOn = spans[shown - 1].term;

  return (
    <figure className="cal-wheel relative mx-auto w-full max-w-[36rem]" style={{ margin: 0 }}>
      <div className="relative w-full" style={{ aspectRatio: '1 / 1' }}>
        <svg
          viewBox="-130 -130 260 260"
          className="absolute inset-0 h-full w-full"
          role="group"
          aria-label="The year as a wheel of 72 short seasons, starting on 4 February at the top. Use the arrow keys to move round it."
          onPointerLeave={() => setPointing(null)}
        >
          {Array.from({ length: 24 }, (_, ti) => (
            <path key={ti} d={arc(ti / 24 + 0.002, (ti + 1) / 24 - 0.002, R_TERM[0], R_TERM[1])} fill={termOn === ti ? INK : LINE} style={{ transition: 'fill 200ms' }} aria-hidden />
          ))}
          {MONTHS.map((mo, i) => {
            const a = angleAt(fromFeb4(i + 1, 1) / 365);
            return (
              <g key={mo} aria-hidden>
                <line x1={n((R_KO[1] + 4) * Math.cos(a))} y1={n((R_KO[1] + 4) * Math.sin(a))} x2={n((R_KO[1] + 8) * Math.cos(a))} y2={n((R_KO[1] + 8) * Math.sin(a))} stroke={INK_3} strokeWidth={0.5} />
                <text x={n(R_MONTH * Math.cos(a + 0.1))} y={n(R_MONTH * Math.sin(a + 0.1))} textAnchor="middle" dominantBaseline="central" style={{ fontFamily: FONT_MONO, fontSize: 6, letterSpacing: '0.08em', fill: INK_2, textTransform: 'uppercase' }}>
                  {mo}
                </text>
              </g>
            );
          })}
          {spans.map((s, i) => {
            const id = i + 1;
            const on = id === shown;
            const e = entries[i];
            return (
              <g
                key={id}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                role="button"
                tabIndex={id === chosen ? 0 : -1}
                aria-label={`${id}: ${e ? e.name : 'not written yet'}, ${s.dates}${id === today ? ', today' : ''}`}
                onPointerEnter={(ev) => ev.pointerType === 'mouse' && setPointing(id)}
                onFocus={() => setChosen(id)}
                onClick={() => {
                  setChosen(id);
                  setPointing(null);
                }}
                onKeyDown={(ev) => onKey(ev, id)}
                className="cal-wheel-ko"
                style={{ cursor: 'pointer', outline: 'none' }}
              >
                <path
                  d={arc(i / 72 + 0.0012, (i + 1) / 72 - 0.0012, R_KO[0], on ? R_KO[1] + 6 : R_KO[1])}
                  fill={e ? e.colour : '#ededea'}
                  stroke={on ? INK : 'none'}
                  strokeWidth={on ? 1.4 : 0}
                  style={{ transition: 'fill 400ms, stroke-width 150ms' }}
                />
              </g>
            );
          })}
          {ta !== null && (
            <g aria-hidden pointerEvents="none">
              <line x1={n((R_TERM[0] - 2) * Math.cos(ta))} y1={n((R_TERM[0] - 2) * Math.sin(ta))} x2={n((R_KO[1] + 8) * Math.cos(ta))} y2={n((R_KO[1] + 8) * Math.sin(ta))} stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
              <circle cx={n((R_KO[1] + 10) * Math.cos(ta))} cy={n((R_KO[1] + 10) * Math.sin(ta))} r={3.6} fill={accent} stroke={INK} strokeWidth={0.9} />
            </g>
          )}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex w-[46%] flex-col items-center text-center" aria-live="polite">
            {centre ?? (
              <>
                <p className="tabular-nums" style={{ ...label, margin: 0, color: INK_2 }}>
                  {shown === today ? 'Today · ' : ''}
                  {String(shown).padStart(2, '0')} of 72
                </p>
                <p className="text-[clamp(1.4rem,6vw,2.8rem)] tabular-nums" style={{ margin: '2px 0 0', lineHeight: 1, letterSpacing: '-0.04em' }}>
                  {spans[shown - 1].dates}
                </p>
                <p className="text-[clamp(0.85rem,2.6vw,1.15rem)] [overflow-wrap:anywhere]" style={{ margin: '8px 0 0', lineHeight: 1.25, letterSpacing: '-0.01em' }}>
                  {entry?.name ?? ''}
                </p>
                {terms?.[termOn] && (
                  <p className="hidden sm:block" style={{ ...label, fontSize: 10, margin: '6px 0 0', color: INK_2 }}>
                    {terms[termOn]}
                  </p>
                )}
                {anchors && (
                  <a href={`#s-${shown}`} className="pointer-events-auto mt-1 inline-flex min-h-[44px] items-center whitespace-nowrap underline underline-offset-4" style={{ ...label, color: INK }}>
                    Read it below ↓
                  </a>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {!centre && (
        <figcaption className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button type="button" onClick={() => move(chosen - 1)} aria-label="Previous season" className="inline-flex h-11 w-11 items-center justify-center rounded-full" style={{ ...label, border: `1px solid ${INK}`, background: '#fff', color: INK, cursor: 'pointer' }}>
            ←
          </button>
          <button type="button" onClick={() => move(chosen + 1)} aria-label="Next season" className="inline-flex h-11 w-11 items-center justify-center rounded-full" style={{ ...label, border: `1px solid ${INK}`, background: '#fff', color: INK, cursor: 'pointer' }}>
            →
          </button>
          {today !== null && chosen !== today && (
            <button type="button" onClick={() => move(today)} className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-4" style={{ ...label, border: `1px solid ${INK}`, background: ACID, color: INK, cursor: 'pointer' }}>
              Back to today
            </button>
          )}
        </figcaption>
      )}
    </figure>
  );
}
