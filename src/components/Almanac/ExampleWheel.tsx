'use client';

/**
 * The example calendar as a small wheel for the top of "make your own": the
 * 72 short seasons round a circle from 4 February at the top, in the year's
 * colours, with the few entries we quote raised. The middle shows one of them
 * and moves on every few seconds until the visitor picks one themselves.
 */
import { useEffect, useState } from 'react';
import { INK, INK_2 } from '@/lib/design';
import { yearColour } from '@/lib/yearColour';
import { label } from './ui';

export interface ExampleRow {
  ko: number;
  dates: string;
  name: string;
}

const TAU = Math.PI * 2;
const pt = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
function arc(i: number, r0: number, r1: number) {
  const a0 = ((i + 0.08) / 72) * TAU - Math.PI / 2;
  const a1 = ((i + 0.92) / 72) * TAU - Math.PI / 2;
  return `M${pt(r0, a0)} L${pt(r1, a0)} A${r1} ${r1} 0 0 1 ${pt(r1, a1)} L${pt(r0, a1)} A${r0} ${r0} 0 0 0 ${pt(r0, a0)}Z`;
}

export function ExampleWheel({ place, rows }: { place: string; rows: ExampleRow[] }) {
  const [at, setAt] = useState(Math.min(2, rows.length - 1));
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (touched || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setAt((i) => (i + 1) % rows.length), 3500);
    return () => clearInterval(timer);
  }, [touched, rows.length]);

  const choose = (i: number) => {
    setTouched(true);
    setAt(i);
  };
  const shown = rows[at];

  return (
    <figure className="mx-auto w-full max-w-[17rem] sm:max-w-[26rem]" style={{ margin: '0 auto' }}>
      <div className="relative w-full" style={{ aspectRatio: '1 / 1' }}>
        <svg viewBox="-116 -116 232 232" className="absolute inset-0 h-full w-full" aria-hidden>
          {Array.from({ length: 72 }, (_, i) => {
            const on = shown.ko === i + 1;
            const quoted = rows.some((r) => r.ko === i + 1);
            return <path key={i} d={arc(i, 70, on ? 114 : quoted ? 108 : 104)} fill={yearColour(i + 1)} stroke={on ? INK : 'none'} strokeWidth={on ? 1.6 : 0} style={{ transition: 'stroke-width 150ms' }} />;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-[52%] text-center" aria-live={touched ? 'polite' : 'off'}>
            <p className="tabular-nums" style={{ ...label, margin: 0, color: INK_2 }}>{shown.dates}</p>
            <p className="text-[clamp(1rem,4.4vw,1.5rem)] lg:text-[clamp(1.1rem,1.7vw,1.5rem)]" style={{ margin: '6px 0 0', lineHeight: 1.15, letterSpacing: '-0.02em', minHeight: '3.45em' }}>
              {shown.name}
            </p>
          </div>
        </div>
      </div>
      <figcaption>
        <p style={{ ...label, margin: '10px 0 8px', color: INK_2, textAlign: 'center' }}>An example · {place}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {rows.map((r, i) => (
            <button
              key={r.ko}
              type="button"
              aria-pressed={i === at}
              onClick={() => choose(i)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-4"
              style={{ border: `1px solid ${i === at ? INK : '#cfcfca'}`, background: '#fff', color: INK, fontSize: 14, cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: yearColour(r.ko) }} />
              {r.dates}
            </button>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
