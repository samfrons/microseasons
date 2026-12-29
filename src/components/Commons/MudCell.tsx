/**
 * Cross-section of one classroom panel, drawn as a blueprint (blueprints
 * were cyanotypes): bone lines and stipple on Prussian blue. A jar of local
 * mud with a buried anode, a cathode in the oxygenated water above, and an
 * outside circuit through one fixed resistor with a voltmeter across it. The
 * iron-red dashes are the current, anode → resistor → cathode. Callout
 * numbers match mudCellParts.
 */

import type { CommonText } from '@/i18n/locales/en/common';

const BONE = '#ffffff';
const FAINT = '#b8b8b8';

function dots(seed: number, n: number, x0: number, x1: number, y0: number, y1: number) {
  let s = seed;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: n }, () => {
    const y = y0 + Math.pow(r(), 0.8) * (y1 - y0);
    return { x: x0 + r() * (x1 - x0), y, r: 0.5 + r() * 1.3, o: 0.25 + ((y - y0) / (y1 - y0)) * 0.6 };
  });
}

function bacteria() {
  let s = 3;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: 40 }, () => ({
    x: 184 + r() * 172,
    y: r() > 0.5 ? 420 + r() * 8 : 456 + r() * 8,
    a: r() * 180,
  }));
}

const Callout = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <g>
    <circle cx={x} cy={y} r={10.5} fill="none" stroke={BONE} strokeWidth={1} />
    <text x={x} y={y + 0.5} className="mono" fontSize={11} fill={BONE} textAnchor="middle" dominantBaseline="middle">
      {n}
    </text>
  </g>
);

/** `text` gives the labels in the page's language. */
export function MudCell({ text }: { text: CommonText['mudCell'] }) {
  const circuit = 'M360 441 H520 V330 l-10 -6 l20 -12 l-20 -12 l20 -12 l-20 -12 l20 -12 l-10 -6 V164 H360';
  return (
    <svg
      viewBox="-40 0 700 560"
      className="w-full h-auto"
      role="img"
      aria-label={text.aria}
    >
      <defs>
        <pattern id="mc-felt" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke={BONE} strokeWidth="1" />
        </pattern>
        <pattern id="mc-water" width="22" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 5 q5.5 -3 11 0 t11 0" fill="none" stroke={FAINT} strokeWidth="0.6" opacity="0.55" />
        </pattern>
        <filter id="mc-rough">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="2" />
          <feDisplacementMap in="SourceGraphic" scale="1.6" />
        </filter>
      </defs>

      <g filter="url(#mc-rough)">
        {/* layer notes */}
        {[
          { y: 40, t: text.air },
          { y: 158, t: text.water },
          { y: 380, t: text.mud },
        ].map((l) => (
          <text key={l.t} x={116} y={l.y} className="mono" fontSize={11} fill={FAINT} textAnchor="end">
            {/* A long label (German) breaks after its comma, so it stays inside the drawing. */}
            {l.t.length > 20 && l.t.includes(', ')
              ? l.t.split(', ').map((part, i, all) => (
                  <tspan key={i} x={116} dy={i ? 14 : -7}>
                    {part + (i < all.length - 1 ? ',' : '')}
                  </tspan>
                ))
              : l.t}
          </text>
        ))}

        {/* water: ripple hatching; mud: stipple, denser with depth */}
        <rect x={133} y={75} width={274} height={166} fill="url(#mc-water)" />
        <path d="M132 242 Q 200 232 270 242 T 408 240" fill="none" stroke={BONE} strokeWidth={1} />
        {dots(7, 520, 136, 404, 246, 514).map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={BONE} opacity={p.o} />
        ))}
        {[[200, 110], [226, 96], [300, 120], [322, 100], [270, 88]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={3 + (i % 2)} fill="none" stroke={BONE} strokeWidth={0.8} />
        ))}

        {/* electrodes */}
        <rect x={180} y={150} width={180} height={14} fill="var(--cyan)" />
        <rect x={180} y={150} width={180} height={14} fill="url(#mc-felt)" stroke={BONE} strokeWidth={1} />
        <rect x={176} y={426} width={188} height={30} fill="var(--cyan)" />
        <rect x={180} y={430} width={180} height={22} fill="url(#mc-felt)" stroke={BONE} strokeWidth={1} />
        {bacteria().map((b, i) => (
          <ellipse key={i} cx={b.x} cy={b.y} rx={3.4} ry={1.3} transform={`rotate(${b.a} ${b.x} ${b.y})`} fill="none" stroke={BONE} strokeWidth={0.8} />
        ))}

        {/* jar and lid */}
        <rect x={132} y={74} width={276} height={444} fill="none" stroke={BONE} strokeWidth={1.5} />
        <rect x={122} y={56} width={296} height={18} fill="none" stroke={BONE} strokeWidth={1.5} />
        <line x1={122} x2={418} y1={65} y2={65} stroke={BONE} strokeWidth={0.6} opacity={0.6} />

        {/* circuit + voltmeter */}
        <path d={circuit} fill="none" stroke={BONE} strokeWidth={1.4} />
        <path d="M520 330 H600 V314 M600 266 V250 H520" fill="none" stroke={BONE} strokeWidth={1.4} />
        <circle cx={600} cy={290} r={24} fill="none" stroke={BONE} strokeWidth={1.4} />
        <text x={600} y={291} className="serif" fontSize={20} fontStyle="italic" fill={BONE} textAnchor="middle" dominantBaseline="middle">
          V
        </text>
        <circle cx={408} cy={441} r={3} fill={BONE} />
        <circle cx={408} cy={164} r={3} fill={BONE} />
      </g>

      {/* the current: the only colour on the plate */}
      <path d={circuit} fill="none" stroke="var(--signal)" strokeWidth={2.6} className="flow" strokeLinecap="round" />
      <text x={466} y={430} className="mono" fontSize={11} fill="var(--signal)">e⁻ →</text>
      <text x={436} y={156} className="mono" fontSize={11} fill="var(--signal)">← e⁻</text>

      <Callout n={1} x={432} y={48} />
      <Callout n={2} x={152} y={208} />
      <Callout n={3} x={164} y={136} />
      <Callout n={4} x={156} y={300} />
      <Callout n={5} x={160} y={476} />
      <Callout n={6} x={550} y={290} />
      <Callout n={7} x={636} y={262} />
    </svg>
  );
}

export const mudCellParts = [
  { n: 1, part: 'Lidded jar', note: 'About a litre, clear, so the class can watch the layers.' },
  { n: 2, part: 'Water', note: 'Holds the oxygen the cathode needs.' },
  { n: 3, part: 'Cathode', note: 'Carbon, at the top, where oxygen takes up the electrons.' },
  { n: 4, part: 'Local mud', note: 'Brings the bacteria and their food. Below the surface there is no oxygen.' },
  { n: 5, part: 'Anode and bacteria', note: 'Carbon felt, buried. Bacteria hand their electrons to it.' },
  { n: 6, part: 'Fixed resistor', note: 'The same value in every class, so readings compare.' },
  { n: 7, part: 'Voltmeter', note: 'Reads the voltage across the resistor, once per microseason.' },
];
