'use client';

/**
 * The light-box concept, shown the way the owner's light boxes are shown: two
 * boxes side by side on a shelf, this season and the one after it, as a 3D
 * scene with real light. Beside them, the controls to walk the year, and eight
 * seasons spread through it to jump to, each shown by its culture's colour.
 */
import dynamic from 'next/dynamic';
import { useState, type CSSProperties } from 'react';
import ModelFrame from '@/components/Model/ModelFrame';
import { FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import type { Ground, LightBoxSeason } from './lightBoxShapes';

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const };
const round: CSSProperties = { width: 44, height: 44, borderRadius: 999, border: `1px solid ${INK}`, background: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' };
const loadScene = () => import('./LightBoxScene');
const LightBoxScene = dynamic(() => import('./LightBoxScene'), { ssr: false });

export function LightBoxStage({ seasons, ground, today }: { seasons: LightBoxSeason[]; ground: Ground; today: number }) {
  const [ko, setKo] = useState(today);
  const s = seasons[ko - 1];
  const next = seasons[ko % seasons.length];
  const step = (d: number) => setKo((k) => ((k - 1 + d + seasons.length) % seasons.length) + 1);
  // Eight seasons spread evenly through the year, starting from the first.
  const strip = Array.from({ length: 8 }, (_, i) => seasons[i * 9]);
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <div id="light-box" className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        {/* The two boxes as a 3D scene: one box on an upright phone, the pair on anything wider */}
        <div className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[16/10]" style={{ borderRadius: 14, background: '#ebe7e0' }}>
          <ModelFrame
            preload={loadScene}
            poster="/images/models/light-box.jpg"
            posterPortrait="/images/models/light-box-portrait.jpg"
            alt="Two shallow oak boxes on a shelf. In each, light from living culture behind glass comes up through the ground of Tempelhofer Feld, cut into five stacked boards of oak, with a dark cut-out figure in front."
            style={{ position: 'absolute', inset: 0 }}
          >
            {(api) => <LightBoxScene {...api} now={s} next={next} ground={ground} />}
          </ModelFrame>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
          {[s, next].map((m, i) => (
            <p key={m.id} className={`min-w-0 ${i === 1 ? 'hidden sm:block' : ''}`} style={{ margin: 0, fontSize: 14, lineHeight: 1.35 }}>
              <span className="tabular-nums" style={{ ...mono, color: INK_2, display: 'block' }}>
                {String(m.id).padStart(2, '0')} · {m.dates}
                {i === 1 ? ' · next' : ''}
              </span>
              {m.name}
            </p>
          ))}
        </div>
        <p className="mt-4" style={{ ...mono, color: INK_2 }}>
          Move the pointer over the boxes to look into them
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
          The dark figure is this season’s drawing, cut out. Behind the oak the culture is {s.words}. The small lights on the frame are its {s.days} days.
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
          Eight seasons through the year
        </p>
        <ul className="grid grid-cols-4 gap-3" style={{ listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
          {strip.map((m) => (
            <li key={m.id} className="min-w-0">
              <button type="button" onClick={() => setKo(m.id)} aria-pressed={ko === m.id} aria-label={`Season ${m.id}: ${m.name}`} className="block w-full" style={{ padding: 0, border: 0, background: 'none', cursor: 'pointer', outlineOffset: 4, minHeight: 44 }}>
                <span aria-hidden className="block" style={{ height: 34, borderRadius: 6, background: `linear-gradient(${m.colour}, ${m.deep})`, outline: ko === m.id ? `2px solid ${INK}` : 'none', outlineOffset: 3 }} />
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
