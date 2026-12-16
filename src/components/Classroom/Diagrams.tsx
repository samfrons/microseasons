/**
 * Two drawings for "what to expect" on /classroom, in the site's black line on
 * white with the one accent. Each mark is a figure from a published paper,
 * named on the drawing and listed in the page's sources (data/classroom.ts);
 * nothing is sketched in between the studies.
 *
 * PowerLadder: what mud and soil cells have given, on a scale where each step
 * is ten times, beside two everyday things for scale.
 * TemperatureStudies: what five studies found between 0 and 55 °C, one row
 * each. Only one of them used mud, which the caption says.
 */

const INK = 'var(--ink)';
const INK2 = 'var(--ink-2)';

const PL = { w: 340, h: 196, l: 10, r: 10, axis: 150 };
// 0.1 µW (1e-7 W) to 10 W.
const px = (watts: number) => PL.l + ((Math.log10(watts) + 7) / 8) * (PL.w - PL.l - PL.r);

function Band({ lo, hi, y, label }: { lo: number; hi: number; y: number; label: string }) {
  return (
    <g>
      <text x={PL.l} y={y - 6} className="mono" fontSize={9} fill={INK}>
        {label}
      </text>
      <rect x={px(lo)} y={y} width={px(hi) - px(lo)} height={12} rx={6} fill="var(--acid)" stroke={INK} strokeWidth={1} />
    </g>
  );
}

export function PowerLadder() {
  const ticks: [number, string][] = [
    [1e-7, '0.1 µW'],
    [1e-6, ''],
    [1e-5, ''],
    [1e-4, ''],
    [1e-3, '1 mW'],
    [1e-2, ''],
    [1e-1, ''],
    [1, '1 W'],
    [10, '10 W'],
  ];
  return (
    <svg
      viewBox={`0 0 ${PL.w} ${PL.h}`}
      className="w-full h-auto"
      role="img"
      aria-label="A scale of power from a tenth of a microwatt to ten watts, each step ten times the last. Seven classroom mud cells peaked between 15 and 143 microwatts (Rumora 2023). One soil cell gave about 100 microwatts in the laboratory and 0.5 to 2 microwatts outdoors (Marcano). For scale, a small indicator light takes about 40 milliwatts and charging a phone about 5 watts."
    >
      <g className="mono" fontSize={9} fill={INK2}>
        {ticks.map(([w, t]) => (
          <g key={w}>
            <line x1={px(w)} x2={px(w)} y1={PL.axis - 4} y2={PL.axis + 4} stroke={INK} strokeWidth={1} />
            {t && (
              <text x={px(w)} y={PL.axis + 18} textAnchor={w === 1e-7 ? 'start' : w === 10 ? 'end' : 'middle'}>
                {t}
              </text>
            )}
          </g>
        ))}
        <text x={PL.w - PL.r} y={PL.h - 6} textAnchor="end">each step is ten times more</text>
      </g>
      <line x1={PL.l} x2={PL.w - PL.r} y1={PL.axis} y2={PL.axis} stroke={INK} strokeWidth={1} />

      <Band lo={15e-6} hi={143e-6} y={22} label="classroom mud cells at their best · Rumora 2023" />
      <Band lo={0.5e-6} hi={2e-6} y={58} label="one soil cell outdoors · Marcano" />
      <g className="mono" fontSize={9} fill={INK}>
        <text x={PL.l} y={88}>the same cell in the laboratory, about 100 µW</text>
        <circle cx={px(100e-6)} cy={100} r={3.4} fill={INK} />
        {[15e-6, 143e-6, 0.5e-6, 2e-6, 100e-6].map((w, i) => (
          <line key={w} x1={px(w)} x2={px(w)} y1={[34, 34, 70, 70, 104][i]} y2={PL.axis} stroke={INK} strokeWidth={0.6} strokeDasharray="1 3" />
        ))}

        {/* for scale: ordinary electrical figures, not from a study */}
        <circle cx={px(0.04)} cy={PL.axis} r={3.2} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <text x={px(0.04)} y={PL.axis - 22} textAnchor="middle" fill={INK2}>an indicator</text>
        <text x={px(0.04)} y={PL.axis - 11} textAnchor="middle" fill={INK2}>light, 40 mW</text>
        <circle cx={px(5)} cy={PL.axis} r={3.2} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <text x={PL.w - PL.r} y={PL.axis - 22} textAnchor="end" fill={INK2}>charging a</text>
        <text x={PL.w - PL.r} y={PL.axis - 11} textAnchor="end" fill={INK2}>phone, 5 W</text>
      </g>
    </svg>
  );
}

const TS = { w: 340, l: 10, r: 10, top: 6, row: 30 };
const tx = (c: number) => TS.l + (c / 55) * (TS.w - TS.l - TS.r);

/** One row per study: the range it covered as a bar, and what it found in words. */
const STUDIES: { who: string; found: string; from: number; to: number; marks?: { at: number; open?: boolean }[] }[] = [
  { who: 'Patil 2010', found: 'bacteria on the electrode active', from: 5, to: 45, marks: [{ at: 0, open: true }, { at: 50, open: true }] },
  { who: 'Larrosa-Guerrero 2010', found: 'power × 1.6 for each 10 °C', from: 4, to: 35 },
  { who: 'Cheng 2011', found: 'power about three times higher at 30 than at 4', from: 4, to: 30 },
  { who: 'Hong 2009, a mud cell', found: 'no clear change; held back at 10', from: 20, to: 35, marks: [{ at: 10, open: true }] },
  { who: 'Li 2013', found: 'best at 37, nothing at 55', from: 37, to: 37, marks: [{ at: 37 }, { at: 55, open: true }] },
];

export function TemperatureStudies() {
  const base = TS.top + STUDIES.length * TS.row + 6;
  const h = base + 34;
  return (
    <svg
      viewBox={`0 0 ${TS.w} ${h}`}
      className="w-full h-auto"
      role="img"
      aria-label="What five studies found about temperature, on a scale from 0 to 55 degrees. Patil 2010: bacteria on the electrode active from 5 to 45 degrees, stopping at 0 and 50. Larrosa-Guerrero 2010: power multiplied by 1.6 for each 10 degrees between 4 and 35. Cheng 2011: power about three times higher at 30 degrees than at 4. Hong 2009, a mud cell: no clear change between 20 and 35, held back at 10. Li 2013: best at 37 degrees, nothing at 55."
    >
      {[0, 10, 20, 30, 40, 50].map((c) => (
        <line key={c} x1={tx(c)} x2={tx(c)} y1={TS.top} y2={base} stroke="var(--rule)" strokeWidth={1} />
      ))}
      {STUDIES.map((s, i) => {
        const y = TS.top + i * TS.row;
        return (
          <g key={s.who}>
            <text x={TS.l} y={y + 11} className="mono" fontSize={9} fill={INK}>
              {s.who}
              <tspan fill={INK2}> · {s.found}</tspan>
            </text>
            {s.to > s.from && <rect x={tx(s.from)} y={y + 16} width={tx(s.to) - tx(s.from)} height={8} rx={4} fill="var(--acid)" stroke={INK} strokeWidth={1} />}
            {s.marks?.map((m) => (
              <circle key={m.at} cx={tx(m.at)} cy={y + 20} r={3.2} fill={m.open ? '#fff' : INK} stroke={INK} strokeWidth={1.2} />
            ))}
          </g>
        );
      })}
      <line x1={TS.l} x2={TS.w - TS.r} y1={base} y2={base} stroke={INK} strokeWidth={1} />
      <g className="mono" fontSize={9} fill={INK2}>
        {[0, 10, 20, 30, 40, 50].map((c) => (
          <g key={c}>
            <line x1={tx(c)} x2={tx(c)} y1={base} y2={base + 4} stroke={INK} strokeWidth={1} />
            <text x={tx(c)} y={base + 16} textAnchor={c === 0 ? 'start' : 'middle'}>
              {c}
              {c === 50 ? ' °C' : ''}
            </text>
          </g>
        ))}
        <text x={TS.l} y={h - 4}>bar: the range studied · ring: where it stopped or stalled</text>
      </g>
    </svg>
  );
}
