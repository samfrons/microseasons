'use client';

import { useRef, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { microseasons } from '@/data/microseasons';
import { ACID, FONT_MONO } from '@/lib/design';
import { succession } from '@/lib/succession';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' };

/**
 * The year as one strip of 72 panels, in hall order: drag or click to go to
 * another panel, arrow keys to step. Each mark carries the colour of the
 * organism proposed for that panel, so the strip reads like the hall.
 */
export function PanelSlider({ ko, onKo, label = 'Panel', compact = false }: { ko: number; onKo: (k: number) => void; label?: string; /** Name only every third month, for a narrow strip. */ compact?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const at = (e: RPointerEvent) => {
    const r = track.current!.getBoundingClientRect();
    onKo(Math.min(72, Math.max(1, Math.floor(((e.clientX - r.left) / r.width) * 72) + 1)));
  };
  const m = microseasons[ko - 1];
  return (
    <div>
      <div
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={72}
        aria-valuenow={ko}
        aria-valuetext={`${label} ${ko} of 72, ${m.nameEn}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          at(e);
        }}
        onPointerMove={(e) => e.buttons === 1 && at(e)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') onKo(((ko + 70) % 72) + 1);
          else if (e.key === 'ArrowRight') onKo((ko % 72) + 1);
          else return;
          e.preventDefault();
        }}
        style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 1, height: 30, cursor: 'ew-resize', touchAction: 'none', background: 'rgba(0,0,0,0.55)', borderRadius: 8, padding: '4px 6px' }}
      >
        {succession.map((x, i) => {
          const on = i + 1 === ko;
          return <span key={i} style={{ flex: 1, height: on ? '100%' : '55%', background: on ? ACID : x.organism.bright, opacity: on ? 1 : 0.8, borderRadius: 2, transition: 'height .25s ease' }} />;
        })}
      </div>
      <div style={{ position: 'relative', height: 14, margin: '3px 6px 0' }}>
        {microseasons.map((x, i) =>
          i === 0 || x.startDate.month !== microseasons[i - 1].startDate.month ? (
            <span key={i} className={x.startDate.month % 3 === 2 ? undefined : compact ? 'hidden' : 'hidden md:block'} style={{ ...mono, position: 'absolute', left: `${(i / 72) * 100}%`, color: '#9a9a9a', fontSize: 9 }}>
              {MONTHS[x.startDate.month - 1]}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}

