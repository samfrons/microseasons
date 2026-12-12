'use client';

/**
 * One panel on its own, for the season being read: the version with the oak
 * base of five sediments and a small screen on the glass that names the
 * microseason and what was read in its days. Shown where a visitor has
 * clicked a panel in the hall, between the season's details and the panel's.
 *
 * The ground in the base is measured and the screen's figures come from the
 * satellite record. The object is a design: nothing is built.
 */
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import ModelFrame from '@/components/Model/ModelFrame';
import { useReducedMotion } from '@/components/Model/SceneKit';
import { microseasons } from '@/data/microseasons';
import { observatory, type PlaceKey } from '@/lib/observatory';
import { ringPanels } from '@/lib/ring';
import { drawScreen, kindAt } from '@/lib/screenArt';
import PanelSchematic from './PanelSchematic';
import { usePanelLayer } from './panelLayer';
import { SEDIMENTS, strata } from '@/lib/strata';
import { succession } from '@/lib/succession';

const loadPanel = () => import('@/components/Schematics/variants/StrataTouch');
const StrataTouch = dynamic(loadPanel, { ssr: false });

const dm = (iso: string) => `${+iso.slice(8, 10)}.${+iso.slice(5, 7)}.`;
/** The pale studio ground the panel models are drawn for. */
export const PANEL_GROUND = 'radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f1f2ee 70%, #e6e8e2 100%)';

export default function SeasonPanel({ place, ko, drawing = false, paused = false, frame, style }: { /** Room kept clear above and below the model, for the buttons that lie over it. */ frame?: { top: number; bottom: number }; place: PlaceKey; ko: number; /** Show the line drawing in place of the model. */ drawing?: boolean; /** True while another view lies over the model: it stops drawing but stays loaded. */ paused?: boolean; style?: CSSProperties }) {
  const [band, setBand] = useState<number | null>(null);
  const [layer, setLayer] = usePanelLayer();
  // The screen moves through the eight views of the place, as the screens in the hall do.
  const [step, setStep] = useState(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (drawing || still || paused) return;
    const id = window.setInterval(() => !document.hidden && setStep((n) => n + 1), 6000);
    return () => window.clearInterval(id);
  }, [drawing, still, paused]);
  const ground = useMemo(() => strata(place), [place]);
  const ring = useMemo(() => ringPanels(place), [place]);
  const face = useMemo(() => {
    const t = ring[ko - 1];
    const su = succession[ko - 1];
    return {
      kicker: `Panel ${ko} of 72 | ${observatory.places[place].name}`,
      title: microseasons[ko - 1].nameEn,
      rows: [
        ['Days', `${dm(t.from)} to ${dm(t.to)}`],
        ['Satellite', t.ndvi !== null ? `NDVI ${t.ndvi.toFixed(2)}, ${t.clear} clear` : 'no clear pass'],
        band !== null ? ['Sediment', `${SEDIMENTS[band].name}, ${Math.round(ground.range[band][0])} to ${Math.round(ground.range[band][1])} m`] : ['Proposed', su.organism.name],
        ['Voltage', 'not built: no reading'],
      ] as [string, string][],
      foot: 'Design | figures from the satellite record',
      // A picked sediment is named in words; otherwise the screen shows its view.
      draw: band !== null ? undefined : (g: CanvasRenderingContext2D, w: number, h: number) => drawScreen(g, 0, 0, w, h, kindAt(ko - 1, step), place, ko - 1),
    };
  }, [ring, ko, place, band, ground, step]);

  if (drawing) return <PanelSchematic place={place} ko={ko} layer={layer} onLayer={setLayer} style={{ padding: '64px 12px 76px', boxSizing: 'border-box', ...style }} />;

  return (
    <div style={{ ...style, background: PANEL_GROUND, overflow: 'hidden' }}>
      <ModelFrame
        preload={loadPanel}
        paused={paused}
        poster="/images/models/table-touch.jpg"
        alt={`Panel ${ko}, ${microseasons[ko - 1].nameEn}: a hanging glass panel of green algae over a dark oak base cut into channels of five sediments, with a small screen on the glass`}
        style={{ position: 'absolute', left: 0, right: 0, top: frame?.top ?? 0, bottom: frame?.bottom ?? 0 }}
      >
        {(api) => <StrataTouch {...api} strata={ground} screen={face} selected={band} onSelect={setBand} />}
      </ModelFrame>
    </div>
  );
}
