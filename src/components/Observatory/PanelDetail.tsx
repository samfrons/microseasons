'use client';

/**
 * "The panel" in the Observatory's details card: one panel drawn in section,
 * layer by layer, with what fills each layer in this microseason, why it is
 * drawn that way, and what it is made of. The oak base with its five
 * sediment channels opens from here too.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { ACID, FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import type { PanelRecipe } from '@/lib/hall';
import type { Succession } from '@/lib/succession';
import { modelVoltage, voltageBand, type Span } from '@/lib/observatory';
import { CAVITY, MUD_H, PANEL, PARTS, WATER_H, part, type Part } from '@/lib/twin/fabrication';
import type { PlaceKey } from '@/lib/strata';

const OakBase = dynamic(() => import('./OakBase'), { ssr: false, loading: () => <p style={{ margin: 0, color: INK_2 }}>Loading the ground…</p> });

const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' };
type Kind = 'Measured' | 'Modelled' | 'Proposed' | 'Design rule';
const chip = (k: Kind): CSSProperties => ({ ...mono, fontSize: 9, border: `1px solid ${INK}`, borderRadius: 999, padding: '1px 6px', marginLeft: 6, background: k === 'Measured' ? INK : '#fff', color: k === 'Measured' ? '#fff' : INK, whiteSpace: 'nowrap' });
const Chip = ({ k }: { k: Kind }) => <span style={chip(k)}>{k}</span>;

type Layer = 'culture' | 'cathode' | 'mud' | 'anode' | 'shell';
/** `at` is where the label sits, mm from the panel's centre, as on the drawings. */
const LAYERS: { key: Layer; label: string; parts: string[]; at: number }[] = [
  { key: 'shell', label: 'Glass and frame', parts: ['frame', 'rear', 'front', 'film', 'spacer', 'lid'], at: 405 },
  { key: 'cathode', label: 'Cathode', parts: ['cathode', 'cathode-lead'], at: 296 },
  { key: 'culture', label: 'Water and algae', parts: ['culture', 'coil', 'leds'], at: 60 },
  { key: 'mud', label: 'Mud', parts: ['mud'], at: -195 },
  { key: 'anode', label: 'Anode', parts: ['anode', 'anode-lead', 'posts'], at: -320 },
];

const ALGAE_WORDS: Record<PanelRecipe['algae'], string> = {
  frozen: 'locked under cracked ice',
  rain: 'streaked by rain',
  bloom: 'a dense summer bloom',
  filaments: 'hanging filaments',
  cells: 'round colonies',
  snow: 'milky, with snow falling through it',
};
const MUD_WORDS: Record<PanelRecipe['mud'], string> = {
  galleries: 'run through with galleries',
  cracked: 'cracked into plates',
  dormant: 'cold and still, contour lines only',
  braided: 'cut by braided channels',
};
const one = (v: number) => v.toFixed(1);

function algaeWhy(r: PanelRecipe, s: Span): string {
  switch (r.algae) {
    case 'snow': return `${one(s.snow)} cm of snow fell in these days.`;
    case 'frozen': return `The air averaged ${one(s.tMean)} °C, too cold for a shallow pool to stay open.`;
    case 'rain': return `${Math.round(s.precip)} mm of rain fell in these days.`;
    case 'bloom': return `The air averaged ${one(s.tMean)} °C under ${Math.round(s.cloud)}% cloud: warm and bright.`;
    case 'cells': return `Cloud covered ${Math.round(s.cloud)}% of the sky on average.`;
    default: return `Mild days, ${one(s.tMean)} °C on average, ${Math.round(s.cloud)}% cloud and ${Math.round(s.precip)} mm of rain.`;
  }
}
function mudWhy(r: PanelRecipe, s: Span): string {
  const wet = Math.round(s.soilM * 100);
  switch (r.mud) {
    case 'dormant': return `The top of the soil averaged ${one(s.soilT)} °C: the microbes in it barely work.`;
    case 'cracked': return `The top of the soil held only ${wet}% water.`;
    case 'braided': return `The top of the soil held ${wet}% water: wet ground.`;
    default: return `The top of the soil was ${one(s.soilT)} °C and held ${wet}% water: neither frozen, dry nor waterlogged.`;
  }
}

/** The panel's front, mm, with the origin at its centre as on the drawings; y grows downwards here. */
const W = PANEL.w;
const H = PANEL.h;
const Y = (y: number) => H / 2 - y;
const MUD_TOP = CAVITY.bottom + MUD_H;
const WATER_TOP = MUD_TOP + WATER_H;
const CX = (W - CAVITY.w) / 2;

const PAD = 20;
const VB_H = H + 2 * PAD;

function Section({ su, r, on, pick }: { su: Succession; r: PanelRecipe; on: Layer; pick: (l: Layer) => void }) {
  // The mud line leans with the warming or cooling of the days and roughens after rain, as in the hall.
  const line = Array.from({ length: 25 }, (_, i) => {
    const x = CX + (CAVITY.w * i) / 24;
    const y = Y(MUD_TOP) - r.tilt * 28 * ((x - W / 2) / (W / 2)) + Math.sin(i * 1.7) * r.rough * 9;
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('');
  const dim = (_l: Layer): CSSProperties => ({ cursor: 'pointer' });
  // The chosen layer is outlined, the rest left as they are.
  const box: Record<Exclude<Layer, 'shell'>, [number, number]> = {
    culture: [WATER_TOP, MUD_TOP],
    cathode: [WATER_TOP - 40, WATER_TOP - 100],
    mud: [MUD_TOP + 20, CAVITY.bottom],
    anode: [-245, -355],
  };
  return (
    <svg viewBox={`${-PAD} ${-PAD} ${W + 2 * PAD} ${VB_H}`} style={{ display: 'block', width: '100%', height: 'auto' }} role="img" aria-label={`Panel in section: ${su.organism.name} in the water above, ${su.sediment.name.toLowerCase()} below`}>
      <defs>
        <linearGradient id="pd-culture" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={su.organism.bright} stopOpacity={0.55 + 0.45 * r.density} />
          <stop offset="1" stopColor={su.organism.deep} />
        </linearGradient>
        <pattern id="pd-mud" width="18" height="18" patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill={su.sediment.earth} />
          <circle cx="4" cy="5" r="1.6" fill="#000" opacity=".25" />
          <circle cx="13" cy="12" r="1.2" fill="#fff" opacity=".12" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={W} height={H} rx={8} fill="#0d0d0d" />
      <g style={dim('culture')} onClick={() => pick('culture')}>
        <rect x={CX} y={Y(WATER_TOP)} width={CAVITY.w} height={Y(MUD_TOP) - Y(WATER_TOP) + 30} fill="url(#pd-culture)" />
      </g>
      <g style={dim('mud')} onClick={() => pick('mud')}>
        <path d={`${line}L${CX + CAVITY.w} ${Y(CAVITY.bottom)}L${CX} ${Y(CAVITY.bottom)}Z`} fill="url(#pd-mud)" />
        <path d={line} fill="none" stroke={su.sediment.band} strokeOpacity={0.4 + 0.6 * su.sediment.strength} strokeWidth={18} transform="translate(0 12)" />
      </g>
      <g style={dim('cathode')} onClick={() => pick('cathode')}>
        <rect x={40} y={Y(WATER_TOP - 40)} width={470} height={60} fill="#222" stroke="#8a8f94" strokeWidth={3} />
        <path d={`M40 ${Y(WATER_TOP - 70)}h470`} stroke="#8a8f94" strokeWidth={2} strokeDasharray="6 6" />
      </g>
      <g style={dim('anode')} onClick={() => pick('anode')}>
        <rect x={40} y={Y(-245)} width={470} height={110} fill="#1a1a1a" stroke="#555" strokeWidth={3} />
      </g>
      {/* Headspace, lid and terminal posts */}
      <rect x={CX} y={Y(416)} width={CAVITY.w} height={Y(WATER_TOP) - Y(416)} fill="#1c1d1f" pointerEvents="none" />
      <rect x={-6} y={-PAD} width={14} height={36} fill="#c8a44f" pointerEvents="none" />
      <rect x={W - 8} y={-PAD} width={14} height={36} fill="#c8a44f" pointerEvents="none" />
      <rect x={7} y={7} width={W - 14} height={H - 14} rx={4} fill="none" stroke={on === 'shell' ? ACID : '#3a3d40'} strokeWidth={14} style={{ cursor: 'pointer' }} onClick={() => pick('shell')} />
      {on !== 'shell' && (() => {
        const [top, bottom] = box[on];
        const l = LAYERS.find((x) => x.key === on)!;
        const x = on === 'cathode' || on === 'anode' ? 34 : CX + 4;
        return (
          <g pointerEvents="none">
            <rect x={x} y={Y(top)} width={W - 2 * x} height={Y(bottom) - Y(top)} fill="none" stroke={ACID} strokeWidth={8} />
            <circle cx={W - 30} cy={Y(l.at)} r={12} fill={ACID} stroke={INK} strokeWidth={3} />
          </g>
        );
      })()}
    </svg>
  );
}

function PartsOf({ ids }: { ids: string[] }) {
  return (
    <dl style={{ margin: '10px 0 0', display: 'grid', gap: 8 }}>
      {ids.map((id) => {
        const p: Part = part(id);
        return (
          <div key={id} style={{ borderTop: `1px solid ${LINE}`, paddingTop: 6 }}>
            <dt style={{ ...mono, color: INK }}>
              {String(p.n).padStart(2, '0')} {p.name}
              {p.qty > 1 ? ` × ${p.qty}` : ''}
            </dt>
            <dd style={{ margin: '2px 0 0', lineHeight: 1.4 }}>
              {p.material}
              <span style={{ display: 'block', color: INK_2, fontSize: 12.5, overflowWrap: 'anywhere' }}>{p.spec}</span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export default function PanelDetail({
  su,
  recipe,
  span,
  place,
  placeName,
  onTakeApart,
  canTakeApart,
}: {
  su: Succession;
  recipe: PanelRecipe;
  span: Span;
  place: PlaceKey;
  placeName: string;
  onTakeApart: (partId?: string) => void;
  canTakeApart: boolean;
}) {
  const [on, setOn] = useState<Layer>('culture');
  const [base, setBase] = useState(false);
  const layer = LAYERS.find((l) => l.key === on)!;
  const v = modelVoltage(span.soilT);
  const vb = voltageBand(span.soilT);

  return (
    <div>
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0,46%) minmax(0,1fr)', alignItems: 'stretch' }}>
        <Section su={su} r={recipe} on={on} pick={setOn} />
        <ul style={{ position: 'relative', listStyle: 'none', margin: 0, padding: 0 }} aria-label="Layers of the panel">
          {LAYERS.map((l) => {
            const sel = on === l.key;
            return (
              <li key={l.key} style={{ position: 'absolute', left: 0, right: 0, top: `${((Y(l.at) + PAD) / VB_H) * 100}%`, transform: 'translateY(-50%)' }}>
                <button
                  onClick={() => setOn(l.key)}
                  aria-pressed={sel}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', minHeight: 44, padding: 0, border: 0, background: 'transparent', color: INK, cursor: 'pointer', textAlign: 'left' }}
                >
                  <span aria-hidden style={{ flex: '0 0 14px', height: 1, background: sel ? INK : INK_2 }} />
                  <span style={{ ...mono, fontSize: 10.5, padding: '5px 8px', borderRadius: 999, border: `1px solid ${sel ? INK : LINE}`, background: sel ? ACID : '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{l.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p style={{ ...mono, color: INK_2, margin: '8px 0 0', textTransform: 'none', letterSpacing: '.02em' }}>
        In section, {PANEL.w / 10} × {PANEL.h / 10} cm. Tap a layer.
      </p>

      <div style={{ marginTop: 14, paddingTop: 14, borderTop: `2px solid ${INK}` }} aria-live="polite">
        {on === 'culture' && (
          <>
            <p style={{ ...mono, margin: 0 }}>What would grow in it<Chip k="Proposed" /></p>
            <p style={{ margin: '6px 0 0', fontSize: 17, letterSpacing: '-0.01em', lineHeight: 1.25 }}>
              {su.organism.name} <i style={{ color: INK_2 }}>{su.organism.latin}</i>
            </p>
            <p style={{ margin: '4px 0 0', color: INK_2, lineHeight: 1.45 }}>{su.organism.note}</p>
            <p style={{ ...mono, margin: '12px 0 0' }}>How the hall draws it<Chip k="Design rule" /></p>
            <p style={{ margin: '4px 0 0', lineHeight: 1.45 }}>
              The culture is drawn {ALGAE_WORDS[recipe.algae]}, at {Math.round(recipe.density * 100)}% of its full density. {algaeWhy(recipe, span)}
              <Chip k="Modelled" />
            </p>
            <p style={{ margin: '6px 0 0', color: INK_2, lineHeight: 1.45, fontSize: 13 }}>Density follows how green the satellite saw the ground around {placeName} in these days.</p>
          </>
        )}
        {on === 'cathode' && (
          <>
            <p style={{ ...mono, margin: 0 }}>The positive side of the cell</p>
            <p style={{ margin: '6px 0 0', lineHeight: 1.45 }}>{part('cathode').role} It hangs near the surface, where the {su.organism.name.toLowerCase()} make most oxygen in the light.</p>
          </>
        )}
        {on === 'mud' && (
          <>
            <p style={{ ...mono, margin: 0 }}>What the mud would look like<Chip k="Proposed" /></p>
            <p style={{ margin: '6px 0 0', fontSize: 17, letterSpacing: '-0.01em', lineHeight: 1.25 }}>{su.sediment.name}</p>
            <p style={{ margin: '4px 0 0', color: INK_2, lineHeight: 1.45 }}>Banded against the glass by {su.sediment.bandName}.</p>
            <p style={{ ...mono, margin: '12px 0 0' }}>How the hall draws it<Chip k="Design rule" /></p>
            <p style={{ margin: '4px 0 0', lineHeight: 1.45 }}>
              The mud is drawn {MUD_WORDS[recipe.mud]}. {mudWhy(recipe, span)}
              <Chip k="Modelled" />
            </p>
          </>
        )}
        {on === 'anode' && (
          <>
            <p style={{ ...mono, margin: 0 }}>The negative side of the cell</p>
            <p style={{ margin: '6px 0 0', lineHeight: 1.45 }}>{part('anode').role}</p>
            <p style={{ ...mono, margin: '12px 0 0' }}>What it might give in these days<Chip k="Modelled" /></p>
            <p style={{ margin: '4px 0 0', lineHeight: 1.45 }}>
              About {v.toFixed(2)} V under load, somewhere between {vb.p05.toFixed(2)} and {vb.p95.toFixed(2)} V, with the soil at {one(span.soilT)} °C. Nothing is built, so nothing has been read; <Link href="/methodology" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>how this is worked out</Link>.
            </p>
          </>
        )}
        {on === 'shell' && (
          <>
            <p style={{ ...mono, margin: 0 }}>What holds it</p>
            <p style={{ margin: '6px 0 0', lineHeight: 1.45 }}>
              Two panes of glass {CAVITY.t} mm apart in an aluminium frame, {PANEL.w / 10} × {PANEL.h / 10} cm and {PANEL.d / 10} cm deep. Film on the inner pane catches a projection of the season; the glass coil on the outer pane carries the culture across the light.
            </p>
          </>
        )}
        {(
          <details style={{ marginTop: 10 }}>
            <summary style={{ ...mono, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>Materials ▾</summary>
            <PartsOf ids={layer.parts} />
            {canTakeApart && (
              <button onClick={() => onTakeApart(layer.parts[0])} style={{ ...mono, marginTop: 10, minHeight: 44, padding: '0 14px', border: `1px solid ${INK}`, borderRadius: 999, background: '#fff', color: INK, cursor: 'pointer' }}>
                Show it on the model
              </button>
            )}
          </details>
        )}
      </div>

      <section style={{ marginTop: 18, paddingTop: 14, borderTop: `2px solid ${INK}` }} aria-label="A version with an oak base">
        <p style={{ ...mono, margin: 0 }}>Another version: five grounds in one panel<Chip k="Proposed" /></p>
        {base ? (
          <div style={{ marginTop: 10 }}>
            <OakBase place={place} placeName={placeName} />
          </div>
        ) : (
          <>
            <p style={{ margin: '6px 0 0', lineHeight: 1.5 }}>The mud bed becomes an oak cabinet cut into five channels that follow the contours of the ground around {placeName}, each holding a different sediment.</p>
            <button onClick={() => setBase(true)} style={{ ...mono, marginTop: 10, minHeight: 44, padding: '0 14px', border: `1px solid ${INK}`, borderRadius: 999, background: '#fff', color: INK, cursor: 'pointer' }}>
              Show the five channels
            </button>
          </>
        )}
      </section>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 18, paddingTop: 14, borderTop: `1px solid ${LINE}` }}>
        <button onClick={() => onTakeApart()} disabled={!canTakeApart} style={{ ...mono, minHeight: 44, padding: '0 16px', border: `1px solid ${INK}`, borderRadius: 999, background: ACID, color: INK, cursor: canTakeApart ? 'pointer' : 'default', opacity: canTakeApart ? 1 : 0.4 }}>
          Take this panel apart
        </button>
        <Link href="/installation#parts" style={{ ...mono, textDecoration: 'underline', textUnderlineOffset: 3, display: 'inline-flex', minHeight: 44, alignItems: 'center' }}>
          The full build →
        </Link>
      </div>
      <details style={{ marginTop: 8, borderTop: `1px solid ${LINE}` }}>
        <summary style={{ ...mono, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>All {PARTS.length} parts and their materials ▾</summary>
        <PartsOf ids={PARTS.map((p) => p.id)} />
      </details>
    </div>
  );
}
