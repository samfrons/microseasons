'use client';

/**
 * The oak base variation in the panel card: the ground around the site cut
 * along its contours into five channels, one sediment to each. The terrain is
 * measured; the sediments are a proposal. Loaded only when asked for, because
 * the terrain grids are large.
 */
import { useMemo, useState, type CSSProperties } from 'react';
import { ACID, FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import { BASE, SEDIMENTS, bandLitres, strata, type PlaceKey } from '@/lib/strata';
import { areas } from '@/lib/scales';

const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' };
const OAK = '#2a1d13';
/**
 * Colours for the flat map only, lowest ground first: apart in hue as well as
 * lightness so the five channels can be told apart. The 3D models keep the
 * sediments' own, closer colours.
 */
const MAP = ['#3c5566', '#62702f', '#7a3f22', '#c08a45', '#ecdfb4'];
const chip = (filled: boolean): CSSProperties => ({ ...mono, fontSize: 9, border: `1px solid ${INK}`, borderRadius: 999, padding: '1px 6px', marginLeft: 6, background: filled ? INK : '#fff', color: filled ? '#fff' : INK, whiteSpace: 'nowrap' });

export default function OakBase({ place, placeName }: { place: PlaceKey; placeName: string }) {
  const g = useMemo(() => strata(place), [place]);
  const [band, setBand] = useState<number | null>(null);
  // One filled path per channel, then the oak walls as thin lines where two channels meet.
  const { fills, walls, edge } = useMemo(() => {
    const fills = Array.from({ length: SEDIMENTS.length }, () => [] as string[]);
    const walls: string[] = [];
    const edge = Array.from({ length: SEDIMENTS.length }, () => [] as string[]);
    const at = (i: number, j: number) => g.band[j * g.n + i];
    for (let j = 0; j < g.rows; j++)
      for (let i = 0; i < g.n; i++) {
        const b = at(i, j);
        fills[b].push(`M${i} ${j}h1v1h-1z`);
        if (i + 1 < g.n && at(i + 1, j) !== b) {
          walls.push(`M${i + 1} ${j}v1`);
          edge[b].push(`M${i + 1} ${j}v1`);
          edge[at(i + 1, j)].push(`M${i + 1} ${j}v1`);
        }
        if (j + 1 < g.rows && at(i, j + 1) !== b) {
          walls.push(`M${i} ${j + 1}h1`);
          edge[b].push(`M${i} ${j + 1}h1`);
          edge[at(i, j + 1)].push(`M${i} ${j + 1}h1`);
        }
      }
    return { fills: fills.map((p) => p.join('')), walls: walls.join(''), edge: edge.map((p) => p.join('')) };
  }, [g]);
  const s = band !== null ? SEDIMENTS[band] : null;
  const litres = band !== null ? bandLitres(g, band) : null;

  return (
    <div>
      <p style={{ margin: '0 0 10px', color: INK_2, lineHeight: 1.5 }}>
        One version of the panel being drawn builds its bottom {BASE.h / 10} cm as a dark oak cabinet. Its face follows the ground around {placeName}, a strip through the {areas[place].km} km square from {Math.round(g.lo)} to {Math.round(g.hi)} m above sea level, cut along the contours into five channels of equal area. Each channel holds a different sediment over its own anode, so the panel compares grounds under the same water and light.
      </p>
      <div style={{ borderRadius: 10, overflow: 'hidden', background: OAK, padding: 8 }}>
        <svg viewBox={`0 0 ${g.n} ${g.rows}`} style={{ display: 'block', width: '100%', height: 'auto' }} role="img" aria-label={`The ground around ${placeName} cut into ${SEDIMENTS.length} channels, lowest ground in river silt, highest in sand`}>
          {SEDIMENTS.map((sd, b) => (
            <path key={sd.name} d={fills[b]} fill={MAP[b]} stroke={MAP[b]} strokeWidth={0.04} style={{ cursor: 'pointer' }} onClick={() => setBand(band === b ? null : b)} />
          ))}
          <path d={walls} fill="none" stroke={OAK} strokeWidth={0.45} strokeLinecap="square" pointerEvents="none" />
          {band !== null && <path d={edge[band]} fill="none" stroke={INK} strokeWidth={0.6} strokeLinecap="square" pointerEvents="none" />}
          {band !== null && <path d={edge[band]} fill="none" stroke={ACID} strokeWidth={0.3} strokeLinecap="square" pointerEvents="none" />}
        </svg>
      </div>
      <p style={{ ...mono, color: INK_2, margin: '6px 0 10px', textTransform: 'none', letterSpacing: '.02em', fontSize: 10.5 }}>
        Oak walls between channels | ground measured<span style={chip(true)}>Measured</span> | sediments proposed<span style={chip(false)}>Proposed</span>
      </p>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: `1px solid ${INK}` }} aria-label="The five channels, lowest ground first">
        {SEDIMENTS.map((sd, b) => {
          const on = band === b;
          return (
            <li key={sd.name}>
              <button
                onClick={() => setBand(on ? null : b)}
                aria-pressed={on}
                style={{ display: 'grid', gridTemplateColumns: '18px minmax(0,1fr) auto', gap: 10, alignItems: 'center', width: '100%', minHeight: 44, padding: '4px 6px', border: 0, borderBottom: `1px solid ${LINE}`, background: on ? ACID : 'transparent', color: INK, cursor: 'pointer', textAlign: 'left', fontSize: 13 }}
              >
                <span aria-hidden style={{ width: 18, height: 18, borderRadius: 3, background: MAP[b], border: `1px solid ${INK}` }} />
                <span>{sd.name}</span>
                <span style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', color: on ? INK : INK_2, whiteSpace: 'nowrap' }}>
                  {Math.round(g.range[b][0])}–{Math.round(g.range[b][1])} m
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {s && litres ? (
        <div style={{ marginTop: 10, padding: '10px 12px', border: `1px solid ${INK}`, borderRadius: 8 }}>
          <p style={{ ...mono, margin: 0 }}>
            Channel {band! + 1} of {SEDIMENTS.length} | {band === 0 ? 'lowest ground' : band === SEDIMENTS.length - 1 ? 'highest ground' : 'middle ground'}
          </p>
          <p style={{ margin: '6px 0 0', fontSize: 17, letterSpacing: '-0.01em' }}>{s.name}</p>
          <p style={{ margin: '4px 0 0', color: INK_2, lineHeight: 1.45 }}>
            Dug from {s.from}. About {litres.mud.toFixed(1)} L of it under {litres.water.toFixed(1)} L of water, {Math.round(g.share[band!] * 100)}% of the base.
          </p>
          <p style={{ margin: '8px 0 0', lineHeight: 1.45 }}>{s.why}</p>
        </div>
      ) : (
        <p style={{ margin: '10px 0 0', color: INK_2 }}>Pick a channel to see what it would hold and why.</p>
      )}
    </div>
  );
}
