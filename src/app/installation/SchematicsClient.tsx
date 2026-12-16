'use client';

/**
 * /installation — what the installation would be, then how the object would
 * be built, and every drawing of it.
 *
 * The page has two levels. First, for any visitor: what you would see, what is
 * alive, what changes through the year, what powers it and what exists today.
 * Then the engineering study, for a reader who wants the detail, and at the
 * end the panel's earlier designs.
 *
 * The study starts with the build, to explore: one panel taken apart (interactive model with
 * a numbered parts list), put together step by step (each step a protocol
 * with its own acceptance check), what the whole object takes, and what is
 * still unsettled. Then the four drawing sheets: MS-CAL-001 (elevations),
 * MS-CAL-004 (venue plan), MS-CAL-002 (array P&ID) and MS-CAL-003-nn (one
 * P&ID per panel). The sheets are declarative specs, linted before they are
 * drawn; each prints its lint result under itself.
 *
 * Long lists, tables and all but the first drawing are shut until asked for
 * (see Fold): each section shows its lead, its model or headline figures and
 * its caveats. Every statement that nothing is built or measured stays in view.
 *
 * White paper, black ink, one acid accent for whatever is live: the `classic` theme of
 * the sheets, carried through the whole page. The blueprint plate is one
 * chip away on every sheet.
 */
import dynamic from 'next/dynamic';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { SideNav } from '@/components/Schematics/SideNav';
import type { TwinAnalysis } from '@/components/DigitalTwin/YearSection';
import { PALETTES, type TwinTheme } from '@/lib/twin/blueprint';
import { ACID, BuildSequence, Explorer, INK, OpenQuestions, Requirements, Section, mono, span } from '@/components/Schematics/Fabrication';
import { microseasons } from '@/data/microseasons';
import { PANEL_VERSIONS } from '@/data/panelVersions';
import { buildCalendarTwin, panelForDate } from '@/lib/twin/build-calendar';
import { PARTS, STEPS, buildTime } from '@/lib/twin/fabrication';
import { formatLint, lintCalendarTwin, lintPid, lintVenuePlan, type LintResult } from '@/lib/twin/lint';
import { arrayPid, buildPanelPid, buildVenuePlan } from '@/lib/twin/sheets';
import type { CalendarPanel } from '@/lib/twin/spec';

// The drawings, the numbers and the year (sections 06 to 08) lie far below the first screen. They are still
// drawn on the server, so the page reads in full at once; their code arrives separately, after the top of the page.
const CalendarTwinSheet = dynamic(() => import('@/components/DigitalTwin/TwinSheet').then((m) => m.CalendarTwinSheet));
const PidSheet = dynamic(() => import('@/components/DigitalTwin/TwinSheet').then((m) => m.PidSheet));
const VenuePlanSheet = dynamic(() => import('@/components/DigitalTwin/TwinSheet').then((m) => m.VenuePlanSheet));
const ParametersTable = dynamic(() => import('@/components/DigitalTwin/ParametersTable').then((m) => m.ParametersTable));
// Section 03 reads each place's elevation; its code and that data also arrive after the top of the page.
const Whole = dynamic(() => import('@/components/Schematics/Whole').then((m) => m.Whole));
const YearSection = dynamic(() => import('@/components/DigitalTwin/YearSection').then((m) => m.YearSection));

const DOC_URL = 'https://github.com/samfrons/microseasons/blob/main/docs/DIGITAL_TWIN.md';
const MUTED = '#6b7280';

function LintLine({ result }: { result: LintResult }) {
  const bad = result.problems.length > 0;
  return (
    <div style={{ ...mono, fontSize: 10, color: bad ? INK : MUTED, marginTop: 10 }}>
      Lint | {result.ok ? 'OK' : 'errors'} | {result.errors.length} errors | {result.warnings.length} warnings
      {bad && <pre style={{ whiteSpace: 'pre-wrap', margin: '6px 0 0', color: INK, textTransform: 'none', letterSpacing: 0 }}>{formatLint(result)}</pre>}
    </div>
  );
}

function Sheet({ id, drawing, title, blurb, lint, children }: { id: string; drawing: string; title: string; blurb: string; lint: LintResult; children: ReactNode }) {
  return (
    <div id={id} className="scroll-mt-24" aria-label={`${title}, drawing ${drawing}`} style={{ borderTop: '1px solid #d1d5db', paddingTop: 18, marginTop: 28 }}>
      <h3 style={{ fontSize: '1.4rem', letterSpacing: '-0.02em', fontWeight: 500, margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 12px' }}>
        {title}
        <span style={{ ...mono, color: '#5c5c5c', fontWeight: 400 }}>Drawing {drawing}</span>
      </h3>
      <p style={{ lineHeight: 1.55, color: '#374151', margin: '0 0 14px', maxWidth: 720 }}>{blurb}</p>
      {children}
      <LintLine result={lint} />
    </div>
  );
}

/**
 * A sheet that stays shut until asked for. The id is on the fold itself, so the
 * contents list can still find it and a link to it opens it.
 */
function FoldedSheet({ id, drawing, title, gist, blurb, lint, children }: { id: string; drawing: string; title: string; gist: string; blurb: string; lint: LintResult; children: ReactNode }) {
  return (
    <Fold
      id={id}
      className="scroll-mt-24"
      title={
        <>
          {title}{' '}
          <span style={{ ...mono, color: '#5c5c5c', fontWeight: 400, display: 'inline-block', marginLeft: 6 }}>Drawing {drawing}</span>
        </>
      }
      note={gist}
    >
      <p style={{ lineHeight: 1.55, color: '#374151', margin: '0 0 14px', maxWidth: 720 }}>{blurb}</p>
      {children}
      <LintLine result={lint} />
    </Fold>
  );
}

export default function SchematicsClient({ analysis }: { analysis: TwinAnalysis }) {
  // Paper or the dark plate, for every drawing and table from section 06 down.
  const [theme, setTheme] = useState<TwinTheme>('classic');
  const dark = theme === 'blueprint';
  const plate = PALETTES[theme];
  const twin = useMemo(() => buildCalendarTwin(microseasons, { today: new Date() }), []);
  const today = useMemo(() => panelForDate(twin.panels, new Date())?.panel ?? twin.panels[0], [twin]);
  const venue = useMemo(() => buildVenuePlan(twin), [twin]);
  const [panel, setPanel] = useState<CalendarPanel>(today);
  // A panel clicked on the layout sheet opens its own diagram, which is shut until then.
  const openPanel = useCallback((p: CalendarPanel) => {
    setPanel(p);
    const sheet = document.getElementById('panel-diagram');
    if (sheet instanceof HTMLDetailsElement) sheet.open = true;
  }, []);
  const panelSheet = useMemo(() => buildPanelPid(panel), [panel]);
  const lint = useMemo(() => ({ twin: lintCalendarTwin(twin), venue: lintVenuePlan(venue), array: lintPid(arrayPid), panel: lintPid(panelSheet) }), [twin, venue, panelSheet]);
  const t = buildTime();
  const flagged = analysis.checks.filter((c) => c.verdict !== 'holds').length;

  return (
    <div className="lg:flex lg:items-start" style={{ minHeight: '100svh', background: '#fff', color: INK, paddingTop: 80 }}>
      <SideNav
        items={[
          { id: 'installation', n: '00', label: 'The installation', note: 'what it would be' },
          { id: 'parts', n: '01', label: 'Take it apart', note: `${PARTS.length} parts` },
          { id: 'build', n: '02', label: 'Put it together', note: `${STEPS.length} steps, ${span(t.hands)}` },
          { id: 'whole', n: '03', label: 'Join seventy-two' },
          { id: 'needs', n: '04', label: 'What it takes' },
          { id: 'open', n: '05', label: 'Before anything is cut' },
          {
            id: 'drawings',
            n: '06',
            label: 'The drawings',
            children: [
              { id: 'panel-layout', label: 'Panel layout' },
              { id: 'system-diagram', label: 'System diagram' },
              { id: 'panel-diagram', label: 'One panel’s diagram' },
              { id: 'venue-plan', label: 'Venue plan' },
            ],
          },
          { id: 'parameters', n: '07', label: 'The numbers' },
          { id: 'through-a-year', n: '08', label: 'Through a year' },
          { id: 'versions', n: '09', label: 'Earlier designs', note: `${PANEL_VERSIONS.length} versions` },
        ]}
      />
      <div className="min-w-0 flex-1">
      {/* Level one: what the installation would be, for any visitor */}
      <header id="installation" style={{ padding: '40px 24px 8px', scrollMarginTop: 90 }}>
        <div style={{ maxWidth: 1240, margin: '0 auto' }}>
          <p style={{ ...mono, color: INK, margin: 0 }}>Microseasons | the living installation | proposed</p>
          <h1 style={{ fontSize: 'clamp(2.4rem, 6vw, 5rem)', lineHeight: 0.98, letterSpacing: '-0.03em', fontWeight: 500, margin: '10px 0 16px', maxWidth: '15ch' }}>A room of 72 living panels, one for each season.</h1>
          <p style={{ maxWidth: 720, lineHeight: 1.55, margin: 0, color: '#374151', fontSize: 'clamp(1.05rem, 1.5vw, 1.2rem)' }}>
            The calendar brought indoors: seventy-two glass panels of algae over mud, one for each five-day season, lit so the year can be read across a room. It is a design. Nothing has been
            built yet.
          </p>
          <p style={{ ...mono, margin: '16px 0 0', padding: '8px 10px', border: `1px dashed ${INK}`, display: 'inline-block' }}>A design, not a record | nothing has been cut or measured | every time is an estimate</p>

          <div className="mt-8 grid min-w-0 gap-3 md:grid-cols-3">
            {[
              { img: 'hall-day', alt: 'Seventy-two glass panels of algae over mud hung in three rings in a pale room, with visitors standing among them', name: 'As a hall', text: 'The 72 panels at full size, hung in three rings you walk between.', href: '/observatory', cta: 'Walk the hall in the Observatory' },
              { img: 'standing-grid', alt: 'The standing calendar: seventy-two small panels of green culture over mud in a lit grid, on an open black steel stand', name: 'As one object', text: 'The standing version: thirty-six small panels on each face of a lit grid on an open steel stand.', href: '/standing-calendar', cta: 'Open the standing version' },
              { img: 'table-touch', alt: 'A hanging glass panel of green algae over a dark oak base of sediment channels, with a small screen on the glass', name: 'One panel', text: 'Five days of one place: green algae above a base of the ground itself, behind glass.', href: '#parts', cta: 'Take a panel apart' },
            ].map((v) => (
              <figure key={v.img} className="m-0 min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/models/${v.img}.jpg`} alt={v.alt} width={560} height={420} decoding="async" className="aspect-[4/3] h-auto w-full object-cover" style={{ borderRadius: 16, border: '1px solid #e5e7eb', background: '#f4f4f2' }} />
                <figcaption style={{ margin: '12px 0 0', lineHeight: 1.5, color: '#374151' }}>
                  <strong style={{ color: INK, fontWeight: 500, display: 'block', fontSize: '1.15rem', letterSpacing: '-0.01em' }}>{v.name}</strong>
                  {v.text}{' '}
                  <Link href={v.href} className="inline-flex min-h-[44px] items-center" style={{ color: INK, textDecoration: 'underline', textUnderlineOffset: 4 }}>
                    {v.cta}
                  </Link>
                </figcaption>
              </figure>
            ))}
          </div>

          <dl className="mt-8 grid min-w-0 gap-x-8 md:grid-cols-2" style={{ borderTop: `1px solid ${INK}` }}>
            {[
              ['What you would see', 'Seventy-two panels, one for each microseason, in the order of the year from 4 February. Today’s panel is the lit one. Each carries a small screen that moves through what was measured, seen and modelled in its five days.'],
              ['What is alive', 'Each panel is a small living cell between two panes of glass: microbes on an electrode buried in mud, and algae in the water above it.'],
              ['What changes through the year', 'Each panel’s colour follows the organisms proposed to lead it at that time of year, from red snow algae in winter to blue-green blooms in the heat. A design proposal for a temperate pond, not a measured succession.'],
              ['What powers it', 'The microbes in the mud make a small current: enough to measure, not enough to light the calendar. The panel lights would run from a battery or the mains.'],
              ['What exists today', 'The models, the drawings and the numbers on this page, with the checks that show where the design breaks against the physics. The first thing to be built is smaller: a jar of mud, measured.'],
              ['How long a panel would take', `About ${Math.round(t.hands / 60)} hours of work for one panel, estimated, in ${STEPS.length} steps.`],
            ].map(([k, v]) => (
              <div key={k} className="min-w-0 py-4" style={{ borderBottom: '1px solid #e5e7eb' }}>
                <dt style={{ ...mono, color: INK }}>{k}</dt>
                <dd style={{ margin: '6px 0 0', lineHeight: 1.55, color: '#374151', maxWidth: '60ch' }}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {/* Level two: the engineering study */}
      <header id="study" style={{ padding: '56px 24px 28px', scrollMarginTop: 90 }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', borderTop: `2px solid ${INK}`, paddingTop: 20 }}>
          <p style={{ ...mono, color: INK, margin: 0 }}>The engineering study | drawings MS-CAL-001 to 004</p>
          <h2 style={{ fontSize: 'clamp(2rem, 4.6vw, 3.8rem)', lineHeight: 1, letterSpacing: '-0.03em', fontWeight: 500, margin: '10px 0 16px', maxWidth: '16ch' }}>How we would build a panel.</h2>
          <p style={{ maxWidth: 720, lineHeight: 1.55, margin: 0, color: '#374151' }}>
            For a reader who wants the detail: one panel taken apart and put together in {STEPS.length} steps, what the whole object would take to make, then the drawings, the numbers they rest
            on, and the design run through a year.
          </p>

          {/* Two forms on one page: say which is which before the reader meets them */}
          <div className="mt-8 grid min-w-0 gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="min-w-0" style={{ border: `1px solid ${INK}`, borderRadius: 16, padding: 18 }}>
              <p style={{ ...mono, margin: 0 }}>Two designs are on this page</p>
              <ul style={{ margin: '10px 0 0', padding: 0, listStyle: 'none', lineHeight: 1.55, color: '#374151' }}>
                <li>
                  <strong style={{ color: INK, fontWeight: 500 }}>Now: hanging panels in a ring</strong> (December 2026), sections{' '}
                  <a href="#parts" style={{ color: INK, textDecoration: 'underline' }}>01 to 04</a>.
                </li>
                <li style={{ marginTop: 6 }}>
                  <strong style={{ color: INK, fontWeight: 500 }}>Before: one freestanding object</strong>, thirty-six panels on each face (September 2026), the drawings MS-CAL-001 to 004 and their numbers, sections{' '}
                  <a href="#drawings" style={{ color: INK, textDecoration: 'underline' }}>06 to 08</a>.
                </li>
              </ul>
              <p style={{ margin: '10px 0 0', lineHeight: 1.55, color: '#374151' }}>
                Both stay public, with the checks that show where each breaks against the physics. The first thing to be built is smaller than either: a jar of mud, measured, in the
                fellowship year.
              </p>
            </div>
            <a
              href="#checks"
              className="min-w-0"
              style={{ display: 'block', background: ACID, color: '#000', borderRadius: 16, padding: 18, textDecoration: 'none' }}
            >
              <span style={{ ...mono, display: 'block' }}>Design checks</span>
              <span style={{ display: 'block', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', letterSpacing: '-0.02em', lineHeight: 1.05, margin: '8px 0 0' }}>
                {flagged} of {analysis.checks.length} figures flagged
              </span>
              <span style={{ display: 'block', lineHeight: 1.5, margin: '8px 0 0' }}>
                The design sheet&apos;s own claims, tested against published cells before building. See them ↓
              </span>
            </a>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1240, margin: '0 auto', padding: '24px 24px 96px', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 72 }}>
        <Section id="parts" n="01" title="Take it apart" lead="Pull the slider to separate the layers, cut the panel in half, and click any part or number. From the outside in: glass coil, outer pane, frame, mud with the anode in it, green water with the cathode near its surface, inner pane, and the film that catches a projection.">
          <Explorer />
        </Section>

        <Section id="build" n="02" title="Put it together" lead="The same panel in the order it would be made. Each step highlights the parts it adds and lists what it needs, what to do, and the check that says it is done, with how far that check can be trusted.">
          <BuildSequence />
        </Section>

        <Section id="whole" n="03" title="Join seventy-two" lead="Two ways to join the seventy-two panels. The standing calendar is one object you can walk round: a lit grid of culture over mud on an open steel stand. The ring hangs them in a circle, each carrying a projection of its own five days. Click a panel to step up to it.">
          <Whole panels={twin.panels} today={today} />
        </Section>

        <Section id="needs" n="04" title="What it takes" lead="One panel, then seventy-two: time and parts here, with the lists of materials, tools, rooms, people and safety under them.">
          <Requirements />
        </Section>

        <Section id="open" n="05" title="Before anything is cut" lead="Working out the build showed what nobody has yet decided or checked: how heavy a panel is, what the glass must be, how little power it gives. These are open, not solved. Open one to see why it matters.">
          <OpenQuestions />
        </Section>

        <Section
          id="drawings"
          n="06"
          title="The drawings"
          lead={
            <>
              Nothing here is hand-drawn: each sheet is generated from a written description of the object (equipment, instruments, pipes, states), checked first against the drawing standard ISA-5.1 and the object&apos;s own geometry. The
              buttons under a sheet light one state or switch to the blueprint version; the arrow downloads the drawing as shown.{' '}
              <a href={DOC_URL} target="_blank" rel="noreferrer" style={{ color: INK, textDecoration: 'underline' }}>
                How the sheets work
              </a>{' '}
              |{' '}
              <a href="#parameters" style={{ color: INK, textDecoration: 'underline' }}>
                The numbers behind them
              </a>
            </>
          }
        >
          <div role="group" aria-label="Show the drawings on" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 4 }}>
            <span style={{ ...mono, color: INK }}>Show the drawings on</span>
            {([['classic', 'Paper'], ['blueprint', 'Dark plate']] as [TwinTheme, string][]).map(([t, label]) => (
              <button key={t} type="button" aria-pressed={theme === t} onClick={() => setTheme(t)} style={{ ...mono, minHeight: 44, padding: '0 16px', borderRadius: 999, border: `1px solid ${INK}`, background: theme === t ? ACID : '#fff', color: INK, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {label}
              </button>
            ))}
          </div>

          <Sheet id="panel-layout" drawing={twin.title.drawing} title="Panel layout: both faces" blurb="The object from both sides: thirty-six panels per face, the culture loop, the bus rails and the crossover through the plinth head. Click a panel to open its own sheet below." lint={lint.twin}>
            <CalendarTwinSheet key={theme} spec={twin} initialState="today" theme={theme} onSelectPanel={openPanel} />
          </Sheet>

          {/* The other three sheets stay shut; a link to one, or a click on a panel above, opens it. */}
          <FoldList className="mt-7">
            <FoldedSheet id="system-diagram" drawing={arrayPid.title.drawing} title="System diagram: water and power" gist="Reservoir, pump and the seventy-two-panel loop, and the cells onto the bus." blurb="Reservoir, pump and the seventy-two-panel loop, the return and drain, and the cells onto the bus, with the instrument loops and the interlocks." lint={lint.array}>
              <PidSheet key={theme} spec={arrayPid} theme={theme} />
            </FoldedSheet>

            <FoldedSheet id="panel-diagram" drawing={panelSheet.title.drawing} title={`One panel’s diagram: #${panel.n} ${panel.nameEn}`} gist="One panel as a process. Seventy-two of these exist; pick one." blurb="One panel as a process: the anode chamber, the membrane, the culture window and cathode, the light and the day strip. Seventy-two of these exist; pick one." lint={lint.panel}>
              <div role="group" aria-label="Choose a panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 4, margin: '0 0 16px', maxHeight: 180, overflowY: 'auto', border: `1px solid ${INK}`, padding: 8 }}>
                {twin.panels.map((p) => {
                  const on = p.id === panel.id;
                  return (
                    <button key={p.id} type="button" aria-pressed={on} onClick={() => setPanel(p)} title={`${p.tag} · ${p.nameEn} · ${p.solarTerm}`} style={{ ...mono, fontSize: 10, textAlign: 'left', padding: '5px 7px', cursor: 'pointer', background: on ? ACID : 'transparent', color: INK, border: `1px solid ${on ? INK : '#d1d5db'}`, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      #{String(p.n).padStart(2, '0')} {p.nameEn}
                    </button>
                  );
                })}
              </div>
              <PidSheet key={panelSheet.id + theme} spec={panelSheet} theme={theme} />
            </FoldedSheet>

            <FoldedSheet id="venue-plan" drawing={venue.title.drawing} title="Venue plan" gist="Footprint and clearances on a venue floor, a section through the plinth, and the datasheet block." blurb="Footprint, viewing and service clearances on a venue floor, a section through the plinth, and the datasheet block, each row carrying the basis of its number." lint={lint.venue}>
              <VenuePlanSheet key={theme} spec={venue} theme={theme} />
            </FoldedSheet>
          </FoldList>
        </Section>

        <Section id="parameters" n="07" title="The numbers" lead={`Every figure the drawings rest on, with where it comes from, in ${twin.parameters.length} groups. Nothing has been measured: each row says whether its number is a design choice, taken from published work, or an estimate.`}>
          <div style={{ background: dark ? plate.plateBottom : 'transparent', padding: dark ? 16 : 0, borderRadius: dark ? 14 : 0 }}>
            <ParametersTable fold sections={twin.parameters} theme={theme} caption="parameters · installation design basis · MS-CAL-001 / 004" />
          </div>
        </Section>

        <Section id="through-a-year" n="08" title="Through a year" lead="The design run through a year at five places, and its claims checked against published cells.">
          <div style={{ background: dark ? plate.plateBottom : 'transparent', color: plate.ink, padding: dark ? 16 : 0, borderRadius: dark ? 14 : 0 }}>
            <YearSection fold analysis={analysis} theme={theme} />
          </div>
        </Section>

        <Section id="versions" n="09" title="Earlier designs" lead={`The panel, version by version: ${PANEL_VERSIONS.length} ways we have drawn it, from one panel to a hall of 72. Each opens as a model you can turn.`}>
          <ul className="flex snap-x gap-4 overflow-x-auto" style={{ listStyle: 'none', margin: 0, padding: '0 0 12px' }} aria-label="Versions of the panel">
            {PANEL_VERSIONS.map((v) => (
              <li key={v.img} className="w-[240px] shrink-0 snap-start md:w-[280px]">
                <Link href={v.href} className="group block" style={{ color: INK, textDecoration: 'none' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/models/${v.img}.jpg`} alt={v.alt} width={560} height={560} loading="lazy" decoding="async" className="aspect-square h-auto w-full object-cover" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16 }} />
                  <p style={{ margin: '12px 0 0', fontSize: 17, letterSpacing: '-0.01em', lineHeight: 1.25 }} className="underline-offset-4 group-hover:underline">
                    {v.name}
                  </p>
                  <p style={{ margin: '4px 0 0', color: '#374151', lineHeight: 1.45, fontSize: 14 }}>{v.note}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      </main>
      </div>
    </div>
  );
}
