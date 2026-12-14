'use client';

/**
 * "What ties this place to others": a map centred on the place, with a line
 * to each region where the birds that are here for half the year are recorded
 * in the other half. The thicker the line, the more of those birds; beside
 * the map, how the weeks of the journey have changed at both ends.
 *
 * The map is true in distance and direction from the place and is drawn on
 * the server (src/lib/almanac/tiesMap.ts); this file only lays lines and
 * numbers over it.
 */
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ICE, WARMING_COLOURS, WARMING_STEP, compass, rimAngles, terrainColour, uneven } from '@/lib/almanac/tiesDraw';
import type { EndChange, Tie } from '@/lib/almanac/types';
import { measures, type Measures, type Units } from '@/lib/almanac/units';
import { ACID, INK, INK_2, LINE, SOFT } from '@/lib/design';
import { useMakerStore } from '@/store/useMakerStore';
import { EarthDisc, loadWarming, type Ground, type WarmingGrid } from './EarthDisc';
import { button, label } from './ui';

/**
 * The map is drawn in the site's own terms: a black plate, the one acid accent for the lines, thin outlines, no glow
 * and no shadow. The two kinds of tie are told apart by shape, not colour: a solid line and a round number for birds
 * here in June to August, a dotted line and a square number for birds here in December to February.
 */
/** The plate takes this share of its square; the rest is the ring of compass ticks and numbers round it. */
const PLATE = 0.88;
const VIEW: Record<Ground, string> = { terrain: 'Terrain', land: 'Satellite', warming: 'Warming' };
/** The heights shown in the key of the terrain view, deep sea to high peaks, in metres. */
const KEY_HEIGHTS = [-6000, -3500, -1500, -500, -60, 60, 350, 750, 1500, 2500, 3600, 5200];
/**
 * Small beads move along each line toward the place, the way the birds come. Speeds are the same on every line. Still
 * for a reader who has asked for no motion.
 */
const FLOW = `
@keyframes ties-flow { to { stroke-dashoffset: var(--ties-period); } }
.ties-flow { animation: ties-flow var(--ties-time) linear infinite; }
@media (prefers-reduced-motion: reduce) { .ties-flow { animation: none; } }
`;
const HERE_WHEN: Record<Tie['season'], string> = { 'jun-aug': 'June to August', 'dec-feb': 'December to February' };
const THERE_WHEN: Record<Tie['season'], string> = { 'jun-aug': 'December to February', 'dec-feb': 'June to August' };
const JOURNEY_WHEN: Record<Tie['season'], string> = { 'jun-aug': 'March to May', 'dec-feb': 'September to November' };

const signed = (c: number, m: Measures) => {
  const shown = Math.abs(m.tempStep(c));
  return `${shown === 0 ? '' : c > 0 ? '+' : '−'}${shown.toFixed(1)} ${m.tempUnit}`;
};
const moved = (days: number | null) => (days === null ? 'too even a year to date' : Math.abs(days) < 3 ? 'no earlier or later' : `${Math.abs(days)} days ${days < 0 ? 'earlier' : 'later'}`);
const far = (km: number, m: Measures) => `${(Math.round(m.distance(km) / 50) * 50).toLocaleString('en')} ${m.distanceUnit}`;
const birdName = (t: { english: string | null; name: string }) => t.english ?? t.name;

/** The number that stands for a tie on the map and in the list: round and acid for birds here in June to August, square and white for the others. */
function Badge({ n, season, dim }: { n?: number; season: Tie['season']; dim?: boolean }) {
  const small = n === undefined;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center tabular-nums ${small ? 'h-3 w-3' : 'h-6 w-6'}`}
      style={{ ...label, fontSize: 11, lineHeight: 1, background: season === 'jun-aug' ? ACID : '#fff', color: INK, border: `1px solid ${INK}`, borderRadius: season === 'jun-aug' ? 999 : small ? 2 : 4, opacity: dim ? 0.3 : 1, transition: 'opacity 150ms' }}
    >
      {n}
    </span>
  );
}

function End({ where, change, m }: { where: string; change: EndChange | null; m: Measures }) {
  return (
    <div className="min-w-0" style={{ background: SOFT, borderRadius: 8, padding: '8px 10px' }}>
      <p className="[overflow-wrap:anywhere]" style={{ ...label, fontSize: 10, margin: 0, color: INK_2 }}>{where}</p>
      {change ? (
        <p className="tabular-nums" style={{ margin: '2px 0 0', fontSize: 15, lineHeight: 1.35, color: INK }}>
          {signed(change.warming, m)} <span style={{ color: INK_2 }}>· {moved(change.days)}</span>
        </p>
      ) : (
        <p style={{ margin: '2px 0 0', fontSize: 14, color: INK_2 }}>not read</p>
      )}
    </div>
  );
}

export function Ties({ placeName, units }: { placeName: string; units: Units }) {
  const ties = useMakerStore((s) => s.ties);
  const loadTies = useMakerStore((s) => s.loadTies);
  const [active, setActive] = useState<number | null>(null);
  // What the map is painted on: the satellite picture, or how much each part of the world has warmed.
  const [ground, setGround] = useState<Ground>('terrain');
  // Which of the two is actually on show; null until one is painted, and the plain outline stays in view till then.
  const [painted, setPainted] = useState<Ground | null>(null);
  const onPainted = useCallback((g: Ground | null) => setPainted(g), []);
  const [grid, setGrid] = useState<WarmingGrid | null>(null);
  useEffect(() => loadTies(), [loadTies]);
  useEffect(() => {
    // Ten kilobytes: fetched with the section, so the switch to "Warming" is immediate, and hidden if it is missing.
    loadWarming().then(setGrid, () => setGrid(null));
  }, []);
  const m = measures(units);

  const heading = (
    <>
      <p style={{ ...label, margin: 0, color: INK_2 }}>Elsewhere</p>
      <h3 id="ties" className="scroll-mt-28 text-[clamp(1.6rem,3.6vw,2.6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: '8px 0 0', maxWidth: '22ch' }}>
        What ties this place to others
      </h3>
    </>
  );

  if (ties === undefined) {
    return (
      <section className="min-w-0" aria-labelledby="ties" style={{ minHeight: 320 }}>
        {heading}
        <p role="status" className="ms-wait" style={{ margin: '16px 0 0', fontSize: 16, lineHeight: 1.5, color: INK_2, maxWidth: '60ch' }}>
          Finding the birds that are here for only half the year, and where the same species are recorded in the other half. About fifteen seconds the first time…
        </p>
      </section>
    );
  }
  if (ties === null || ties.ties.length === 0) {
    return (
      <section className="min-w-0" aria-labelledby="ties">
        {heading}
        <p style={{ margin: '16px 0 16px', fontSize: 16, lineHeight: 1.5, color: INK_2, maxWidth: '60ch' }}>
          {ties === null
            ? 'The bird records could not be read just now.'
            : `The records cannot say where ${placeName} is tied to: ${ties.found} kinds of bird are recorded here in one half of the year only, but none of those followed is clearly recorded somewhere else in the other half. That happens where few people record birds, near the equator where many birds stay all year, and where the birds go to places nobody records them, such as the Arctic or the open sea.`}
        </p>
        {ties === null && (
          <button type="button" style={button} onClick={() => loadTies(true)}>Try again</button>
        )}
      </section>
    );
  }

  const { size, reachKm, land, power, centre } = ties.map;
  const onLand = painted === 'land';
  const onWarming = painted === 'warming';
  // On the black plate the lines are the acid accent with a black edge; over the pale warming bands they are ink with a pale edge.
  const ink = onWarming ? INK : ACID;
  const under = onWarming ? SOFT : INK;
  /** How far the dots of a line are apart, and so how long one step of their travel takes: 14 pixels a second on every line. */
  const flow = (period: number) => ({ '--ties-period': `${period}px`, '--ties-time': `${(period / 14).toFixed(2)}s` }) as CSSProperties;
  const onTerrain = painted === 'terrain';
  // Heights in the key: metres, or feet for a reader who has chosen miles.
  const tall = (metres: number) => (m.distanceUnit === 'mi' ? `${(Math.round((metres * 3.281) / 500) * 500).toLocaleString('en')} ft` : `${metres.toLocaleString('en')} m`);
  const c = size / 2;
  /** How far from the centre a distance is drawn, as a share of the map's radius. */
  const out = (km: number) => (km / reachKm) ** power;
  const most = Math.max(...ties.ties.map((t) => t.weight));
  const rim = rimAngles(ties.ties.map((t) => t.bearing));
  const ringStep = reachKm > 6000 ? 2000 : reachKm > 3000 ? 1000 : 500;
  const rings = Array.from({ length: Math.floor((reachKm - 1) / ringStep) }, (_, i) => (i + 1) * ringStep);
  const summer = ties.ties.some((t) => t.season === 'jun-aug');
  const winter = ties.ties.some((t) => t.season === 'dec-feb');
  const widest = ties.ties.reduce((a, t) => ((uneven(t) ?? 0) > (uneven(a) ?? 0) ? t : a), ties.ties[0]);
  const gap = uneven(widest);
  const period = ties.thenYears && ties.nowYears ? `${ties.nowYears[0]}–${ties.nowYears[1]} against ${ties.thenYears[0]}–${ties.thenYears[1]}` : null;

  return (
    <section className="min-w-0" aria-labelledby="ties">
      {heading}
      <p style={{ margin: '14px 0 0', fontSize: 17, lineHeight: 1.55, maxWidth: '66ch' }}>
        {ties.found} kinds of bird are recorded around {placeName} in one half of the year and hardly at all in the other. In that other half, the same species are recorded in the regions below. So a season that moves at one end of a line reaches the other end too
        {gap !== null && gap >= 0.5 ? `, and the two ends are not moving alike: the weeks of the journey have warmed ${m.tempStep(gap).toFixed(1)} ${m.tempUnit} more at one end of the line to ${widest.region} than at the other.` : '.'}
      </p>

      <div className="mt-8 grid min-w-0 grid-cols-1 items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <figure className="m-0 min-w-0">
          <style>{FLOW}</style>
          <div className="mb-4 flex min-w-0 flex-wrap items-center gap-2" role="group" aria-label="What the map is drawn on">
            {(grid ? (['terrain', 'land', 'warming'] as Ground[]) : (['terrain', 'land'] as Ground[])).map((g) => (
              <button key={g} type="button" aria-pressed={ground === g} onClick={() => setGround(g)} style={{ ...button, padding: '0 16px', background: ground === g ? ACID : 'transparent', transition: 'background 150ms' }}>
                {VIEW[g]}
              </button>
            ))}
          </div>
          <div className="relative mx-auto w-full" style={{ maxWidth: 560, aspectRatio: '1 / 1' }}>
            {/* The plate: black until (or unless) the Earth is painted on it. */}
            <div className="absolute" style={{ inset: `${((1 - PLATE) / 2) * 100}%` }}>
              <div aria-hidden className="absolute inset-0" style={{ borderRadius: '50%', background: INK }} />
              <EarthDisc centre={centre ?? { latitude: 0, longitude: 0 }} reachKm={reachKm} power={power} ground={ground} onPainted={onPainted} />
            </div>
            <svg viewBox={`0 0 ${size} ${size}`} className="relative block h-full w-full" role="img" aria-label={`A map centred on ${placeName}, with lines to ${ties.ties.map((t) => t.region).join(', ')}. The list beside it gives the same in words.`}>
              <defs>
                <clipPath id="ties-clip">
                  <circle cx={c} cy={c} r={c} />
                </clipPath>
              </defs>
              {/* Round the plate, a compass ring: a tick every ten degrees, longer at the quarters, a mark at north. */}
              <g aria-hidden>
                {Array.from({ length: 36 }, (_, i) => {
                  const a = (i * 10 * Math.PI) / 180;
                  const r0 = c * PLATE + 7;
                  const r1 = r0 + (i % 9 === 0 ? 12 : 5);
                  return <line key={i} x1={c + Math.sin(a) * r0} y1={c - Math.cos(a) * r0} x2={c + Math.sin(a) * r1} y2={c - Math.cos(a) * r1} stroke={INK} strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={i % 9 === 0 ? 1 : 0.45} />;
                })}
                <path d={`M ${c} ${c - c * PLATE - 7} l -6 -13 h 12 z`} fill={INK} />
              </g>
              {/* Everything on the plate is in the map's own measure, shrunk to the plate. Widths stay in screen pixels, the same on a phone as on a desk. */}
              <g transform={`translate(${c} ${c}) scale(${PLATE}) translate(${-c} ${-c})`}>
                <g clipPath="url(#ties-clip)">
                  {/* Until the Earth is painted (or if it cannot be), the plain shape of the land. Over the warming bands, the coasts only. */}
                  {(painted === null || onWarming) && <path d={land} fill={onWarming ? 'none' : '#3a3a3a'} stroke={onWarming ? INK : 'none'} strokeWidth={0.75} vectorEffect="non-scaling-stroke" opacity={onWarming ? 0.6 : 1} />}
                  {rings.map((km) => (
                    <circle key={km} cx={c} cy={c} r={out(km) * c} fill="none" stroke={onWarming ? INK : '#fff'} strokeWidth={1} strokeDasharray="1 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={0.45} />
                  ))}
                </g>
                <circle cx={c} cy={c} r={c} fill="none" stroke={INK} strokeWidth={1} vectorEffect="non-scaling-stroke" />
                {ties.ties.map((t, i) => {
                  const a = ((rim[i] - 90) * Math.PI) / 180;
                  const dim = active !== null && active !== i;
                  const w = 2 + 5 * (t.weight / most);
                  const dots = t.season === 'dec-feb' ? `0.01 ${w + 5}` : undefined;
                  const x = t.x * size;
                  const y = t.y * size;
                  return (
                    <g key={`${t.code}${t.season}`} opacity={dim ? 0.25 : 1} style={{ transition: 'opacity 180ms' }} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}>
                      {/* A hairline from the region's true position out to its number on the rim. */}
                      <line x1={x} y1={y} x2={c + Math.cos(a) * c} y2={c + Math.sin(a) * c} stroke={ink} strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.75} />
                      {/* The tie itself, with a thin edge in the plate's own tone so it reads over ice and over dark red alike. */}
                      <line x1={c} y1={c} x2={x} y2={y} stroke={under} strokeWidth={w + 2} strokeLinecap="round" strokeDasharray={dots} vectorEffect="non-scaling-stroke" className={dots ? 'ties-flow' : undefined} style={flow(w + 5)} />
                      <line x1={c} y1={c} x2={x} y2={y} stroke={ink} strokeWidth={w} strokeLinecap="round" strokeDasharray={dots} vectorEffect="non-scaling-stroke" className={dots ? 'ties-flow' : undefined} style={flow(w + 5)} />
                      {/* On a solid line, beads in the other tone travel toward the place. A dotted line's own dots travel. */}
                      {!dots && <line x1={c} y1={c} x2={x} y2={y} stroke={under} strokeWidth={Math.max(1.5, w * 0.42)} strokeLinecap="round" strokeDasharray="0.01 20" vectorEffect="non-scaling-stroke" className="ties-flow" style={flow(20)} />}
                      {/* The far end: a dot drawn as a very short round-ended line, so it too keeps its size on a phone. */}
                      <line x1={x} y1={y} x2={x} y2={y + 0.01} stroke={under} strokeWidth={13} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                      <line x1={x} y1={y} x2={x} y2={y + 0.01} stroke={ink} strokeWidth={9} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                    </g>
                  );
                })}
                {/* The place itself: a ring with a dot in it. */}
                <line x1={c} y1={c} x2={c} y2={c + 0.01} stroke={under} strokeWidth={22} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <line x1={c} y1={c} x2={c} y2={c + 0.01} stroke={ink} strokeWidth={18} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <line x1={c} y1={c} x2={c} y2={c + 0.01} stroke={under} strokeWidth={12} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                <line x1={c} y1={c} x2={c} y2={c + 0.01} stroke={ink} strokeWidth={5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </g>
            </svg>
            {/* Numbers and labels are laid over the drawing as text, so they keep their size on a phone. */}
            {ties.ties.map((t, i) => {
              const a = ((rim[i] - 90) * Math.PI) / 180;
              return (
                <span key={`${t.code}${t.season}`} aria-hidden className="absolute" style={{ left: `${50 + Math.cos(a) * 50 * PLATE}%`, top: `${50 + Math.sin(a) * 50 * PLATE}%`, transform: 'translate(-50%, -50%)' }} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}>
                  <Badge n={i + 1} season={t.season} dim={active !== null && active !== i} />
                </span>
              );
            })}
            <span aria-hidden className="absolute" style={{ ...label, fontSize: 10, left: '50%', top: '50%', transform: 'translate(16px, -50%)', background: INK, color: '#fff', border: '1px solid rgba(255,255,255,0.55)', borderRadius: 999, padding: '2px 9px', whiteSpace: 'nowrap' }}>
              {placeName}
            </span>
            {rings.filter((_, i, all) => all.length <= 4 || i % 2 === 1).map((km) => (
              <span key={km} aria-hidden className="absolute tabular-nums" style={{ ...label, fontSize: 9, left: `${50 + out(km) * 50 * PLATE * Math.SQRT1_2}%`, top: `${50 + out(km) * 50 * PLATE * Math.SQRT1_2}%`, transform: 'translate(-50%, -50%)', background: INK, color: '#fff', borderRadius: 999, padding: '0 6px', whiteSpace: 'nowrap' }}>
                {far(km, m)}
              </span>
            ))}
          </div>
          {onTerrain && (
            <div className="mx-auto mt-4 min-w-0" style={{ maxWidth: 560 }}>
              <p style={{ ...label, fontSize: 10, margin: '0 0 6px', color: INK_2 }}>Depth of the sea floor, height of the land</p>
              <div aria-hidden className="flex" style={{ gap: 2 }}>
                {KEY_HEIGHTS.map((h) => (
                  <span key={h} className="min-w-0 flex-1" style={{ height: 14, borderRadius: 4, background: `rgb(${terrainColour(h).map(Math.round).join(',')})` }} />
                ))}
                <span className="min-w-0 flex-1" style={{ height: 14, borderRadius: 4, background: ICE, boxShadow: `inset 0 0 0 1px ${LINE}` }} />
              </div>
              <div aria-hidden className="relative h-5 tabular-nums" style={{ ...label, fontSize: 9, color: INK_2 }}>
                <span className="absolute" style={{ left: 0, top: 4, whiteSpace: 'nowrap' }}>−{tall(6000)}</span>
                <span className="absolute" style={{ left: `${(5 / 13) * 100}%`, transform: 'translateX(-50%)', top: 4, whiteSpace: 'nowrap' }}>Coast</span>
                <span className="absolute" style={{ right: 0, top: 4, whiteSpace: 'nowrap' }}>{tall(5000)} · Ice</span>
              </div>
            </div>
          )}
          {onWarming && grid && (
            <div className="mx-auto mt-4 min-w-0" style={{ maxWidth: 560 }}>
              <p style={{ ...label, fontSize: 10, margin: '0 0 6px', color: INK_2 }}>
                The whole year, {grid.nowYears[0]}–{grid.nowYears[1]} against {grid.thenYears[0]}–{grid.thenYears[1]}
              </p>
              {/* The key is a row of cells, like the strip of 72 seasons: one cell for each band on the map. */}
              <div aria-hidden className="flex" style={{ gap: 2 }}>
                {WARMING_COLOURS.map((colour) => (
                  <span key={colour} className="min-w-0 flex-1" style={{ height: 14, borderRadius: 4, background: colour }} />
                ))}
              </div>
              <div aria-hidden className="relative h-5 tabular-nums" style={{ ...label, fontSize: 9, color: INK_2 }}>
                {[-1, 0, 1, 2, 3].map((v, i) => (
                  <span key={v} className="absolute" style={{ left: `${10 + i * 20}%`, transform: 'translateX(-50%)', top: 4, whiteSpace: 'nowrap' }}>
                    {v > 0 ? '+' : v < 0 ? '−' : ''}{Math.abs(m.tempStep(v))} {m.tempUnit}
                  </span>
                ))}
              </div>
            </div>
          )}
          <figcaption style={{ margin: '14px 0 0', fontSize: 13, lineHeight: 1.5, color: INK_2, maxWidth: '62ch' }}>
            {placeName} is at the centre and north is up. Every direction from it is true{power === 1 ? ', and every distance too' : '; near ground is drawn larger than far ground so the near regions can be told apart, and the dotted rings give the distance'}. The thicker the line, the more of its half-year birds are recorded at the far end.
            {onTerrain && ' Ground: land height and sea-floor depth from NOAA’s ETOPO1, lit from the north-west, with a fine line at each step of height; the ice from NASA’s satellite picture.'}
            {onLand && ' Ground: NASA’s Blue Marble satellite picture of August 2004.'}
          </figcaption>
          {onWarming && grid && (
            <p style={{ margin: '8px 0 0', fontSize: 13, lineHeight: 1.5, color: INK_2, maxWidth: '62ch' }}>
              Colour: how much warmer the whole year has become, in bands of {m.tempStep(WARMING_STEP).toFixed(1)} {m.tempUnit}, from blue (cooler) through pale (no change) to dark crimson. Modelled, not measured: NASA&rsquo;s weather model read at points {grid.step}° apart (about {far(grid.step * 111, m)}) and drawn smoothly between them, so it shows broad regions, not towns. It is least sure over sea ice and the polar ice sheets, where the model&rsquo;s own record is patchy.
            </p>
          )}
          <ul className="mt-3 flex min-w-0 flex-col gap-y-2" style={{ listStyle: 'none', padding: 0, fontSize: 13, lineHeight: 1.4, color: INK }}>
            {summer && (
              <li className="flex items-center gap-2">
                <svg width="44" height="18" aria-hidden className="shrink-0"><rect width="44" height="18" rx="9" fill={INK} /><line x1="10" y1="9" x2="34" y2="9" stroke={ACID} strokeWidth="4" strokeLinecap="round" /></svg>
                <Badge season="jun-aug" />
                Here June to August, there December to February
              </li>
            )}
            {winter && (
              <li className="flex items-center gap-2">
                <svg width="44" height="18" aria-hidden className="shrink-0"><rect width="44" height="18" rx="9" fill={INK} /><line x1="10" y1="9" x2="34" y2="9" stroke={ACID} strokeWidth="4" strokeLinecap="round" strokeDasharray="0.01 8" /></svg>
                <Badge season="dec-feb" />
                Here December to February, there June to August
              </li>
            )}
          </ul>
        </figure>

        <div className="min-w-0">
        {ties.ties.every((t) => !t.here && !t.there) && (
          <p role="status" style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.5, color: INK_2, maxWidth: '58ch' }}>
            The weather model is not answering just now, so how each end has changed is left out. The lines themselves do not depend on it.
          </p>
        )}
        <ol className="m-0 min-w-0" style={{ listStyle: 'none', padding: 0, borderBottom: `1px solid ${LINE}` }}>
          {ties.ties.map((t, i) => {
            const shown = t.travellers.slice(0, 4).map(birdName);
            const more = t.travellers.length - shown.length;
            const u = uneven(t);
            return (
              <li
                key={`${t.code}${t.season}`}
                tabIndex={0}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-4"
                style={{ borderTop: `1px solid ${LINE}`, background: active === i ? SOFT : undefined, transition: 'background 150ms', outlineOffset: 2 }}
              >
                <span className="pt-0.5"><Badge n={i + 1} season={t.season} /></span>
                <div className="min-w-0">
                  <h4 className="[overflow-wrap:anywhere]" style={{ fontWeight: 400, fontSize: 'clamp(1.15rem, 2vw, 1.4rem)', letterSpacing: '-0.02em', lineHeight: 1.2, margin: 0 }}>
                    {t.region}
                    <span className="tabular-nums" style={{ ...label, color: INK_2, marginLeft: 10 }}>{far(t.km, m)} {compass(t.bearing)}</span>
                  </h4>
                  <p className="[overflow-wrap:anywhere]" style={{ margin: '6px 0 0', fontSize: 15, lineHeight: 1.5, maxWidth: '58ch' }}>
                    {shown.join(', ')}{more > 0 ? ` and ${more} more` : ''}: here {HERE_WHEN[t.season]}, recorded there {THERE_WHEN[t.season]}.
                  </p>
                  {(t.here || t.there) && (
                    <>
                      <p style={{ ...label, fontSize: 10, margin: '10px 0 6px', color: INK_2 }}>The weeks of the journey here, {JOURNEY_WHEN[t.season]}</p>
                      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                        <End where={`At ${placeName}`} change={t.here} m={m} />
                        <End where={`In ${t.region}`} change={t.there} m={m} />
                      </div>
                    </>
                  )}
                  {u !== null && (
                    <p style={{ margin: '8px 0 0', fontSize: 14, lineHeight: 1.45, color: INK_2 }}>
                      {u >= 0.5 ? `Out of step: one end has warmed ${m.tempStep(u).toFixed(1)} ${m.tempUnit} more than the other.` : 'The two ends have warmed about alike.'}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        </div>
      </div>

      <p style={{ margin: '20px 0 0', fontSize: 15, lineHeight: 1.55, maxWidth: '72ch' }}>
        <strong style={{ fontWeight: 500 }}>Recorded, then modelled.</strong> A line means the same species is recorded at both ends at opposite times of year, the far end being nearer to where it is then summer, within {ties.band}° of longitude either side. It does not follow single birds, a species found worldwide may be different birds at each end, and countries with many birdwatchers stand out. The figures are how the weather model&rsquo;s temperature has changed in those weeks{period ? ` (${period})` : ''}, not the birds&rsquo; own dates. Whether any of them has kept pace, and what follows for the insects and plants they feed on, is not in these records.{' '}
        <Link href="/observatory" className="underline underline-offset-4" style={{ color: INK }}>
          The Observatory follows that for four places
        </Link>
        .
      </p>
    </section>
  );
}
