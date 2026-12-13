'use client';

/**
 * The light-box panel: a CONCEPT, not a build. One microseason as a deep box
 * of cut layers, lit from behind.
 *
 *  - the light is the culture: a translucent sheet tinted, filled and bubbling
 *    by that season's water (the same design rule the standing calendar uses);
 *  - the oak ribbons are the real ground: each is the height of the land along
 *    one west-to-east line through the site, cut as a contour and hung at its
 *    own depth, so the nearer ground hides the farther; behind each stands a
 *    sheet of tinted lucite whose cut edge catches the light;
 *  - the dark bands at the bottom are the mud, where the fuel cell sits;
 *  - the season's line drawing is etched on the front pane.
 *
 * Moving the pointer shifts the layers by their depth, so the box reads as
 * deep. Nothing here needs WebGL. With reduced motion the layers stay still
 * and the bubbles do not rise.
 */
import { useId, useMemo, useRef, type CSSProperties, type PointerEvent } from 'react';
import { seasonMarks } from '@/data/seasonMarks';

export interface LightBoxSeason {
  id: number;
  name: string;
  dates: string;
  colour: string;
  deep: string;
  /** 0 thin and pale, 1 dense. */
  density: number;
  /** Share of the window the culture fills, about 0.72 to 0.96. */
  level: number;
  /** 0 still, 1 busy. */
  bubbles: number;
  words: string;
}

const W = 300;
const H = 420;
/** Where the mud begins, and the room the culture has above it. */
const MUD_Y = 344;
const ROOM = 300;
/** How far, in px of the drawing, the front layer travels against the back one. */
const TRAVEL = 16;

/**
 * Each pair of cut layers, the farthest first: a sheet of tinted lucite that
 * catches the light along its cut edge, and in front of it a thinner ribbon of
 * oak. `depth` is 0 at the back and 1 at the front; `base` is where the crest
 * sits; `relief` is how tall the ground is drawn; `thick` is the cut's height.
 */
const RIBBONS = [
  { depth: 0.24, base: 176, relief: 44, thick: 13, light: '#f2e1bd', dark: '#dcc292' },
  { depth: 0.44, base: 224, relief: 48, thick: 15, light: '#e4c794', dark: '#c6a067' },
  { depth: 0.64, base: 270, relief: 50, thick: 17, light: '#cb9d62', dark: '#a97841' },
  { depth: 0.84, base: 314, relief: 46, thick: 22, light: '#a9733f', dark: '#7c4e26' },
] as const;
/** How far above its oak ribbon each lucite sheet's edge stands, and how tall the sheet is. */
const LUCITE = { lift: 17, thick: 24 };

/** One ribbon as a closed path: the ground's profile along the top, the next line's profile (flattened) along the underside. */
function ribbonPath(top: number[], under: number[], r: (typeof RIBBONS)[number]): string {
  const n = top.length;
  const x = (i: number) => -30 + (i * (W + 60)) / (n - 1);
  const up = top.map((v, i) => `${x(i).toFixed(1)},${(r.base - v * r.relief).toFixed(1)}`);
  const down = under
    .map((v, i) => `${x(i).toFixed(1)},${(r.base + r.thick - v * r.relief * 0.35).toFixed(1)}`)
    .reverse();
  return `M${up.join(' L')} L${down.join(' L')} Z`;
}

/** One lucite sheet: the same kind of cut, standing a little above its oak ribbon and following the next line of ground. */
function lucitePath(top: number[], r: (typeof RIBBONS)[number]): string {
  const n = top.length;
  const x = (i: number) => -30 + (i * (W + 60)) / (n - 1);
  const y0 = r.base - LUCITE.lift;
  const up = top.map((v, i) => `${x(i).toFixed(1)},${(y0 - v * r.relief * 0.8).toFixed(1)}`);
  return `M${up.join(' L')} L${(W + 30).toFixed(1)},${y0 + LUCITE.thick} L-30,${y0 + LUCITE.thick} Z`;
}

/** A small repeatable scatter, so every box of a season looks the same on the server and in the browser. */
function scatter(seed: number, n: number): { x: number; y: number; r: number; t: number }[] {
  let s = seed * 9301 + 49297;
  const next = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: n }, () => ({ x: next(), y: next(), r: next(), t: next() }));
}

export function LightBox({
  season,
  ridges,
  interactive = true,
  className,
  style,
}: {
  season: LightBoxSeason;
  /** Height of the ground along five west-to-east lines through the site, north to south, each 0 to 1. */
  ridges: number[][];
  interactive?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const box = useRef<HTMLDivElement>(null);
  const mark = seasonMarks[season.id - 1];
  const waterY = MUD_Y - season.level * ROOM;
  const paths = useMemo(() => RIBBONS.map((r, i) => ribbonPath(ridges[i] ?? ridges[0], ridges[i + 1] ?? ridges[i] ?? ridges[0], r)), [ridges]);
  const sheets = useMemo(() => RIBBONS.map((r, i) => lucitePath(ridges[(i + 2) % ridges.length], r)), [ridges]);
  const bubbles = useMemo(() => scatter(season.id, Math.round(4 + season.bubbles * 18)), [season.id, season.bubbles]);
  const flecks = useMemo(() => scatter(season.id + 100, 46), [season.id]);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = box.current;
    if (!el || !interactive) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const b = el.getBoundingClientRect();
    el.style.setProperty('--px', (((e.clientX - b.left) / b.width) * 2 - 1).toFixed(3));
    el.style.setProperty('--py', (((e.clientY - b.top) / b.height) * 2 - 1).toFixed(3));
  };
  const rest = () => {
    box.current?.style.setProperty('--px', '0');
    box.current?.style.setProperty('--py', '0');
  };

  /** A layer at a depth: the nearer it is, the further it slides against the pointer. */
  const layer = (depth: number, extra?: CSSProperties): CSSProperties => ({
    position: 'absolute',
    inset: '-6%',
    width: '112%',
    height: '112%',
    transform: `translate3d(calc(var(--px, 0) * ${(-(depth - 0.5) * TRAVEL).toFixed(1)}px), calc(var(--py, 0) * ${(-(depth - 0.5) * TRAVEL * 0.6).toFixed(1)}px), 0)`,
    transition: 'transform 180ms ease-out',
    willChange: interactive ? 'transform' : undefined,
    ...extra,
  });
  const vb = `0 0 ${W} ${H}`;
  const cut = 'drop-shadow(0 5px 5px rgba(30, 14, 0, 0.42))';

  return (
    <div
      ref={box}
      className={className}
      onPointerMove={move}
      onPointerLeave={rest}
      role="img"
      aria-label={`Concept drawing of a light-box panel for microseason ${season.id}, ${season.name}: oak ribbons cut to the shape of the ground, in front of a lit culture that is ${season.words}, over dark bands of mud.`}
      style={{
        // The pale oak box, and the light spilling out of it onto the wall.
        padding: '4.5%',
        borderRadius: 6,
        background: 'linear-gradient(135deg, #f0dfbd 0%, #dcc091 45%, #c9a871 100%)',
        boxShadow: `0 1px 0 rgba(255,255,255,0.6) inset, 0 18px 40px rgba(20,12,0,0.28), 0 0 70px ${season.colour}55`,
        ...style,
      }}
    >
      <div style={{ position: 'relative', overflow: 'hidden', aspectRatio: `${W} / ${H}`, borderRadius: 2, background: '#120d08', boxShadow: '0 0 0 1px rgba(60,35,10,0.55), inset 0 0 26px rgba(0,0,0,0.5)' }}>
        {/* The light behind everything */}
        <svg viewBox={vb} preserveAspectRatio="none" style={layer(0)} aria-hidden>
          <defs>
            <radialGradient id={`${uid}-lamp`} cx="50%" cy="38%" r="75%">
              <stop offset="0%" stopColor="#fffdf2" />
              <stop offset="50%" stopColor={season.colour} stopOpacity={0.42} />
              <stop offset="100%" stopColor={season.deep} stopOpacity={0.7} />
            </radialGradient>
          </defs>
          <rect x={-30} y={-30} width={W + 60} height={H + 60} fill="#fbf6e6" />
          <rect x={-30} y={-30} width={W + 60} height={H + 60} fill={`url(#${uid}-lamp)`} />
          {/* The strip of light along the top of the box */}
          <rect x={-30} y={-30} width={W + 60} height={44} fill="#fffef6" opacity={0.75} />
        </svg>

        {/* The culture: a tinted sheet filled to this season's level, paler when thin */}
        <svg viewBox={vb} preserveAspectRatio="none" style={layer(0.1)} aria-hidden>
          <defs>
            <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={season.colour} stopOpacity={0.3 + 0.45 * season.density} />
              <stop offset="100%" stopColor={season.deep} stopOpacity={0.6 + 0.38 * season.density} />
            </linearGradient>
            <filter id={`${uid}-cloud`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves={3} seed={season.id} />
              <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.28" />
            </filter>
          </defs>
          <rect x={-30} y={waterY} width={W + 60} height={MUD_Y - waterY + 6} fill={`url(#${uid}-water)`} />
          <rect x={-30} y={waterY} width={W + 60} height={MUD_Y - waterY} filter={`url(#${uid}-cloud)`} opacity={0.1 + 0.16 * season.density} />
          {/* Where the culture meets the air: a lit edge, as the cut edge of a lucite sheet catches light */}
          <rect x={-30} y={waterY - 1} width={W + 60} height={2.2} fill="#ffffff" opacity={0.85} />
          <rect x={-30} y={waterY + 1.2} width={W + 60} height={5} fill={season.colour} opacity={0.5} />
        </svg>

        {/* Bubbles of oxygen rising in the culture */}
        <svg viewBox={vb} preserveAspectRatio="none" style={layer(0.32)} aria-hidden>
          <clipPath id={`${uid}-in`}>
            <rect x={-30} y={waterY + 3} width={W + 60} height={MUD_Y - waterY - 3} />
          </clipPath>
          <g clipPath={`url(#${uid}-in)`}>
            {bubbles.map((b, i) => (
              <circle
                key={i}
                className="ms-lightbox-bubble"
                cx={10 + b.x * (W - 20)}
                cy={MUD_Y - 6 - b.y * (MUD_Y - waterY - 12)}
                r={1.1 + b.r * 2.1}
                fill="#ffffff"
                fillOpacity={0.22}
                stroke="#ffffff"
                strokeOpacity={0.85}
                strokeWidth={0.7}
                style={{ animationDuration: `${(7 - season.bubbles * 3.5 + b.t * 4).toFixed(1)}s`, animationDelay: `${(-b.t * 9).toFixed(1)}s` }}
              />
            ))}
          </g>
        </svg>

        {/* Lucite and oak in pairs, the farthest first: each sheet of tinted lucite glows along its cut edge, each oak ribbon is the real ground */}
        {RIBBONS.map((r, i) => (
          <svg key={r.depth} viewBox={vb} preserveAspectRatio="none" style={layer(r.depth)} aria-hidden>
            <defs>
              <linearGradient id={`${uid}-luc${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity={0.7} />
                <stop offset="22%" stopColor={season.colour} stopOpacity={0.8} />
                <stop offset="100%" stopColor={season.deep} stopOpacity={0.42} />
              </linearGradient>
              <linearGradient id={`${uid}-oak${i}`} x1="0" y1="0" x2="1" y2="0.25">
                <stop offset="0%" stopColor={r.light} />
                <stop offset="100%" stopColor={r.dark} />
              </linearGradient>
              <pattern id={`${uid}-grain${i}`} width="46" height="7" patternUnits="userSpaceOnUse" patternTransform={`rotate(${-3 + i * 2})`}>
                <path d="M0 2.2 C12 0.8 24 3.6 46 2.2 M0 5.4 C16 4.4 30 6.6 46 5.2" fill="none" stroke="#4a2c0f" strokeOpacity={0.16} strokeWidth={0.5} />
              </pattern>
            </defs>
            <g style={{ filter: `drop-shadow(0 0 5px ${season.colour}) drop-shadow(0 3px 3px rgba(20, 10, 0, 0.22))` }}>
              <path d={sheets[i]} fill={`url(#${uid}-luc${i})`} />
            </g>
            {/* The cut edge of the lucite, catching the light */}
            <path d={sheets[i].slice(0, sheets[i].indexOf(` L${(W + 30).toFixed(1)}`))} fill="none" stroke="#ffffff" strokeOpacity={0.92} strokeWidth={1.3} strokeLinejoin="round" />
            <g style={{ filter: cut }}>
              <path d={paths[i]} fill={`url(#${uid}-oak${i})`} />
              <path d={paths[i]} fill={`url(#${uid}-grain${i})`} />
              {/* The lit top edge of the cut */}
              <path d={paths[i]} fill="none" stroke="#fff6dc" strokeOpacity={0.5} strokeWidth={0.8} />
            </g>
          </svg>
        ))}

        {/* The mud, in bands, with the fuel cell's two electrodes and the small light it runs */}
        <svg viewBox={vb} preserveAspectRatio="none" style={layer(0.92, { filter: 'drop-shadow(0 -3px 4px rgba(0,0,0,0.4))' })} aria-hidden>
          <path d={`M-30 ${MUD_Y} C40 ${MUD_Y - 5} 110 ${MUD_Y + 5} 170 ${MUD_Y - 1} S280 ${MUD_Y - 4} 330 ${MUD_Y + 2} V${H + 30} H-30 Z`} fill="#4a3625" />
          <path d={`M-30 ${MUD_Y + 30} C50 ${MUD_Y + 22} 120 ${MUD_Y + 38} 190 ${MUD_Y + 28} S290 ${MUD_Y + 34} 330 ${MUD_Y + 26} V${H + 30} H-30 Z`} fill="#33251a" />
          <path d={`M-30 ${MUD_Y + 54} C60 ${MUD_Y + 60} 140 ${MUD_Y + 48} 210 ${MUD_Y + 56} S300 ${MUD_Y + 50} 330 ${MUD_Y + 58} V${H + 30} H-30 Z`} fill="#211812" />
          {flecks.map((f, i) => (
            <circle key={i} cx={f.x * W} cy={MUD_Y + 6 + f.y * (H - MUD_Y - 8)} r={0.5 + f.r * 0.9} fill={f.t > 0.5 ? '#8a6a4a' : '#0e0a07'} opacity={0.55} />
          ))}
          {/* Cathode at the top of the mud, anode buried in it */}
          <line x1={24} x2={W - 24} y1={MUD_Y + 5} y2={MUD_Y + 5} stroke="#c9c2b6" strokeOpacity={0.7} strokeWidth={0.9} strokeDasharray="1.5 2.5" />
          <line x1={24} x2={W - 26} y1={MUD_Y + 38} y2={MUD_Y + 38} stroke="#1b1b1b" strokeWidth={2.2} strokeDasharray="5 2" />
          <path d={`M${W - 26} ${MUD_Y + 38} V${MUD_Y + 47} H${W - 38}`} fill="none" stroke="#b9862f" strokeWidth={0.9} />
          <circle className="ms-lightbox-lamp" cx={W - 42} cy={MUD_Y + 47} r={2.6} fill="#f4ff9a" />
          <circle cx={W - 42} cy={MUD_Y + 47} r={7} fill="#dfff3d" opacity={0.22} />
        </svg>

        {/* The front pane: the season's drawing etched in it, and the room reflected faintly */}
        <svg viewBox={vb} preserveAspectRatio="none" style={layer(1)} aria-hidden>
          <defs>
            <linearGradient id={`${uid}-shine`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity={0.2} />
              <stop offset="32%" stopColor="#fff" stopOpacity={0} />
              <stop offset="68%" stopColor="#fff" stopOpacity={0} />
              <stop offset="100%" stopColor="#fff" stopOpacity={0.08} />
            </linearGradient>
          </defs>
          <rect x={-30} y={-30} width={W + 60} height={H + 60} fill={`url(#${uid}-shine)`} />
          {mark && (
            <g transform="translate(28 32) scale(1.4)" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {mark.paths.map((d, i) => (
                <path key={`s${i}`} d={d} stroke="#1a1208" strokeOpacity={0.4} strokeWidth={3.6} />
              ))}
              {mark.paths.map((d, i) => (
                <path key={i} d={d} stroke="#fffdf4" strokeOpacity={0.96} strokeWidth={1.7} />
              ))}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}

export default LightBox;
