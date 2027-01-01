'use client';

/**
 * The year as a wheel at the top of the calendar: 72 microseasons round a
 * circle from 4 February at the top, the 24 solar terms inside them and the
 * months outside. Pointing at a microseason (or tapping it, or moving with the
 * arrow keys) shows it in the middle; the link there goes to its entry below.
 * A hand marks today.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { ACID, FONT_MONO, INK, INK_2, INK_3, LINE } from '@/lib/design';
import { koOn } from '@/lib/seasons';
import { fill } from '@/i18n/format';
import type { CalendarText } from '@/i18n/locales/en/calendar';
import { isReading, nameIn, type CalendarTerm, type Reading } from './Seasons';

const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.5 };

// Radii in the drawing's own units; the drawing is 260 across.
const R_TERM = [66, 74];
const R_KO = [78, 106];
const R_MONTH = 124;

const TAU = Math.PI * 2;
/** Angle of a share of the year (0 at 4 February, at the top, going clockwise). */
const angleAt = (f: number) => f * TAU - Math.PI / 2;
const pt = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;

function arc(f0: number, f1: number, r0: number, r1: number) {
  const a0 = angleAt(f0);
  const a1 = angleAt(f1);
  const big = f1 - f0 > 0.5 ? 1 : 0;
  return `M${pt(r0, a0)} L${pt(r1, a0)} A${r1} ${r1} 0 ${big} 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0} ${r0} 0 ${big} 0 ${pt(r0, a0)}Z`;
}

/** Day of the year (0 to 364) counted from 4 February. */
function fromFeb4(month: number, day: number) {
  const doy = Math.round((Date.UTC(2025, month - 1, day) - Date.UTC(2025, 0, 1)) / 86400000);
  return (doy - 34 + 365) % 365;
}


/** `compact`: longer dates ("27.–31. Dez.") are set smaller, to stay inside the ring. */
export function Wheel({ terms, text, compact = false }: { terms: CalendarTerm[]; text: CalendarText['wheel']; compact?: boolean }) {
  const rows = terms.flatMap((t, ti) => t.rows.map((r) => ({ ...r, term: t, ti })));
  const [today, setToday] = useState<number | null>(null);
  const [chosen, setChosen] = useState(1);
  const [pointing, setPointing] = useState<number | null>(null);
  const [reading, setReading] = useState<Reading>('berlin');
  const [todayFrac, setTodayFrac] = useState<number | null>(null);
  const refs = useRef<(HTMLAnchorElement | SVGAElement | null)[]>([]);

  useEffect(() => {
    const now = new Date();
    const ko = koOn(now);
    setToday(ko);
    setChosen(ko);
    setTodayFrac(fromFeb4(now.getMonth() + 1, now.getDate()) / 365);
    const read = () => {
      try {
        const kept = localStorage.getItem('ms-calendar-reading');
        setReading(isReading(kept) ? kept : 'berlin');
      } catch {
        /* no storage: stay on Berlin */
      }
    };
    read();
    // The switch below the wheel says when the reading changes.
    window.addEventListener('ms-calendar-reading', read);
    return () => window.removeEventListener('ms-calendar-reading', read);
  }, []);

  const shown = pointing ?? chosen;
  const m = rows[shown - 1];

  const move = useCallback((to: number) => {
    const ko = ((to - 1 + 72) % 72) + 1;
    setChosen(ko);
    setPointing(null);
    // Keep focus on the wheel when moving round it with the keys; the buttons keep theirs.
    if (document.activeElement?.closest('.cal-wheel svg')) refs.current[ko - 1]?.focus();
  }, []);

  const onKey = (e: KeyboardEvent, ko: number) => {
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 3, PageUp: -3 };
    if (e.key in step) {
      e.preventDefault();
      move(ko + step[e.key]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'End') {
      e.preventDefault();
      move(72);
    }
  };

  const ta = todayFrac === null ? null : angleAt(todayFrac);

  return (
    <figure className="cal-wheel relative mx-auto w-full max-w-[36rem]" style={{ margin: 0 }}>
      <div className="relative w-full" style={{ aspectRatio: '1 / 1' }}>
        <svg
          viewBox="-130 -130 260 260"
          className="absolute inset-0 h-full w-full"
          role="group"
          aria-label={text.label}
          onPointerLeave={() => setPointing(null)}
        >
          {/* Quarters of the year, faint, behind everything. */}
          {[0, 1, 2, 3].map((qi) => (
            <path key={qi} d={arc(qi / 4, (qi + 1) / 4, R_TERM[0] - 4, R_KO[1] + 4)} fill={qi % 2 ? '#fafaf8' : '#f4f4f2'} aria-hidden />
          ))}

          {/* The 24 solar terms. */}
          {terms.map((t, ti) => {
            const on = m.ti === ti;
            return (
              <path key={t.romaji} d={arc(ti / 24 + 0.002, (ti + 1) / 24 - 0.002, R_TERM[0], R_TERM[1])} fill={on ? INK : LINE} style={{ transition: 'fill 200ms' }} aria-hidden />
            );
          })}

          {/* Month names on the outside, each at the 1st of its month. */}
          {text.months.map((mo, i) => {
            const a = angleAt(fromFeb4(i + 1, 1) / 365);
            return (
              <g key={mo} aria-hidden>
                <line x1={(R_KO[1] + 4) * Math.cos(a)} y1={(R_KO[1] + 4) * Math.sin(a)} x2={(R_KO[1] + 8) * Math.cos(a)} y2={(R_KO[1] + 8) * Math.sin(a)} stroke={INK_3} strokeWidth={0.5} />
                <text x={R_MONTH * Math.cos(a + 0.1)} y={R_MONTH * Math.sin(a + 0.1)} textAnchor="middle" dominantBaseline="central" style={{ fontFamily: FONT_MONO, fontSize: 6, letterSpacing: '0.08em', fill: INK_2, textTransform: 'uppercase' }}>
                  {mo}
                </text>
              </g>
            );
          })}

          {/* The 72 microseasons. Only the chosen one is in the tab order; the arrow keys move round. */}
          {rows.map((r, i) => {
            const ko = i + 1;
            const on = ko === shown;
            return (
              <a
                key={r.id}
                href={`#${r.slug}`}
                ref={(el) => {
                  refs.current[i] = el as unknown as SVGAElement;
                }}
                tabIndex={ko === chosen ? 0 : -1}
                aria-label={`${r.id}: ${nameIn(r, reading)}, ${r.dates}${ko === today ? `, ${text.today.toLowerCase()}` : ''}`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setPointing(ko)}
                onFocus={() => setChosen(ko)}
                onClick={(e) => {
                  // A click chooses it; the link in the middle goes to its entry.
                  e.preventDefault();
                  setChosen(ko);
                  setPointing(null);
                }}
                onKeyDown={(e) => onKey(e, ko)}
                className="cal-wheel-ko"
                style={{ ['--i' as string]: i, cursor: 'pointer', outline: 'none' }}
              >
                <path
                  d={arc(i / 72 + 0.0012, (i + 1) / 72 - 0.0012, R_KO[0], on ? R_KO[1] + 6 : R_KO[1])}
                  fill={r.colour}
                  stroke={on ? INK : 'none'}
                  strokeWidth={on ? 1.4 : 0}
                  style={{ transition: 'stroke-width 150ms' }}
                />
              </a>
            );
          })}

          {/* Today. */}
          {ta !== null && (
            <g aria-hidden pointerEvents="none">
              <line x1={(R_TERM[0] - 2) * Math.cos(ta)} y1={(R_TERM[0] - 2) * Math.sin(ta)} x2={(R_KO[1] + 8) * Math.cos(ta)} y2={(R_KO[1] + 8) * Math.sin(ta)} stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
              <circle className="cal-wheel-today" cx={(R_KO[1] + 10) * Math.cos(ta)} cy={(R_KO[1] + 10) * Math.sin(ta)} r={3.6} fill={ACID} stroke={INK} strokeWidth={0.9} />
            </g>
          )}
        </svg>

        {/* The microseason in the middle. */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex w-[46%] flex-col items-center text-center" aria-live="polite">
            <p className="tabular-nums" style={{ ...mono, margin: 0, color: INK_2 }}>
              {shown === today ? `${text.today} · ` : ''}
              {fill(text.count, { n: String(m.id).padStart(2, '0') })}
            </p>
            <p className={`${compact ? 'text-[clamp(1.05rem,4.4vw,1.9rem)] lg:text-[1.4rem] xl:text-[1.9rem]' : 'text-[clamp(1.6rem,7vw,3.4rem)]'} tabular-nums`} style={{ margin: '2px 0 0', lineHeight: 1, letterSpacing: '-0.04em' }}>
              {m.dates}
            </p>
            <p className="text-[clamp(0.85rem,2.6vw,1.15rem)] [overflow-wrap:anywhere]" style={{ margin: '8px 0 0', lineHeight: 1.25, letterSpacing: '-0.01em' }}>
              {nameIn(m, reading)}
            </p>
            <p className="hidden sm:block" style={{ ...mono, fontSize: 10, margin: '6px 0 0', color: INK_2 }}>
              {m.term.name}
            </p>
            <a
              href={`#${m.slug}`}
              className="pointer-events-auto mt-2 inline-flex min-h-[44px] items-center whitespace-nowrap underline underline-offset-4"
              style={{ ...mono, color: INK }}
            >
              {text.read} ↓
            </a>
          </div>
        </div>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={() => move(chosen - 1)} aria-label={text.previous} className="inline-flex h-11 w-11 items-center justify-center rounded-full" style={{ ...mono, border: `1px solid ${INK}`, background: '#fff', color: INK, cursor: 'pointer' }}>
          ←
        </button>
        <button type="button" onClick={() => move(chosen + 1)} aria-label={text.next} className="inline-flex h-11 w-11 items-center justify-center rounded-full" style={{ ...mono, border: `1px solid ${INK}`, background: '#fff', color: INK, cursor: 'pointer' }}>
          →
        </button>
        {today !== null && chosen !== today && (
          <button type="button" onClick={() => move(today)} className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-4" style={{ ...mono, border: `1px solid ${INK}`, background: ACID, color: INK, cursor: 'pointer' }}>
            {text.back}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
