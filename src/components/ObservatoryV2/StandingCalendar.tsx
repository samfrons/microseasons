'use client';

/**
 * The standing calendar (/standing-calendar): the calendar as one freestanding object. Everything this
 * page needs lives in this folder, so it does not move when the observatory
 * or the schematics pages do.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import ModelFrame from '@/components/Model/ModelFrame';
import { microseasons } from '@/data/microseasons';
import { buildCalendarTwin, panelForDate } from '@/lib/twin/build-calendar';
import { standingFacts } from './standingFacts';

const loadGrid = () => import('./StandingGrid');
const StandingGrid = dynamic(() => import('./StandingGrid'), { ssr: false });

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (d: { month: number; day: number }) => `${d.day} ${MONTHS[d.month - 1]}`;

export function StandingCalendar() {
  const twin = useMemo(() => buildCalendarTwin(microseasons, { today: new Date() }), []);
  const today = useMemo(() => panelForDate(twin.panels, new Date())?.panel ?? twin.panels[0], [twin]);
  const [sel, setSel] = useState<number | null>(null);
  const shown = twin.panels[(sel ?? today.n) - 1];
  const step = (d: number) => setSel((((sel ?? today.n) - 1 + d + twin.panels.length) % twin.panels.length) + 1);

  const facts = standingFacts(twin.panels.length);

  return (
    <div className="obs">
      <header className="flex flex-col items-start gap-3 px-5 pt-20 lg:pt-24 md:flex-row md:items-center md:justify-between md:gap-8 md:px-10">
        <Link href="/installation" className="obs-label shrink-0 inline-flex min-h-[44px] items-center">
          ← Installation
        </Link>
      </header>

      <section className="px-5 pb-10 pt-16 md:px-10 md:pt-24">
        <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
          Installation | concept model | nothing here is built
        </p>
        <h1 className="obs-title mt-4 max-w-[14ch] text-[clamp(2.6rem,8vw,7rem)]">The standing calendar</h1>
        <p className="mt-6 max-w-[52ch] text-[clamp(1.05rem,1.5vw,1.3rem)] leading-[1.5]" style={{ color: 'var(--obs-2)' }}>
          The year as one object you can walk round: seventy-two small panels of living culture over mud, one for each microseason, in a lit grid on an open
          steel stand.
        </p>
      </section>

      <section id="model" className="grid grid-cols-12 gap-x-4 gap-y-8 px-5 pb-24 md:px-10 lg:gap-x-8">
        <div className="col-span-12 min-w-0 lg:col-span-8">
          <div
            className="relative w-full overflow-hidden rounded-2xl border"
            style={{ aspectRatio: '1 / 1', maxHeight: '82svh', borderColor: 'var(--obs-line)', background: 'radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f1f2ee 70%, #e6e8e2 100%)' }}
          >
            <ModelFrame
              preload={loadGrid}
              poster="/images/models/standing-grid.jpg"
              alt="Seventy-two black-framed landscape panels, green culture over mud, in a dark oak frame on an open black steel stand, joined by a glass tube"
              style={{ position: 'absolute', inset: 0 }}
            >
              {(api) => <StandingGrid {...api} panels={twin.panels} today={today.n} selected={sel} onSelect={setSel} />}
            </ModelFrame>
          </div>
          <p className="obs-label mt-3" style={{ color: 'var(--obs-3)' }}>
            Drag to turn | pinch or scroll to zoom | tap a panel
          </p>
        </div>

        <aside className="col-span-12 min-w-0 lg:col-span-4" aria-live="polite">
          <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
            {sel ? 'Selected' : 'Today'} | panel {shown.n} of {twin.panels.length} | face {shown.face}
          </p>
          <h2 className="obs-title mt-3 text-[clamp(1.8rem,3.4vw,3rem)]">{shown.nameEn}</h2>
          <p className="obs-label mt-3" style={{ color: 'var(--obs-2)' }}>
            {day(shown.start)} to {day(shown.end)} | {shown.days} days | {shown.solarTerm}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button className="obs-btn obs-label min-h-[44px] min-w-[44px]" onClick={() => step(-1)} aria-label="Previous panel">
              ←
            </button>
            <button className="obs-btn obs-label min-h-[44px] min-w-[44px]" onClick={() => step(1)} aria-label="Next panel">
              →
            </button>
            {sel !== null && (
              <button className="obs-btn obs-label min-h-[44px]" onClick={() => setSel(null)}>
                Back to today
              </button>
            )}
            <span aria-hidden className="ml-1 inline-block h-6 w-10 rounded" style={{ background: shown.tint, border: '1px solid var(--obs-line)' }} />
          </div>

          <dl className="mt-10 border-t" style={{ borderColor: 'var(--obs-ink)' }}>
            {facts.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-x-4 border-b py-4" style={{ borderColor: 'var(--obs-line)' }}>
                <dt className="obs-label pt-1">{k}</dt>
                <dd className="m-0 leading-[1.45]" style={{ color: 'var(--obs-2)' }}>
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          <p className="obs-label mt-6" style={{ color: 'var(--obs-3)' }}>
            A design, not a record. The <Link href="/installation#drawings" className="border-b">drawings</Link> still show a closed plinth of the same height. See it{' '}
            <Link href="/installation#whole" className="border-b">
              beside the ring and the oak-base panel
            </Link>
            .
          </p>
        </aside>
      </section>
    </div>
  );
}
