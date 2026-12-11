'use client';

/**
 * The panel as a line drawing, seen from the front at its real proportions:
 * the same object the model shows, flattened and numbered. Each numbered part
 * can be clicked; the page around it says what that part is.
 *
 * The ground cut into the oak base is the measured terrain round the site.
 * Everything else is the design: nothing is built.
 */
import { useMemo, type CSSProperties } from 'react';
import { ACID, FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import type { PlaceKey } from '@/lib/observatory';
import { BASE, SEDIMENTS, strata } from '@/lib/strata';
import { succession } from '@/lib/succession';
import { PANEL } from '@/lib/twin/fabrication';

export type PanelLayer = 'shell' | 'cathode' | 'culture' | 'mud' | 'anode';
export const PANEL_LAYERS: { key: PanelLayer; n: number; label: string }[] = [
  { key: 'shell', n: 1, label: 'Glass and frame' },
  { key: 'cathode', n: 2, label: 'Cathode' },
  { key: 'culture', n: 3, label: 'Water and algae' },
  { key: 'mud', n: 4, label: 'Mud' },
  { key: 'anode', n: 5, label: 'Anode' },
];

const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' };
const W = PANEL.w;
const H = PANEL.h;
const T = PANEL.wall;
const GLASS = H - BASE.h; // the glass part, above the oak base
const HEAD = 46; // air above the water
const SCREEN = { w: 200, h: 125 };

export default function PanelSchematic({ place, ko, layer, onLayer, style }: { place: PlaceKey; ko: number; layer: PanelLayer | null; onLayer: (l: PanelLayer | null) => void; style?: CSSProperties }) {
  const ground = useMemo(() => strata(place), [place]);
  const su = succession[ko - 1];
  const cell = (BASE.w - 2 * BASE.rim) / ground.n;
  const beds = useMemo(() => {
    const out: { x: number; y: number; b: number }[] = [];
    for (let j = 0; j < ground.rows; j++)
      for (let i = 0; i < ground.n; i++) {
        const k = j * ground.n + i;
        if (!ground.wall[k]) out.push({ x: BASE.rim + i * cell, y: GLASS + BASE.rim + j * cell, b: ground.band[k] });
      }
    return out;
  }, [ground, cell]);

  const pick = (k: PanelLayer) => () => onLayer(layer === k ? null : k);
  const on = (k: PanelLayer) => layer === k;
  const hit = (k: PanelLayer) => ({ onClick: pick(k), style: { cursor: 'pointer' } as CSSProperties });
  const ring = (k: PanelLayer, x: number, y: number, w: number, h: number) => on(k) && <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} fill="none" stroke={ACID} strokeWidth={7} rx={3} />;
  const yWater = T + HEAD;
  const yCath = yWater + 70;
  const yAnode = H - BASE.rim - 44;
  const sx = W - T - 22 - SCREEN.w;
  const sy = GLASS - 34 - SCREEN.h;
  // A numbered balloon at the edge, with a line to the part it names.
  const balloon = (k: PanelLayer, n: number, bx: number, by: number, tx: number, ty: number) => (
    <g key={k} {...hit(k)}>
      <line x1={bx} y1={by} x2={tx} y2={ty} stroke={INK} strokeWidth={1.5} />
      <circle cx={tx} cy={ty} r={4} fill={INK} />
      <circle cx={bx} cy={by} r={24} fill={on(k) ? ACID : '#fff'} stroke={INK} strokeWidth={2} />
      <text x={bx} y={by + 8} textAnchor="middle" style={{ fontFamily: FONT_MONO, fontSize: 24, fill: INK }}>
        {n}
      </text>
    </g>
  );
  const dim: CSSProperties = { fontFamily: FONT_MONO, fontSize: 19, fill: INK_2, letterSpacing: '.04em' };

  return (
    <div style={{ ...style, display: 'flex', flexDirection: 'column', background: '#fff', color: INK }}>
      <svg viewBox={`-120 -100 ${W + 240} ${H + 215}`} role="img" aria-label={`Front view of panel ${ko}, drawn to scale: ${PANEL_LAYERS.map((l) => `${l.n}, ${l.label.toLowerCase()}`).join('; ')}; 6, the small screen.`} style={{ flex: '1 1 0', minHeight: 0, width: '100%' }} onClick={(e) => e.target === e.currentTarget && onLayer(null)}>
        {/* hangers */}
        {[90, W - 90].map((x) => (
          <g key={x}>
            <line x1={x} y1={-100} x2={x} y2={-18} stroke={INK} strokeWidth={1.5} />
            <rect x={x - 18} y={-18} width={36} height={18} fill="#fff" stroke={INK} strokeWidth={2} />
          </g>
        ))}

        {/* 3 water and algae */}
        <g {...hit('culture')}>
          <defs>
            <linearGradient id="ps-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={su.organism.bright} stopOpacity={0.55} />
              <stop offset="1" stopColor={su.organism.deep} stopOpacity={0.55} />
            </linearGradient>
          </defs>
          <rect x={T} y={yWater} width={W - 2 * T} height={GLASS - yWater} fill="url(#ps-water)" />
          <line x1={T} y1={yWater} x2={W - T} y2={yWater} stroke={INK} strokeWidth={1.5} strokeDasharray="10 6" />
          {/* the glass coil that carries the culture across the light */}
          <path d={`M70 ${yWater + 150} H${W - 70} a34 34 0 0 1 0 68 H70 a34 34 0 0 0 0 68 H${W - 70} a34 34 0 0 1 0 68 H70`} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.55} />
          {ring('culture', T, yWater, W - 2 * T, GLASS - yWater)}
        </g>

        {/* 2 cathode */}
        <g {...hit('cathode')}>
          <rect x={80} y={yCath} width={W - 160} height={20} fill="#fff" stroke={INK} strokeWidth={2} />
          {Array.from({ length: 19 }, (_, i) => (
            <line key={i} x1={100 + i * 20} y1={yCath} x2={100 + i * 20} y2={yCath + 20} stroke={INK} strokeWidth={1} />
          ))}
          <path d={`M${T + 12} ${yCath + 10} H80 M${T + 12} ${yCath + 10} V${T}`} fill="none" stroke={INK} strokeWidth={1.5} />
          {ring('cathode', 80, yCath, W - 160, 20)}
        </g>

        {/* 4 mud: the oak base and its five sediments */}
        <g {...hit('mud')}>
          <rect x={0} y={GLASS} width={W} height={BASE.h} fill="#efe6da" stroke={INK} strokeWidth={3} />
          {beds.map((b, i) => (
            <rect key={i} x={b.x} y={b.y} width={cell + 0.4} height={cell + 0.4} fill={SEDIMENTS[b.b].colour} opacity={0.82} />
          ))}
          <rect x={BASE.rim} y={GLASS + BASE.rim} width={W - 2 * BASE.rim} height={BASE.h - 2 * BASE.rim} fill="none" stroke={INK} strokeWidth={1.5} />
          {ring('mud', 0, GLASS, W, BASE.h)}
        </g>

        {/* 5 anode */}
        <g {...hit('anode')}>
          <line x1={BASE.rim + 12} y1={yAnode} x2={W - BASE.rim - 12} y2={yAnode} stroke="#fff" strokeWidth={9} />
          <line x1={BASE.rim + 12} y1={yAnode} x2={W - BASE.rim - 12} y2={yAnode} stroke={INK} strokeWidth={5} strokeDasharray="16 7" />
          <path d={`M${W - BASE.rim - 12} ${yAnode} H${W - T - 6} V${T}`} fill="none" stroke={INK} strokeWidth={1.5} />
          {ring('anode', BASE.rim + 12, yAnode - 6, W - 2 * BASE.rim - 24, 12)}
        </g>

        {/* 1 glass and frame */}
        <g {...hit('shell')}>
          <path d={`M0 ${GLASS} V0 H${W} V${GLASS}`} fill="none" stroke={on('shell') ? ACID : 'transparent'} strokeWidth={T + 12} />
          <path d={`M${T / 2} ${GLASS} V${T / 2} H${W - T / 2} V${GLASS}`} fill="none" stroke={INK} strokeWidth={T} />
        </g>

        {/* 6 the small screen */}
        <g>
          <rect x={sx - 5} y={sy - 5} width={SCREEN.w + 10} height={SCREEN.h + 10} fill={INK} />
          <rect x={sx} y={sy} width={SCREEN.w} height={SCREEN.h} fill="#fff" />
          <rect x={sx} y={sy} width={SCREEN.w} height={18} fill={ACID} />
          {[44, 70, 90, 110].map((d, i) => (
            <line key={d} x1={sx + 10} y1={sy + d} x2={sx + (i === 0 ? 130 : SCREEN.w - 10)} y2={sy + d} stroke={i === 0 ? INK : INK_2} strokeWidth={i === 0 ? 5 : 1.5} />
          ))}
          <line x1={W + 70} y1={sy + 60} x2={sx + SCREEN.w + 5} y2={sy + 60} stroke={INK} strokeWidth={1.5} />
          <circle cx={W + 70} cy={sy + 60} r={24} fill="#fff" stroke={INK} strokeWidth={2} />
          <text x={W + 70} y={sy + 68} textAnchor="middle" style={{ fontFamily: FONT_MONO, fontSize: 24, fill: INK }}>
            6
          </text>
        </g>

        {balloon('shell', 1, -70, 40, T / 2, 40)}
        {balloon('cathode', 2, W + 70, yCath + 10, W - 80, yCath + 10)}
        {balloon('culture', 3, -70, yWater + 250, T + 40, yWater + 250)}
        {balloon('mud', 4, -70, GLASS + 90, BASE.rim + 30, GLASS + 90)}
        {balloon('anode', 5, W + 70, yAnode, W - BASE.rim - 30, yAnode)}

        {/* sizes */}
        <g>
          <path d={`M0 ${H + 34} H${W} M0 ${H + 22} V${H + 46} M${W} ${H + 22} V${H + 46}`} stroke={INK_2} strokeWidth={1.5} fill="none" />
          <text x={W / 2} y={H + 66} textAnchor="middle" style={dim}>
            {W} mm
          </text>
          <text x={W / 2} y={H + 96} textAnchor="middle" style={dim}>
            {H} mm tall · {PANEL.d} mm deep · oak base {BASE.h} mm
          </text>
        </g>
      </svg>

      <ul style={{ listStyle: 'none', margin: 0, padding: '8px 0 0', display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', gap: 6, flex: 'none', borderTop: `1px solid ${LINE}` }} aria-label="Parts in the drawing">
        {PANEL_LAYERS.map((l) => (
          <li key={l.key} style={{ flex: 'none' }}>
            <button type="button" onClick={pick(l.key)} aria-pressed={on(l.key)} style={{ ...mono, minHeight: 44, padding: '0 10px', border: `1px solid ${INK}`, borderRadius: 999, background: on(l.key) ? ACID : '#fff', color: INK, cursor: 'pointer', whiteSpace: 'nowrap' }}>
              {l.n} {l.label}
            </button>
          </li>
        ))}
        <li style={{ ...mono, flex: 'none', minHeight: 44, padding: '0 10px', display: 'inline-flex', alignItems: 'center', color: INK_2, whiteSpace: 'nowrap' }}>6 Screen</li>
      </ul>
    </div>
  );
}
