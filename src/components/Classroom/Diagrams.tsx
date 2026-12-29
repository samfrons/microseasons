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

import type { ClassroomText } from '@/i18n/locales/en/classroom';

type Words = ClassroomText['diagrams'];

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

export function PowerLadder({ text }: { text: Words }) {
  const ticks: [number, string][] = [
    [1e-7, text.ticks[0]],
    [1e-6, ''],
    [1e-5, ''],
    [1e-4, ''],
    [1e-3, text.ticks[1]],
    [1e-2, ''],
    [1e-1, ''],
    [1, text.ticks[2]],
    [10, text.ticks[3]],
  ];
  return (
    <svg
      viewBox={`0 0 ${PL.w} ${PL.h}`}
      className="w-full h-auto"
      role="img"
      aria-label={text.ladderAria}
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
        <text x={PL.w - PL.r} y={PL.h - 6} textAnchor="end">{text.steps}</text>
      </g>
      <line x1={PL.l} x2={PL.w - PL.r} y1={PL.axis} y2={PL.axis} stroke={INK} strokeWidth={1} />

      <Band lo={15e-6} hi={143e-6} y={22} label={text.classroom} />
      <Band lo={0.5e-6} hi={2e-6} y={58} label={text.outdoors} />
      <g className="mono" fontSize={9} fill={INK}>
        <text x={PL.l} y={88}>{text.lab}</text>
        <circle cx={px(100e-6)} cy={100} r={3.4} fill={INK} />
        {[15e-6, 143e-6, 0.5e-6, 2e-6, 100e-6].map((w, i) => (
          <line key={w} x1={px(w)} x2={px(w)} y1={[34, 34, 70, 70, 104][i]} y2={PL.axis} stroke={INK} strokeWidth={0.6} strokeDasharray="1 3" />
        ))}

        {/* for scale: ordinary electrical figures, not from a study */}
        <circle cx={px(0.04)} cy={PL.axis} r={3.2} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <text x={px(0.04)} y={PL.axis - 22} textAnchor="middle" fill={INK2}>{text.light[0]}</text>
        <text x={px(0.04)} y={PL.axis - 11} textAnchor="middle" fill={INK2}>{text.light[1]}</text>
        <circle cx={px(5)} cy={PL.axis} r={3.2} fill="#fff" stroke={INK} strokeWidth={1.2} />
        <text x={PL.w - PL.r} y={PL.axis - 22} textAnchor="end" fill={INK2}>{text.phone[0]}</text>
        <text x={PL.w - PL.r} y={PL.axis - 11} textAnchor="end" fill={INK2}>{text.phone[1]}</text>
      </g>
    </svg>
  );
}

const TS = { w: 340, l: 10, r: 10, top: 6, row: 30 };
const tx = (c: number) => TS.l + (c / 55) * (TS.w - TS.l - TS.r);

/** One row per study: the range it covered as a bar. Who it was and what it found come from the page's words, in this order. */
const STUDIES: { from: number; to: number; marks?: { at: number; open?: boolean }[] }[] = [
  { from: 5, to: 45, marks: [{ at: 0, open: true }, { at: 50, open: true }] },
  { from: 4, to: 35 },
  { from: 4, to: 30 },
  { from: 20, to: 35, marks: [{ at: 10, open: true }] },
  { from: 37, to: 37, marks: [{ at: 37 }, { at: 55, open: true }] },
];

export function TemperatureStudies({ text }: { text: Words }) {
  const base = TS.top + STUDIES.length * TS.row + 6;
  const h = base + 34;
  return (
    <svg
      viewBox={`0 0 ${TS.w} ${h}`}
      className="w-full h-auto"
      role="img"
      aria-label={text.tempAria}
    >
      {[0, 10, 20, 30, 40, 50].map((c) => (
        <line key={c} x1={tx(c)} x2={tx(c)} y1={TS.top} y2={base} stroke="var(--rule)" strokeWidth={1} />
      ))}
      {STUDIES.map((s, i) => {
        const y = TS.top + i * TS.row;
        return (
          <g key={i}>
            <text x={TS.l} y={y + 11} className="mono" fontSize={9} fill={INK}>
              {text.studies[i][0]}
              <tspan fill={INK2}> · {text.studies[i][1]}</tspan>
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
        <text x={TS.l} y={h - 4}>{text.tempKey}</text>
      </g>
    </svg>
  );
}
