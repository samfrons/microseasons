import { hallLayout, litLevels, HALL } from '@/lib/hall';
import { observatory } from '@/lib/observatory';

describe('hallLayout', () => {
  const panels = hallLayout();
  it('hangs 72 panels in four arcs of 18, one per season', () => {
    expect(panels).toHaveLength(72);
    for (let a = 0; a < 4; a++) expect(panels.filter((p) => p.arc === a)).toHaveLength(18);
  });
  it('leaves a gateway a person can walk through between seasons', () => {
    for (const i of [17, 35, 53, 71]) {
      const a = panels[i];
      const b = panels[(i + 1) % 72];
      const gap = Math.hypot(a.x - b.x, a.z - b.z) - HALL.panelW;
      expect(gap).toBeGreaterThan(0.9);
    }
  });
  it('keeps neighbours on the same radius far enough apart to pass between', () => {
    for (let i = 0; i < 16; i++) {
      const a = panels[i];
      const b = panels[i + 2];
      expect(Math.hypot(a.x - b.x, a.z - b.z) - HALL.panelW).toBeGreaterThan(0.6);
    }
  });
  it('turns every panel to face the centre', () => {
    for (const p of panels) {
      const nx = Math.sin(p.rotY);
      const nz = Math.cos(p.rotY);
      expect(nx * -p.x + nz * -p.z).toBeGreaterThan(0);
    }
  });
});

describe('litLevels', () => {
  const berlin = observatory.places.berlin;
  it('lights every panel when the wall is simply on', () => {
    expect(litLevels(berlin, 'all', []).every((v) => v === 1)).toBe(true);
  });
  it('lights only the microseasons the satellite saw', () => {
    const lit = litLevels(berlin, 'seen', []);
    expect(lit.filter((v) => v === 1)).toHaveLength(20);
    expect(Math.max(...lit.filter((v) => v < 1))).toBeLessThan(0.2);
  });
  it('lights only the panels a visitor wrote on', () => {
    const lit = litLevels(berlin, 'yours', [3, 40]);
    expect(lit.filter((v) => v === 1)).toHaveLength(2);
    expect(lit[2]).toBe(1);
    expect(lit[39]).toBe(1);
  });
});
