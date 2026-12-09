'use client';

/**
 * /twin — the digital twin gallery: the wall elevation (sheet 1), the
 * array P&ID (sheet 2) and one per-panel P&ID (sheet 3) for whichever
 * panel is selected on the wall. Every sheet is a linted spec drawn by
 * the generic renderers; the lint readout is printed so a red sheet is
 * visible here before it ships.
 */
import { useMemo, useState } from 'react';
import { microseasons } from '@/data/microseasons';
import { CalendarTwinSheet, ParametersTable, PidSheet, VenuePlanSheet } from '@/components/DigitalTwin';
import { YearSection, type TwinAnalysis } from '@/components/DigitalTwin/YearSection';
import { BLUEPRINT as B, MONO_FONT } from '@/lib/twin/blueprint';
import { buildCalendarTwin, panelForDate } from '@/lib/twin/build-calendar';
import { formatLint, lintCalendarTwin, lintPid, lintVenuePlan } from '@/lib/twin/lint';
import { arrayPid, buildPanelPid, buildVenuePlan } from '@/lib/twin/sheets';
import type { CalendarPanel } from '@/lib/twin/spec';

const mono: React.CSSProperties = { fontFamily: MONO_FONT, letterSpacing: '.08em' };

export default function TwinClient({ analysis }: { analysis: TwinAnalysis }) {
  const wall = useMemo(() => buildCalendarTwin(microseasons, { today: new Date() }), []);
  const today = useMemo(() => panelForDate(wall.panels, new Date())?.panel ?? wall.panels[0], [wall]);
  const [panel, setPanel] = useState<CalendarPanel>(today);
  const panelSheet = useMemo(() => buildPanelPid(panel), [panel]);
  const venue = useMemo(() => buildVenuePlan(wall), [wall]);
  const lint = useMemo(
    () => [
      { name: wall.title.drawing, r: lintCalendarTwin(wall) },
      { name: venue.title.drawing, r: lintVenuePlan(venue) },
      { name: arrayPid.title.drawing, r: lintPid(arrayPid) },
      { name: panelSheet.title.drawing, r: lintPid(panelSheet) },
    ],
    [wall, venue, panelSheet]
  );

  return (
    <div style={{ minHeight: '100vh', background: B.plateBottom, color: B.ink }}>
      <header style={{ borderBottom: `1px solid ${B.border}`, padding: '28px 24px 20px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <p style={{ ...mono, fontSize: '.625rem', textTransform: 'uppercase', color: B.muted, margin: 0 }}>
            microseasons · digital twin · MS-CAL-001 / 002 / 003 / 004
          </p>
          <h1 style={{ ...mono, fontSize: '1.4rem', fontWeight: 600, color: B.hi, margin: '6px 0 8px' }}>
            72 microseasons bioreactor calendar — engineering sheets
          </h1>
          <p style={{ maxWidth: 760, fontSize: '.85rem', lineHeight: 1.55, color: B.ink, margin: 0 }}>
            The whole calendar as an engineer would draw it, so that anyone can check it, cost it or build it. It
            stands free on a plinth and is read from both sides: seventy-two small timber-framed panels, one for each
            microseason (kō), with spring and summer on face A and autumn and winter on face B. Each panel holds
            green algae in water, in front of a microbial fuel cell (mud bacteria that give a small current), and a
            strip of lights that counts the days.
          </p>
          <p style={{ maxWidth: 760, fontSize: '.85rem', lineHeight: 1.55, color: B.ink, margin: '10px 0 0' }}>
            Below are the drawing sheets, in the notation process engineers use (ISA-5.1): two elevations, a floor
            plan for a venue, the plumbing and wiring of the whole array (a P&amp;ID), and a sheet for any one panel.
            Click a panel on an elevation to open its sheet. Every number says where it comes from, its{' '}
            <strong>basis</strong>; nothing has been measured. Further down, the design is run through a year at four
            places with every uncertain figure given its range, and its claims are checked against published cells.
          </p>
        </div>
      </header>

      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 24px 64px', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 40 }}>
        <CalendarTwinSheet spec={wall} onSelectPanel={setPanel} />
        <VenuePlanSheet spec={venue} />
        <PidSheet spec={arrayPid} />
        <PidSheet key={panelSheet.id} spec={panelSheet} />
        <ParametersTable sections={wall.parameters} caption="parameters · installation design basis · MS-CAL-001 / 004" />
        <YearSection analysis={analysis} />

        <section aria-labelledby="lint" style={{ ...mono, fontSize: '.7rem', color: B.muted }}>
          <h2 id="lint" style={{ fontSize: '.625rem', textTransform: 'uppercase', letterSpacing: '.18em', margin: '0 0 8px' }}>
            Lint readout
          </h2>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 4 }}>
            {lint.map(({ name, r }) => (
              <li key={name} style={{ color: r.problems.length ? B.live : B.muted }}>
                {name} · {r.ok ? 'OK' : 'ERRORS'} · {r.errors.length} errors · {r.warnings.length} warnings
                {r.problems.length > 0 && <pre style={{ whiteSpace: 'pre-wrap', margin: '4px 0 0', color: B.ink }}>{formatLint(r)}</pre>}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
