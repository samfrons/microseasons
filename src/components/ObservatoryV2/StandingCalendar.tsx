'use client';

/**
 * The standing calendar (/standing-calendar): the calendar as one freestanding object. Everything this
 * page needs lives in this folder, so it does not move when the observatory
 * or the schematics pages do.
 */
import dynamic from 'next/dynamic';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { useMemo, useState } from 'react';
import ModelFrame from '@/components/Model/ModelFrame';
import { microseasons } from '@/data/microseasons';
import { buildCalendarTwin, panelForDate } from '@/lib/twin/build-calendar';
import { WATER_SOURCE, waterFor } from '@/lib/twin/water';
import { succession } from '@/lib/succession';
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
  const water = waterFor(shown.microseasonId);
  const organism = succession[shown.microseasonId - 1].organism;
  const w = water.basis;
  const waterRows: [string, string][] = [
    ['Air', `${w.airC.toFixed(1)} °C on average`],
    ['Light', `${w.daylightH.toFixed(1)} h of daylight, ${Math.round(w.cloudPct)} % cloud`],
    ['Rain', `${Math.round(w.rain15Mm)} mm in the last 15 days`],
  ];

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
        <p className="mt-4 max-w-[60ch] leading-[1.55]" style={{ color: 'var(--obs-2)' }}>
          A freestanding version of the{' '}
          <Link href="/installation" className="underline underline-offset-4">
            living installation
          </Link>
          : the same 72 seasons shown in a smaller space than the hall of hanging panels. It is a digital concept, not a product and not something that has been made.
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
              alt="Seventy-two black-framed landscape panels of culture over mud in a dark oak frame on an open black steel stand, joined by a glass tube; the water in each is drawn for its season, pale in winter and dense in summer"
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
            <span aria-hidden className="ml-1 inline-block h-6 w-10 rounded" style={{ background: `linear-gradient(${water.colour}, ${water.deep})`, border: '1px solid var(--obs-line)' }} />
          </div>

          <div className="mt-8">
            <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
              The water | {organism.name}
            </p>
            <p className="mt-2 text-[1.15rem] leading-[1.4] first-letter:uppercase">{water.words}</p>
            <dl className="mt-3">
              {waterRows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[5.5rem_1fr] gap-x-4 py-1">
                  <dt className="obs-label pt-[3px]">{k}</dt>
                  <dd className="m-0 leading-[1.45]" style={{ color: 'var(--obs-2)' }}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="obs-label mt-3 leading-[1.5]" style={{ color: 'var(--obs-3)' }}>
              A design rule applied to one year of {WATER_SOURCE.place} weather records ({WATER_SOURCE.from} to {WATER_SOURCE.to}), not a measurement of a real culture: warmth and
              day length set how thick the water is drawn, rain how full, warmth and sun how many bubbles rise. The colour is drawn for the organism, not a measured
              pigment.
            </p>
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
