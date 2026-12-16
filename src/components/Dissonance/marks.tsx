/**
 * The small signs /dissonance is drawn with: how firm a claim is (six cells,
 * filled from the left), what sort of change a record is (a line drawing),
 * and which part of the world it belongs to (a colour). Plain markup, usable
 * on the server and in the browser.
 */
import { LEVELS, kindOf, levelOf, levelRank, systemOf, type Kind, type Level, type System } from '@/lib/dissonanceTerms';

/** Six cells, filled to the level: all six for observed, one for speculative. */
export function LevelStrip({ level, label = true, prefix }: { level: Level; label?: boolean; prefix?: string }) {
  const rank = levelRank(level);
  const name = levelOf(level).name;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" title={levelOf(level).gloss}>
      <span className="inline-flex gap-[2px]" role="img" aria-label={`${prefix ? `${prefix}: ` : ''}${name}, ${rank} of ${LEVELS.length}`}>
        {LEVELS.map((l, i) => (
          <span
            key={l.id}
            className="inline-block h-[10px] w-[7px] rounded-[1px]"
            style={{ background: i < rank ? 'var(--ink)' : 'transparent', border: '1px solid var(--ink)', opacity: i < rank ? 1 : 0.35 }}
          />
        ))}
      </span>
      {label && (
        <span className="label" style={{ color: 'var(--ink-2)' }}>
          {prefix ? `${prefix} · ` : ''}
          {name}
        </span>
      )}
    </span>
  );
}

const strokes = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** A line drawing for each sort of change, 20 px square. */
export function KindMark({ kind, size = 20 }: { kind: Kind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" className="shrink-0" {...strokes}>
      {kind === 'timing' && (
        <>
          <circle cx="7.5" cy="10" r="4.5" />
          <circle cx="12.5" cy="10" r="4.5" />
        </>
      )}
      {kind === 'trend' && (
        <>
          <path d="M3 15.5 16 5" />
          <path d="M11 4.5h5.5V10" />
        </>
      )}
      {kind === 'stock' && (
        <>
          <path d="M4 4.5v11h12v-11" />
          <path d="M4 11.5h12" />
          <path d="M7 14h6" strokeDasharray="1 2.4" />
        </>
      )}
      {kind === 'threshold' && <path d="M2.5 6H9c1.6 0 1.6 8 3.2 8h5.3" />}
      {kind === 'pressure' && (
        <>
          <circle cx="10" cy="10" r="2.6" />
          <path d="M10 2.5v3M10 14.5v3M2.5 10h3M14.5 10h3" />
        </>
      )}
    </svg>
  );
}

export function KindChip({ kind }: { kind: Kind }) {
  return (
    <span className="label inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1" style={{ borderColor: 'var(--ink)' }} title={kindOf(kind).gloss}>
      <KindMark kind={kind} size={14} />
      {kindOf(kind).name}
    </span>
  );
}

export function SystemTag({ system, short = false }: { system: System; short?: boolean }) {
  const s = systemOf(system);
  return (
    <span className="label inline-flex items-center gap-2 whitespace-nowrap">
      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: s.colour }} aria-hidden="true" />
      {short ? s.short : s.name}
    </span>
  );
}

/** An outlined pill, for a fact about a record. */
export function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="label inline-block whitespace-nowrap rounded-full border bg-white px-2.5 py-1" style={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}>
      {children}
    </span>
  );
}
