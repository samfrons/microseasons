/**
 * Two drawings for "what to expect" on /classroom, in the site's black line on
 * white with the one accent. Both are sketches of what the published studies
 * say, with no data of our own in them:
 *
 * PowerLadder: where a mud cell sits between a millionth of a watt and ten
 * watts, beside two everyday things, on a scale where each step is ten times.
 * TemperatureCurve: bacteria speed up with warmth to an optimum and slow again
 * beyond it; the shape only, with no scale up the side.
 */

const INK = 'var(--ink)';
const INK2 = 'var(--ink-2)';

const PL = { w: 340, h: 170, l: 10, r: 10, axis: 112 };
// 1 µW (1e-6 W) to 10 W.
const px = (watts: number) => PL.l + ((Math.log10(watts) + 6) / 7) * (PL.w - PL.l - PL.r);

export function PowerLadder() {
  const ticks: [number, string][] = [
    [1e-6, '1 µW'],
    [1e-5, ''],
    [1e-4, ''],
    [1e-3, '1 mW'],
    [1e-2, ''],
    [1e-1, ''],
    [1, '1 W'],
    [10, '10 W'],
  ];
  return (
    <svg viewBox={`0 0 ${PL.w} ${PL.h}`} className="w-full h-auto" role="img" aria-label="A scale of power from one microwatt to ten watts, each step ten times the last. One mud cell covers the low end, from microwatts to a few milliwatts. A small indicator light at full brightness needs about 40 milliwatts. Charging a phone takes about 5 watts.">
      <g className="mono" fontSize={9} fill={INK2}>
        {ticks.map(([w, t]) => (
          <g key={w}>
            <line x1={px(w)} x2={px(w)} y1={PL.axis - 4} y2={PL.axis + 4} stroke={INK} strokeWidth={1} />
            {t && (
              <text x={px(w)} y={PL.axis + 18} textAnchor={w === 1e-6 ? 'start' : w === 10 ? 'end' : 'middle'}>
                {t}
              </text>
            )}
          </g>
        ))}
        <text x={PL.w - PL.r} y={PL.h - 6} textAnchor="end">each step is ten times more</text>
      </g>
      <line x1={PL.l} x2={PL.w - PL.r} y1={PL.axis} y2={PL.axis} stroke={INK} strokeWidth={1} />

      {/* one mud cell: microwatts to milliwatts */}
      <rect x={px(1e-6)} y={PL.axis - 26} width={px(3e-3) - px(1e-6)} height={18} rx={9} fill="var(--acid)" stroke={INK} strokeWidth={1} />
      <g className="mono" fontSize={9} fill={INK}>
        <text x={px(1e-6) + 2} y={PL.axis - 34}>one mud cell</text>
        {/* the worked example */}
        <circle cx={px(90e-6)} cy={PL.axis - 17} r={3.2} fill={INK} />
        <text x={px(90e-6)} y={PL.axis - 50} textAnchor="middle">the lesson’s example, 90 µW</text>
        <line x1={px(90e-6)} x2={px(90e-6)} y1={PL.axis - 46} y2={PL.axis - 22} stroke={INK} strokeWidth={0.8} />

        <line x1={px(0.04)} x2={px(0.04)} y1={PL.axis - 68} y2={PL.axis} stroke={INK} strokeWidth={0.8} strokeDasharray="2 3" />
        <circle cx={px(0.04)} cy={PL.axis} r={3.2} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <text x={px(0.04)} y={PL.axis - 84} textAnchor="middle">an indicator light,</text>
        <text x={px(0.04)} y={PL.axis - 73} textAnchor="middle">about 40 mW</text>

        <line x1={px(5)} x2={px(5)} y1={PL.axis - 26} y2={PL.axis} stroke={INK} strokeWidth={0.8} strokeDasharray="2 3" />
        <circle cx={px(5)} cy={PL.axis} r={3.2} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <text x={PL.w - PL.r} y={PL.axis - 42} textAnchor="end">charging a phone,</text>
        <text x={PL.w - PL.r} y={PL.axis - 31} textAnchor="end">about 5 W</text>
      </g>
    </svg>
  );
}

const TC = { w: 340, h: 184, l: 14, r: 10, base: 124, top: 18 };
const tx = (c: number) => TC.l + (c / 50) * (TC.w - TC.l - TC.r);
/** A hump that climbs slowly, peaks near 33 °C and falls off faster: shape only. */
function rate(c: number): number {
  const up = Math.exp(0.085 * (c - 33));
  const down = 1 / (1 + Math.exp(0.45 * (c - 40)));
  return (up * down) / 0.955;
}
const ty = (c: number) => TC.base - Math.min(1, rate(c)) * (TC.base - TC.top - 8);

export function TemperatureCurve() {
  const d = Array.from({ length: 51 }, (_, i) => `${i ? 'L' : 'M'}${tx(i).toFixed(1)} ${ty(i).toFixed(1)}`).join('');
  return (
    <svg viewBox={`0 0 ${TC.w} ${TC.h}`} className="w-full h-auto" role="img" aria-label="A curve of how fast the bacteria work against temperature, from 0 to 50 degrees. It climbs to a peak between about 30 and 37 degrees and falls beyond it. School mud, at roughly 5 to 22 degrees, sits on the rising side, well below the peak.">
      <rect x={tx(5)} y={TC.top} width={tx(22) - tx(5)} height={TC.base - TC.top} fill="var(--acid)" />
      <rect x={tx(30)} y={TC.top} width={tx(37) - tx(30)} height={TC.base - TC.top} fill="none" stroke={INK} strokeWidth={0.8} strokeDasharray="2 3" />
      <line x1={TC.l} x2={TC.w - TC.r} y1={TC.base} y2={TC.base} stroke={INK} strokeWidth={1} />
      <path d={d} fill="none" stroke={INK} strokeWidth={1.6} />
      <g className="mono" fontSize={9} fill={INK2}>
        {[0, 10, 20, 30, 40, 50].map((c) => (
          <g key={c}>
            <line x1={tx(c)} x2={tx(c)} y1={TC.base} y2={TC.base + 4} stroke={INK} strokeWidth={1} />
            <text x={tx(c)} y={TC.base + 16} textAnchor={c === 0 ? 'start' : c === 50 ? 'end' : 'middle'}>
              {c}
              {c === 50 ? ' °C' : ''}
            </text>
          </g>
        ))}
        <text x={tx(5) + 4} y={TC.top + 12} fill={INK}>school mud,</text>
        <text x={tx(5) + 4} y={TC.top + 23} fill={INK}>most of the year</text>
        <text x={tx(30) - 5} y={TC.top + 12} fill={INK} textAnchor="end">the optimum,</text>
        <text x={tx(30) - 5} y={TC.top + 23} fill={INK} textAnchor="end">roughly</text>
        <text x={TC.l} y={TC.h - 19}>across: mud temperature</text>
        <text x={TC.l} y={TC.h - 6}>up: how fast the bacteria work (no scale)</text>
      </g>
    </svg>
  );
}
