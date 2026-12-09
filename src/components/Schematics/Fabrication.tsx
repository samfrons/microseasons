'use client';

/**
 * The build, as something to explore: take one panel apart, then put it
 * together step by step, each step written like a protocol (what you need,
 * what you do, how you know it is done), then what the whole object takes,
 * and what is still unsettled. White paper, black ink, one acid accent for the live
 * thing, as on the classic P&ID sheets below it.
 */
import dynamic from 'next/dynamic';
import ModelFrame from '@/components/Model/ModelFrame';
import { MONOLITH, envelopeOf } from '@/lib/twin/build-calendar';
import type { CalendarPanel } from '@/lib/twin/spec';
import { HALL } from '@/lib/hall';
import { observatory, placeKeys, type PlaceKey } from '@/lib/observatory';
import { BASE, SCREEN, SEDIMENTS, bandLitres, strata } from '@/lib/strata';
import { areas } from '@/lib/scales';
import { RING_VIEWS, pictureFiles, ringPanels, type RingView } from '@/lib/ring';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { MONO_FONT } from '@/lib/twin/blueprint';
import { ANODE_COVER, ELECTRODE_M2, MUD_L, OPEN_QUESTIONS, PANEL, PARTS, PHASES, STEPS, WATER_L, allTools, buildTime, orderFor, panelMassKg, part, partsAt, stepOf } from '@/lib/twin/fabrication';

// The same chunks, fetched early by ModelFrame when the page is idle.
const loadPanel = () => import('./PanelModel');
const loadMonolith = () => import('./MonolithModel');
const loadRing = () => import('./RingModel');
const PanelModel = dynamic(() => import('./PanelModel'), { ssr: false });
const MonolithModel = dynamic(() => import('./MonolithModel'), { ssr: false });
const RingModel = dynamic(() => import('./RingModel'), { ssr: false });
const StrataModel = dynamic(() => import('./StrataModel'), { ssr: false });
// Earlier versions of the contour idea, kept so they can be compared.
const StrataTouch = dynamic(() => import('./variants/StrataTouch'), { ssr: false });
const StrataPair = dynamic(() => import('./variants/StrataPair'), { ssr: false });
const StrataUpright = dynamic(() => import('./variants/StrataUpright'), { ssr: false });
const StrataTable = dynamic(() => import('./variants/StrataTable'), { ssr: false });

type Version = 'fabric' | 'touch' | 'below' | 'beside' | 'upright' | 'flat';
const VERSIONS: { key: Version; label: string; size: string; about: string }[] = [
  { key: 'fabric', label: 'Oak base, fabric screen', size: '', about: '' },
  { key: 'touch', label: 'Oak base, touch screen', size: '550 × 860 × 70 mm', about: 'The same panel with a small touch display on the glass in place of the hung fabric. Replaced because a projection onto cloth suits the piece better than a screen.' },
  { key: 'below', label: 'Pair, oak below', size: 'glass 550 × 860, oak 550 × 550, both 70 mm deep', about: 'A separate oak section, as wide as the glass panel, strapped under it. Replaced because the oak should be part of the panel, not a second one.' },
  { key: 'beside', label: 'Pair, oak beside', size: 'glass 550 × 860, oak 860 × 860, both 70 mm deep', about: 'A separate oak section, as tall as the glass panel, hung next to it. Replaced for the same reason, and because it was too big.' },
  { key: 'upright', label: 'Upright oak panel', size: '1300 × 1300 × 70 mm', about: 'The contour face on its own as one large hanging panel, with no glass panel. About 130 kg filled by a rough count.' },
  { key: 'flat', label: 'Contour table', size: '1300 × 1300 × 860 mm', about: 'The first version: the cabinet laid flat as a table, mud under a sheet of water under glass. The only one where the channels lie level, as a cell of this kind wants.' },
];
const CELLS: Record<Version, [number, number] | null> = { fabric: null, touch: null, below: [49, 49], beside: [80, 80], upright: [84, 84], flat: [84, 84] };

export const INK = '#111827';
/** The one accent: a fill behind ink, never a text colour. */
export const ACID = '#dfff3d';
const RULE = '#d1d5db';
const MUTED = '#6b7280';
export const mono: CSSProperties = { fontFamily: MONO_FONT, letterSpacing: '.1em', textTransform: 'uppercase', fontSize: 11 };
const PANELS = 72;

/** 40 min, 4 h, 14 days. */
export function span(minutes: number): string {
  if (minutes < 90) return `${minutes} min`;
  if (minutes < 36 * 60) return `${+(minutes / 60).toFixed(1)} h`;
  return `${Math.round(minutes / 1440)} days`;
}

const BASIS: Record<string, string> = { design: 'Design value', literature: 'From the literature', vendor: 'From a catalogue', assumed: 'Assumed, untested', measured: 'Measured' };

function Basis({ b }: { b: string }) {
  const weak = b === 'assumed';
  return (
    <span style={{ ...mono, fontSize: 10, padding: '2px 7px', border: `1px ${weak ? 'dashed' : 'solid'} ${INK}`, whiteSpace: 'nowrap' }} title={BASIS[b]}>
      {BASIS[b]}
    </span>
  );
}

function Btn({ on, children, ...rest }: { on?: boolean; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} aria-pressed={on} style={{ ...mono, padding: '7px 12px', border: `1px solid ${INK}`, borderRadius: 999, background: on ? ACID : '#fff', color: INK, cursor: rest.disabled ? 'default' : 'pointer', opacity: rest.disabled ? 0.35 : 1 }}>
      {children}
    </button>
  );
}

export function Section({ id, n, title, lead, children }: { id: string; n: string; title: string; lead: ReactNode; children: ReactNode }) {
  return (
    <section id={id} style={{ borderTop: `2px solid ${INK}`, paddingTop: 20, scrollMarginTop: 90 }}>
      <p style={{ ...mono, color: INK, margin: 0 }}>{n}</p>
      <h2 style={{ fontSize: 'clamp(1.6rem, 3.2vw, 2.6rem)', lineHeight: 1.05, letterSpacing: '-0.02em', fontWeight: 500, margin: '8px 0 10px' }}>{title}</h2>
      <p style={{ maxWidth: 720, lineHeight: 1.55, margin: '0 0 28px', color: '#374151' }}>{lead}</p>
      {children}
    </section>
  );
}

export const stage: CSSProperties = { position: 'relative', width: '100%', border: '1px solid #e5e7eb', borderRadius: 14, overflow: 'hidden', background: 'radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f1f2ee 70%, #e6e8e2 100%)', aspectRatio: '1 / 1', minHeight: 320 };

/* ── the whole object ─────────────────────────────────────────────── */

const VIEW_LABEL: Record<RingView, string> = { both: 'Satellite over microscope', satellite: 'Satellite', microscope: 'Microscope', living: 'Living panel' };
const PLACES: readonly PlaceKey[] = placeKeys;
const dayMonth = (iso: string) => `${+iso.slice(8, 10)}.${+iso.slice(5, 7)}.`;
const chip = (kind: 'Measured' | 'Illustration'): CSSProperties => ({ ...mono, fontSize: 9, padding: '2px 7px', borderRadius: 999, border: `1px solid ${INK}`, background: kind === 'Measured' ? INK : '#fff', color: kind === 'Measured' ? '#fff' : INK, marginLeft: 8, verticalAlign: 'middle' });

export function Whole({ panels, today }: { panels: CalendarPanel[]; today: CalendarPanel }) {
  const [form, setForm] = useState<'ring' | 'monolith' | 'table'>('ring');
  const [band, setBand] = useState<number | null>(null);
  const [view, setView] = useState<RingView>('both');
  const [place, setPlace] = useState<PlaceKey>('berlin');
  const [sel, setSel] = useState<number | null>(null);
  const ring = useMemo(() => ringPanels(place), [place]);
  const [version, setVersion] = useState<Version>('fabric');
  const now = version === 'fabric';
  const ground = useMemo(() => (CELLS[version] ? strata(place, ...CELLS[version]!) : strata(place)), [place, version]);
  const face = useMemo(() => {
    const t = ring[today.n - 1];
    return {
      kicker: `Panel ${today.n} of ${panels.length} | ${observatory.places[place].name}`,
      title: today.nameEn,
      rows: [
        ['Days', `${dayMonth(t.from)} to ${dayMonth(t.to)}`],
        ['Satellite', t.ndvi !== null ? `NDVI ${t.ndvi.toFixed(2)}, ${t.clear} clear` : 'no clear pass'],
        band !== null ? ['Sediment', `${SEDIMENTS[band].name}, ${Math.round(ground.range[band][0])} to ${Math.round(ground.range[band][1])} m`] : ['Sediments', `${SEDIMENTS.length} channels`],
        ['Voltage', 'not built: no reading'],
      ] as [string, string][],
      foot: 'Projection | figures from the satellite record',
    };
  }, [ring, today, panels.length, place, band, ground]);
  const pictures = useMemo(() => pictureFiles(place), [place]);
  const tints = useMemo(() => panels.map((p) => p.tint), [panels]);
  const p = sel ? panels[sel - 1] : null;
  const r = sel ? ring[sel - 1] : null;
  const env = envelopeOf();
  const seen = ring.filter((x) => x.clear > 0).length;

  return (
    <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-6">
      <div className="col-span-12 min-w-0 lg:col-span-7">
        <div style={{ ...stage, aspectRatio: '1 / 1', background: form === 'ring' ? '#070807' : stage.background, borderColor: form === 'ring' ? '#070807' : '#e5e7eb' }}>
          {form === 'ring' ? (
            <ModelFrame key="ring" preload={loadRing} poster="/images/models/ring.jpg" alt="Seventy-two glass panels hung in a ring, each showing a satellite picture above a microscope view" style={{ position: 'absolute', inset: 0 }}>
              {(api) => <RingModel {...api} place={place} panels={ring} pictures={pictures} tints={tints} view={view} today={today.n} selected={sel} onSelect={setSel} />}
            </ModelFrame>
          ) : form === 'table' ? (
            <ModelFrame key={`table-${version}`} poster={`/images/models/table${now ? '' : `-${version}`}.jpg`} alt="A hanging glass panel of green culture whose base is dark oak cut into contour channels of different sediments, with a small fabric projection screen hung in front of the glass" style={{ position: 'absolute', inset: 0 }}>
              {(api) =>
                version === 'fabric' ? <StrataModel {...api} strata={ground} screen={face} selected={band} onSelect={setBand} />
                : version === 'touch' ? <StrataTouch {...api} strata={ground} screen={face} selected={band} onSelect={setBand} />
                : version === 'below' || version === 'beside' ? <StrataPair {...api} strata={ground} pair={version} selected={band} onSelect={setBand} />
                : version === 'upright' ? <StrataUpright {...api} strata={ground} selected={band} onSelect={setBand} />
                : <StrataTable {...api} strata={ground} selected={band} onSelect={setBand} />
              }
            </ModelFrame>
          ) : (
            <ModelFrame key="monolith" preload={loadMonolith} poster="/images/models/monolith.jpg" alt="Seventy-two panels in an oak frame on a plinth, joined by a glass tube" style={{ position: 'absolute', inset: 0 }}>
              {(api) => <MonolithModel {...api} panels={panels} today={today.n} selected={sel} onSelect={setSel} />}
            </ModelFrame>
          )}
          <span style={{ ...mono, position: 'absolute', left: 10, top: 10, background: '#fff', padding: '3px 8px', border: `1px solid ${INK}`, borderRadius: 999 }}>
            {form === 'ring' ? `Concept model | not built | ring ${HALL.radius * 2} m across, ${panels.length} panels of ${Math.round(HALL.panelW * 100)} × ${Math.round(HALL.panelH * 100)} cm` : form === 'table' ? `${now ? 'Variation' : 'Earlier version'} | not built | ${now ? `${PANEL.w} × ${PANEL.h} × ${PANEL.d} mm, oak base ${BASE.h} mm` : VERSIONS.find((v) => v.key === version)!.size} | ground of ${observatory.places[place].name}, ${areas[place].km} km across` : `Design model | not built | ${env.wMm} × ${env.hMm} × ${env.dMm} mm`}
          </span>
          {sel && form === 'ring' && (
            <button onClick={() => setSel(null)} style={{ ...mono, position: 'absolute', left: 10, bottom: 10, background: '#fff', color: INK, padding: '5px 10px', border: `1px solid ${INK}`, borderRadius: 999, cursor: 'pointer' }}>
              Back to the ring
            </button>
          )}
          <span style={{ ...mono, position: 'absolute', right: 10, bottom: 10, color: form === 'ring' ? '#9ca3af' : MUTED, fontSize: 10 }}>Drag to turn | scroll to zoom | click a {form === 'table' ? 'channel' : 'panel'}</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 12 }}>
          {form === 'ring' && (
            <>
              <span style={{ ...mono, color: MUTED }}>On the glass</span>
              {RING_VIEWS.map((v) => (
                <Btn key={v} on={view === v} onClick={() => setView(v)}>
                  {VIEW_LABEL[v]}
                </Btn>
              ))}
            </>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 8 }}>
          {form !== 'monolith' && (
            <>
              <span style={{ ...mono, color: MUTED }}>Place</span>
              {PLACES.map((k) => (
                <Btn key={k} on={place === k} onClick={() => setPlace(k)}>
                  {observatory.places[k].name}
                </Btn>
              ))}
            </>
          )}
          <span style={{ flex: 1 }} />
          {([['ring', 'Ring'], ['monolith', 'Cabinet, as drawn'], ['table', 'Panel with oak base']] as const).map(([k, label]) => (
            <Btn key={k} on={form === k} onClick={() => { setForm(k); setSel(null); setBand(null); }}>
              {label}
            </Btn>
          ))}
        </div>
        {form === 'table' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 8 }}>
            <span style={{ ...mono, color: MUTED }}>Version</span>
            {VERSIONS.map((v, i) => (
              <Btn key={v.key} on={version === v.key} onClick={() => { setVersion(v.key); setBand(null); }}>
                {i === 0 ? `Now: ${v.label}` : v.label}
              </Btn>
            ))}
          </div>
        )}
      </div>

      <div className="col-span-12 min-w-0 lg:col-span-5">
        <div style={{ border: `1px solid ${(form === 'table' ? band !== null : p) ? INK : '#d1d5db'}`, borderRadius: 14, padding: 16, marginBottom: 16, minHeight: 148 }}>
          {form === 'table' ? (
            band !== null ? (
              <>
                <p style={{ ...mono, color: INK, margin: 0 }}>
                  Channel {band + 1} of {SEDIMENTS.length} | {Math.round(ground.range[band][0])} to {Math.round(ground.range[band][1])} m above sea level<span style={chip('Measured')}>Measured</span>
                </p>
                <p style={{ fontSize: '1.4rem', letterSpacing: '-0.02em', margin: '6px 0 4px' }}>{SEDIMENTS[band].name}</p>
                <p style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', margin: 0 }}>
                  From {SEDIMENTS[band].from}{version === 'fabric' || version === 'touch' ? ` | about ${bandLitres(ground, band).mud.toFixed(1)} L of sediment and ${bandLitres(ground, band).water.toFixed(1)} L of water` : ''}
                </p>
                <p style={{ margin: '10px 0 0', lineHeight: 1.45, color: '#374151' }}>
                  {SEDIMENTS[band].why}
                  <span style={chip('Illustration')}>Proposal</span>
                </p>
              </>
            ) : (
              <p style={{ margin: 0, color: MUTED }}>Click a channel to see which ground it stands for and which sediment it would hold.</p>
            )
          ) : p && r ? (
            <>
              <p style={{ ...mono, color: INK, margin: 0 }}>
                Panel {p.n} of {panels.length} | {p.solarTerm}
                {p.n === today.n ? ' | today' : ''}
              </p>
              <p style={{ fontSize: '1.4rem', letterSpacing: '-0.02em', margin: '6px 0 4px' }}>{p.nameEn}</p>
              <p style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', margin: 0 }}>
                {dayMonth(r.from)} to {dayMonth(r.to)} | {observatory.places[place].name}
              </p>
              {form === 'ring' && (
                <dl style={{ margin: '12px 0 0', display: 'grid', gap: 10 }}>
                  <div>
                    <dt style={mono}>
                      Satellite<span style={chip('Measured')}>Measured</span>
                    </dt>
                    <dd style={{ margin: '4px 0 0', lineHeight: 1.45, color: '#374151' }}>
                      Sentinel-2 passed {r.passes} {r.passes === 1 ? 'time' : 'times'} in these days and saw the ground {r.clear === 0 ? 'in none of them' : `${r.clear} ${r.clear === 1 ? 'time' : 'times'}`}
                      {r.ndvi !== null ? `; mean greenness (NDVI) ${r.ndvi.toFixed(2)}` : ''}. The picture on the glass is from {dayMonth(r.pictureDay)}, {r.pictureGapDays} days from the middle of this microseason{r.clear === 0 ? ', and is shown veiled because no pass here was clear' : ''}.
                    </dd>
                  </div>
                  <div>
                    <dt style={mono}>
                      Microscope<span style={chip('Illustration')}>Illustration</span>
                    </dt>
                    <dd style={{ margin: '4px 0 0', lineHeight: 1.45, color: '#374151' }}>
                      Drawn, not photographed: round green cells of the Chlorella kind, about as many as the greenness {r.greenMeasured ? 'measured in these days' : 'of the nearest clear look'} suggests. Whether a culture in a panel follows the land outside is the question the piece asks, not a result.
                    </dd>
                  </div>
                </dl>
              )}
            </>
          ) : (
            <p style={{ margin: 0, color: MUTED }}>Click a panel to step up to it and see which five days it stands for.</p>
          )}
        </div>
        {form === 'ring' ? (
          <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 16px', lineHeight: 1.45 }}>
            {[
              ['Ring', `${panels.length} panels hung from a ring ${HALL.radius * 2} m across, four arcs of eighteen with a gateway between seasons. Panels alternate between two radii so a person can pass between them.`],
              ['Panel', 'Two panes of glass about 7 cm apart: mud at the bottom with the anode buried in it, water and algae above with the cathode near the surface. No membrane; the mud itself keeps oxygen from the anode.'],
              ['On the glass', `Each panel can carry a projection of its own five days. Above: the site from orbit, 1.2 km across. Below: the culture as a microscope would show it. In ${observatory.places[place].name} the satellite saw the ground in ${seen} of 72 microseasons; the others are veiled.`],
              ['Coil', 'A glass coil on the outer face passes the culture three times across the light before it goes on to the next panel.'],
              ['Light', 'Backlight and projection are mains-fed. A cell of this kind gives microwatts to a few milliwatts.'],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'contents' }}>
                <dt style={{ ...mono, paddingTop: 3 }}>{k}</dt>
                <dd style={{ margin: 0, color: '#374151' }}>{v}</dd>
              </div>
            ))}
          </dl>
        ) : form === 'table' && !now ? (
          <div style={{ lineHeight: 1.5, color: '#374151' }}>
            <p style={{ ...mono, color: INK, margin: '0 0 6px' }}>Earlier version | kept to compare</p>
            <p style={{ margin: 0 }}>{VERSIONS.find((v) => v.key === version)!.about}</p>
            <p style={{ margin: '10px 0 0' }}>The ground and the five sediments are the same in every version; only the form changes. Sizes, weights and seals were never worked out for this one.</p>
          </div>
        ) : form === 'table' ? (
          <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 16px', lineHeight: 1.45 }}>
            {[
              ['Idea', `The hanging panel, same size, with its bottom ${BASE.h / 10} cm built as a dark oak cabinet. Where the plain panel has one bed of mud, this one has the ground around the site cut along its contours into five channels.`],
              ['Sediments', `One kind to a channel, lowest ground first: ${SEDIMENTS.map((x) => x.name.toLowerCase()).join(', ')}. Under the same water, light and temperature, the base becomes a comparison of grounds.`],
              ['Cell', 'Each channel has its own anode in its own sediment. Whether the channels open into the water above and share one cathode there, or are sealed with their own, is not decided: shared water is simpler and lets each anode be read against the same cathode, but the sediments would slowly mix.'],
              ['Screen', `Not a display: a piece of semi-rigid fabric, ${SCREEN.w / 10} × ${SCREEN.h / 10} cm and about ${Math.round(SCREEN.opacity * 100)}% opaque, stretched in a thin metal frame and hung on two wires ${SCREEN.off / 10} cm in front of the glass. A projector throws the panel's microseason, its days, what the satellite saw and the chosen channel onto it; the culture shows faintly through. The projector is mains-fed, and where it sits is not decided. The voltage line reads "not built" because there is nothing to read.`],
              ['Ground', `${observatory.places[place].name}: a strip through the middle of the ${areas[place].km} km square, ${Math.round(ground.lo)} to ${Math.round(ground.hi)} m above sea level. The bands are of equal area, so flat ground still gives five channels.`],
              ['Current', 'Each channel is one cell, read on its own. Expect about half a volt each and microwatts to a few milliwatts; which sediment gives most is what the table would show, not something known here.'],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'contents' }}>
                <dt style={{ ...mono, paddingTop: 3 }}>{k}</dt>
                <dd style={{ margin: 0, color: '#374151' }}>{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 16px', lineHeight: 1.45 }}>
            {[
              ['Panels', `${panels.length}: ${MONOLITH.cols * MONOLITH.rows} on each of two faces, ${MONOLITH.cols} across and ${MONOLITH.rows} up, read from the top left like a page.`],
              ['Frame', `Oak, ${MONOLITH.frame.sectionMm} mm sections, ${MONOLITH.frame.gapMm} mm between panels. A ${MONOLITH.cavityMm} mm cavity between the faces takes the wiring.`],
              ['Culture', 'One glass tube runs in the grooves under each row and round the row ends, up one face and on to the other. Whether one loop can feed seventy-two panels in turn is an open question below.'],
              ['Current', 'Every panel is wired in parallel onto copper bus rods on the posts, as on sheet MS-CAL-002: the voltage stays that of one cell, about half a volt, and the currents add.'],
              ['Plinth', `${MONOLITH.plinth.wMm} × ${MONOLITH.plinth.dMm} × ${MONOLITH.plinth.hMm} mm: culture vessel, pump, drip tray, power supply.`],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'contents' }}>
                <dt style={{ ...mono, paddingTop: 3 }}>{k}</dt>
                <dd style={{ margin: 0, color: '#374151' }}>{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <p style={{ ...mono, color: MUTED, fontSize: 10, marginTop: 14, textTransform: 'none', letterSpacing: '.02em', lineHeight: 1.6 }}>
          {form === 'ring'
            ? 'Two forms of the object exist in this prototype. The ring is the one shown in the observatory; the parts and steps above, and the drawing sheets below, still describe the cabinet. They have not been reconciled.'
            : form === 'table'
              ? 'A variation, not a decision. The terrain is measured; the choice of sediments, the channel sizes, the seals and the electrodes are not designed yet. Oak that stays wet swells and rots, so the channels would need a lining; pockets of the same band that do not touch would each need their own anode. The projection shows real satellite figures for the panel of today and no electrical reading.'
              : 'Illustration. The tints are a drawn gradient through the year, not measured cultures.'}
        </p>
      </div>
    </div>
  );
}

/* ── 1. take it apart ─────────────────────────────────────────────── */

export function Explorer() {
  const [explode, setExplode] = useState(0.55);
  const [cut, setCut] = useState(false);
  const [balloons, setBalloons] = useState(true);
  const [sel, setSel] = useState<string | null>('anode');
  const all = useMemo(() => PARTS.map((p) => p.id), []);
  const chosen = sel ? part(sel) : null;
  const mass = panelMassKg();

  return (
    <div className="grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-6">
      <div className="col-span-12 min-w-0 lg:col-span-7">
        <div style={stage}>
          <ModelFrame preload={loadPanel} poster="/images/models/panel-apart.jpg" alt="One panel pulled apart into its seventeen parts" style={{ position: 'absolute', inset: 0 }}>
            {(api) => <PanelModel {...api} present={all} explode={explode} cut={cut} selected={sel} onSelect={setSel} balloons={balloons} />}
          </ModelFrame>
          <span style={{ ...mono, position: 'absolute', left: 10, top: 10, background: '#fff', padding: '3px 8px', border: `1px solid ${INK}`, borderRadius: 999, zIndex: 30, pointerEvents: 'none' }}>Design model | not built | {PANEL.w} × {PANEL.h} × {PANEL.d} mm</span>
          <span style={{ ...mono, position: 'absolute', right: 10, bottom: 10, color: MUTED, fontSize: 10, pointerEvents: 'none' }}>Drag to turn | scroll to zoom | click a part</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 12 }}>
          <label style={{ ...mono, display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 240px', minWidth: 0, minHeight: 44 }}>
            Assembled
            <input type="range" min={0} max={1} step={0.01} value={explode} onChange={(e) => setExplode(+e.target.value)} style={{ flex: 1, minWidth: 0, width: '100%', minHeight: 44, accentColor: INK }} aria-label="Pull the panel apart" />
            Apart
          </label>
          <Btn on={cut} onClick={() => setCut((c) => !c)}>Cut in half</Btn>
          <Btn on={balloons} onClick={() => setBalloons((b) => !b)}>Numbers</Btn>
        </div>
        <p style={{ ...mono, color: MUTED, fontSize: 10, marginTop: 12 }}>
          {MUD_L.toFixed(1)} L of mud | {WATER_L.toFixed(1)} L of water | {ANODE_COVER} mm of mud over the anode | anode {ELECTRODE_M2.toFixed(3)} m² | about {Math.round(mass.total)} kg filled
        </p>
      </div>

      <div className="col-span-12 min-w-0 lg:col-span-5">
        {chosen && (
          <div style={{ border: `1px solid ${INK}`, padding: 16, marginBottom: 16 }}>
            <p style={{ ...mono, color: INK, margin: 0 }}>
              Item {chosen.n} | {chosen.qty} per panel | {chosen.qty * PANELS} for {PANELS}
            </p>
            <p style={{ fontSize: '1.4rem', letterSpacing: '-0.02em', margin: '6px 0 4px' }}>{chosen.name}</p>
            <p style={{ margin: '0 0 8px', lineHeight: 1.5 }}>{chosen.role}</p>
            <p style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', margin: 0, lineHeight: 1.6 }}>
              {chosen.material}
              <br />
              {chosen.spec}
            </p>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
              <Basis b={chosen.basis} />
              <a href="#build" style={{ ...mono, color: INK, textDecoration: 'underline' }} onClick={() => window.dispatchEvent(new CustomEvent('ms-build-step', { detail: stepOf(chosen.id) }))}>
                Goes on in step {stepOf(chosen.id) + 1}
              </a>
            </div>
          </div>
        )}
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, borderTop: `1px solid ${INK}` }} aria-label="Parts list">
          {PARTS.map((p) => {
            const on = sel === p.id;
            return (
              <li key={p.id}>
                <button onClick={() => setSel(on ? null : p.id)} aria-pressed={on} style={{ display: 'grid', gridTemplateColumns: '30px 1fr auto', gap: 10, width: '100%', textAlign: 'left', padding: '7px 6px', border: 0, borderBottom: `1px solid ${RULE}`, background: on ? ACID : 'transparent', color: INK, cursor: 'pointer', alignItems: 'baseline' }}>
                  <span style={{ ...mono }}>{String(p.n).padStart(2, '0')}</span>
                  <span>
                    {p.name}
                    <span style={{ ...mono, textTransform: 'none', letterSpacing: '.02em', display: 'block', fontSize: 10.5, color: on ? INK : MUTED }}>{p.material}</span>
                  </span>
                  <span style={{ ...mono }}>× {p.qty}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* ── 2. put it together ───────────────────────────────────────────── */

export function BuildSequence() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const s = STEPS[i];
  const present = useMemo(() => partsAt(i), [i]);
  const elapsed = STEPS.slice(0, i + 1).reduce((a, x) => a + x.minutes, 0);
  const total = buildTime();
  // Loose parts lie along the axis until the stack is clamped; after that the model is whole.
  const explode = i < 5 ? 0.6 : i === 5 ? 0.42 : i === 6 ? 0.16 : 0;

  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => (i >= STEPS.length - 1 ? setPlaying(false) : setI(i + 1)), 2600);
    return () => clearTimeout(id);
  }, [playing, i]);
  useEffect(() => {
    const go = (e: Event) => {
      setPlaying(false);
      setI(Math.max(0, (e as CustomEvent<number>).detail));
    };
    window.addEventListener('ms-build-step', go);
    return () => window.removeEventListener('ms-build-step', go);
  }, []);

  return (
    <div>
      {/* the rail */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))`, gap: 3 }} role="tablist" aria-label="Build steps">
        {STEPS.map((x, k) => (
          <button key={x.id} role="tab" aria-selected={k === i} aria-label={`Step ${k + 1}: ${x.title}`} onClick={() => (setPlaying(false), setI(k))} style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', textAlign: 'left' }}>
            <span style={{ display: 'block', height: 8, background: k < i ? INK : k === i ? ACID : '#e5e7eb' }} />
            <span style={{ ...mono, display: 'block', marginTop: 6, color: k === i ? INK : MUTED, fontSize: 10 }}>
              {String(k + 1).padStart(2, '0')}
              <span className="hidden md:inline"> {k === 0 || STEPS[k - 1].phase !== x.phase ? x.phase : ''}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-6">
        <div className="col-span-12 min-w-0 lg:col-span-7">
          <div style={stage}>
            <ModelFrame preload={loadPanel} poster="/images/models/panel-built.jpg" alt="One panel, assembled" style={{ position: 'absolute', inset: 0 }}>
              {(api) => <PanelModel {...api} present={present} fresh={s.adds} explode={explode} cut={false} selected={sel} onSelect={setSel} fills={s.fills} live={s.live} balloons={false} />}
            </ModelFrame>
            <span style={{ ...mono, position: 'absolute', left: 10, top: 10, background: '#fff', padding: '2px 6px', border: `1px solid ${INK}` }}>
              Step {i + 1} of {STEPS.length} | {present.length} of {PARTS.length} parts in
            </span>
            {s.live && <span style={{ ...mono, position: 'absolute', left: 10, top: 40, background: ACID, color: INK, padding: '2px 6px', fontSize: 10 }}>Running | wire: electrons through the resistor | window: culture</span>}
            <span style={{ ...mono, position: 'absolute', left: 10, bottom: 10, color: INK, fontSize: 10 }}>{s.adds.length ? `Highlighted: ${s.adds.map((a) => part(a).name.toLowerCase()).join(', ')}` : s.fills?.includes('water') ? 'Blue: dyed water' : 'Light blue: anolyte | blue: culture'}</span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
            <Btn onClick={() => (setPlaying(false), setI(Math.max(0, i - 1)))} disabled={i === 0}>Back</Btn>
            <Btn on={playing} onClick={() => (i >= STEPS.length - 1 ? (setI(0), setPlaying(true)) : setPlaying((p) => !p))}>{playing ? 'Pause' : i >= STEPS.length - 1 ? 'Replay' : 'Play the build'}</Btn>
            <Btn onClick={() => (setPlaying(false), setI(Math.min(STEPS.length - 1, i + 1)))} disabled={i === STEPS.length - 1}>Next</Btn>
            <span style={{ ...mono, color: MUTED, marginLeft: 'auto' }}>
              {span(elapsed)} of {span(total.hands)} at the bench
            </span>
          </div>
        </div>

        {/* the protocol card */}
        <article className="col-span-12 min-w-0 lg:col-span-5" aria-live="polite">
          <p style={{ ...mono, color: INK, margin: 0 }}>
            {s.phase} | step {i + 1}
          </p>
          <h3 style={{ fontSize: '1.9rem', letterSpacing: '-0.02em', lineHeight: 1.05, fontWeight: 500, margin: '6px 0 10px' }}>{s.title}</h3>
          <p style={{ ...mono, margin: 0 }}>
            {span(s.minutes)} hands-on{s.waitMinutes ? ` | then ${span(s.waitMinutes)} waiting` : ''} | one person
          </p>

          <h4 style={{ ...mono, color: MUTED, margin: '18px 0 6px' }}>You need</h4>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', lineHeight: 1.55 }}>
            {s.adds.map((a) => (
              <li key={a} style={{ display: 'flex', gap: 8 }}>
                <span style={{ ...mono, color: INK, minWidth: 22 }}>{String(part(a).n).padStart(2, '0')}</span>
                {part(a).name}, × {part(a).qty}
              </li>
            ))}
            {[...s.tools, ...(s.consumables ?? [])].map((t) => (
              <li key={t} style={{ display: 'flex', gap: 8 }}>
                <span style={{ ...mono, color: MUTED, minWidth: 22 }}>—</span>
                {t}
              </li>
            ))}
          </ul>

          <h4 style={{ ...mono, color: MUTED, margin: '18px 0 6px' }}>Do</h4>
          <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.55 }}>
            {s.how.map((h) => (
              <li key={h} style={{ marginBottom: 4 }}>
                {h}
              </li>
            ))}
          </ol>

          <div style={{ border: `1px solid ${INK}`, padding: 12, marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <h4 style={{ ...mono, margin: 0 }}>Done when</h4>
              <Basis b={s.checkBasis} />
            </div>
            <p style={{ margin: '8px 0 0', lineHeight: 1.5 }}>{s.check}</p>
          </div>
          {s.caution && (
            <div style={{ borderLeft: `3px solid ${ACID}`, padding: '2px 0 2px 12px', marginTop: 14 }}>
              <h4 style={{ ...mono, color: INK, margin: 0 }}>Take care</h4>
              <p style={{ margin: '4px 0 0', lineHeight: 1.5 }}>{s.caution}</p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

/* ── 3. what it takes ─────────────────────────────────────────────── */

export function Requirements() {
  const t = buildTime();
  const order = orderFor(PANELS);
  const consumables = [...new Set(STEPS.flatMap((s) => s.consumables ?? []))];
  const big: [string, string, string][] = [
    [span(t.hands), 'at the bench for one panel', 'Estimated; nobody has timed it'],
    [`${Math.round((t.hands * PANELS) / 60 / 7)} days`, `one person, seven-hour days, for ${PANELS} panels`, 'Before any batching; batches of twelve should be faster'],
    [span(t.wait), 'of waiting per panel', 'Mostly the two to three weeks the microbes take to settle'],
    [`${order.reduce((a, r) => a + r.total, 0)}`, `parts to make or buy for ${PANELS} panels`, `${PARTS.length} different ones`],
  ];
  const needs: [string, string[]][] = [
    ['A workshop', ['Saw and drill press for aluminium', 'A flat, padded bench the size of a door for glazing', 'Somewhere a filled panel can stand and leak for 24 hours']],
    ['A site', ['A pond, ditch or riverbank with dark mud, and permission to take about 6 L per panel', 'About 12 L of its water per panel', 'A note of where and when each bucket was taken']],
    ['People', ['A structural engineer for the hanging and a glazing engineer for the glass', 'Two people for every lift of a filled panel', 'Someone who will read a voltage every day for three weeks']],
    ['Safety', ['Pond mud and water: gloves, hand washing, no open cuts', 'Glass under water pressure and loads overhead', 'Gas from the mud: a filtered vent on each panel and a ventilated room', 'Only the 12 V lighting is powered; the cells cannot shock']],
  ];
  return (
    <div>
      <div className="grid grid-cols-2 gap-x-8 gap-y-6 lg:grid-cols-4">
        {big.map(([v, k, note]) => (
          <div key={k} style={{ borderTop: `1px solid ${INK}`, paddingTop: 10 }}>
            <p style={{ fontSize: 'clamp(1.8rem, 3vw, 2.6rem)', letterSpacing: '-0.03em', lineHeight: 1, margin: 0 }}>{v}</p>
            <p style={{ margin: '6px 0 2px' }}>{k}</p>
            <p style={{ ...mono, color: MUTED, fontSize: 10, margin: 0 }}>{note}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-8">
        <div className="col-span-12 min-w-0 lg:col-span-7" style={{ overflowX: 'auto' }}>
          <h3 style={{ ...mono, margin: '0 0 8px' }}>Bill of materials</h3>
          <div role="table" aria-label="Bill of materials" style={{ minWidth: 560, borderTop: `1px solid ${INK}` }}>
            <div role="row" style={{ ...mono, color: MUTED, fontSize: 10, display: 'grid', gridTemplateColumns: '30px 1.1fr 1.6fr 50px 56px', gap: 10, padding: '6px 0', borderBottom: `1px solid ${INK}` }}>
              <span role="columnheader">No</span>
              <span role="columnheader">Part</span>
              <span role="columnheader">Material and size</span>
              <span role="columnheader" style={{ textAlign: 'right' }}>One</span>
              <span role="columnheader" style={{ textAlign: 'right' }}>{PANELS}</span>
            </div>
            {order.map(({ part: p, total }) => (
              <div role="row" key={p.id} style={{ display: 'grid', gridTemplateColumns: '30px 1.1fr 1.6fr 50px 56px', gap: 10, padding: '6px 0', borderBottom: `1px solid ${RULE}`, alignItems: 'baseline', fontSize: 14 }}>
                <span role="cell" style={mono}>{String(p.n).padStart(2, '0')}</span>
                <span role="cell">{p.name}</span>
                <span role="cell" style={{ color: '#374151' }}>
                  {p.material}; {p.spec}
                </span>
                <span role="cell" style={{ ...mono, textAlign: 'right' }}>{p.qty}</span>
                <span role="cell" style={{ ...mono, textAlign: 'right' }}>{total}</span>
              </div>
            ))}
          </div>
          <p style={{ ...mono, color: MUTED, fontSize: 10, marginTop: 10 }}>No prices: nothing has been quoted. Toughened low-iron glass and the hanging are likely to dominate the cost.</p>
        </div>

        <div className="col-span-12 min-w-0 lg:col-span-5">
          <h3 style={{ ...mono, margin: '0 0 8px' }}>Tools</h3>
          <p style={{ borderTop: `1px solid ${INK}`, paddingTop: 8, lineHeight: 1.6, margin: 0 }}>{allTools().join(' · ')}</p>
          <h3 style={{ ...mono, margin: '22px 0 8px' }}>Consumables</h3>
          <p style={{ borderTop: `1px solid ${INK}`, paddingTop: 8, lineHeight: 1.6, margin: 0 }}>{consumables.join(' · ')}</p>
          {needs.map(([k, v]) => (
            <div key={k}>
              <h3 style={{ ...mono, margin: '22px 0 8px' }}>{k}</h3>
              <ul style={{ borderTop: `1px solid ${INK}`, paddingTop: 8, margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
                {v.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── 4. before anything is cut ────────────────────────────────────── */

export function OpenQuestions() {
  return (
    <div style={{ borderTop: `1px solid ${INK}` }}>
      {OPEN_QUESTIONS.map((q, i) => (
        <div key={q.id} className="grid grid-cols-12 gap-x-4 lg:gap-x-8 gap-y-2" style={{ borderBottom: `1px solid ${RULE}`, padding: '16px 0' }}>
          <p className="col-span-12 lg:col-span-4" style={{ fontSize: '1.2rem', letterSpacing: '-0.01em', lineHeight: 1.2, margin: 0 }}>
            <span style={{ ...mono, color: INK, marginRight: 10 }}>Q{i + 1}</span>
            {q.title}
          </p>
          <div className="col-span-6 lg:col-span-2">
            <p style={{ ...mono, color: MUTED, fontSize: 10, margin: 0 }}>Where it stands</p>
            <p style={{ margin: '4px 0 0', lineHeight: 1.45 }}>{q.sheet}</p>
          </div>
          <div className="col-span-6 lg:col-span-2">
            <p style={{ ...mono, color: MUTED, fontSize: 10, margin: 0 }}>This build has</p>
            <p style={{ margin: '4px 0 0', lineHeight: 1.45 }}>{q.here}</p>
          </div>
          <div className="col-span-12 lg:col-span-4">
            <p style={{ ...mono, color: MUTED, fontSize: 10, margin: 0 }}>Why it matters</p>
            <p style={{ margin: '4px 0 0', lineHeight: 1.45 }}>{q.why}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export const PHASE_LIST = PHASES;
