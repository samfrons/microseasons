'use client';

/**
 * What the visitor watches while their calendar is written: the steps, the
 * names as they arrive (newest on top, each with the record it rests on), the
 * wheel filling in, and a strip along the bottom of the screen that stays in
 * view wherever they scroll.
 */
import { forwardRef } from 'react';
import { ACID, INK, INK_2, LINE, SOFT } from '@/lib/design';
import type { SpanInfo } from '@/lib/almanac/types';
import type { Run, Stage } from '@/store/useMakerStore';
import { YearWheel } from './YearWheel';
import { label } from './ui';

type Running = Extract<Run, { status: 'running' }>;

const STEPS: [Stage, string][] = [
  ['gather', 'Records read'],
  ['plan', 'Year planned'],
  ['write', '72 names written'],
  ['check', 'Checked against the records'],
  ['save', 'Saved'],
];
const ORDER: Stage[] = ['gather', 'plan', 'write', 'check', 'save'];
const NOW: Record<Stage, string> = {
  gather: 'Reading the records for this place',
  plan: 'Planning the whole year',
  write: 'Writing the 72 names',
  check: 'Checking each name against the records',
  save: 'Saving your calendar',
};
const SHOWN = 7;

export const WritingPanel = forwardRef<HTMLDivElement, { placeName: string; spans: SpanInfo[]; run: Running; /** A language model is rewriting it; otherwise the rule-written calendar is being saved, which takes a second. */ model: boolean }>(function WritingPanel({ placeName, spans, run, model }, ref) {
  const written = run.seasons.filter(Boolean).length;
  const at = ORDER.indexOf(run.stage);
  const counted = at >= 2;
  const share = Math.max(4, (written / 72) * 100);
  const accent = run.plan?.design.accent ?? ACID;
  // Newest first; an entry that was written again after the check moves back to the top.
  const latest = [...new Set([...run.order].reverse())].slice(0, SHOWN);

  return (
    <>
      <div ref={ref} id="writing" className="mt-14 grid min-w-0 scroll-mt-28 grid-cols-1 items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" style={{ background: run.plan?.design.paper ?? SOFT, borderRadius: 16, padding: 'clamp(20px, 4vw, 40px)', transition: 'background 600ms' }}>
        <div className="min-w-0">
          <p role="status" className="tabular-nums" style={{ ...label, margin: 0, color: INK }}>
            <span className="ms-wait mr-2 inline-block h-2 w-2 rounded-full align-middle" style={{ background: INK }} />
            {NOW[run.stage]}
            {counted ? ` · ${written} of 72` : ''}
          </p>
          <h3 className="text-[clamp(1.8rem,4vw,3rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: '16px 0 0' }}>
            {run.plan?.title ?? `A calendar for ${placeName}`}
          </h3>
          {run.plan && <p style={{ margin: '14px 0 0', maxWidth: '56ch', fontSize: 17, lineHeight: 1.55, color: INK }}>{run.plan.character}</p>}
          <div aria-hidden className="mt-6 h-1.5 w-full overflow-hidden rounded-full" style={{ background: LINE }}>
            <div className="h-full" style={{ width: `${share}%`, background: INK, transition: 'width 400ms' }} />
          </div>
          <ol className="mt-5 grid gap-1" style={{ listStyle: 'none', padding: 0, margin: '20px 0 0' }}>
            {STEPS.map(([stage, text], i) => {
              const done = i < at;
              const now = i === at;
              return (
                <li key={stage} className="flex items-center gap-3" style={{ ...label, color: done || now ? INK : INK_2 }}>
                  <span aria-hidden className={`inline-flex h-4 w-4 flex-none items-center justify-center rounded-full ${now ? 'ms-wait' : ''}`} style={{ border: `1px solid ${done || now ? INK : INK_2}`, background: done ? INK : now ? accent : 'transparent', color: '#fff', fontSize: 9, lineHeight: 1 }}>
                    {done ? '✓' : ''}
                  </span>
                  <span>
                    {text}
                    <span className="sr-only">{done ? ' (done)' : now ? ' (now)' : ' (to come)'}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <p style={{ margin: '18px 0 0', fontSize: 14, lineHeight: 1.5, color: INK_2 }}>
            {run.minutes ? `This takes about ${run.minutes} minutes. ` : ''}You can leave this page. The calendar is saved to your account when it is finished.
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 items-start gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="min-w-0">
            <p style={{ ...label, margin: 0, color: INK_2 }}>Just written</p>
            {latest.length === 0 ? (
              <p style={{ margin: '10px 0 0', fontSize: 16, lineHeight: 1.5, color: INK_2 }}>The first names appear here in a moment.</p>
            ) : (
              <ol style={{ listStyle: 'none', padding: 0, margin: '8px 0 0' }}>
                {latest.map((id, i) => {
                  const s = run.seasons[id - 1];
                  if (!s) return null;
                  return (
                    <li key={id} className="grid grid-cols-[0.5rem_minmax(0,1fr)] gap-x-3 py-2.5" style={{ borderTop: `1px solid ${LINE}`, opacity: i === 0 ? 1 : Math.max(0.45, 1 - i * 0.1) }}>
                      <span aria-hidden className="mt-1.5 h-2.5 w-2.5 rounded-full" style={{ background: s.colour, border: '1px solid rgba(0,0,0,0.25)' }} />
                      <span className="min-w-0">
                        <span className="block text-[clamp(1rem,1.5vw,1.2rem)] [overflow-wrap:anywhere]" style={{ lineHeight: 1.25, letterSpacing: '-0.01em' }}>{s.name}</span>
                        <span className="block tabular-nums" style={{ ...label, fontSize: 10, color: INK_2, marginTop: 2 }}>
                          {String(id).padStart(2, '0')} · {spans[id - 1]?.dates}
                        </span>
                        {i === 0 && s.basis && (
                          <span className="block [overflow-wrap:anywhere]" style={{ fontSize: 13, lineHeight: 1.4, color: INK_2, marginTop: 3 }}>Rests on: {s.basis}</span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
          <div className="min-w-0">
            <YearWheel
              spans={spans}
              entries={Array.from({ length: 72 }, (_, i) => run.seasons[i])}
              accent={accent}
              centre={
                <>
                  <p className="text-[clamp(2rem,8vw,3.2rem)] tabular-nums" style={{ margin: 0, lineHeight: 1, letterSpacing: '-0.04em' }}>{written}</p>
                  <p style={{ ...label, margin: '6px 0 0', color: INK_2 }}>of 72 written</p>
                </>
              }
            />
          </div>
        </div>
      </div>

      {/* Stays in view while the visitor reads the records above or below. */}
      <a href="#writing" className="fixed inset-x-0 bottom-0 z-40 flex min-h-[48px] items-center gap-x-4 px-5 md:px-10" style={{ background: INK, color: '#fff', paddingBottom: 'env(safe-area-inset-bottom)', textDecoration: 'none' }}>
        <span className="min-w-0 truncate" style={{ fontSize: 15 }}>{model ? 'Writing' : 'Saving'} {placeName}</span>
        <span className="flex-none tabular-nums" style={{ ...label, color: ACID }}>{counted ? `${written} of 72` : NOW[run.stage].split(' ')[0]}</span>
        <span aria-hidden className="h-1.5 min-w-[40px] flex-1 overflow-hidden rounded-full" style={{ background: '#444' }}>
          <span className="block h-full" style={{ width: `${share}%`, background: ACID, transition: 'width 400ms' }} />
        </span>
        <span className="hidden flex-none sm:inline" style={{ fontSize: 13, color: '#c8c8c4' }}>You can leave; it saves itself</span>
      </a>
    </>
  );
});
