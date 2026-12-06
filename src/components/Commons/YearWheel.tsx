'use client';

/**
 * The year of kō as a dial: 72 arcs placed by their real start dates,
 * 1 January at the top, coloured by season. Today's kō is lit in the
 * signal colour; hovering an arc names it in the centre.
 */
import { useEffect, useMemo, useState } from 'react';
import { arcPath, polar, segmentIndexFor, wheelSegments, dayOfYear } from '@/lib/yearWheel';

const C = 320;
const R0 = 196;
const R1 = 268;
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MONTH_DAYS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const SEASON_FILL = {
  spring: 'var(--spring)',
  summer: 'var(--summer)',
  autumn: 'var(--autumn)',
  winter: 'var(--winter)',
} as const;

export function YearWheel() {
  const segs = useMemo(() => wheelSegments(), []);
  const [today, setToday] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

  useEffect(() => {
    const now = new Date();
    const i = segmentIndexFor(now, segs);
    setToday(i);
    const next = segs[(i + 1) % segs.length];
    const nextDay = Math.round((next.start / 360) * 365);
    const d = dayOfYear(now.getMonth() + 1, Math.min(now.getDate(), 28 + (now.getMonth() === 1 ? 0 : 3)));
    setDaysLeft((nextDay - d + 365) % 365);
  }, [segs]);

  const shown = hover ?? today;
  const seg = shown !== null ? segs[shown] : null;
  const todaySeg = today !== null ? segs[today] : null;
  const needle = todaySeg ? todaySeg.start + todaySeg.span / 2 : null;

  return (
    <figure className="relative w-full max-w-[640px] mx-auto select-none">
      <svg
        viewBox="0 0 640 640"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={
          todaySeg
            ? `The 72 microseasons as a dial. Today is kō ${todaySeg.id}: ${todaySeg.nameEn}.`
            : 'The 72 microseasons as a dial.'
        }
        onMouseLeave={() => setHover(null)}
      >
        {/* month ticks and labels */}
        {MONTH_DAYS.map((d, m) => {
          const a = (d / 365) * 360;
          const [x0, y0] = polar(C, C, 282, a);
          const [x1, y1] = polar(C, C, 296, a);
          const [tx, ty] = polar(C, C, 308, a + 15);
          return (
            <g key={m}>
              <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="var(--ink)" strokeWidth={1} />
              <text x={tx} y={ty} className="mono" fontSize={10} fill="var(--ink-3)" textAnchor="middle" dominantBaseline="middle">
                {MONTHS[m]}
              </text>
            </g>
          );
        })}
        <circle cx={C} cy={C} r={282} fill="none" stroke="var(--rule)" />

        {/* the 72 kō */}
        {segs.map((s, i) => {
          const isToday = i === today;
          const isHover = i === hover;
          const r1 = isToday ? R1 + 14 : isHover ? R1 + 8 : R1;
          return (
            <path
              key={s.id}
              d={arcPath(C, C, R0, r1, s.start + 0.35, s.start + s.span - 0.35)}
              fill={isToday ? 'var(--signal)' : isHover ? 'var(--ink)' : SEASON_FILL[s.season]}
              fillOpacity={isToday || isHover ? 1 : 0.55 + 0.45 * ((s.id - 1) % 18) / 17}
              onMouseEnter={() => setHover(i)}
              style={{ transition: 'd 0.35s cubic-bezier(.22,1,.36,1), fill 0.2s', cursor: 'crosshair' }}
            />
          );
        })}

        {/* 24 solar terms: a tick at every third kō */}
        {segs
          .filter((_, i) => i % 3 === 0)
          .map((s) => {
            const [x0, y0] = polar(C, C, R0 - 14, s.start);
            const [x1, y1] = polar(C, C, R0 - 4, s.start);
            return <line key={s.id} x1={x0} y1={y0} x2={x1} y2={y1} stroke="var(--ink-3)" strokeWidth={1} />;
          })}
        <circle cx={C} cy={C} r={R0 - 14} fill="none" stroke="var(--rule)" />

        {/* today's needle */}
        {needle !== null && (
          <g>
            <line
              x1={polar(C, C, R0 - 14, needle)[0]}
              y1={polar(C, C, R0 - 14, needle)[1]}
              x2={polar(C, C, R1 + 30, needle)[0]}
              y2={polar(C, C, R1 + 30, needle)[1]}
              stroke="var(--signal)"
              strokeWidth={1.25}
            />
            <circle cx={polar(C, C, R1 + 34, needle)[0]} cy={polar(C, C, R1 + 34, needle)[1]} r={4} fill="var(--signal)" />
            <circle
              className="pulse"
              cx={polar(C, C, R1 + 34, needle)[0]}
              cy={polar(C, C, R1 + 34, needle)[1]}
              r={10}
              fill="none"
              stroke="var(--signal)"
            />
          </g>
        )}
      </svg>

      {/* centre */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[52%] text-center" aria-live="polite">
          <p className="label mb-2 sm:mb-3 !text-[9px] sm:!text-[11px]" style={{ color: hover !== null ? 'var(--ink-3)' : 'var(--signal)' }}>
            {seg ? (hover !== null && hover !== today ? `Kō ${seg.id} of 72` : `Today · kō ${seg.id} of 72`) : 'The year of kō'}
          </p>
          <p className="display text-[clamp(1.7rem,5vw,3.4rem)] mb-1 sm:mb-2" lang="ja">
            {seg ? seg.nameJa : '七十二候'}
          </p>
          <p className="font-serif italic text-[clamp(0.85rem,1.6vw,1.25rem)] leading-snug" style={{ color: 'var(--ink-2)' }}>
            {seg ? seg.nameEn : 'Seventy-two seasons of about five days'}
          </p>
          {hover === null && daysLeft !== null && (
            <p className="label mt-4 hidden sm:block" style={{ color: 'var(--ink-3)' }}>
              Next kō in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}
            </p>
          )}
        </div>
      </div>

      <figcaption className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 label" style={{ color: 'var(--ink-3)' }}>
        {(['spring', 'summer', 'autumn', 'winter'] as const).map((s) => (
          <span key={s} className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3" style={{ background: SEASON_FILL[s] }} />
            {s}
          </span>
        ))}
        <span className="inline-flex items-center gap-2">
          <span className="inline-block w-3 h-3" style={{ background: 'var(--signal)' }} />
          today
        </span>
      </figcaption>
    </figure>
  );
}
