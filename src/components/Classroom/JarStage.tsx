'use client';

/**
 * The classroom jar as a 3D model, with the switches a class would want to
 * try: cut it open, clip the resistor on and off, cover it. The numbered list
 * beside it is the same seven parts as the drawing further down; choosing one
 * picks it out in the model.
 */
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { mudCellParts } from '@/components/Commons/MudCell';
import ModelFrame from '@/components/Model/ModelFrame';
import { MODEL_CELL, loadedVolts } from '@/lib/mudCellModel';
import { Choice } from './controls';

const loadScene = () => import('./JarScene');
const JarScene = dynamic(loadScene, { ssr: false });

export function JarStage() {
  const [cut, setCut] = useState(true);
  const [load, setLoad] = useState(true);
  const [lit, setLit] = useState(true);
  const [part, setPart] = useState<number | null>(null);
  const [turn, setTurn] = useState(0);
  const volts = load ? loadedVolts(1000) : MODEL_CELL.openV;
  const reading = `${volts.toFixed(2)} V`;
  const chosen = mudCellParts.find((p) => p.n === part);

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[16px] sm:aspect-[16/11] lg:aspect-[5/4]" style={{ background: '#ebe7e0' }}>
          <ModelFrame
            preload={loadScene}
            poster="/images/models/jar.jpg"
            posterPortrait="/images/models/jar-portrait.jpg"
            alt="A litre jar cut open to show dark mud under clear water, a black felt disc buried in the mud and another just under the water surface. Two wires leave through the lid and run down to a resistor and a meter on the bench."
            style={{ position: 'absolute', inset: 0, filter: lit ? 'none' : 'brightness(0.5) saturate(0.7)', transition: 'filter .6s ease' }}
          >
            {(api) => <JarScene {...api} cut={cut} load={load} lit={lit} highlight={part} turn={turn} reading={reading} />}
          </ModelFrame>
          <div className="absolute bottom-3 right-3 flex gap-2">
            <button type="button" onClick={() => setTurn((t) => t - 1)} aria-label="Turn the jar to the left" className="grid h-11 w-11 place-items-center rounded-full border bg-white" style={{ borderColor: 'var(--ink)' }}>
              <span aria-hidden>←</span>
            </button>
            <button type="button" onClick={() => setTurn((t) => t + 1)} aria-label="Turn the jar to the right" className="grid h-11 w-11 place-items-center rounded-full border bg-white" style={{ borderColor: 'var(--ink)' }}>
              <span aria-hidden>→</span>
            </button>
          </div>
        </div>
        <p className="label mt-4" style={{ color: 'var(--ink-2)' }}>
          Drag sideways to turn the jar · An illustration of the design, not a photograph
        </p>
      </div>

      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-4 border-b pb-3" style={{ borderColor: 'var(--ink)' }}>
          <p className="label" aria-live="polite">
            The meter reads {reading}
          </p>
          <p className="label" style={{ color: 'var(--ink-2)' }}>
            Example cell
          </p>
        </div>

        <div className="mt-5 space-y-3">
          <Choice label="The jar" value={cut ? 'cut' : 'whole'} onChange={(v) => setCut(v === 'cut')} options={[['cut', 'Cut open'], ['whole', 'Whole']]} />
          <Choice label="The resistor" value={load ? 'on' : 'off'} onChange={(v) => setLoad(v === 'on')} options={[['on', 'Clipped on'], ['off', 'Taken off']]} />
          <Choice label="The light" value={lit ? 'day' : 'dark'} onChange={(v) => setLit(v === 'day')} options={[['day', 'Daylight'], ['dark', 'Covered']]} />
        </div>

        <p className="mt-5 max-w-[52ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }} aria-live="polite">
          {load
            ? 'The dots are electrons. They leave the mud by the buried electrode, pass through the resistor and arrive at the electrode in the water, where oxygen takes them up.'
            : 'With the resistor off, the circuit is open and nothing flows. The meter now shows the highest voltage the cell can reach, which is not the voltage it works at.'}{' '}
          {lit
            ? 'In daylight the green film of algae near the top gives off oxygen.'
            : 'Covered, the algae stop making oxygen and go on using it. Published cells have then gone both ways, up in one study and down in another: see the second lesson.'}
        </p>

        <p className="label mt-8" style={{ color: 'var(--ink-2)' }}>
          Seven parts · choose one to find it
        </p>
        <ol className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-x-6 border-t" style={{ borderColor: 'var(--rule)' }}>
          {mudCellParts.map((p) => (
            <li key={p.n} className="min-w-0 border-b" style={{ borderColor: 'var(--rule)' }}>
              <button type="button" aria-pressed={part === p.n} onClick={() => setPart(part === p.n ? null : p.n)} className="flex min-h-[44px] w-full items-center gap-3 py-2 text-left">
                <span className="mono grid h-6 w-6 flex-none place-items-center rounded-full border text-[11px]" style={{ borderColor: 'var(--ink)', background: part === p.n ? 'var(--acid)' : '#fff' }}>
                  {p.n}
                </span>
                <span className="text-[16px] leading-tight">{p.part}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-4 min-h-[3.4em] max-w-[52ch] text-[15px] leading-[1.7]" style={{ color: 'var(--ink-2)' }} aria-live="polite">
          {chosen ? chosen.note : 'The same seven numbers mark the drawing below.'}
        </p>
      </div>
    </div>
  );
}

export default JarStage;
