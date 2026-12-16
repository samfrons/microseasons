'use client';

/**
 * The lessons, tried on screen: predict, then measure an example cell and see
 * what happens. Four activities behind one row of tabs, one for each lesson
 * that has numbers in it. Every figure comes from lib/mudCellModel, whose
 * numbers are examples set inside published ranges. Each activity names the
 * study it follows and says that its numbers are not measurements.
 */
import { useEffect, useMemo, useState } from 'react';
import { LESSON_LOADS, MODEL_CELL, ONE_CELL_LIMIT_V, TWIN_CELLS, loadedVolts, ohmLabel, twinReading, workOut } from '@/lib/mudCellModel';
import { Figure, Pill } from './controls';

const body = 'text-[15px] leading-[1.7]';
const fmt = (n: number, d: number) => n.toFixed(d);

function Ask({ children }: { children: React.ReactNode }) {
  return <p className="text-[clamp(1.25rem,2vw,1.6rem)] leading-snug max-w-[34ch]" style={{ letterSpacing: '-0.02em' }}>{children}</p>;
}

/** Under each activity: which study it follows, and that the numbers are examples. */
function Basis({ children }: { children: React.ReactNode }) {
  return (
    <p className="label mt-6 normal-case" style={{ color: 'var(--ink-2)', textTransform: 'none', letterSpacing: '0.02em' }}>
      {children}
    </p>
  );
}

/* ---------- 1. Clip on the resistor ---------- */

function Meter({ label, volts, shown }: { label: string; volts: number; shown: boolean }) {
  return (
    <div className="min-w-0">
      <p className="label" style={{ color: 'var(--ink-2)' }}>{label}</p>
      <p className="tabular-nums mt-1 text-[clamp(2.2rem,5vw,3.4rem)] leading-none" style={{ letterSpacing: '-0.03em' }}>{shown ? `${fmt(volts, 2)} V` : '?'}</p>
      <div className="mt-3 h-3 rounded-full" style={{ background: 'var(--rule)' }} role="presentation">
        <div className="h-3 rounded-full transition-[width] duration-700 motion-reduce:transition-none" style={{ width: shown ? `${(volts / ONE_CELL_LIMIT_V) * 100}%` : '0%', background: 'var(--ink)' }} />
      </div>
    </div>
  );
}

function ClipActivity() {
  const [guess, setGuess] = useState<null | 'up' | 'same' | 'down'>(null);
  const open = MODEL_CELL.openV;
  const loaded = loadedVolts(1000);
  const words = { up: 'go up', same: 'stay the same', down: 'go down' } as const;
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2">
      <div className="min-w-0">
        <Ask>The meter reads {fmt(open, 2)} V with nothing connected. You clip a 1 kΩ resistor across the electrodes. Will the voltage…</Ask>
        <div className="mt-6 flex flex-wrap gap-2">
          {(['up', 'same', 'down'] as const).map((g) => (
            <Pill key={g} pressed={guess === g} onClick={() => setGuess(g)}>
              {words[g]}
            </Pill>
          ))}
        </div>
        {guess && (
          <p className={`${body} mt-6 max-w-[52ch]`} style={{ color: 'var(--ink-2)' }} aria-live="polite">
            <span style={{ color: 'var(--ink)' }}>{guess === 'down' ? 'Yes, it goes down.' : `You said it would ${words[guess]}. It goes down.`}</span> With no current flowing, nothing is lost inside the
            cell. Once current flows, some of the voltage is used up pushing it through the mud and water. The first number is the most the cell can show; the second is what it works at.
          </p>
        )}
      </div>
      <div className="min-w-0">
        <div className="grid grid-cols-2 gap-x-8 gap-y-6">
          <Meter label="Nothing connected" volts={open} shown />
          <Meter label="1 kΩ clipped on" volts={loaded} shown={!!guess} />
        </div>
        <Basis>
          An example, not a measurement. Kim and others (2011) measured the same fall in real cells: about 0.8 V with nothing connected, about 0.5 V when working. The example sits below both, as a mud jar would.
        </Basis>
      </div>
    </div>
  );
}

/* ---------- 2. Find the best load ---------- */

const CH = { w: 340, h: 230, l: 44, r: 12, t: 14, b: 38 };
const X0 = Math.log10(50);
const X1 = Math.log10(20000);
const PMAX = 100;
const cx = (ohm: number) => CH.l + ((Math.log10(ohm) - X0) / (X1 - X0)) * (CH.w - CH.l - CH.r);
const cy = (uw: number) => CH.h - CH.b - (uw / PMAX) * (CH.h - CH.t - CH.b);

function LoadActivity() {
  const [guess, setGuess] = useState<null | 'small' | 'middle' | 'large'>(null);
  const [tried, setTried] = useState<number[]>([]);
  const rows = useMemo(() => LESSON_LOADS.map((r) => ({ r, v: loadedVolts(r), ...workOut(loadedVolts(r), r)! })), []);
  const done = tried.length === LESSON_LOADS.length;
  const curve = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const ohm = Math.pow(10, X0 + ((X1 - X0) * i) / 60);
      pts.push(`${i ? 'L' : 'M'}${cx(ohm).toFixed(1)} ${cy(workOut(loadedVolts(ohm), ohm)!.microwatts).toFixed(1)}`);
    }
    return pts.join('');
  }, []);
  const best = rows.reduce((a, b) => (b.microwatts > a.microwatts ? b : a));
  const guessWords = { small: 'The smallest', middle: 'One in the middle', large: 'The largest' } as const;

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2">
      <div className="min-w-0">
        <Ask>Five resistors, one cell. Which will draw the most power?</Ask>
        <div className="mt-6 flex flex-wrap gap-2">
          {(['small', 'middle', 'large'] as const).map((g) => (
            <Pill key={g} pressed={guess === g} onClick={() => setGuess(g)}>
              {guessWords[g]}
            </Pill>
          ))}
        </div>
        <p className="label mt-8" style={{ color: 'var(--ink-2)' }}>
          {guess ? 'Now connect each one and read the meter' : 'Predict first, then connect each one'}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {LESSON_LOADS.map((r) => (
            <Pill key={r} pressed={tried.includes(r)} accent={!!guess && !tried.includes(r)} disabled={!guess} onClick={() => setTried((t) => (t.includes(r) ? t : [...t, r]))}>
              {ohmLabel(r)}
            </Pill>
          ))}
        </div>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[280px] border-collapse text-[14px] tabular-nums">
            <thead>
              <tr className="label text-left" style={{ color: 'var(--ink-2)' }}>
                <th className="py-2 pr-3 font-normal">Resistor</th>
                <th className="py-2 pr-3 font-normal">Volts</th>
                <th className="py-2 pr-3 font-normal">Current</th>
                <th className="py-2 font-normal">Power</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const on = tried.includes(row.r);
                return (
                  <tr key={row.r} className="border-t" style={{ borderColor: 'var(--rule)', background: done && row.r === best.r ? 'var(--acid)' : undefined }}>
                    <td className="py-2 pr-3">{ohmLabel(row.r)}</td>
                    <td className="py-2 pr-3">{on ? `${fmt(row.v, 3)} V` : '·'}</td>
                    <td className="py-2 pr-3">{on ? `${fmt(row.milliamps, 2)} mA` : '·'}</td>
                    <td className="py-2">{on ? `${fmt(row.microwatts, 0)} µW` : '·'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="min-w-0">
        <svg viewBox={`0 0 ${CH.w} ${CH.h}`} className="w-full h-auto max-w-[560px]" role="img" aria-label={done ? `Power against resistance: it rises to a peak of ${fmt(best.microwatts, 0)} microwatts at ${ohmLabel(best.r)} and falls away on either side.` : 'Power against resistance. Points appear as you connect each resistor.'}>
          <g className="mono" fontSize={9} fill="var(--ink-2)">
            {[0, 25, 50, 75, 100].map((p) => (
              <g key={p}>
                <line x1={CH.l} x2={CH.w - CH.r} y1={cy(p)} y2={cy(p)} stroke="var(--rule)" strokeWidth={1} />
                <text x={CH.l - 6} y={cy(p) + 3} textAnchor="end">{p}</text>
              </g>
            ))}
            {LESSON_LOADS.map((r) => (
              <g key={r}>
                <line x1={cx(r)} x2={cx(r)} y1={CH.h - CH.b} y2={CH.h - CH.b + 4} stroke="var(--ink)" strokeWidth={1} />
                <text x={cx(r)} y={CH.h - CH.b + 15} textAnchor="middle">{ohmLabel(r).replace(' ', '')}</text>
              </g>
            ))}
            <text x={CH.l + 5} y={CH.t + 3} textAnchor="start">µW</text>
            <text x={CH.w - CH.r} y={CH.h - 6} textAnchor="end">resistor (each step is ten times more)</text>
          </g>
          <line x1={CH.l} x2={CH.w - CH.r} y1={CH.h - CH.b} y2={CH.h - CH.b} stroke="var(--ink)" strokeWidth={1} />
          {done && <path d={curve} fill="none" stroke="var(--ink)" strokeWidth={1.4} />}
          {rows
            .filter((row) => tried.includes(row.r))
            .map((row) => (
              <circle key={row.r} cx={cx(row.r)} cy={cy(row.microwatts)} r={done && row.r === best.r ? 6.5 : 4.5} fill={done && row.r === best.r ? 'var(--acid)' : 'var(--ink)'} stroke="var(--ink)" strokeWidth={1.4} />
            ))}
        </svg>
        <p className={`${body} mt-4 max-w-[52ch] min-h-[5em]`} style={{ color: 'var(--ink-2)' }} aria-live="polite">
          {done ? (
            <>
              <span style={{ color: 'var(--ink)' }}>
                {guess === 'middle' ? 'As you predicted: ' : ''}The peak is at {ohmLabel(best.r)}, {fmt(best.microwatts, 0)} µW.
              </span>{' '}
              A small resistor draws a lot of current but the voltage collapses; a large one keeps the voltage but lets little through. The best load is close to the cell’s own internal resistance, which is ordinary circuit theory. It is why
              every class uses the same resistor: change the resistor and the same mud gives a different voltage.
            </>
          ) : tried.length ? (
            `${tried.length} of ${LESSON_LOADS.length} connected. Power is volts times current: P = V² ÷ R.`
          ) : (
            'The chart fills in as you measure.'
          )}
        </p>
        <Basis>
          The method is from Logan and others (2006): load the cell with one resistor after another and plot the power. The numbers are an example ({fmt(MODEL_CELL.openV, 2)} V with nothing connected, 1 kΩ inside). Its peak
          sits inside the 15 to 143 µW that classroom mud cells reached in Rumora and others (2023), where two of seven gave nothing. In a real cell the resistance inside shifts with conditions (Menicucci and others, 2006),
          so the curve has to be measured slowly.
        </Basis>
      </div>
    </div>
  );
}

/* ---------- 3. Twin cells ---------- */

const TW = { w: 340, h: 120, l: 14, r: 14, lo: 0.28, hi: 0.4 };
const tx = (v: number) => TW.l + ((v - TW.lo) / (TW.hi - TW.lo)) * (TW.w - TW.l - TW.r);
const MAX_READS = 6;

function TwinActivity() {
  const [n, setN] = useState(0);
  const sets = TWIN_CELLS.map((c) => Array.from({ length: n }, (_, i) => twinReading(c, i)));
  const stats = sets.map((s) => {
    if (!s.length) return null;
    const sorted = [...s].sort((a, b) => a - b);
    return { lo: sorted[0], hi: sorted[sorted.length - 1], mid: sorted[Math.floor((sorted.length - 1) / 2)] };
  });
  const [a, b] = stats;
  const wobble = a && b ? Math.max(a.hi - a.lo, b.hi - b.lo) : 0;
  const gap = a && b ? Math.abs(b.mid - a.mid) : 0;
  const mV = (v: number) => Math.round(v * 1000);

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2">
      <div className="min-w-0">
        <Ask>Two cells, built on the same day from the same bucket of mud. Do they read the same?</Ask>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Pill accent onClick={() => setN((k) => Math.min(MAX_READS, k + 1))} disabled={n >= MAX_READS}>
            {n === 0 ? 'Read both cells' : n >= MAX_READS ? 'Six readings taken' : 'Read both again'}
          </Pill>
          {n > 0 && <Pill onClick={() => setN(0)}>Start over</Pill>}
        </div>
        <p className={`${body} mt-6 max-w-[52ch] min-h-[7em]`} style={{ color: 'var(--ink-2)' }} aria-live="polite">
          {n === 0 && 'Each press reads both cells once, a minute apart, across the class resistor.'}
          {n === 1 && a && b && `One reading each: ${fmt(a.mid, 3)} V and ${fmt(b.mid, 3)} V. Is that a real difference, or just the meter moving? You can’t tell from two numbers. Read again.`}
          {n === 2 && 'Two readings each. The numbers have moved a little. That movement is the reading’s own wobble; one more and you can give a range.'}
          {n >= 3 && a && b && (
            <>
              <span style={{ color: 'var(--ink)' }}>
                Each cell wobbles by up to {mV(wobble)} mV between readings. The two cells sit about {mV(gap)} mV apart.
              </span>{' '}
              The gap is bigger than the wobble, so these two really do differ, though they came from one bucket: different bacteria settled on each buried electrode. Report the range, not one number.
            </>
          )}
        </p>
      </div>
      <div className="min-w-0">
        <svg viewBox={`0 0 ${TW.w} ${TW.h}`} className="w-full h-auto max-w-[560px]" role="img" aria-label={a && b ? `Readings of two cells. Cell A from ${fmt(a.lo, 3)} to ${fmt(a.hi, 3)} volts, cell B from ${fmt(b.lo, 3)} to ${fmt(b.hi, 3)} volts.` : 'An empty scale from 0.28 to 0.40 volts, waiting for readings.'}>
          <g className="mono" fontSize={9} fill="var(--ink-2)">
            {[0.28, 0.3, 0.32, 0.34, 0.36, 0.38, 0.4].map((v) => (
              <g key={v}>
                <line x1={tx(v)} x2={tx(v)} y1={18} y2={96} stroke="var(--rule)" strokeWidth={1} />
                <text x={tx(v)} y={110} textAnchor="middle">{fmt(v, 2)}</text>
              </g>
            ))}
            {TWIN_CELLS.map((c, i) => (
              <text key={c.name} x={TW.l} y={34 + i * 40} fill="var(--ink)">{c.name}</text>
            ))}
            <text x={TW.w - TW.r} y={12} textAnchor="end">volts across the resistor</text>
          </g>
          {sets.map((s, i) => {
            const y = 46 + i * 40;
            const st = stats[i];
            return (
              <g key={i}>
                {st && s.length >= 3 && <line x1={tx(st.lo)} x2={tx(st.hi)} y1={y} y2={y} stroke="var(--acid)" strokeWidth={12} strokeLinecap="round" />}
                {s.map((v, k) => (
                  <circle key={k} cx={tx(v)} cy={y} r={3.6} fill={i === 0 ? 'var(--ink)' : '#fff'} stroke="var(--ink)" strokeWidth={1.4} />
                ))}
              </g>
            );
          })}
        </svg>
        <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-4">
          {TWIN_CELLS.map((c, i) => {
            const st = stats[i];
            return <Figure key={c.name} label={`${c.name}: lowest to highest`} value={st && n >= 3 ? `${fmt(st.lo, 3)}–${fmt(st.hi, 3)}` : '·'} unit={st && n >= 3 ? 'V' : undefined} />;
          })}
        </div>
        <Basis>
          Example readings, the same for every visitor. How far apart the two cells sit follows Yang and others (2017), who found cells of one design gave 1.36 ± 0.20 W m⁻² in one laboratory: about 15 % either way. Those
          were laboratory cells, not mud, and mud may spread wider. The size of the wobble is our example, with no study behind it.
        </Basis>
      </div>
    </div>
  );
}

/* ---------- 4. Work out a reading ---------- */

const field = 'mt-1 h-11 w-full min-w-0 rounded-[10px] border bg-white px-3 text-[16px] tabular-nums';

function RecordActivity() {
  const [volts, setVolts] = useState('0.30');
  const [ohm, setOhm] = useState('1000');
  const [area, setArea] = useState(String(MODEL_CELL.anodeCm2));
  const v = Number(volts.replace(',', '.'));
  const a = Number(area.replace(',', '.'));
  const tooHigh = v > ONE_CELL_LIMIT_V;
  const w = volts.trim() !== '' && Number.isFinite(v) && v >= 0 && !tooHigh ? workOut(v, Number(ohm), a) : null;
  const micro = (x: number) => (x >= 100 ? fmt(x, 0) : x >= 10 ? fmt(x, 1) : fmt(x, 2));

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2">
      <div className="min-w-0">
        <Ask>Type in what your meter says. The rest of the record follows from it.</Ask>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="min-w-0">
            <span className="label" style={{ color: 'var(--ink-2)' }}>Volts across the resistor</span>
            <input className={field} style={{ borderColor: 'var(--ink)' }} inputMode="decimal" value={volts} onChange={(e) => setVolts(e.target.value)} aria-describedby="rec-note" />
          </label>
          <label className="min-w-0">
            <span className="label" style={{ color: 'var(--ink-2)' }}>Resistor</span>
            <select className={field} style={{ borderColor: 'var(--ink)' }} value={ohm} onChange={(e) => setOhm(e.target.value)}>
              {LESSON_LOADS.map((r) => (
                <option key={r} value={r}>{ohmLabel(r)}</option>
              ))}
            </select>
          </label>
          <label className="min-w-0">
            <span className="label" style={{ color: 'var(--ink-2)' }}>Electrode area, cm²</span>
            <input className={field} style={{ borderColor: 'var(--ink)' }} inputMode="decimal" value={area} onChange={(e) => setArea(e.target.value)} />
          </label>
        </div>
        <p id="rec-note" className={`${body} mt-5 max-w-[52ch] min-h-[3.4em]`} style={{ color: tooHigh ? 'var(--ink)' : 'var(--ink-2)' }} aria-live="polite">
          {tooHigh
            ? `One cell can’t give more than about ${ONE_CELL_LIMIT_V} V. Check the meter is on volts, not millivolts, and that only one cell is connected.`
            : w
              ? 'Current is volts divided by ohms. Power is volts times current. Dividing by the electrode’s area lets a big cell and a small one be compared.'
              : 'Enter a voltage between 0 and 1.1.'}
        </p>
      </div>
      <div className="min-w-0">
        <div className="index-card grid grid-cols-1 gap-6 px-6 py-7 sm:grid-cols-3">
          <Figure label="Current" value={w ? fmt(w.milliamps, 2) : '·'} unit={w ? 'mA' : undefined} />
          <Figure label="Power" value={w ? micro(w.microwatts) : '·'} unit={w ? 'µW' : undefined} />
          <Figure label="Power per cm²" value={w && w.microwattsPerCm2 !== null ? micro(w.microwattsPerCm2) : '·'} unit={w && w.microwattsPerCm2 !== null ? 'µW' : undefined} />
        </div>
        <Basis>Nothing you type here is sent or kept. Reporting power for each square centimetre of electrode is what Logan and others (2006) ask for. The area is one face of the buried electrode: a 10 cm disc is about 79 cm².</Basis>
      </div>
    </div>
  );
}

/* ---------- The tabs ---------- */

const TABS = [
  { key: 'clip', tab: 'Clip on the resistor', lesson: 'Lesson 1', el: <ClipActivity /> },
  { key: 'load', tab: 'Find the best load', lesson: 'Lesson 3', el: <LoadActivity /> },
  { key: 'twins', tab: 'Read twin cells', lesson: 'Lesson 4', el: <TwinActivity /> },
  { key: 'record', tab: 'Work out a reading', lesson: 'The record', el: <RecordActivity /> },
] as const;

export function Activities() {
  const [key, setKey] = useState<string>('clip');
  // A link such as /classroom#try-load opens that activity.
  useEffect(() => {
    const read = () => {
      const want = window.location.hash.replace('#try-', '');
      if (window.location.hash.startsWith('#try-') && TABS.some((t) => t.key === want)) setKey(want);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = TABS.findIndex((t) => t.key === key);
    const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    setKey(next.key);
    document.getElementById(`tab-${next.key}`)?.focus();
  };
  return (
    <div>
      {TABS.map((t) => (
        <span key={t.key} id={`try-${t.key}`} className="block scroll-mt-28" />
      ))}
      <div role="tablist" aria-label="Activities" onKeyDown={onKey} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-3 md:mx-0 md:flex-wrap md:px-0">
        {TABS.map((t) => {
          const on = t.key === key;
          return (
            <button
              key={t.key}
              id={`tab-${t.key}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls="try-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => setKey(t.key)}
              className="flex min-h-[52px] flex-none flex-col items-start justify-center whitespace-nowrap rounded-[14px] border px-4 py-2 text-left transition-colors"
              style={{ borderColor: 'var(--ink)', background: on ? 'var(--ink)' : '#fff', color: on ? '#fff' : '#000' }}
            >
              <span className="label" style={{ opacity: 0.7 }}>{t.lesson}</span>
              <span className="text-[16px] leading-tight">{t.tab}</span>
            </button>
          );
        })}
      </div>
      <div id="try-panel" role="tabpanel" aria-labelledby={`tab-${key}`} className="mt-8 border-t pt-10" style={{ borderColor: 'var(--ink)' }}>
        {TABS.find((t) => t.key === key)!.el}
      </div>
    </div>
  );
}

export default Activities;
