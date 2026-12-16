'use client';

/** Small shared controls for the classroom page's models and activities. */
import type { ReactNode } from 'react';

/** Two or three options side by side, one chosen: a labelled row of pill buttons. */
export function Choice<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1" role="group" aria-label={label}>
      <span className="label w-full flex-none sm:w-[7.5rem]" style={{ color: 'var(--ink-2)' }}>
        {label}
      </span>
      <span className="flex flex-wrap gap-2">
        {options.map(([v, text]) => (
          <Pill key={v} pressed={value === v} onClick={() => onChange(v)}>
            {text}
          </Pill>
        ))}
      </span>
    </div>
  );
}

/** A pill button: black when chosen, outlined when not. */
export function Pill({ pressed, onClick, children, disabled, accent = false }: { pressed?: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; /** Filled with the accent: the one thing to press next. */ accent?: boolean }) {
  const on = pressed === true;
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="label inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border px-4 transition-colors disabled:opacity-40"
      style={{ borderColor: 'var(--ink)', background: on ? 'var(--ink)' : accent ? 'var(--acid)' : '#fff', color: on ? '#fff' : '#000' }}
    >
      {children}
    </button>
  );
}

/** A big figure with a small label over it. */
export function Figure({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="min-w-0">
      <p className="label" style={{ color: 'var(--ink-2)' }}>
        {label}
      </p>
      <p className="tabular-nums mt-1 text-[clamp(1.5rem,2.6vw,2rem)] leading-none" style={{ letterSpacing: '-0.02em' }}>
        {value}
        {unit && <span className="ml-1 text-[0.55em]" style={{ color: 'var(--ink-2)', letterSpacing: 0 }}>{unit}</span>}
      </p>
    </div>
  );
}
