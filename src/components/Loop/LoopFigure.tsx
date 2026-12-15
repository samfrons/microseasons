'use client';

/**
 * The loop drawn as a ring of six numbered steps, with the four places a
 * person could step in marked on it (A to D). Picking a place darkens the
 * part of the ring it acts on. With no script the ring and all four places
 * are still drawn and written out; the buttons then do nothing but read.
 *
 * The line of each arrow says how much is known about that step: solid where
 * a study elsewhere measured it, dashed where it is a reasonable guess,
 * dotted where nobody knows.
 */
import { useState } from 'react';

export type LinkKind = 'published' | 'guess' | 'unknown';

export interface LoopStep {
  title: string;
  body: string;
  /** How much is known about the arrow leaving this step. */
  next: LinkKind;
  /** The step's colour, from the calendar's season colours, and the text that reads on it. */
  colour: string;
  ink: string;
}

export interface Lever {
  letter: string;
  title: string;
  body: string;
  scale: string;
  /** Steps (0-based) and arrows (by the step they leave) this acts on. */
  steps: number[];
  links: number[];
}

const C = 200;
const R = 128;
const NODE = 23;
const angle = (i: number) => ((-90 + i * 60) * Math.PI) / 180;
const at = (a: number, r: number) => [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
const f = (n: number) => n.toFixed(1);

const DASH: Record<LinkKind, string | undefined> = { published: undefined, guess: '9 7', unknown: '1.5 8' };
export const KIND_WORD: Record<LinkKind, string> = {
  published: 'Measured in a study elsewhere',
  guess: 'A reasonable guess',
  unknown: 'Not known',
};

/** The arc from one step to the next, stopping short of both circles. */
function arc(i: number) {
  const pad = 0.27;
  const a0 = angle(i) + pad;
  const a1 = angle(i + 1) - pad;
  const [x0, y0] = at(a0, R);
  const [x1, y1] = at(a1, R);
  // Arrow head: two short strokes back from the tip, along the circle.
  const back = a1 - 0.1;
  const [hx1, hy1] = at(back, R + 8);
  const [hx2, hy2] = at(back, R - 8);
  return {
    line: `M${f(x0)} ${f(y0)}A${R} ${R} 0 0 1 ${f(x1)} ${f(y1)}`,
    head: `M${f(hx1)} ${f(hy1)}L${f(x1)} ${f(y1)}L${f(hx2)} ${f(hy2)}`,
  };
}

export function LoopFigure({ steps, levers }: { steps: LoopStep[]; levers: Lever[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  const lever = picked === null ? null : levers[picked];
  const stepOn = (i: number) => !lever || lever.steps.includes(i);
  const linkOn = (i: number) => !lever || lever.links.includes(i);

  // Where each letter sits: outside the ring by the part it acts on; the one
  // that acts on the whole ring sits in the middle.
  const badge = (l: Lever) => {
    if (l.links.length === steps.length) return [C, C] as const;
    if (l.links.length) {
      const mid = l.links.reduce((s, i) => s + i + 0.5, 0) / l.links.length;
      return at(angle(mid), R + 44);
    }
    return at(angle(l.steps[0]), R + 52);
  };

  return (
    <div className="grid grid-cols-12 gap-x-4 gap-y-10 lg:gap-x-8">
      <div className="col-span-12 min-w-0 lg:col-span-6">
        <svg
          viewBox="0 0 400 400"
          className="mx-auto block w-full max-w-[520px]"
          role="img"
          aria-label="Six numbered steps joined in a ring by arrows. The first three arrows are solid, the next two dashed, the last dotted. Four letters, A to D, mark where a person could step in."
        >
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {steps.map((s, i) => {
              const a = arc(i);
              const on = linkOn(i);
              return (
                <g key={i} stroke={s.colour} opacity={on ? 1 : 0.22} strokeWidth={lever && on ? 6 : 3.5} style={{ transition: 'opacity .3s' }}>
                  <path d={a.line} strokeDasharray={DASH[s.next]} />
                  <path d={a.head} />
                </g>
              );
            })}
          </g>
          {steps.map((s, i) => {
            const [x, y] = at(angle(i), R);
            const on = stepOn(i);
            const strong = lever !== null && lever.steps.includes(i);
            return (
              <g key={i} opacity={on ? 1 : 0.3} style={{ transition: 'opacity .3s' }}>
                <circle cx={f(x)} cy={f(y)} r={strong ? NODE + 4 : NODE} fill={s.colour} stroke={strong ? 'var(--ink)' : 'none'} strokeWidth={2} />
                <text x={f(x)} y={f(y + 7)} textAnchor="middle" fontSize={20} fill={s.ink} style={{ fontFamily: 'var(--font-hanken), system-ui, sans-serif' }}>
                  {i + 1}
                </text>
              </g>
            );
          })}
          {levers.map((l, i) => {
            const [x, y] = badge(l);
            const on = picked === null || picked === i;
            return (
              <g key={l.letter} opacity={on ? 1 : 0.25} style={{ transition: 'opacity .3s' }}>
                <rect x={f(x - 15)} y={f(y - 15)} width={30} height={30} rx={6} fill="var(--acid)" stroke="var(--ink)" strokeWidth={picked === i ? 2.5 : 1.2} />
                <text x={f(x)} y={f(y + 6)} textAnchor="middle" fontSize={17} fill="#000" style={{ fontFamily: 'var(--font-plex-mono), ui-monospace, monospace' }}>
                  {l.letter}
                </text>
              </g>
            );
          })}
        </svg>

        <ul className="mx-auto mt-6 flex max-w-[520px] flex-wrap gap-x-6 gap-y-2 text-[13px]" style={{ color: 'var(--ink-2)' }}>
          {(['published', 'guess', 'unknown'] as LinkKind[]).map((k) => (
            <li key={k} className="flex items-center gap-2 whitespace-nowrap">
              <svg viewBox="0 0 36 6" width="36" height="6" aria-hidden="true">
                <line x1="1" x2="35" y1="3" y2="3" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeDasharray={DASH[k]} />
              </svg>
              {KIND_WORD[k]}
            </li>
          ))}
        </ul>
      </div>

      <div className="col-span-12 min-w-0 lg:col-span-6">
        <p className="label mb-4" style={{ color: 'var(--ink-3)' }}>
          The six steps
        </p>
        <ol>
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="grid grid-cols-[2.25rem_1fr] gap-x-3 border-t py-3"
              style={{ borderColor: 'var(--rule)', opacity: stepOn(i) || linkOn(i) ? 1 : 0.4, transition: 'opacity .3s' }}
            >
              <span
                className="label inline-flex h-7 w-7 items-center justify-center rounded-full"
                style={{ background: s.colour, color: s.ink }}
              >
                {i + 1}
              </span>
              <span>
                <span className="serif block text-[18px] leading-[1.25]">{s.title}</span>
                <span className="mt-1 block text-[14px] leading-[1.55]" style={{ color: 'var(--ink-2)' }}>
                  {s.body}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="col-span-12 min-w-0">
        <p className="label mb-4" style={{ color: 'var(--ink-3)' }}>
          Four places to step in · pick one to see where it acts
        </p>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {levers.map((l, i) => {
            const on = picked === i;
            return (
              <li key={l.letter} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(on ? null : i)}
                  className="flex h-full min-h-[44px] w-full flex-col rounded-2xl border p-5 text-left transition-colors duration-300"
                  style={{
                    borderColor: 'var(--ink)',
                    background: on ? 'var(--acid)' : '#fff',
                    color: 'var(--ink)',
                  }}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className="label inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
                      style={{ background: on ? '#fff' : 'var(--acid)', color: '#000', border: '1px solid #000' }}
                    >
                      {l.letter}
                    </span>
                    <span className="serif text-[20px] leading-[1.15]">{l.title}</span>
                  </span>
                  <span className="mt-3 block text-[14px] leading-[1.6]" style={{ color: on ? 'var(--ink)' : 'var(--ink-2)' }}>
                    {l.body}
                  </span>
                  <span className="label mt-auto block pt-4" style={{ color: on ? 'var(--ink)' : 'var(--ink-3)' }}>
                    {l.scale}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
