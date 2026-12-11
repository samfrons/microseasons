'use client';

/**
 * "The panel" in the Observatory's details card: the panel's layers, top to
 * bottom, one open at a time, with what fills each layer in this microseason, why it is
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
import { CAVITY, PANEL, PARTS, part, type Part } from '@/lib/twin/fabrication';
import type { PlaceKey } from '@/lib/strata';

const OakBase = dynamic(() => import('./OakBase'), { ssr: false, loading: () => <p style={{ margin: 0, color: INK_2 }}>Loading the ground…</p> });

const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' };
type Kind = 'Measured' | 'Modelled' | 'Proposed' | 'Design rule';
const chip = (k: Kind): CSSProperties => ({ ...mono, fontSize: 9, border: `1px solid ${INK}`, borderRadius: 999, padding: '1px 6px', marginLeft: 6, background: k === 'Measured' ? INK : '#fff', color: k === 'Measured' ? '#fff' : INK, whiteSpace: 'nowrap' });
/** The frame round the strip. */
const FRAME = '#1f2124';
const Chip = ({ k }: { k: Kind }) => <span style={chip(k)}>{k}</span>;

type Layer = 'culture' | 'cathode' | 'mud' | 'anode' | 'shell';
const LAYERS: { key: Layer; label: string; parts: string[] }[] = [
  { key: 'shell', label: 'Glass and frame', parts: ['frame', 'rear', 'front', 'film', 'spacer', 'lid'] },
  { key: 'cathode', label: 'Cathode', parts: ['cathode', 'cathode-lead'] },
  { key: 'culture', label: 'Water and algae', parts: ['culture', 'coil', 'leds'] },
  { key: 'mud', label: 'Mud', parts: ['mud'] },
  { key: 'anode', label: 'Anode', parts: ['anode', 'anode-lead', 'posts'] },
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
  const [on, setOn] = useState<Layer | null>('culture');
  const v = modelVoltage(span.soilT);
  // The strip down the left draws this season's panel in section, one band per layer.
  const water = `linear-gradient(${su.organism.bright}, ${su.organism.deep})`;
  const strip: Record<Layer, CSSProperties> = {
    shell: { background: 'linear-gradient(90deg, #d9dcd6, #f4f5f2 45%, #cfd3cc)' },
    cathode: { background: `linear-gradient(transparent 38%, #222 38%, #222 62%, transparent 62%), ${su.organism.bright}` },
    culture: { background: water },
    mud: { background: `linear-gradient(${su.sediment.band} 0 6px, transparent 6px), ${su.sediment.earth}` },
    anode: { background: `linear-gradient(transparent 30%, #1a1a1a 30%, #1a1a1a 70%, transparent 70%), ${su.sediment.earth}` },
  };
  const vb = voltageBand(span.soilT);

  return (
    <div>
      <p style={{ ...mono, color: INK_2, margin: 0 }}>The panel in section, top to bottom | {PANEL.w / 10} × {PANEL.h / 10} cm</p>
      <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }} aria-label="Layers of the panel">
        {LAYERS.map((l, i) => {
          const open = on === l.key;
          const summary: Record<Layer, string> = { shell: 'Glass, aluminium frame', cathode: 'Carbon felt on steel mesh', culture: su.organism.name, mud: su.sediment.name, anode: `about ${v.toFixed(2)} V` };
          return (
            <li key={l.key} style={{ display: 'grid', gridTemplateColumns: '30px minmax(0,1fr)', columnGap: 12 }}>
              <span aria-hidden style={{ ...strip[l.key], borderLeft: `3px solid ${FRAME}`, borderRight: `3px solid ${FRAME}`, ...(i === 0 ? { borderTop: `3px solid ${FRAME}`, borderRadius: '4px 4px 0 0' } : {}), ...(i === LAYERS.length - 1 ? { borderBottom: `3px solid ${FRAME}`, borderRadius: '0 0 4px 4px' } : {}), outline: open ? `2px solid ${ACID}` : 'none', outlineOffset: -5 }} />
              <div style={{ minWidth: 0, borderBottom: `1px solid ${LINE}` }}>
              <button
                onClick={() => setOn(open ? null : l.key)}
                aria-expanded={open}
                aria-controls={`layer-${l.key}`}
                style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto 14px', gap: 10, alignItems: 'center', width: '100%', minHeight: 48, padding: '6px 2px', border: 0, background: 'transparent', color: INK, cursor: 'pointer', textAlign: 'left' }}
              >
                <span style={{ fontSize: 14.5 }}>{l.label}</span>
                <span style={{ color: INK_2, fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 150 }}>{summary[l.key]}</span>
                <span aria-hidden style={{ ...mono, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}>▾</span>
              </button>
              {open && (
                <div id={`layer-${l.key}`} style={{ padding: '2px 2px 14px' }}>
        {l.key === 'culture' && (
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
        {l.key === 'cathode' && (
          <>
            <p style={{ ...mono, margin: 0 }}>The positive side of the cell</p>
            <p style={{ margin: '6px 0 0', lineHeight: 1.45 }}>{part('cathode').role} It hangs near the surface, where the {su.organism.name.toLowerCase()} make most oxygen in the light.</p>
          </>
        )}
        {l.key === 'mud' && (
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
        {l.key === 'anode' && (
          <>
            <p style={{ ...mono, margin: 0 }}>The negative side of the cell</p>
            <p style={{ margin: '6px 0 0', lineHeight: 1.45 }}>{part('anode').role}</p>
            <p style={{ ...mono, margin: '12px 0 0' }}>What it might give in these days<Chip k="Modelled" /></p>
            <p style={{ margin: '4px 0 0', lineHeight: 1.45 }}>
              About {v.toFixed(2)} V under load, somewhere between {vb.p05.toFixed(2)} and {vb.p95.toFixed(2)} V, with the soil at {one(span.soilT)} °C. No panel is built yet, so nothing has been read; <Link href="/methodology" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>how this is worked out</Link>.
            </p>
          </>
        )}
        {l.key === 'shell' && (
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
            <PartsOf ids={l.parts} />
            {canTakeApart && (
              <button onClick={() => onTakeApart(l.parts[0])} style={{ ...mono, marginTop: 10, minHeight: 44, padding: '0 14px', border: `1px solid ${INK}`, borderRadius: 999, background: '#fff', color: INK, cursor: 'pointer' }}>
                Show it on the model
              </button>
            )}
          </details>
        )}
                </div>
              )}
              </div>
            </li>
          );
        })}
      </ul>

      <section style={{ marginTop: 18, paddingTop: 14, borderTop: `2px solid ${INK}` }} aria-label="A version with an oak base">
        <p style={{ ...mono, margin: 0 }}>Another version: five grounds in one panel<Chip k="Proposed" /></p>
        <div style={{ marginTop: 10 }}>
          <OakBase place={place} placeName={placeName} />
        </div>
      </section>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 18, paddingTop: 14, borderTop: `1px solid ${LINE}` }}>
        {canTakeApart && (
          <button onClick={() => onTakeApart()} style={{ ...mono, minHeight: 44, padding: '0 16px', border: `1px solid ${INK}`, borderRadius: 999, background: ACID, color: INK, cursor: 'pointer' }}>
            Take this panel apart
          </button>
        )}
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
