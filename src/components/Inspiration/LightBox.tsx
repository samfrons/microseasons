'use client';

/**
 * The light-box panel: a CONCEPT, not a build. One microseason as a shallow
 * pale box, made the way the owner's light-box collages are made: stacked
 * plywood with an opening cut through it, lit lucite behind, a striped leaf
 * form, and a dark figure cut out and stood in the opening.
 *
 * What each part stands for:
 *  - the light at the back takes the season's colour;
 *  - the three boards with a hole are plywood, each hole a little larger than
 *    the one behind, so the opening steps back like a contour model;
 *  - the pale wing and the striped leaf in front of it are the vessel: the
 *    leaf is a stack of lucite fins holding the culture, darker when the
 *    culture is dense, filled to the season's level, with its bubbles;
 *  - the dark figure is the season's own line drawing, cut as fretwork and
 *    hung in the light of the opening;
 *  - the two steps at the bottom are cut to the real height of the ground
 *    along two lines through the site, and the pegs on the front step are the
 *    days of the season;
 *  - the dark strip at the base is the mud and its fuel cell, with the one
 *    small light it runs.
 *
 * Every second season is mirrored, so two boxes side by side face each other.
 * Moving the pointer shifts the layers by their depth. Nothing here needs
 * WebGL. With reduced motion the layers stay still and the bubbles do not rise.
 */
import { useId, useMemo, useRef, type CSSProperties, type PointerEvent } from 'react';
import { seasonMarks } from '@/data/seasonMarks';
import { BX, BY, EDGE, H, HOLE, LEAF_BASE, LEAF_D, LEAF_TOP, PEGS, W, boxShapes, f, mix, type LightBoxSeason } from './lightBoxShapes';

export type { LightBoxSeason } from './lightBoxShapes';

const VB = `${-BX} ${-BY} ${W + 2 * BX} ${H + 2 * BY}`;
/** How far, in px, the front layer travels against the back one. */
const TRAVEL = 18;

const SIDE = '#b88e58';
const TONE = {
  rings: [
    ['#d6b888', '#b08a57'],
    ['#e8d2a9', '#cdab78'],
    ['#f8ecd2', '#e4cb9f'],
  ],
  wing: ['#faf0da', '#ecd9b3'],
  steps: [
    ['#ecd3a8', '#d2ad7a'],
    ['#c9955c', '#9a6835'],
  ],
} as const;
/** One piece of plywood: its cut edge seen below and to the right, its face with grain and the fine lines of the plies, and a lit rim. */
function Sheet({ id, d, tone, angle = 0, seed, grain, thick = 4 }: { id: string; d: string; tone: readonly string[]; angle?: number; seed: number; grain: boolean; thick?: number }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-t`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tone[0]} />
          <stop offset="100%" stopColor={tone[1]} />
        </linearGradient>
        <pattern id={`${id}-l`} width="9" height="3.2" patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
          <path d="M0 1.6 H9" stroke="#6b4420" strokeWidth={0.55} />
        </pattern>
        {grain && (
          <>
            <filter id={`${id}-f`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.01 0.32" numOctaves={2} seed={seed} stitchTiles="stitch" />
              <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.27  0 0 0 0 0.1  0 0 0 1.1 -0.42" />
            </filter>
            <pattern id={`${id}-g`} width="220" height="220" patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
              <rect width="220" height="220" filter={`url(#${id}-f)`} />
            </pattern>
          </>
        )}
      </defs>
      {thick > 0 && (
        <g transform={`translate(${f(thick * 0.8)} ${f(thick)})`}>
          <path d={d} fill={SIDE} fillRule="evenodd" />
          <path d={d} fill={`url(#${id}-l)`} fillRule="evenodd" opacity={0.6} />
        </g>
      )}
      <path d={d} fill={`url(#${id}-t)`} fillRule="evenodd" />
      {grain && <path d={d} fill={`url(#${id}-g)`} fillRule="evenodd" />}
      <path d={d} fill={`url(#${id}-l)`} fillRule="evenodd" opacity={0.2} />
      <path d={d} fill="none" stroke="#fffdf2" strokeOpacity={0.9} strokeWidth={1.3} />
    </>
  );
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
  const flip = season.id % 2 === 0;

  const g = useMemo(() => boxShapes(season.id, season.bubbles, ridges), [season.id, season.bubbles, ridges]);

  // The culture: paler and clearer when thin, dark and saturated when dense.
  const body = mix(season.colour, mix(season.deep, '#06140f', 0.4), 0.3 + 0.65 * season.density);
  const clear = mix(season.colour, '#ffffff', 0.62);
  const levelY = LEAF_BASE - season.level * (LEAF_BASE - LEAF_TOP);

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

  /** A layer at a depth (0 back, 1 front): the nearer it is, the further it slides against the pointer. */
  const layer = (depth: number, shadow?: string): CSSProperties => ({
    position: 'absolute',
    left: '-6%',
    top: '-6%',
    width: '112%',
    height: '112%',
    transform: `translate3d(calc(var(--px, 0) * ${(-(depth - 0.5) * TRAVEL).toFixed(1)}px), calc(var(--py, 0) * ${(-(depth - 0.5) * TRAVEL * 0.6).toFixed(1)}px), 0)`,
    transition: 'transform 180ms ease-out',
    willChange: interactive ? 'transform' : undefined,
    filter: shadow,
  });
  const cast = (px: number, a: number) => `drop-shadow(${(-px * 0.5).toFixed(1)}px ${px}px ${px}px rgba(40, 20, 0, ${a}))`;
  /** Everything but the figure is mirrored on every second season. */
  const turn = flip ? `translate(${W} 0) scale(-1 1)` : undefined;
  const figureX = flip ? W - 198 - 137 : 198;

  return (
    <div
      ref={box}
      className={className}
      onPointerMove={move}
      onPointerLeave={rest}
      role="img"
      aria-label={`Concept drawing of a light-box panel for microseason ${season.id}, ${season.name}: a pale box of stacked plywood with an opening cut through it and light behind, a striped leaf of lucite holding a culture that is ${season.words}, and the season’s drawing cut out as a dark figure.`}
      style={{
        // The pale box, the shadow it throws on the wall, and the light spilling out of it.
        padding: '3.4%',
        borderRadius: 3,
        background: 'linear-gradient(140deg, #f6ead0 0%, #e6d0a6 48%, #d3b684 100%)',
        boxShadow: `0 1px 0 rgba(255,255,255,0.8) inset, 0 -1px 0 rgba(120,80,30,0.35) inset, -10px 22px 34px rgba(30,18,4,0.3), 0 0 60px ${season.colour}66`,
        ...style,
      }}
    >
      <div style={{ position: 'relative', overflow: 'hidden', aspectRatio: `${W} / ${H}`, background: '#fffdf4' }}>
        {/* The light: white where the lamp is, the season's colour around it, with bright patches near the edges */}
        <svg viewBox={VB} preserveAspectRatio="none" style={layer(0)} aria-hidden>
          <defs>
            <radialGradient id={`${uid}-lamp`} gradientUnits="userSpaceOnUse" cx={HOLE[0] + 20} cy={HOLE[1] - 20} r="230">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="30%" stopColor="#ffffff" />
              <stop offset="62%" stopColor={mix(season.colour, '#ffffff', 0.45)} />
              <stop offset="100%" stopColor={mix(season.colour, '#ffffff', 0.15)} />
            </radialGradient>
            <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="13" />
            </filter>
          </defs>
          <g transform={turn}>
            <rect x={-BX} y={-BY} width={W + 2 * BX} height={H + 2 * BY} fill={`url(#${uid}-lamp)`} />
            <g filter={`url(#${uid}-soft)`}>
              {g.lamps.map((l, i) => {
                const edge = i % 3;
                const along = 20 + l.x * ((edge === 0 ? W : H) - 60);
                const [cx, cy] = edge === 0 ? [along, 6] : edge === 1 ? [6, along] : [W - 6, along];
                return <circle key={i} cx={cx} cy={cy} r={14 + l.s * 14} fill="#ffffff" opacity={0.9} />;
              })}
            </g>
          </g>
        </svg>

        {/* Three boards of plywood, the hole in each a little larger than the one behind */}
        {g.rings.map((d, i) => (
          <svg key={i} viewBox={VB} preserveAspectRatio="none" style={layer(0.16 + i * 0.11, cast(7, 0.5))} aria-hidden>
            <g transform={turn}>
              <Sheet id={`${uid}-r${i}`} d={d} tone={TONE.rings[i]} angle={i === 1 ? 90 : 0} seed={season.id + i} grain={interactive} thick={4.5} />
            </g>
          </svg>
        ))}

        {/* Light spilling out of the opening over the edges of the boards */}
        <svg viewBox={VB} preserveAspectRatio="none" style={{ ...layer(0.42), mixBlendMode: 'screen' }} aria-hidden>
          <defs>
            <radialGradient id={`${uid}-spill`} gradientUnits="userSpaceOnUse" cx={HOLE[0] + 14} cy={HOLE[1] - 10} r="190">
              <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
              <stop offset="38%" stopColor={mix(season.colour, '#ffffff', 0.6)} stopOpacity={0.6} />
              <stop offset="100%" stopColor={season.colour} stopOpacity={0} />
            </radialGradient>
          </defs>
          <g transform={turn}>
            <rect x={-BX} y={-BY} width={W + 2 * BX} height={H + 2 * BY} fill={`url(#${uid}-spill)`} />
          </g>
        </svg>

        {/* The pale wing */}
        <svg viewBox={VB} preserveAspectRatio="none" style={layer(0.5, cast(6, 0.4))} aria-hidden>
          <g transform={turn}>
            <Sheet id={`${uid}-w`} d={g.wing} tone={TONE.wing} angle={-68} seed={season.id + 7} grain={interactive} thick={4} />
          </g>
        </svg>

        {/* The leaf: a stack of lucite fins holding the culture */}
        <svg viewBox={VB} preserveAspectRatio="none" style={layer(0.6, `${cast(5, 0.45)} drop-shadow(0 0 7px ${season.colour}aa)`)} aria-hidden>
          <defs>
            <clipPath id={`${uid}-leaf`}>
              <path d={LEAF_D} />
            </clipPath>
            <linearGradient id={`${uid}-body`} gradientUnits="userSpaceOnUse" x1="200" y1="60" x2="60" y2="340">
              <stop offset="0%" stopColor={mix(body, season.colour, 0.45)} />
              <stop offset="100%" stopColor={body} />
            </linearGradient>
          </defs>
          <g transform={turn}>
            <path d={LEAF_D} fill={mix(body, '#000000', 0.5)} transform="translate(4 5)" />
            <path d={LEAF_D} fill={mix(body, '#000000', 0.25)} />
            {/* Tip first, so each fin lies over the one above it and shows its lit upper edge */}
            {[...g.fins].reverse().map((fin, i) => {
              const full = fin.t <= season.level;
              return (
                <g key={i}>
                  <path d={fin.d} fill={full ? `url(#${uid}-body)` : clear} fillOpacity={full ? 1 : 0.82} />
                  <path d={fin.edge} fill="none" stroke="#1a0f06" strokeOpacity={0.3} strokeWidth={f(4.6 - 1.8 * fin.t)} strokeLinecap="round" transform="translate(0 2.2)" />
                  <path d={fin.edge} fill="none" stroke="#fbf3dd" strokeWidth={f(4 - 1.8 * fin.t)} strokeLinecap="round" />
                </g>
              );
            })}
            <g clipPath={`url(#${uid}-leaf)`}>
              {g.air.map((b, i) => (
                <circle
                  key={i}
                  className="ms-lightbox-bubble"
                  cx={58 + b.x * 130}
                  cy={LEAF_BASE - 8 - b.y * (LEAF_BASE - levelY - 16)}
                  r={1.4 + b.s * 2.2}
                  fill="#ffffff"
                  fillOpacity={0.25}
                  stroke="#ffffff"
                  strokeOpacity={0.9}
                  strokeWidth={0.7}
                  style={{ animationDuration: `${(7 - season.bubbles * 3.5 + b.t * 4).toFixed(1)}s`, animationDelay: `${(-b.t * 9).toFixed(1)}s` }}
                />
              ))}
            </g>
          </g>
        </svg>

        {/* The far step, cut to the ground */}
        <svg viewBox={VB} preserveAspectRatio="none" style={layer(0.7, cast(5, 0.4))} aria-hidden>
          <g transform={turn}>
            <Sheet id={`${uid}-s0`} d={g.back.d} tone={TONE.steps[0]} angle={90} seed={season.id + 11} grain={interactive} thick={3} />
            {/* A comb of thin sticks at the foot of the leaf */}
            {g.comb.map((c, i) => (
              <rect key={i} x={f(150 + i * 6.2)} y={f(g.back.y(150 + i * 6.2) - c)} width={2.6} height={f(c + 4)} rx={1} fill="#f4e3c0" stroke="#a9824f" strokeWidth={0.4} />
            ))}
          </g>
        </svg>

        {/* The season's drawing, cut out as a dark figure and stood in the opening */}
        {mark && (
          <svg viewBox={VB} preserveAspectRatio="none" style={layer(0.8, cast(6, 0.5))} aria-hidden>
            <g transform={`translate(${figureX} 124) scale(2.86)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
              {mark.paths.map((d, i) => (
                <path key={`e${i}`} d={d} stroke="#0c0704" strokeWidth={3.5} transform="translate(0.7 0.9)" />
              ))}
              {mark.paths.map((d, i) => (
                <path key={i} d={d} stroke="#2f1d10" strokeWidth={3.5} />
              ))}
              {mark.paths.map((d, i) => (
                <path key={`h${i}`} d={d} stroke="#9a6a3e" strokeOpacity={0.75} strokeWidth={0.55} transform="translate(-0.75 -0.8)" />
              ))}
            </g>
          </svg>
        )}

        {/* The near step with a peg for each day, and the mud with its fuel cell and the small light it runs */}
        <svg viewBox={VB} preserveAspectRatio="none" style={layer(0.9, cast(6, 0.45))} aria-hidden>
          <g transform={turn}>
            <Sheet id={`${uid}-s1`} d={g.front.d} tone={TONE.steps[1]} seed={season.id + 17} grain={interactive} thick={3} />
            {Array.from({ length: season.days }, (_, i) => {
              const x = 30 + i * 13;
              return <rect key={i} x={x - 3.2} y={g.front.y(x) - 12} width={6.4} height={14} rx={2.2} fill={PEGS[i % PEGS.length]} stroke="rgba(60,20,0,0.35)" strokeWidth={0.5} />;
            })}
            <path d={`M${f(-BX - 6)} 380 C60 376 130 384 200 379 S310 377 ${f(W + BX + 6)} 381 V${f(H + BY + 6)} H${f(-BX - 6)} Z`} fill="#3a2718" />
            <path d={`M${f(-BX - 6)} 380 C60 376 130 384 200 379 S310 377 ${f(W + BX + 6)} 381`} fill="none" stroke="#7d5a3a" strokeWidth={0.8} />
            <line x1={20} x2={W - 56} y1={390} y2={390} stroke="#c9c2b6" strokeOpacity={0.6} strokeWidth={0.9} strokeDasharray="1.5 2.5" />
            <circle cx={W - 34} cy={390} r={7.5} fill="#dfff3d" opacity={0.25} />
            <circle className="ms-lightbox-lamp" cx={W - 34} cy={390} r={2.8} fill="#f4ff9a" />
          </g>
        </svg>

        {/* The clear front pane: light falling from the upper right, a faint reflection, and the four fixings */}
        <svg viewBox={VB} preserveAspectRatio="none" style={layer(1)} aria-hidden>
          <defs>
            <radialGradient id={`${uid}-sun`} cx="88%" cy="6%" r="80%">
              <stop offset="0%" stopColor="#fff8e0" stopOpacity={0.5} />
              <stop offset="55%" stopColor="#fff8e0" stopOpacity={0} />
            </radialGradient>
            <radialGradient id={`${uid}-shade`} cx="6%" cy="96%" r="75%">
              <stop offset="0%" stopColor="#2a1606" stopOpacity={0.3} />
              <stop offset="60%" stopColor="#2a1606" stopOpacity={0} />
            </radialGradient>
            <linearGradient id={`${uid}-shine`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity={0.16} />
              <stop offset="30%" stopColor="#fff" stopOpacity={0} />
              <stop offset="72%" stopColor="#fff" stopOpacity={0} />
              <stop offset="100%" stopColor="#fff" stopOpacity={0.07} />
            </linearGradient>
          </defs>
          {['sun', 'shade', 'shine'].map((k) => (
            <rect key={k} x={-BX} y={-BY} width={W + 2 * BX} height={H + 2 * BY} fill={`url(#${uid}-${k})`} />
          ))}
          {[
            [15, 15],
            [W - 15, 15],
            [15, H - 15],
            [W - 15, H - 15],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={3.2} fill="#e4dfd6" stroke="#8a8378" strokeWidth={0.7} />
          ))}
        </svg>

        {/* The inside walls of the box */}
        <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', boxShadow: 'inset 0 0 0 3px rgba(236,217,182,0.95), inset 0 8px 14px rgba(60,35,5,0.28), inset 0 0 0 4px rgba(120,80,30,0.3)' }} />
      </div>
    </div>
  );
}

export default LightBox;
