'use client';

/**
 * The build, as something to explore: take one panel apart, then put it
 * together step by step, each step written like a protocol (what you need,
 * what you do, how you know it is done), then what the whole object takes,
 * and what is still unsettled. White paper, black ink, one acid accent for the live
 * thing, as on the classic P&ID sheets below it.
 */
import dynamic from 'next/dynamic';
import ModelFrame from '@/components/Model/ModelFrame';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { MONO_CSS } from '@/lib/twin/blueprint';
import { Basis, PartCard } from './PartCard';
import { ANODE_COVER, ELECTRODE_M2, MUD_L, OPEN_QUESTIONS, PANEL, PARTS, PHASES, STEPS, WATER_L, allTools, buildTime, orderFor, panelMassKg, part, partsAt } from '@/lib/twin/fabrication';

// The same chunks, fetched early by ModelFrame when the page is idle.
const loadPanel = () => import('./PanelModel');
const PanelModel = dynamic(() => import('./PanelModel'), { ssr: false });

export const INK = '#111827';
/** The one accent: a fill behind ink, never a text colour. */
export const ACID = '#dfff3d';
const RULE = '#d1d5db';
export const MUTED = '#6b7280';
export const mono: CSSProperties = { fontFamily: MONO_CSS, letterSpacing: '.1em', textTransform: 'uppercase', fontSize: 11 };
const PANELS = 72;

/** 40 min, 4 h, 14 days. */
export function span(minutes: number): string {
  if (minutes < 90) return `${minutes} min`;
  if (minutes < 36 * 60) return `${+(minutes / 60).toFixed(1)} h`;
  return `${Math.round(minutes / 1440)} days`;
}

export function Btn({ on, children, ...rest }: { on?: boolean; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} aria-pressed={on} style={{ ...mono, padding: '7px 12px', border: `1px solid ${INK}`, borderRadius: 999, background: on ? ACID : '#fff', color: INK, cursor: rest.disabled ? 'default' : 'pointer', opacity: rest.disabled ? 0.35 : 1 }}>
      {children}
    </button>
  );
}

export function Section({ id, n, title, lead, children }: { id: string; n: string; title: string; lead: ReactNode; children: ReactNode }) {
  return (
    <section id={id} style={{ borderTop: `2px solid ${INK}`, paddingTop: 20, scrollMarginTop: 90 }}>
      <p style={{ ...mono, color: INK, margin: 0 }}>{n}</p>
      <h2 style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.6rem)', lineHeight: 1.05, letterSpacing: '-0.02em', fontWeight: 500, margin: '8px 0 10px' }}>{title}</h2>
      <p style={{ maxWidth: 720, lineHeight: 1.55, margin: '0 0 28px', color: '#374151' }}>{lead}</p>
      {children}
    </section>
  );
}

export const stage: CSSProperties = { position: 'relative', width: '100%', border: '1px solid #e5e7eb', borderRadius: 14, overflow: 'hidden', background: 'radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f1f2ee 70%, #e6e8e2 100%)', aspectRatio: '1 / 1', minHeight: 320 };

/* ── 1. take it apart ─────────────────────────────────────────────── */

export function Explorer() {
  const [explode, setExplode] = useState(0.55);
  const [cut, setCut] = useState(false);
  const [balloons, setBalloons] = useState(true);
  const [sel, setSel] = useState<string | null>('anode');
  const all = useMemo(() => PARTS.map((p) => p.id), []);
  const chosen = sel ? part(sel) : null;
  const mass = panelMassKg();

  return (
    <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-6">
      <div className="col-span-12 min-w-0 lg:col-span-7">
        <div style={stage}>
          <ModelFrame preload={loadPanel} poster="/images/models/panel-apart.jpg" alt={`One panel pulled apart into its ${PARTS.length} parts`} style={{ position: 'absolute', inset: 0 }}>
            {(api) => <PanelModel {...api} present={all} explode={explode} cut={cut} selected={sel} onSelect={setSel} balloons={balloons} />}
          </ModelFrame>
          <span style={{ ...mono, position: 'absolute', left: 10, top: 10, background: '#fff', padding: '3px 8px', border: `1px solid ${INK}`, borderRadius: 999, zIndex: 30, pointerEvents: 'none' }}>Design model | not built | {PANEL.w} × {PANEL.h} × {PANEL.d} mm</span>
          <span style={{ ...mono, position: 'absolute', right: 10, bottom: 10, color: MUTED, fontSize: 10, pointerEvents: 'none' }}>Drag to turn | scroll to zoom | click a part</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 12 }}>
          <label style={{ ...mono, display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 240px', minWidth: 0, minHeight: 44 }}>
            Assembled
            <input type="range" min={0} max={1} step={0.01} value={explode} onChange={(e) => setExplode(+e.target.value)} style={{ flex: 1, minWidth: 0, width: '100%', minHeight: 44, accentColor: INK }} aria-label="Pull the panel apart" />
            Apart
          </label>
          <Btn on={cut} onClick={() => setCut((c) => !c)}>Cut in half</Btn>
          <Btn on={balloons} onClick={() => setBalloons((b) => !b)}>Numbers</Btn>
        </div>
        <p style={{ ...mono, color: MUTED, fontSize: 10, marginTop: 12 }}>
          {MUD_L.toFixed(1)} L of mud | {WATER_L.toFixed(1)} L of water | {ANODE_COVER} mm of mud over the anode | anode {ELECTRODE_M2.toFixed(3)} m² | about {Math.round(mass.total)} kg filled
        </p>
      </div>

      <div className="col-span-12 min-w-0 lg:col-span-5">
        {chosen && <PartCard chosen={chosen} />}
        {/* The model's numbers already choose a part, so the list is kept one tap away. */}
        <Fold title="Parts list" note={`${PARTS.length} parts, with the material and number of each`}>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: `1px solid ${RULE}` }} aria-label="Parts list">
          {PARTS.map((p) => {
            const on = sel === p.id;
            return (
              <li key={p.id}>
                <button onClick={() => setSel(on ? null : p.id)} aria-pressed={on} style={{ display: 'grid', gridTemplateColumns: '30px 1fr auto', gap: 10, width: '100%', minHeight: 44, textAlign: 'left', padding: '7px 6px', border: 0, borderBottom: `1px solid ${RULE}`, background: on ? ACID : 'transparent', color: INK, cursor: 'pointer', alignItems: 'baseline' }}>
                  <span style={{ ...mono }}>{String(p.n).padStart(2, '0')}</span>
                  <span>
                    {p.name}
                    <span style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', display: 'block', fontSize: 10.5, color: on ? INK : MUTED }}>{p.material}</span>
                  </span>
                  <span style={{ ...mono }}>× {p.qty}</span>
                </button>
              </li>
            );
          })}
        </ol>
        </Fold>
      </div>
    </div>
  );
}

/* ── 2. put it together ───────────────────────────────────────────── */

export function BuildSequence() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const s = STEPS[i];
  const present = useMemo(() => partsAt(i), [i]);
  const elapsed = STEPS.slice(0, i + 1).reduce((a, x) => a + x.minutes, 0);
  const total = buildTime();
  // Loose parts lie along the axis until the stack is clamped; after that the model is whole.
  const explode = i < 5 ? 0.6 : i === 5 ? 0.42 : i === 6 ? 0.16 : 0;

  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => (i >= STEPS.length - 1 ? setPlaying(false) : setI(i + 1)), 2600);
    return () => clearTimeout(id);
  }, [playing, i]);
  useEffect(() => {
    const go = (e: Event) => {
      setPlaying(false);
      setI(Math.max(0, (e as CustomEvent<number>).detail));
    };
    window.addEventListener('ms-build-step', go);
    return () => window.removeEventListener('ms-build-step', go);
  }, []);

  return (
    <div>
      {/* the rail */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))`, gap: 3 }} role="tablist" aria-label="Build steps">
        {STEPS.map((x, k) => (
          <button key={x.id} role="tab" aria-selected={k === i} aria-label={`Step ${k + 1}: ${x.title}`} onClick={() => (setPlaying(false), setI(k))} style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', textAlign: 'left' }}>
            <span style={{ display: 'block', height: 8, background: k < i ? INK : k === i ? ACID : '#e5e7eb' }} />
            <span style={{ ...mono, display: 'block', marginTop: 6, color: k === i ? INK : MUTED, fontSize: 10 }}>
              {String(k + 1).padStart(2, '0')}
              <span className="hidden md:inline"> {k === 0 || STEPS[k - 1].phase !== x.phase ? x.phase : ''}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-6">
        <div className="col-span-12 min-w-0 lg:col-span-7">
          <div style={stage}>
            <ModelFrame preload={loadPanel} poster="/images/models/panel-built.jpg" alt="One panel, assembled" style={{ position: 'absolute', inset: 0 }}>
              {(api) => <PanelModel {...api} present={present} fresh={s.adds} explode={explode} cut={false} selected={sel} onSelect={setSel} fills={s.fills} live={s.live} balloons={false} />}
            </ModelFrame>
            <span style={{ ...mono, position: 'absolute', left: 10, top: 10, background: '#fff', padding: '2px 6px', border: `1px solid ${INK}` }}>
              Step {i + 1} of {STEPS.length} | {present.length} of {PARTS.length} parts in
            </span>
            {s.live && <span style={{ ...mono, position: 'absolute', left: 10, top: 40, background: ACID, color: INK, padding: '2px 6px', fontSize: 10 }}>Running | wire: electrons through the resistor | window: culture</span>}
            <span style={{ ...mono, position: 'absolute', left: 10, bottom: 10, color: INK, fontSize: 10 }}>{s.adds.length ? `Highlighted: ${s.adds.map((a) => part(a).name.toLowerCase()).join(', ')}` : s.fills?.includes('water') ? 'Blue: dyed water' : 'Light blue: anolyte | blue: culture'}</span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
            <Btn onClick={() => (setPlaying(false), setI(Math.max(0, i - 1)))} disabled={i === 0}>Back</Btn>
            <Btn on={playing} onClick={() => (i >= STEPS.length - 1 ? (setI(0), setPlaying(true)) : setPlaying((p) => !p))}>{playing ? 'Pause' : i >= STEPS.length - 1 ? 'Replay' : 'Play the build'}</Btn>
            <Btn onClick={() => (setPlaying(false), setI(Math.min(STEPS.length - 1, i + 1)))} disabled={i === STEPS.length - 1}>Next</Btn>
            <span style={{ ...mono, color: MUTED, marginLeft: 'auto' }}>
              {span(elapsed)} of {span(total.hands)} at the bench
            </span>
          </div>
        </div>

        {/* the protocol card */}
        <article className="col-span-12 min-w-0 lg:col-span-5" aria-live="polite">
          <p style={{ ...mono, color: INK, margin: 0 }}>
            {s.phase} | step {i + 1}
          </p>
          <h3 style={{ fontSize: '1.9rem', letterSpacing: '-0.02em', lineHeight: 1.05, fontWeight: 500, margin: '6px 0 10px' }}>{s.title}</h3>
          <p style={{ ...mono, margin: 0 }}>
            {span(s.minutes)} hands-on{s.waitMinutes ? ` | then ${span(s.waitMinutes)} waiting` : ''} | one person
          </p>

          <h4 style={{ ...mono, color: MUTED, margin: '18px 0 6px' }}>You need</h4>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', lineHeight: 1.55 }}>
            {s.adds.map((a) => (
              <li key={a} style={{ display: 'flex', gap: 8 }}>
                <span style={{ ...mono, color: INK, minWidth: 22 }}>{String(part(a).n).padStart(2, '0')}</span>
                {part(a).name}, × {part(a).qty}
              </li>
            ))}
            {[...s.tools, ...(s.consumables ?? [])].map((t) => (
              <li key={t} style={{ display: 'flex', gap: 8 }}>
                <span style={{ ...mono, color: MUTED, minWidth: 22 }}>—</span>
                {t}
              </li>
            ))}
          </ul>

          <h4 style={{ ...mono, color: MUTED, margin: '18px 0 6px' }}>Do</h4>
          <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.55 }}>
            {s.how.map((h) => (
              <li key={h} style={{ marginBottom: 4 }}>
                {h}
              </li>
            ))}
          </ol>

          <div style={{ border: `1px solid ${INK}`, padding: 12, marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <h4 style={{ ...mono, margin: 0 }}>Done when</h4>
              <Basis b={s.checkBasis} />
            </div>
            <p style={{ margin: '8px 0 0', lineHeight: 1.5 }}>{s.check}</p>
          </div>
          {s.caution && (
            <div style={{ borderLeft: `3px solid ${ACID}`, padding: '2px 0 2px 12px', marginTop: 14 }}>
              <h4 style={{ ...mono, color: INK, margin: 0 }}>Take care</h4>
              <p style={{ margin: '4px 0 0', lineHeight: 1.5 }}>{s.caution}</p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

/* ── 3. what it takes ─────────────────────────────────────────────── */

export function Requirements() {
  const t = buildTime();
  const order = orderFor(PANELS);
  const consumables = [...new Set(STEPS.flatMap((s) => s.consumables ?? []))];
  const big: [string, string, string][] = [
    [span(t.hands), 'at the bench for one panel', 'Estimated; nobody has timed it'],
    [`${Math.round((t.hands * PANELS) / 60 / 7)} days`, `one person, seven-hour days, for ${PANELS} panels`, 'Before any batching; batches of twelve should be faster'],
    [span(t.wait), 'of waiting per panel', 'Mostly the two to three weeks the microbes take to settle'],
    [`${order.reduce((a, r) => a + r.total, 0)}`, `parts to make or buy for ${PANELS} panels`, `${PARTS.length} different ones`],
  ];
  // Each list, with one line that says what is in it while it is shut.
  const needs: [string, string, string[]][] = [
    ['A workshop', 'To cut aluminium, to glaze, and to let a filled panel stand for 24 hours', ['Saw and drill press for aluminium', 'A flat, padded bench the size of a door for glazing', 'Somewhere a filled panel can stand and leak for 24 hours']],
    ['A site', 'Dark mud and water from a pond, ditch or riverbank, with permission', ['A pond, ditch or riverbank with dark mud, and permission to take about 6 L per panel', 'About 12 L of its water per panel', 'A note of where and when each bucket was taken']],
    ['People', 'A structural and a glazing engineer, two for every lift, one daily reader', ['A structural engineer for the hanging and a glazing engineer for the glass', 'Two people for every lift of a filled panel', 'Someone who will read a voltage every day for three weeks']],
    ['Safety', 'Pond mud, glass under water pressure, gas, and 12 V lighting', ['Pond mud and water: gloves, hand washing, no open cuts', 'Glass under water pressure and loads overhead', 'Gas from the mud: a filtered vent on each panel and a ventilated room', 'Only the 12 V lighting is powered; the cells cannot shock']],
  ];
  const tools = allTools();
  return (
    <div>
      <div className="grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-4">
        {big.map(([v, k, note]) => (
          <div key={k} className="min-w-0" style={{ borderTop: `1px solid ${INK}`, paddingTop: 10 }}>
            <p style={{ fontSize: 'clamp(1.8rem, 3vw, 2.6rem)', letterSpacing: '-0.03em', lineHeight: 1, margin: 0 }}>{v}</p>
            <p style={{ margin: '6px 0 2px' }}>{k}</p>
            <p style={{ ...mono, color: MUTED, fontSize: 10, margin: 0 }}>{note}</p>
          </div>
        ))}
      </div>

      {/* The figures above are the gist; the lists behind them open one at a time. */}
      <FoldList className="mt-10">
        <Fold title="Bill of materials" note="No prices: nothing has been quoted. Toughened low-iron glass and the hanging are likely to dominate the cost.">
          <div className="min-w-0" style={{ overflowX: 'auto' }}>
            <div role="table" aria-label="Bill of materials" style={{ minWidth: 560, borderTop: `1px solid ${INK}` }}>
              <div role="row" style={{ ...mono, color: MUTED, fontSize: 10, display: 'grid', gridTemplateColumns: '30px 1.1fr 1.6fr 50px 56px', gap: 10, padding: '6px 0', borderBottom: `1px solid ${INK}` }}>
                <span role="columnheader">No</span>
                <span role="columnheader">Part</span>
                <span role="columnheader">Material and size</span>
                <span role="columnheader" style={{ textAlign: 'right' }}>One</span>
                <span role="columnheader" style={{ textAlign: 'right' }}>{PANELS}</span>
              </div>
              {order.map(({ part: p, total }) => (
                <div role="row" key={p.id} style={{ display: 'grid', gridTemplateColumns: '30px 1.1fr 1.6fr 50px 56px', gap: 10, padding: '6px 0', borderBottom: `1px solid ${RULE}`, alignItems: 'baseline', fontSize: 14 }}>
                  <span role="cell" style={mono}>{String(p.n).padStart(2, '0')}</span>
                  <span role="cell">{p.name}</span>
                  <span role="cell" style={{ color: '#374151' }}>
                    {p.material}; {p.spec}
                  </span>
                  <span role="cell" style={{ ...mono, textAlign: 'right' }}>{p.qty}</span>
                  <span role="cell" style={{ ...mono, textAlign: 'right' }}>{total}</span>
                </div>
              ))}
            </div>
          </div>
        </Fold>

        <Fold title="Tools and consumables" note={`${tools.length} tools, ${consumables.length} consumables`}>
          <h3 style={{ ...mono, margin: '0 0 8px' }}>Tools</h3>
          <p style={{ borderTop: `1px solid ${INK}`, paddingTop: 8, lineHeight: 1.6, margin: 0 }}>{tools.join(' · ')}</p>
          <h3 style={{ ...mono, margin: '22px 0 8px' }}>Consumables</h3>
          <p style={{ borderTop: `1px solid ${INK}`, paddingTop: 8, lineHeight: 1.6, margin: 0 }}>{consumables.join(' · ')}</p>
        </Fold>

        {needs.map(([k, gist, v]) => (
          <Fold key={k} title={k} note={gist}>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
              {v.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Fold>
        ))}
      </FoldList>
    </div>
  );
}

/* ── 4. before anything is cut ────────────────────────────────────── */

export function OpenQuestions() {
  // The question and what this build has stay in view; where the drawings stand and why it matters open under it.
  return (
    <FoldList>
      {OPEN_QUESTIONS.map((q, i) => (
        <Fold
          key={q.id}
          title={
            <>
              <span style={{ ...mono, color: INK, marginRight: 10 }}>Q{i + 1}</span>
              {q.title}
            </>
          }
          note={
            <>
              <span style={{ ...mono, fontSize: 10, marginRight: 8 }}>This build has</span>
              {q.here}
            </>
          }
        >
          <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-4">
            <div className="col-span-12 min-w-0 lg:col-span-4">
              <p style={{ ...mono, color: MUTED, fontSize: 10, margin: 0 }}>Where it stands</p>
              <p style={{ margin: '4px 0 0', lineHeight: 1.45 }}>{q.sheet}</p>
            </div>
            <div className="col-span-12 min-w-0 lg:col-span-8">
              <p style={{ ...mono, color: MUTED, fontSize: 10, margin: 0 }}>Why it matters</p>
              <p style={{ margin: '4px 0 0', lineHeight: 1.45, maxWidth: 720 }}>{q.why}</p>
            </div>
          </div>
        </Fold>
      ))}
    </FoldList>
  );
}

export const PHASE_LIST = PHASES;
