'use client';

/**
 * The card for one part of the panel: its number, name, what it does, what it
 * is made of, and how sure the figures are. Used by the parts explorer on the
 * schematics page and by the take-apart view in the observatory.
 */
import type { CSSProperties } from 'react';
import { MONO_FONT } from '@/lib/twin/blueprint';
import { PARTS, stepOf } from '@/lib/twin/fabrication';

const INK = '#111827';
const PANELS = 72;
const mono: CSSProperties = { fontFamily: MONO_FONT, letterSpacing: '.1em', textTransform: 'uppercase', fontSize: 11 };

export const BASIS: Record<string, string> = { design: 'Design value', literature: 'From the literature', vendor: 'From a catalogue', assumed: 'Assumed, untested', measured: 'Measured' };

export function Basis({ b }: { b: string }) {
  const weak = b === 'assumed';
  return (
    <span style={{ ...mono, fontSize: 10, padding: '2px 7px', border: `1px ${weak ? 'dashed' : 'solid'} ${INK}`, whiteSpace: 'nowrap' }} title={BASIS[b]}>
      {BASIS[b]}
    </span>
  );
}

export function PartCard({ chosen, stepHref }: { chosen: (typeof PARTS)[number]; stepHref?: string }) {
  return (
    <div style={{ border: `1px solid ${INK}`, padding: 16, marginBottom: 16 }}>
      <p style={{ ...mono, color: INK, margin: 0 }}>
        Item {chosen.n} | {chosen.qty} per panel | {chosen.qty * PANELS} for {PANELS}
      </p>
      <p style={{ fontSize: '1.4rem', letterSpacing: '-0.02em', margin: '6px 0 4px' }}>{chosen.name}</p>
      <p style={{ margin: '0 0 8px', lineHeight: 1.5 }}>{chosen.role}</p>
      <p style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', margin: 0, lineHeight: 1.6, overflowWrap: 'anywhere' }}>
        {chosen.material}
        <br />
        {chosen.spec}
      </p>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
        <Basis b={chosen.basis} />
        <a
          href={stepHref ?? '#build'}
          style={{ ...mono, color: INK, textDecoration: 'underline' }}
          onClick={stepHref ? undefined : () => window.dispatchEvent(new CustomEvent('ms-build-step', { detail: stepOf(chosen.id) }))}
        >
          Goes on in step {stepOf(chosen.id) + 1}
        </a>
      </div>
    </div>
  );
}
