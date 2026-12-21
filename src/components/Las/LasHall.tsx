'use client';

/**
 * The hall on /las: the 3D model of the 72 panels, which the reader can light
 * two ways (every panel, or only the seasons a satellite saw) and step through
 * season by season. The model has a band to itself; the name of the chosen
 * panel and the buttons sit under it, never over it.
 */
import dynamic from 'next/dynamic';
import { useState } from 'react';
import ModelFrame from '@/components/Model/ModelFrame';
import type { LitMode } from '@/lib/hall';

const loadScene = () => import('./LasHallScene');
const Scene = dynamic(loadScene, { ssr: false });

const btn = 'obs-label inline-flex min-h-[44px] min-w-[44px] items-center justify-center whitespace-nowrap rounded-full border px-4 transition-colors motion-reduce:transition-none';

export function LasHall({ names, start, seen }: { /** The 72 season names, in order. */ names: string[]; /** The panel shown first (1 to 72). */ start: number; /** How many of the 72 a satellite saw. */ seen: number }) {
  const [ko, setKo] = useState(start);
  const [mode, setMode] = useState<LitMode>('all');
  const step = (d: number) => setKo((k) => ((k - 1 + d + 72) % 72) + 1);

  return (
    <div className="min-w-0">
      <div id="hall-model" className="relative w-full overflow-hidden rounded-2xl border" style={{ borderColor: 'rgba(255,255,255,0.18)' }}>
        <ModelFrame
          preload={loadScene}
          poster="/images/models/hall.jpg"
          posterPortrait="/images/models/hall-portrait.jpg"
          alt="A dark hall with 72 glass panels hung in three rings, each a cell of algae above patterned mud, with visitors standing among them"
          className="h-[56svh] min-h-[300px] w-full lg:h-[68svh]"
        >
          {(api) => <Scene {...api} ko={ko} mode={mode} onPick={setKo} />}
        </ModelFrame>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" onClick={() => step(-1)} aria-label="Previous season" className={btn} style={{ borderColor: 'rgba(255,255,255,0.5)' }}>
            ←
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next season" className={btn} style={{ borderColor: 'rgba(255,255,255,0.5)' }}>
            →
          </button>
          <p className="min-w-0 pl-2 leading-tight" aria-live="polite">
            <span className="obs-label block" style={{ color: '#9a9a9a' }}>
              Panel {ko} of 72
            </span>
            <span className="text-[1.15rem]">{names[ko - 1]}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="How the hall is lit">
          {(
            [
              ['all', 'Every panel lit'],
              ['seen', `Only the ${seen} a satellite saw`],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={btn}
              style={mode === m ? { background: 'var(--obs-acid)', color: '#000', borderColor: 'var(--obs-acid)' } : { borderColor: 'rgba(255,255,255,0.5)' }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="obs-label mt-4" style={{ color: '#9a9a9a', textTransform: 'none' }}>
        3D model of a design, not built. Drag to turn it; choose a panel to walk up to it. Records: Berlin, 4 Feb 2025 – 3 Feb 2026.
      </p>
    </div>
  );
}
