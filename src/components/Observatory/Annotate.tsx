'use client';

/**
 * A note on one piece of data. The visitor picks a stance (it matches, it
 * does not, it cannot be trusted, it misses something, or context) and says
 * why. The note keeps the datum's kind, so a remark on a model value is never
 * mistaken for a remark on a measurement.
 */
import { useId, useState } from 'react';
import { GROUPS, STANCES, datum, type Stance } from '@/lib/sources';

export function Annotate({ target, count, dark = false, onSave }: { target: string; count: number; dark?: boolean; onSave: (stance: Stance, text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [stance, setStance] = useState<Stance>('confirm');
  const [text, setText] = useState('');
  const id = useId();
  const d = datum(target);
  if (!d) return null;
  const ink = dark ? '#fff' : 'var(--obs-ink)';
  const pill = (on: boolean) => ({ borderColor: ink, background: on ? 'var(--obs-acid)' : 'transparent', color: on ? '#000' : ink });
  return (
    <div className="mt-4">
      <button className="obs-label inline-flex min-h-[44px] items-center rounded-full border px-4" style={pill(false)} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {open ? 'Close' : 'Annotate'}
        {count > 0 && <sup className="ml-1">{count}</sup>}
      </button>
      {open && (
        <form
          id={id}
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            onSave(stance, text);
            setText('');
            setOpen(false);
          }}
        >
          <p className="obs-label" style={{ color: dark ? '#9a9a9a' : 'var(--obs-2)' }}>
            {d.label} | {GROUPS[d.group].label}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Your stance">
            {(Object.keys(STANCES) as Stance[]).map((s) => (
              <button type="button" key={s} className="obs-label rounded-full border px-2.5 py-1" style={pill(stance === s)} aria-pressed={stance === s} onClick={() => setStance(s)}>
                {STANCES[s]}
              </button>
            ))}
          </div>
          <label className="mt-3 block">
            <span className="sr-only">Your note</span>
            <input
              className="obs-input"
              style={dark ? { borderColor: '#fff', color: '#fff' } : undefined}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="What did you see, and how do you know?"
              maxLength={280}
            />
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <button className="obs-label rounded-full border px-3 py-1.5" style={pill(true)}>
              Save note
            </button>
            <span className="obs-label" style={{ textTransform: 'none', letterSpacing: '0.02em', opacity: 0.8 }}>Saved on this device only. Nobody else sees it yet.</span>
          </div>
        </form>
      )}
    </div>
  );
}
