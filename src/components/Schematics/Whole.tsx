'use client';

/**
 * Section 03 of the installation page, "Join seventy-two": the standing
 * calendar, the ring and the panel with its oak base, at five places. Kept
 * apart from Fabrication.tsx because it reads the elevation of each place
 * (data/observatory/scales, one file per place; Berlin's comes with this code
 * and another place's is fetched when it is picked), so the page can load it
 * after its first screen; it is still drawn on the server.
 */
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import ModelFrame from '@/components/Model/ModelFrame';
import { Fold } from '@/components/Commons/Fold';
import { envelopeOf } from '@/lib/twin/build-calendar';
import type { CalendarPanel } from '@/lib/twin/spec';
import { HALL } from '@/lib/hall';
import { observatory, placeKeys, type PlaceKey } from '@/lib/observatory';
import { BASE, SCREEN, SEDIMENTS, bandLitres, strata } from '@/lib/strata';
import { areas } from '@/lib/scales';
import { usePlace } from '@/components/Observatory/usePlace';
import { RING_VIEWS, pictureFiles, ringPanels, type RingView } from '@/lib/ring';
import { standingFacts } from '@/components/ObservatoryV2/standingFacts';
import { PANEL } from '@/lib/twin/fabrication';
import { Btn, INK, MUTED, mono, span, stage } from './Fabrication';

// The same chunks, fetched early by ModelFrame when the page is idle.
const loadStanding = () => import('@/components/ObservatoryV2/StandingGrid');
const loadRing = () => import('./RingModel');
const StandingGrid = dynamic(() => import('@/components/ObservatoryV2/StandingGrid'), { ssr: false });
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

/* ── the whole object ─────────────────────────────────────────────── */

const VIEW_LABEL: Record<RingView, string> = { both: 'Satellite over microscope', satellite: 'Satellite', microscope: 'Microscope', living: 'Living panel' };
const PLACES: readonly PlaceKey[] = placeKeys;
const dayMonth = (iso: string) => `${+iso.slice(8, 10)}.${+iso.slice(5, 7)}.`;
const chip = (kind: 'Measured' | 'Illustration'): CSSProperties => ({ ...mono, fontSize: 9, padding: '2px 7px', borderRadius: 999, border: `1px solid ${INK}`, background: kind === 'Measured' ? INK : '#fff', color: kind === 'Measured' ? '#fff' : INK, marginLeft: 8, verticalAlign: 'middle' });

export function Whole({ panels, today }: { panels: CalendarPanel[]; today: CalendarPanel }) {
  const [form, setForm] = useState<'standing' | 'ring' | 'table'>('standing');
  const [band, setBand] = useState<number | null>(null);
  const [view, setView] = useState<RingView>('both');
  const [place, setPlace] = usePlace();
  const [sel, setSel] = useState<number | null>(null);
  const ring = useMemo(() => ringPanels(place), [place]);
  const [version, setVersion] = useState<Version>('fabric');
  // A link can ask for one version by name, e.g. /installation?panel=touch#whole.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('panel');
    if (asked === 'ring' || asked === 'standing') setForm(asked);
    else if (asked === 'monolith') setForm('standing');
    else if (asked && VERSIONS.some((v) => v.key === asked)) {
      setForm('table');
      setVersion(asked as Version);
    }
  }, []);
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
  // What each form is, in a few rows. Shown folded under the model.
  const about: { title: string; note: string; facts: string[][] } =
    form === 'ring'
      ? {
          title: 'The ring in detail',
          note: 'Ring, panel, projection, coil and light. Backlight and projection are mains-fed.',
          facts: [
            ['Ring', `${panels.length} panels hung from a ring ${HALL.radius * 2} m across, four arcs of eighteen with a gateway between seasons. Panels alternate between two radii so a person can pass between them.`],
            ['Panel', 'Two panes of glass about 7 cm apart: mud at the bottom with the anode buried in it, water and algae above with the cathode near the surface. No membrane; the mud itself keeps oxygen from the anode.'],
            ['On the glass', `Each panel can carry a projection of its own five days. Above: the site from orbit, 1.2 km across. Below: the culture as a microscope would show it. In ${observatory.places[place].name} the satellite saw the ground in ${seen} of 72 microseasons; the others are veiled.`],
            ['Coil', 'A glass coil on the outer face passes the culture three times across the light before it goes on to the next panel.'],
            ['Light', 'Backlight and projection are mains-fed. A cell of this kind gives microwatts to a few milliwatts.'],
          ],
        }
      : form === 'table'
        ? {
            title: 'The panel with an oak base in detail',
            note: 'Idea, sediments, cell, screen, ground and current. Whether the channels share one cathode, and where the projector sits, are not decided.',
            facts: [
              ['Idea', `The hanging panel, same size, with its bottom ${BASE.h / 10} cm built as a dark oak cabinet. Where the plain panel has one bed of mud, this one has the ground around the site cut along its contours into five channels.`],
              ['Sediments', `One kind to a channel, lowest ground first: ${SEDIMENTS.map((x) => x.name.toLowerCase()).join(', ')}. Under the same water, light and temperature, the base becomes a comparison of grounds.`],
              ['Cell', 'Each channel has its own anode in its own sediment. Whether the channels open into the water above and share one cathode there, or are sealed with their own, is not decided: shared water is simpler and lets each anode be read against the same cathode, but the sediments would slowly mix.'],
              ['Screen', `Not a display: a piece of semi-rigid fabric, ${SCREEN.w / 10} × ${SCREEN.h / 10} cm and about ${Math.round(SCREEN.opacity * 100)}% opaque, stretched in a thin metal frame and hung on two wires ${SCREEN.off / 10} cm in front of the glass. A projector throws the panel's microseason, its days, what the satellite saw and the chosen channel onto it; the culture shows faintly through. The projector is mains-fed, and where it sits is not decided. The voltage line reads "not built" because there is nothing to read.`],
              ['Ground', `${observatory.places[place].name}: a strip through the middle of the ${areas[place].km} km square, ${Math.round(ground.lo)} to ${Math.round(ground.hi)} m above sea level. The bands are of equal area, so flat ground still gives five channels.`],
              ['Current', 'Each channel is one cell, read on its own. Expect about half a volt each and microwatts to a few milliwatts; which sediment gives most is what the table would show, not something known here.'],
            ],
          }
        : { title: 'The standing calendar in detail', note: 'Panels, light, culture and stand.', facts: standingFacts(panels.length) };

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
            <ModelFrame key="standing" preload={loadStanding} poster="/images/models/standing-grid.jpg" alt="Seventy-two black-framed landscape panels, green culture over mud, in a dark oak frame on an open black steel stand, joined by a glass tube" style={{ position: 'absolute', inset: 0 }}>
              {(api) => <StandingGrid {...api} panels={panels} today={today.n} selected={sel} onSelect={setSel} />}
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
          {form !== 'standing' && (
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
          {([['standing', 'Standing calendar'], ['ring', 'Ring'], ['table', 'Panel with oak base']] as const).map(([k, label]) => (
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
                      {r.ndvi !== null ? `; mean greenness (NDVI) ${r.ndvi.toFixed(2)}` : ''}. {r.pictureWithin ? 'The picture on the glass was' : 'The picture on the glass is not from these days: it is the nearest of the four kept for this place,'} {r.pictureText}{r.clear === 0 ? ', and is shown veiled because no pass in these days was clear' : ''}.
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
        {form === 'table' && !now ? (
          <div style={{ lineHeight: 1.5, color: '#374151' }}>
            <p style={{ ...mono, color: INK, margin: '0 0 6px' }}>Earlier version | kept to compare</p>
            <p style={{ margin: 0 }}>{VERSIONS.find((v) => v.key === version)!.about}</p>
            <p style={{ margin: '10px 0 0' }}>The ground and the five sediments are the same in every version; only the form changes. Sizes, weights and seals were never worked out for this one.</p>
          </div>
        ) : (
          // The model and the note under it carry the gist; the description of the form opens on request.
          <Fold title={about.title} note={about.note}>
            <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 16px', lineHeight: 1.45 }}>
              {about.facts.map(([k, v]) => (
                <div key={k} style={{ display: 'contents' }}>
                  <dt style={{ ...mono, paddingTop: 3 }}>{k}</dt>
                  <dd style={{ margin: 0, color: '#374151' }}>{v}</dd>
                </div>
              ))}
            </dl>
          </Fold>
        )}
        <p style={{ ...mono, color: MUTED, fontSize: 10, marginTop: 14, textTransform: 'none', letterSpacing: '.02em', lineHeight: 1.6 }}>
          {form === 'ring'
            ? 'Two forms of the object exist in this prototype: the standing calendar and the ring, which is the one shown in the observatory. The drawing sheets below still show the standing calendar on a closed plinth; the two have not been reconciled.'
            : form === 'table'
              ? 'A variation, not a decision. The terrain is measured; the choice of sediments, the channel sizes, the seals and the electrodes are not designed yet. Oak that stays wet swells and rots, so the channels would need a lining; pockets of the same band that do not touch would each need their own anode. The projection shows real satellite figures for the panel of today and no electrical reading.'
              : 'A design, not a record. The tints are a drawn gradient through the year, not measured cultures. The drawing sheets below still show a closed plinth of the same height in place of the open stand.'}
        </p>
      </div>
    </div>
  );
}
