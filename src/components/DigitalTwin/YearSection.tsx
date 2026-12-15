'use client';

/**
 * The design run through a year: array power and algal growth in each of the
 * 72 microseasons, at one of four places, in a conditioned room or an
 * unheated hall, with every uncertain figure drawn from its range. Under it,
 * the design's own claims checked by arithmetic and against published cells.
 * Numbers arrive from the server (src/app/twin/page.tsx).
 */
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { useState } from 'react';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { BandChart, SEASON_TICKS } from '@/components/Analysis/charts';
import { OBS_CHART, PLATE_CHART } from '@/components/Analysis/theme';
import { microseasons } from '@/data/microseasons';
import type { CalendarYear, DesignCheck, Venue } from '@/lib/bio/models';
import { CALENDAR_DESIGN, CALENDAR_PRIORS, RECORD_POWER_DENSITY } from '@/lib/bio/priors';
import { MONO_CSS, PALETTES, type Palette, type TwinTheme } from '@/lib/twin/blueprint';

// The palette in use. YearSection sets it before anything below it draws, so the section follows the page's paper or dark plate.
let B: Palette = PALETTES.blueprint;

export interface TwinAnalysis {
  places: { key: string; name: string; site: string; mine: boolean; station: string; stationKm: number; thinnestYears: number; years: Record<Venue, CalendarYear> }[];
  span: [number, number];
  checks: DesignCheck[];
}

const mono: React.CSSProperties = { fontFamily: MONO_CSS, letterSpacing: '.08em' };
const eyebrow = (): React.CSSProperties => ({ ...mono, fontSize: '.625rem', textTransform: 'uppercase', letterSpacing: '.18em', color: B.muted, margin: 0 });
const body = (): React.CSSProperties => ({ fontSize: '.85rem', lineHeight: 1.55, color: B.ink, margin: 0, maxWidth: 760 });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const koLabel = (i: number) => `Kō ${i + 1} | ${microseasons[i].startDate.day} ${MONTHS[microseasons[i].startDate.month - 1]}`;
const VENUES: [Venue, string, string][] = [
  ['gallery', 'Conditioned room', 'Held at 18 to 26 °C, as the parameters sheet asks. The weather outside does not reach the culture.'],
  ['hall', 'Unheated hall', 'The culture follows the outdoor mean of each microseason, up to 5 °C warmer. An assumption: no hall has been measured.'],
];

function Toggle<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([k, text]) => (
        <button
          key={k}
          type="button"
          aria-pressed={value === k}
          onClick={() => onChange(k)}
          style={{
            ...mono,
            fontSize: '.7rem',
            textTransform: 'uppercase',
            minHeight: 44,
            padding: '0 16px',
            borderRadius: 999,
            border: `1px solid ${value === k ? B.hi : B.border}`,
            background: value === k ? B.hi : 'transparent',
            color: value === k ? B.plateBottom : B.ink,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** Three ranges on one logarithmic ruler of watts: what the model gives, what the sheet claims, and the best cell ever published. */
function PowerRuler({ model }: { model: { p05: number; p50: number; p95: number } }) {
  const W = 720;
  const L = 16;
  const R = 16;
  const lo = 0.01;
  const hi = 30;
  const x = (w: number) => L + ((Math.log10(Math.max(w, lo)) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * (W - L - R);
  const record = RECORD_POWER_DENSITY * CALENDAR_DESIGN.anodeAreaM2 * CALENDAR_DESIGN.cells;
  const rows: { label: string; a: number; b: number; solid: boolean }[] = [
    { label: `This model, mean over the year: ${model.p05.toFixed(2)} to ${model.p95.toFixed(2)} W`, a: model.p05, b: model.p95, solid: true },
    { label: `Parameters sheet: ${CALENDAR_DESIGN.arrayPowerW[0]} to ${CALENDAR_DESIGN.arrayPowerW[1]} W`, a: CALENDAR_DESIGN.arrayPowerW[0], b: CALENDAR_DESIGN.arrayPowerW[1], solid: false },
    { label: `Best cell ever published, at this anode area: ${record.toFixed(1)} W`, a: record, b: record, solid: false },
  ];
  return (
    <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Array power on a logarithmic ruler. Scrolls sideways on a narrow screen.">
      <svg
        viewBox={`0 0 ${W} 170`}
        className="w-full min-w-[640px]"
        role="img"
        aria-label={`Array power on a logarithmic scale from 0.01 to 30 watts. This model: ${model.p05.toFixed(2)} to ${model.p95.toFixed(2)} watts. Parameters sheet: ${CALENDAR_DESIGN.arrayPowerW[0]} to ${CALENDAR_DESIGN.arrayPowerW[1]} watts. Best published cell at this anode area: ${record.toFixed(1)} watts.`}
      >
        {rows.map((r, i) => {
          const y = 24 + i * 38;
          const w = Math.max(6, x(r.b) - x(r.a));
          const right = x(r.a) > W / 2;
          return (
            <g key={r.label}>
              <rect x={x(r.a) - (r.a === r.b ? 3 : 0)} y={y} width={w} height={12} rx={4} fill={r.solid ? B.hi : 'transparent'} stroke={B.hi} strokeWidth={r.solid ? 0 : 1.5} strokeDasharray={r.solid ? undefined : '4 3'} />
              <text x={right ? x(r.b) + (r.a === r.b ? 3 : 0) : x(r.a)} y={y - 7} textAnchor={right ? 'end' : 'start'} fontSize={11} fill={B.ink} style={{ fontFamily: MONO_CSS, letterSpacing: '.04em' }}>
                {r.label}
              </text>
            </g>
          );
        })}
        <line x1={L} x2={W - R} y1={138} y2={138} stroke={B.muted} strokeWidth={1} />
        {[0.01, 0.1, 1, 10].map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={134} y2={142} stroke={B.muted} strokeWidth={1} />
            <text x={x(t)} y={158} textAnchor={t === 0.01 ? 'start' : 'middle'} fontSize={11} fill={B.muted} style={{ fontFamily: MONO_CSS }}>
              {t} W
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

const VERDICT = (): Record<DesignCheck['verdict'], { mark: string; ink: string }> => ({
  holds: { mark: '✓', ink: B.hi },
  fails: { mark: '!', ink: B.live },
  open: { mark: '?', ink: B.muted },
});

/**
 * `fold` keeps the headline figures and the charts in view and shuts the rest:
 * the list of unknowns, and the working under each design check (its verdict
 * and the claim it tests stay in view).
 */
export function YearSection({ analysis, theme = 'blueprint', fold = false }: { analysis: TwinAnalysis; theme?: TwinTheme; fold?: boolean }) {
  B = PALETTES[theme] ?? PALETTES.blueprint;
  const chart = theme === 'classic' ? OBS_CHART : PLATE_CHART;
  const [place, setPlace] = useState(analysis.places[0].key);
  const [venue, setVenue] = useState<Venue>('gallery');
  const p = analysis.places.find((x) => x.key === place) ?? analysis.places[0];
  const y = p.years[venue];
  const [lo, hi] = CALENDAR_DESIGN.cultureWindowC;
  const drivers = y.drivers.filter((d) => Math.abs(d.rho) >= 0.1).slice(0, 4);
  const pct = (v: number) => (v * 100 < 1 ? (v * 100).toFixed(2) : (v * 100).toFixed(1));

  const driverList = (
    <>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
        {drivers.map((d) => {
          const prior = CALENDAR_PRIORS.find((x) => x.id === d.id);
          return (
            <li key={d.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 4 }}>
              <span style={{ fontSize: '.8rem', color: B.ink }}>
                {prior?.label ?? d.id}
                <span style={{ ...mono, fontSize: '.7rem', color: B.muted }}> · rank correlation {d.rho > 0 ? '+' : '−'}{Math.abs(d.rho).toFixed(2)}</span>
              </span>
              <span aria-hidden style={{ display: 'block', height: 8, borderRadius: 4, background: 'rgba(226,240,248,.12)' }}>
                <span style={{ display: 'block', height: 8, borderRadius: 4, width: `${Math.abs(d.rho) * 100}%`, background: B.hi }} />
              </span>
            </li>
          );
        })}
      </ul>
      <p style={{ ...body(), color: B.muted, marginTop: 10 }}>
        How closely the yearly mean power follows each uncertain figure across the runs. A minus means more of it gives less power.
      </p>
    </>
  );

  return (
    <section aria-labelledby="year" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 20 }}>
      <div>
        <p style={eyebrow()}>the design through a year · model · not measured</p>
        <h2 id="year" style={{ ...mono, fontSize: '1.15rem', fontWeight: 600, color: B.hi, margin: '6px 0 8px' }}>
          What the array would give, microseason by microseason
        </h2>
        <p style={body()}>
          The parameters above are single figures. Here the uncertain ones are ranges read from published cells and cultures, the design is
          run {y.n.toLocaleString('en')} times with a fresh draw from every range, and the answer is given as the band nine runs in ten fall
          in. Pick a place and the kind of room it stands in.{' '}
          <Link href="/methodology#calendar" style={{ color: B.hi, textDecoration: 'underline' }}>
            Method, ranges and sources
          </Link>
        </p>
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        <Toggle label="Place" options={analysis.places.map((x) => [x.key, x.mine ? `${x.name} · mine site` : x.name])} value={place} onChange={setPlace} />
        <Toggle label="Room" options={VENUES.map(([k, t]) => [k, t])} value={venue} onChange={setVenue} />
        <p style={{ ...body(), color: B.muted }} aria-live="polite">
          {VENUES.find((v) => v[0] === venue)?.[2]}
          {venue === 'hall' &&
            ` Outdoor means: ${p.station} station, ${p.stationKm} km from the site, ${analysis.span[0]} to ${analysis.span[1]}${p.thinnestYears < 20 ? `; some microseasons rest on as few as ${p.thinnestYears} years of record` : ''}.`}
          {venue === 'gallery' && ' The place makes no difference in a conditioned room.'}
        </p>
      </div>

      <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 1, background: B.border, border: `1px solid ${B.border}`, margin: 0 }}>
        {(
          [
            ['Array power, mean over the year', `${y.power.p50.toFixed(2)} W`, `${y.power.p05.toFixed(2)} to ${y.power.p95.toFixed(2)} W. The sheet carries ${CALENDAR_DESIGN.arrayPowerW[0]} to ${CALENDAR_DESIGN.arrayPowerW[1]} W.`],
            ['Share of the 60 W draw returned', `${pct(y.returned.p50)} %`, `${pct(y.returned.p05)} to ${pct(y.returned.p95)} %, after the converter.`],
            ['Algal growth, share of its best', `${Math.round(y.growth.p50 * 100)} %`, `${Math.round(y.growth.p05 * 100)} to ${Math.round(y.growth.p95 * 100)} %, from temperature alone.`],
            [`Culture inside ${lo} to ${hi} °C`, `${y.inWindowCentral} of 72`, 'Microseasons, at the middle of every range.'],
          ] as [string, string, string][]
        ).map(([k, v, note]) => (
          <div key={k} style={{ background: B.plateBottom, padding: '14px 16px' }}>
            <dt style={eyebrow()}>{k}</dt>
            <dd style={{ ...mono, fontSize: '1.3rem', color: B.hi, margin: '8px 0 6px', fontVariantNumeric: 'tabular-nums' }}>{v}</dd>
            <dd style={{ fontSize: '.8rem', lineHeight: 1.5, color: B.ink, margin: 0 }}>{note}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h3 style={{ ...eyebrow(), marginBottom: 10 }}>Array power, the sheet&apos;s figure and the published record</h3>
        <PowerRuler model={y.power} />
      </div>

      <div>
        <h3 style={{ ...eyebrow(), marginBottom: 10 }}>Array power through the 72 microseasons · {p.name} · {VENUES.find((v) => v[0] === venue)?.[1]}</h3>
        <BandChart
          theme={chart}
          unit="W"
          points={y.kos.map((k, i) => ({ label: koLabel(i), lo: k.power?.p05 ?? null, mid: k.power?.p50 ?? null, hi: k.power?.p95 ?? null }))}
          ticks={SEASON_TICKS}
          ariaLabel={`Modelled array power in watts through the 72 microseasons at ${p.name}, ${venue === 'gallery' ? 'in a conditioned room' : 'in an unheated hall'}, with its 5% to 95% range. Yearly mean ${y.power.p50.toFixed(2)} watts.`}
        />
      </div>

      <div>
        <h3 style={{ ...eyebrow(), marginBottom: 10 }}>Algal growth as a share of its best · temperature only</h3>
        <BandChart
          theme={chart}
          unit="share of best growth"
          yMax={1}
          height={180}
          points={y.kos.map((k, i) => ({ label: koLabel(i), lo: k.growth?.p05 ?? null, mid: k.growth?.p50 ?? null, hi: k.growth?.p95 ?? null }))}
          ticks={SEASON_TICKS}
          ariaLabel={`Modelled growth of the algae as a share of their best through the 72 microseasons at ${p.name}, ${venue === 'gallery' ? 'in a conditioned room' : 'in an unheated hall'}, with its 5% to 95% range.`}
        />
      </div>

      {fold ? (
        <Fold title={<span style={{ ...eyebrow(), display: 'block', color: B.ink }}>Which unknown moves the answer</span>} note="Measure in this order">
          {driverList}
        </Fold>
      ) : (
        <div>
          <h3 style={{ ...eyebrow(), marginBottom: 10 }}>Which unknown moves the answer · measure in this order</h3>
          {driverList}
        </div>
      )}

      <div>
        <h3 id="checks" className="scroll-mt-24" style={{ ...eyebrow(), marginBottom: 10 }}>Design checks · the sheet&apos;s own figures, tested</h3>
        {fold ? (
          <FoldList>
            {analysis.checks.map((c) => (
              <Fold
                key={c.id}
                title={
                  <>
                    <span style={{ ...mono, display: 'block', fontSize: '.7rem', textTransform: 'uppercase', color: VERDICT()[c.verdict].ink }}>
                      <span aria-hidden>{VERDICT()[c.verdict].mark} </span>
                      {c.label}
                    </span>
                    <span style={{ display: 'block', fontSize: '.85rem', fontWeight: 400, letterSpacing: 0, color: B.hi, marginTop: 4 }}>{c.claim}</span>
                  </>
                }
              >
                <p style={{ fontSize: '.8rem', lineHeight: 1.5, color: B.ink, margin: 0, maxWidth: 760 }}>{c.finding}</p>
              </Fold>
            ))}
          </FoldList>
        ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 1, background: B.border, border: `1px solid ${B.border}` }}>
          {analysis.checks.map((c) => (
            <li key={c.id} style={{ background: B.plateBottom, padding: '14px 16px', display: 'grid', gap: 6 }}>
              <span style={{ ...mono, fontSize: '.7rem', textTransform: 'uppercase', color: VERDICT()[c.verdict].ink }}>
                <span aria-hidden>{VERDICT()[c.verdict].mark} </span>
                {c.label}
              </span>
              <span style={{ fontSize: '.85rem', color: B.hi }}>{c.claim}</span>
              <span style={{ fontSize: '.8rem', lineHeight: 1.5, color: B.ink }}>{c.finding}</span>
            </li>
          ))}
        </ul>
        )}
      </div>
    </section>
  );
}
