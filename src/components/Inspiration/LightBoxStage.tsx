'use client';

/**
 * The light-box concept, shown: one large box to look into, the controls to
 * walk the year, and a row of eight small boxes so the change of the culture
 * across the seasons can be seen at once.
 */
import { useState } from 'react';
import { FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import { LightBox, type LightBoxSeason } from './LightBox';

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const };
const round: React.CSSProperties = { width: 44, height: 44, borderRadius: 999, border: `1px solid ${INK}`, background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };

export function LightBoxStage({ seasons, ridges, today }: { seasons: LightBoxSeason[]; ridges: number[][]; today: number }) {
  const [ko, setKo] = useState(today);
  const s = seasons[ko - 1];
  const step = (d: number) => setKo((k) => ((k - 1 + d + seasons.length) % seasons.length) + 1);
  // Eight boxes spread evenly through the year, starting from the first season.
  const strip = Array.from({ length: 8 }, (_, i) => seasons[i * 9]);
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div className="mx-auto w-full max-w-[420px]">
        <LightBox season={s} ridges={ridges} style={{ width: '100%' }} />
        <p className="mt-3 text-center" style={{ ...mono, color: INK_2 }}>
          Move the pointer over the box to look into it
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
        <h3 className="mt-5 text-[clamp(1.6rem,3vw,2.4rem)]" style={{ letterSpacing: '-0.03em', lineHeight: 1.1, margin: '20px 0 0' }}>
          {s.name}
        </h3>
        <p className="mt-3" style={{ color: INK_2, lineHeight: 1.55, maxWidth: '52ch' }}>
          In this box the culture is {s.words}.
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
        <ul className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8 lg:grid-cols-4 xl:grid-cols-8" style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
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
