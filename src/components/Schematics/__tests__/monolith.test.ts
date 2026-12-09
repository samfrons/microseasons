import { panelCentre, serpentine } from '@/components/Schematics/MonolithModel';
import { MONOLITH, buildCalendarTwin, envelopeOf } from '@/lib/twin/build-calendar';
import { microseasons } from '@/data/microseasons';

jest.mock('@react-three/fiber', () => ({ Canvas: () => null, useFrame: () => {}, useThree: () => ({}) }));
jest.mock('@react-three/drei', () => ({ OrbitControls: () => null }));
jest.mock('three/examples/jsm/environments/RoomEnvironment.js', () => ({ RoomEnvironment: class {} }));

const twin = buildCalendarTwin(microseasons, { today: new Date(2026, 11, 9) });
const env = envelopeOf();

describe('the whole object', () => {
  it('places 72 panels inside the envelope without overlap', () => {
    const seen = new Set<string>();
    for (const p of twin.panels) {
      const [x, y, z] = panelCentre(p);
      expect(Math.abs(x) + MONOLITH.mm.w / 2).toBeLessThanOrEqual(env.wMm / 2 - MONOLITH.frame.sectionMm + 0.01);
      expect(y - MONOLITH.mm.h / 2).toBeGreaterThanOrEqual(MONOLITH.plinth.hMm + MONOLITH.frame.sectionMm - 0.01);
      expect(y + MONOLITH.mm.h / 2).toBeLessThanOrEqual(env.hMm - MONOLITH.frame.sectionMm + 0.01);
      expect(Math.sign(z)).toBe(p.face === 'A' ? 1 : -1);
      seen.add(`${Math.round(x)}:${Math.round(y)}:${Math.sign(z)}`);
    }
    expect(seen.size).toBe(72);
  });
  it('puts panel 1 at the top left of face A', () => {
    const [x, y] = panelCentre(twin.panels[0]);
    expect(x).toBeLessThan(0);
    expect(y).toBeGreaterThan(panelCentre(twin.panels[6])[1]);
  });
  it('runs the tube past every row, in the grooves and never across a window', () => {
    const pts = serpentine();
    const rowY = (r: number) => panelCentre({ face: 'A', row: r, col: 0 })[1];
    const inner = (MONOLITH.cols * MONOLITH.mm.w + (MONOLITH.cols - 1) * MONOLITH.frame.gapMm) / 2;
    for (const p of pts) {
      if (Math.abs(p.x) > inner - 10) continue; // round the row ends
      for (let r = 0; r < MONOLITH.rows; r++) expect(Math.abs(p.y - rowY(r))).toBeGreaterThan(MONOLITH.mm.h / 2);
    }
    const ys = pts.map((p) => p.y);
    expect(Math.max(...ys)).toBeGreaterThan(rowY(0));
    expect(Math.min(...ys)).toBeLessThan(rowY(MONOLITH.rows - 1));
  });
});
