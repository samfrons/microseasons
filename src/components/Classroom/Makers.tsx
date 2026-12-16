'use client';

/**
 * Two things a class can make on the page: its own microseason card, and a
 * plan for a data logger (which sensors, and what one line of its file would
 * hold). Nothing typed or chosen here is sent anywhere or kept.
 */
import { useState } from 'react';
import type { SensorIdea } from '@/data/classroom';

/* ---------- A microseason card to fill in ---------- */

const line = 'w-full min-w-0 border-0 border-b bg-transparent px-0 py-1 text-[15px] leading-[28px] placeholder:text-[color:var(--ink-3)] focus:outline-none focus:border-[color:var(--ink)]';

export function SeasonCardMaker() {
  const [name, setName] = useState('');
  const [signal, setSignal] = useState('');
  const [prediction, setPrediction] = useState('');
  const rule = { borderColor: 'var(--ink-3)' };
  return (
    <form className="index-card h-full px-6 pb-7" style={{ outline: '1.5px dashed var(--ink)', outlineOffset: -1 }} onSubmit={(e) => e.preventDefault()} aria-label="Write your own microseason">
      <div className="h-12 flex items-center justify-between label">
        <span>Your microseason</span>
        <span className="rounded-full px-2 py-0.5" style={{ background: 'var(--acid)' }}>Write here</span>
      </div>
      <label className="block">
        <span className="sr-only">Its name</span>
        <textarea rows={2} value={name} onChange={(e) => setName(e.target.value)} maxLength={70} placeholder="Name it for what you noticed" className={`${line} resize-none text-[24px] leading-[28px] placeholder:text-[24px]`} style={{ ...rule, letterSpacing: '-0.02em' }} />
      </label>
      <label className="mt-4 block">
        <span className="mono text-[12px]" style={{ color: 'var(--ink-2)' }}>begins when</span>
        <input value={signal} onChange={(e) => setSignal(e.target.value)} maxLength={80} placeholder="the sign you can see" className={line} style={rule} />
      </label>
      <label className="mt-3 block">
        <span className="mono text-[12px]" style={{ color: 'var(--ink-2)' }}>we predict</span>
        <input value={prediction} onChange={(e) => setPrediction(e.target.value)} maxLength={80} placeholder="what the cells will do" className={line} style={rule} />
      </label>
      <p className="label mt-4" style={{ color: 'var(--ink-2)', textTransform: 'none', letterSpacing: '0.02em' }}>
        {name && signal && prediction ? 'That is one of your 72. It stays on this screen only.' : 'Stays on this screen only.'}
      </p>
    </form>
  );
}

/* ---------- Plan a logger ---------- */

const box = 'min-w-0 flex-1 rounded-[14px] border px-4 py-3';

function Arrow() {
  return (
    <span aria-hidden className="flex flex-none items-center justify-center self-center py-1 lg:px-1">
      <svg viewBox="0 0 24 24" width="22" height="22" className="rotate-90 lg:rotate-0">
        <path d="M2 12h18M14 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    </span>
  );
}

/** The chain from jar to shared record, with the sensors the reader switches on feeding the small computer. */
export function LoggerPlanner({ sensors }: { sensors: SensorIdea[] }) {
  const withColumn = sensors.filter((s) => s.column);
  const [on, setOn] = useState<string[]>(['volts', 'mud']);
  const flip = (id: string) => setOn((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  const chosen = withColumn.filter((s) => on.includes(s.id));
  const side = chosen.filter((s) => s.id !== 'volts');
  const volts = on.includes('volts');
  const head = ['time', ...chosen.map((s) => s.column!.name)];
  const row = ['2027-10-14 09:00', ...chosen.map((s) => s.column!.example)];
  const dim = { opacity: 0.35 };

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <div className="min-w-0">
        <p className="label" style={{ color: 'var(--bone-2)' }}>
          Switch sensors on and off
        </p>
        <ul className="mt-3 border-t" style={{ borderColor: 'rgba(255,255,255,.25)' }}>
          {withColumn.map((s) => {
            const sel = on.includes(s.id);
            return (
              <li key={s.id} className="border-b" style={{ borderColor: 'rgba(255,255,255,.25)' }}>
                <button type="button" role="switch" aria-checked={sel} onClick={() => flip(s.id)} className="flex min-h-[52px] w-full items-center gap-4 py-2 text-left">
                  <span aria-hidden className="relative h-6 w-11 flex-none rounded-full border" style={{ borderColor: '#fff', background: sel ? 'var(--acid)' : 'transparent' }}>
                    <span className="absolute top-[3px] h-4 w-4 rounded-full transition-[left] motion-reduce:transition-none" style={{ left: sel ? 22 : 4, background: sel ? '#000' : '#fff' }} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[17px] leading-tight">{s.title}</span>
                    <span className="label block" style={{ color: 'var(--bone-2)' }}>{s.level}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="min-w-0">
        <p className="label" style={{ color: 'var(--bone-2)' }}>
          From the jar to the shared record
        </p>
        <ol className="mt-3 flex flex-col lg:flex-row lg:items-stretch" aria-label="How a reading travels">
          {[
            ['The jar', 'Mud cell with its resistor', true],
            ['Converter', 'Turns the voltage into a number', volts],
            ['Small computer', 'Adds the time; reads the other sensors', true],
            ['Card or Wi-Fi', 'Keeps each line of the file', true],
            ['Open record', 'Beside other schools’ readings', true],
          ].map(([t, d, lit], i) => (
            <li key={t as string} className="contents">
              {i > 0 && <Arrow />}
              <div className={box} style={{ borderColor: '#fff', ...(lit ? {} : dim), ...(i === 4 ? { background: 'var(--acid)', color: '#000', borderColor: 'var(--acid)' } : {}) }}>
                <p className="text-[17px] leading-tight">{t}</p>
                <p className="mt-1 text-[13px] leading-snug" style={{ opacity: 0.75 }}>{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 flex flex-wrap items-center gap-2 text-[14px]" aria-live="polite">
          <span className="label" style={{ color: 'var(--bone-2)' }}>Also wired to the small computer:</span>
          {side.length ? (
            side.map((s) => (
              <span key={s.id} className="label rounded-full border px-3 py-1 whitespace-nowrap" style={{ borderColor: '#fff' }}>
                {s.title}
              </span>
            ))
          ) : (
            <span className="label" style={{ color: 'var(--bone-2)' }}>nothing yet</span>
          )}
        </p>

        <p className="label mt-10" style={{ color: 'var(--bone-2)' }}>
          One line of its file
        </p>
        <div className="mt-3 overflow-x-auto rounded-[14px] border" style={{ borderColor: 'rgba(255,255,255,.35)' }}>
          <table className="mono w-full border-collapse text-[13px] tabular-nums">
            <thead>
              <tr>
                {head.map((h) => (
                  <th key={h} className="whitespace-nowrap px-4 py-3 text-left font-normal" style={{ color: 'var(--acid)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {row.map((c, i) => (
                  <td key={i} className="whitespace-nowrap border-t px-4 py-3" style={{ borderColor: 'rgba(255,255,255,.25)' }}>{c}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 max-w-[60ch] text-[15px] leading-[1.7]" style={{ color: '#d4d4d4' }} aria-live="polite">
          {!volts
            ? 'Without the voltage there is nothing from the cell in the file. The other sensors still describe the season.'
            : chosen.length === 1
              ? 'Voltage alone shows that the cell changes. It can’t say why.'
              : `With ${chosen.length} columns the class can ask what moves with what: plot any two against each other.`}{' '}
          The values are examples to show the format, not readings.
        </p>
      </div>
    </div>
  );
}
