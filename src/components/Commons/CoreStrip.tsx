'use client';

/**
 * The year as a sediment core: 72 strata, one per kō, laid left to right
 * from 1 January, each as wide as its days. Earth tones by season, edges
 * roughened and grained so it reads as material, not a chart. Today's kō is
 * marked in iron red; pointing at a stratum reads it out below.
 */
import { useEffect, useMemo, useState } from 'react';
import { microseasons } from '@/data/microseasons';
import { segmentIndexFor, wheelSegments } from '@/lib/yearWheel';

const W = 1200;
const TOP = 36;
const BOT = 236;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_DAYS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const BASE = { spring: [107, 115, 73], summer: [169, 133, 56], autumn: [138, 74, 46], winter: [72, 89, 107] } as const;

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

const fmt = (m: { month: number; day: number }) => `${m.day} ${MONTH_NAMES[m.month - 1].slice(0, 3)}`;

export function CoreStrip() {
  const segs = useMemo(() => wheelSegments(), []);
  const [today, setToday] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => setToday(segmentIndexFor(new Date(), segs)), [segs]);

  const bands = useMemo(() => {
    const r = rng(11);
    return segs.map((s) => {
      // Strata run from 1 Jan; a kō that wraps the new year is split in two.
      const x0 = (s.start / 360) * W;
      const x1 = ((s.start + s.span) / 360) * W;
      const [cr, cg, cb] = BASE[s.season];
      const k = 0.78 + r() * 0.42;
      const fill = `rgb(${Math.round(cr * k)},${Math.round(cg * k)},${Math.round(cb * k)})`;
      const parts = x1 > W ? [[x0, W], [0, x1 - W]] : [[x0, x1]];
      return { parts, fill, top: TOP + r() * 10, bot: BOT - r() * 10 };
    });
  }, [segs]);

  const lamina = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 22 }, () => ({ y: TOP + 12 + r() * (BOT - TOP - 24), o: 0.08 + r() * 0.18, w: 0.5 + r() }));
  }, []);

  const shown = hover ?? today;
  const ms = shown !== null ? microseasons[shown] : null;
  const ts = today !== null ? segs[today] : null;
  const tx = ts ? (((ts.start + ts.span / 2) % 360) / 360) * W : null;

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} 280`}
        className="w-full h-auto touch-none"
        role="img"
        aria-label="The 72 microseasons laid out as strata across one year, January to December."
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <filter id="core-rough" x="-2%" y="-10%" width="104%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.06" numOctaves="2" seed="4" result="warp" />
            <feDisplacementMap in="SourceGraphic" in2="warp" scale="9" result="shape" />
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="noise" />
            <feColorMatrix in="noise" type="saturate" values="0" result="grey" />
            <feComposite in="shape" in2="grey" operator="arithmetic" k1="0.9" k2="0.45" k3="0" k4="0" result="grained" />
            <feComposite in="grained" in2="shape" operator="in" />
          </filter>
          <clipPath id="core-clip">
            <rect x={0} y={TOP - 6} width={W} height={BOT - TOP + 12} />
          </clipPath>
        </defs>

        <g filter="url(#core-rough)">
          {bands.map((b, i) =>
            b.parts.map(([a, z], j) => (
              <rect
                key={`${i}-${j}`}
                x={a}
                y={b.top}
                width={Math.max(0, z - a + 0.6)}
                height={b.bot - b.top}
                fill={b.fill}
                onPointerEnter={() => setHover(i)}
                onClick={() => setHover(i)}
              />
            ))
          )}
          <g clipPath="url(#core-clip)" pointerEvents="none">
            {lamina.map((l, i) => (
              <line key={i} x1={0} x2={W} y1={l.y} y2={l.y} stroke="#f1ece1" strokeOpacity={l.o} strokeWidth={l.w} />
            ))}
          </g>
        </g>

        {hover !== null &&
          bands[hover].parts.map(([a, z], j) => (
            <rect key={j} x={a} y={TOP - 8} width={z - a} height={BOT - TOP + 16} fill="none" stroke="var(--ink)" strokeWidth={1.5} pointerEvents="none" />
          ))}

        {tx !== null && (
          <g pointerEvents="none">
            <line x1={tx} x2={tx} y1={8} y2={BOT + 14} stroke="var(--signal)" strokeWidth={1.5} />
            <text x={tx + 6} y={18} className="mono" fontSize={12} fill="var(--signal)">
              today
            </text>
          </g>
        )}

        {MONTH_DAYS.map((d, m) => {
          const x = (d / 365) * W;
          return (
            <g key={m} pointerEvents="none">
              <line x1={x} x2={x} y1={BOT + 14} y2={BOT + 22} stroke="var(--ink)" />
              <text x={x + 4} y={BOT + 36} className="mono" fontSize={12} fill="var(--ink-3)">
                {MONTHS[m]}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-10 grid grid-cols-12 gap-x-6 gap-y-3 items-baseline min-h-[132px]" aria-live="polite">
        <p className="col-span-12 md:col-span-3 label" style={{ color: hover !== null && hover !== today ? 'var(--ink-3)' : 'var(--signal)' }}>
          {ms ? `${hover !== null && hover !== today ? 'Kō' : 'Today, kō'} ${ms.id} of 72 · ${fmt(ms.startDate)} – ${fmt(ms.endDate)}` : 'Point at a stratum'}
        </p>
        <p className="col-span-12 md:col-span-6 display text-[clamp(2rem,3.6vw,3.2rem)]">{ms ? ms.nameEn : ' '}</p>
        <p className="col-span-12 md:col-span-3 serif text-[clamp(1.6rem,2.4vw,2.2rem)] md:text-right" lang="ja">
          {ms ? ms.nameJa : ' '}
        </p>
      </div>
    </div>
  );
}
