'use client';

/**
 * "The panel" in the Observatory's details card: the assembled panel as the
 * installation page renders it, with its layers labelled, with what fills each layer in this microseason, why it is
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
const Chip = ({ k }: { k: Kind }) => <span style={chip(k)}>{k}</span>;

type Layer = 'culture' | 'cathode' | 'mud' | 'anode' | 'shell';
/**
 * `point` is where the layer is in the picture of the assembled panel
 * (panel-built.jpg, 680 px square), `label` the height its label sits at.
 */
const LAYERS: { key: Layer; label: string; parts: string[]; point: [number, number]; at: number }[] = [
  { key: 'shell', label: 'Glass and frame', parts: ['frame', 'rear', 'front', 'film', 'spacer', 'lid'], point: [418, 196], at: 185 },
  { key: 'cathode', label: 'Cathode', parts: ['cathode', 'cathode-lead'], point: [395, 232], at: 248 },
  { key: 'culture', label: 'Water and algae', parts: ['culture', 'coil', 'leds'], point: [372, 340], at: 340 },
  { key: 'mud', label: 'Mud', parts: ['mud'], point: [372, 455], at: 445 },
  { key: 'anode', label: 'Anode', parts: ['anode', 'anode-lead', 'posts'], point: [345, 515], at: 520 },
];
/** The part of the picture shown: the panel and its cables, in source pixels. */
const CROP = { x: 215, y: 25, w: 255, h: 575, src: 680 } as const;
const px = (x: number) => (x - CROP.x) / CROP.w;
const py = (y: number) => (y - CROP.y) / CROP.h;
/** Share of the figure's width the picture takes; the labels have the rest. */
const PIC = 0.5;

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

function Picture({ on, pick }: { on: Layer; pick: (l: Layer) => void }) {
  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: `${CROP.w / PIC} / ${CROP.h}` }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${PIC * 100}%`, overflow: 'hidden', borderRadius: 10, background: '#f1f2ee' }}>
        <img
          src="/images/models/panel-built.jpg"
          alt="One panel assembled: green water and algae above, mud below, in a black frame hung on two cables"
          loading="lazy"
          decoding="async"
          style={{ position: 'absolute', width: `${(CROP.src / CROP.w) * 100}%`, maxWidth: 'none', left: `${-(CROP.x / CROP.w) * 100}%`, top: `${-(CROP.y / CROP.h) * 100}%` }}
        />
      </div>
      {/* Leader lines from each layer to its label. */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
        {LAYERS.map((l) => (
          <polyline
            key={l.key}
            points={`${px(l.point[0]) * PIC * 100},${py(l.point[1]) * 100} ${PIC * 100 + 3},${py(l.at) * 100} ${PIC * 100 + 7},${py(l.at) * 100}`}
            fill="none"
            stroke={on === l.key ? INK : INK_2}
            strokeWidth={on === l.key ? 1.6 : 1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {LAYERS.map((l) => (
        <span
          key={l.key}
          aria-hidden
          style={{ position: 'absolute', left: `${px(l.point[0]) * PIC * 100}%`, top: `${py(l.point[1]) * 100}%`, width: 10, height: 10, margin: '-5px 0 0 -5px', borderRadius: 999, background: on === l.key ? ACID : '#fff', border: `1.5px solid ${INK}` }}
        />
      ))}
      <ul style={{ position: 'absolute', left: `${PIC * 100 + 7}%`, right: 0, top: 0, bottom: 0, listStyle: 'none', margin: 0, padding: 0 }} aria-label="Layers of the panel">
        {LAYERS.map((l) => {
          const sel = on === l.key;
          return (
            <li key={l.key} style={{ position: 'absolute', left: 0, right: 0, top: `${py(l.at) * 100}%`, transform: 'translateY(-50%)' }}>
              <button
                onClick={() => pick(l.key)}
                aria-pressed={sel}
                style={{ display: 'flex', alignItems: 'center', width: '100%', minHeight: 44, padding: 0, border: 0, background: 'transparent', color: INK, cursor: 'pointer', textAlign: 'left' }}
              >
                <span style={{ ...mono, fontSize: 10.5, padding: '5px 8px', borderRadius: 999, border: `1px solid ${sel ? INK : LINE}`, background: sel ? ACID : '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{l.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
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
      <Picture on={on} pick={setOn} />
      <p style={{ ...mono, color: INK_2, margin: '8px 0 0', textTransform: 'none', letterSpacing: '.02em' }}>
        One panel, {PANEL.w / 10} × {PANEL.h / 10} cm, concept render. Tap a layer.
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
