'use client';

/**
 * The details of one panel, opened by clicking it in the homepage's hall.
 * The same two views the Observatory gives first: the season it stands for,
 * and what the panel is made of. Loaded only when a panel is clicked.
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ACID, FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import { observatory } from '@/lib/observatory';
import { panelRecipes } from '@/lib/hall';
import { succession } from '@/lib/succession';
import { berlinSeasons } from '@/data/berlin';
import PanelDetail from '@/components/Observatory/PanelDetail';
import type { HomeSeason } from './Home';

const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' };
const round: CSSProperties = { ...mono, width: 44, height: 44, border: `1px solid ${INK}`, borderRadius: 999, background: '#fff', color: INK, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' };

export default function HeroPanelCard({
  s,
  place,
  onKo,
  onClose,
  href,
  only,
}: {
  s: HomeSeason;
  place: { key: 'berlin'; name: string; radiusKm: number };
  onKo: (k: number) => void;
  onClose: () => void;
  href: string;
  /** On a wide screen the card splits in two, one each side of the panel: this one shows only the season, or only the panel. */
  only?: 'season' | 'panel';
}) {
  const ko = s.id;
  const [own, setTab] = useState<'season' | 'panel'>('season');
  const tab = only ?? own;
  const p = observatory.places[place.key];
  const recipes = useMemo(() => panelRecipes(p), [p]);
  const local = berlinSeasons[ko - 1];
  const body = useRef<HTMLDivElement>(null);
  // A new panel or tab starts at the top of the card.
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
  }, [ko, tab]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, background: '#fff', color: INK }}>
      <div style={{ padding: '16px 16px 0', borderBottom: `1px solid ${LINE}` }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <p style={{ ...mono, color: INK_2, margin: 0 }}>
              {only === 'panel' ? `Panel ${ko} of 72 · concept, nothing built` : `Panel ${ko} of 72 · ${s.dates}`}
            </p>
            <h2 style={{ fontSize: 22, fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15, margin: '6px 0 0' }}>{only === 'panel' ? 'What the panel is made of' : s.nameEn}</h2>
          </div>
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            {only !== 'panel' && <button style={round} aria-label="Previous panel" onClick={() => onKo(((ko + 70) % 72) + 1)}>←</button>}
            {only !== 'panel' && <button style={round} aria-label="Next panel" onClick={() => onKo((ko % 72) + 1)}>→</button>}
            {only !== 'season' && <button style={round} aria-label="Close the details" onClick={onClose}>×</button>}
          </div>
        </div>
        {only && <div style={{ height: 14 }} />}
        <div hidden={!!only} role="tablist" aria-label="About this panel" style={{ display: only ? 'none' : 'flex', marginTop: 12 }}>
          {([['season', 'This season'], ['panel', 'The panel']] as const).map(([k, label]) => (
            <button
              key={k}
              role="tab"
              id={`hero-tab-${k}`}
              aria-selected={tab === k}
              aria-controls="hero-tabpanel"
              onClick={() => setTab(k)}
              style={{ ...mono, flex: 1, minHeight: 44, border: 0, borderBottom: `3px solid ${tab === k ? INK : 'transparent'}`, marginBottom: -1, background: 'transparent', color: tab === k ? INK : INK_2, cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div ref={body} role="tabpanel" id="hero-tabpanel" aria-labelledby={`hero-tab-${tab}`} style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '14px 16px 20px', fontSize: 14 }}>
        {tab === 'season' ? (
          <>
            <p style={{ ...mono, color: INK_2, margin: 0 }}>In {place.name} these days</p>
            <p style={{ fontSize: 19, letterSpacing: '-0.01em', lineHeight: 1.25, margin: '6px 0 0' }}>{local.name}</p>
            <p style={{ margin: '6px 0 0', lineHeight: 1.5 }}>{local.line}</p>
            {s.species > 0 && s.sighting && (
              <p style={{ margin: '10px 0 0', color: INK_2, lineHeight: 1.5 }}>
                In these days of {s.seenYear}, people recorded {s.species} species within {place.radiusKm} km of the site. Seen most often: {s.sighting.name} <i>{s.sighting.latin}</i>.
              </p>
            )}
            <p style={{ ...mono, color: INK_2, margin: '18px 0 0', paddingTop: 14, borderTop: `1px solid ${LINE}` }}>The Japanese calendar says</p>
            <p style={{ margin: '6px 0 0', lineHeight: 1.5 }}>{s.description}</p>
            <div style={{ display: only ? 'none' : 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
              <button onClick={() => setTab('panel')} style={{ ...mono, minHeight: 44, padding: '0 16px', border: `1px solid ${INK}`, borderRadius: 999, background: '#fff', color: INK, cursor: 'pointer' }}>
                What the panel is made of
              </button>
            </div>
          </>
        ) : (
          <PanelDetail su={succession[ko - 1]} recipe={recipes[ko - 1]} span={p.spans[ko - 1]} place={place.key} placeName={p.name} canTakeApart={false} onTakeApart={() => {}} />
        )}
        {only !== 'panel' && <Link
          href={href}
          style={{ ...mono, fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: 20, borderRadius: 999, background: ACID, color: INK, textDecoration: 'none', border: `1px solid ${INK}` }}
        >
          Open this panel in the Observatory →
        </Link>}
      </div>
    </div>
  );
}
