'use client';

/**
 * The light-box concept, shown the way the owner's light boxes are shown: two
 * boxes side by side on a shelf, this season and the one after it. Beside
 * them, the controls to walk the year, and a row of eight small boxes so the
 * change across the seasons can be seen at once.
 */
import { useState, type CSSProperties } from 'react';
import { FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import { LightBox, type LightBoxSeason } from './LightBox';

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const };
const round: CSSProperties = { width: 44, height: 44, borderRadius: 999, border: `1px solid ${INK}`, background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };
const PAD = 'clamp(14px, 4.5vw, 44px)';

export function LightBoxStage({ seasons, ridges, today }: { seasons: LightBoxSeason[]; ridges: number[][]; today: number }) {
  const [ko, setKo] = useState(today);
  const s = seasons[ko - 1];
  const next = seasons[ko % seasons.length];
  const step = (d: number) => setKo((k) => ((k - 1 + d + seasons.length) % seasons.length) + 1);
  // Eight boxes spread evenly through the year, starting from the first season.
  const strip = Array.from({ length: 8 }, (_, i) => seasons[i * 9]);
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        {/* A pale wall with light from the upper right, and a shelf */}
        <div className="relative overflow-hidden" style={{ borderRadius: 14, background: 'linear-gradient(180deg, #efede9 0%, #e2ded8 100%)' }}>
          <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'radial-gradient(110% 80% at 92% 0%, rgba(255,251,238,0.95), rgba(255,251,238,0) 58%), linear-gradient(100deg, rgba(120,110,100,0.16), rgba(120,110,100,0) 40%)' }} />
          <div className="relative grid grid-cols-2 items-end" style={{ gap: '7%', padding: `${PAD} ${PAD} 0` }}>
            <LightBox season={s} ridges={ridges} style={{ width: '100%' }} />
            <LightBox season={next} ridges={ridges} style={{ width: '100%' }} />
          </div>
          <div aria-hidden className="relative" style={{ height: 26, background: 'linear-gradient(180deg, #f3e4c4 0, #e9d3a8 9px, #b98d55 9px, #a67a44 100%)', boxShadow: '0 -1px 0 rgba(255,255,255,0.7) inset' }} />
        </div>
        <div className="mt-3 grid grid-cols-2" style={{ gap: '7%', padding: `0 ${PAD}` }}>
          {[s, next].map((m, i) => (
            <p key={m.id} className="min-w-0" style={{ margin: 0, fontSize: 14, lineHeight: 1.35 }}>
              <span className="tabular-nums" style={{ ...mono, color: INK_2, display: 'block' }}>
                {String(m.id).padStart(2, '0')} · {m.dates}
                {i === 1 ? ' · next' : ''}
              </span>
              {m.name}
            </p>
          ))}
        </div>
        <p className="mt-4" style={{ ...mono, color: INK_2 }}>
          Move the pointer over a box to look into it
        </p>
      </div>

      <div className="min-w-0">
        <div className="flex items-center justify-between gap-4" style={{ borderBottom: `1px solid ${INK}`, paddingBottom: 12 }}>
          <p style={{ ...mono, margin: 0 }} aria-live="polite">
            Season {s.id} of 72 · {s.dates}
          </p>
          <div className="flex shrink-0 gap-2">
            <button type="button" style={round} onClick={() => step(-1)} aria-label="Earlier season">
              <span aria-hidden>←</span>
            </button>
            <button type="button" style={round} onClick={() => step(1)} aria-label="Later season">
              <span aria-hidden>→</span>
            </button>
          </div>
        </div>
        <h3 className="text-[clamp(1.6rem,3vw,2.4rem)]" style={{ letterSpacing: '-0.03em', lineHeight: 1.1, margin: '20px 0 0' }}>
          {s.name}
        </h3>
        <p className="mt-3" style={{ color: INK_2, lineHeight: 1.55, maxWidth: '52ch' }}>
          The dark figure is this season’s drawing, cut out. In the striped leaf the culture is {s.words}. The pegs on the front step are its {s.days} days.
        </p>
        <dl className="mt-6 grid grid-cols-3 gap-x-4" style={{ borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
          {[
            ['How dense', pct(s.density)],
            ['How full', pct(s.level)],
            ['Bubbles', pct(s.bubbles)],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt style={{ ...mono, color: INK_2 }}>{k}</dt>
              <dd className="tabular-nums" style={{ margin: '4px 0 0', fontSize: 22, letterSpacing: '-0.02em' }}>
                {v}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3" style={{ ...mono, color: INK_2, textTransform: 'none', letterSpacing: '0.02em', lineHeight: 1.5 }}>
          A design rule applied to one year of Berlin weather, not a measurement. Nothing here has been grown or built.
        </p>

        <p className="mt-10" style={{ ...mono, color: INK_2 }}>
          Eight boxes through the year
        </p>
        <ul className="grid grid-cols-4 gap-3" style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
          {strip.map((m) => (
            <li key={m.id} className="min-w-0">
              <button type="button" onClick={() => setKo(m.id)} aria-pressed={ko === m.id} aria-label={`Season ${m.id}: ${m.name}`} className="block w-full" style={{ padding: 0, border: 0, background: 'none', cursor: 'pointer', outlineOffset: 4 }}>
                <LightBox season={m} ridges={ridges} interactive={false} style={{ width: '100%', outline: ko === m.id ? `2px solid ${INK}` : 'none', outlineOffset: 3 }} />
                <span className="mt-2 block tabular-nums" style={{ ...mono, color: ko === m.id ? INK : INK_2 }}>
                  {String(m.id).padStart(2, '0')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default LightBoxStage;
