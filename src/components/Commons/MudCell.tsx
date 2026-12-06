/**
 * Cross-section of one classroom panel: a jar of local mud with a buried
 * anode, a cathode in the oxygenated water above, and an outside circuit
 * through one fixed resistor with a voltmeter across it. The dashed line is
 * the current, flowing anode → resistor → cathode. Numbers match the parts
 * list rendered beside it (src/data/classroom.ts).
 */

function speckles() {
  // Deterministic, so server and client render the same mud.
  let s = 7;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: 150 }, () => ({
    x: 136 + r() * 268,
    y: 248 + r() * 264,
    r: 0.6 + r() * 1.8,
    o: 0.15 + r() * 0.45,
  }));
}

function bacteria() {
  let s = 3;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: 36 }, () => ({
    x: 184 + r() * 172,
    y: r() > 0.5 ? 420 + r() * 8 : 456 + r() * 8,
    a: r() * 180,
  }));
}

const Badge = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <g>
    <circle cx={x} cy={y} r={11} fill="var(--signal)" />
    <text x={x} y={y + 0.5} className="mono" fontSize={11} fill="#fff" textAnchor="middle" dominantBaseline="middle">
      {n}
    </text>
  </g>
);

export function MudCell({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const line = tone === 'dark' ? '#efe8dc' : 'var(--ink)';
  const faint = tone === 'dark' ? '#8f8476' : 'var(--ink-3)';
  const circuit = 'M360 441 H520 V330 l-10 -6 l20 -12 l-20 -12 l20 -12 l-20 -12 l20 -12 l-10 -6 V164 H360';
  return (
    <svg
      viewBox="0 0 660 560"
      className="w-full h-auto"
      role="img"
      aria-label="Cross-section of a mud cell: a lidded jar with water over mud, a cathode in the water, an anode buried in the mud, and a wire from the anode through a resistor to the cathode, with a voltmeter across the resistor."
    >
      <defs>
        <linearGradient id="mud" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6e5139" />
          <stop offset="0.55" stopColor="#3f2e21" />
          <stop offset="1" stopColor="#1f1711" />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6f98a6" stopOpacity="0.35" />
          <stop offset="1" stopColor="#4a7585" stopOpacity="0.55" />
        </linearGradient>
        <pattern id="felt" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#26211c" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#4a4239" strokeWidth="2" />
        </pattern>
      </defs>

      {/* layer labels */}
      {[
        { y: 40, t: 'AIR' },
        { y: 158, t: 'WATER · O₂' },
        { y: 380, t: 'MUD · NO O₂' },
      ].map((l) => (
        <text key={l.t} x={112} y={l.y} className="mono" fontSize={10} fill={faint} textAnchor="end" letterSpacing="1.4">
          {l.t}
        </text>
      ))}

      {/* water and mud */}
      <rect x={132} y={74} width={276} height={168} fill="url(#water)" />
      <path d="M132 242 Q 200 232 270 242 T 408 240 V516 H132 Z" fill="url(#mud)" />
      {speckles().map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#c9a987" opacity={p.o} />
      ))}
      {/* oxygen bubbles */}
      {[[200, 110], [226, 96], [300, 120], [322, 100], [270, 88]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3 + (i % 2)} fill="none" stroke="#cfe3ea" strokeWidth={1} opacity={0.8} />
      ))}

      {/* electrodes */}
      <rect x={180} y={150} width={180} height={14} fill="url(#felt)" stroke={line} strokeWidth={1} />
      <rect x={180} y={430} width={180} height={22} fill="url(#felt)" stroke={line} strokeWidth={1} />
      {bacteria().map((b, i) => (
        <ellipse key={i} cx={b.x} cy={b.y} rx={3.2} ry={1.4} transform={`rotate(${b.a} ${b.x} ${b.y})`} fill="#a9c48f" opacity={0.9} />
      ))}

      {/* jar and lid */}
      <rect x={132} y={74} width={276} height={444} fill="none" stroke={line} strokeWidth={1.5} />
      <rect x={122} y={56} width={296} height={18} fill={line} />

      {/* circuit */}
      <path d={circuit} fill="none" stroke={line} strokeWidth={1.5} />
      <path d={circuit} fill="none" stroke="var(--signal)" strokeWidth={3} className="flow" strokeLinecap="round" />
      {/* voltmeter across the resistor */}
      <path d="M520 330 H600 V314 M600 266 V250 H520" fill="none" stroke={line} strokeWidth={1.5} />
      <circle cx={600} cy={290} r={24} fill="none" stroke={line} strokeWidth={1.5} />
      <text x={600} y={291} className="mono" fontSize={14} fill={line} textAnchor="middle" dominantBaseline="middle">
        V
      </text>
      {/* wall grommets */}
      <circle cx={408} cy={441} r={3} fill={line} />
      <circle cx={408} cy={164} r={3} fill={line} />

      {/* e⁻ arrows */}
      <text x={470} y={430} className="mono" fontSize={11} fill="var(--signal)">e⁻ →</text>
      <text x={440} y={156} className="mono" fontSize={11} fill="var(--signal)">← e⁻</text>

      {/* numbered callouts, matching the parts list */}
      <Badge n={1} x={420} y={48} />
      <Badge n={2} x={150} y={208} />
      <Badge n={3} x={168} y={140} />
      <Badge n={4} x={160} y={300} />
      <Badge n={5} x={168} y={470} />
      <Badge n={6} x={548} y={290} />
      <Badge n={7} x={634} y={262} />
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
