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

import { panelRecipes, describeRecipe, ALGAE_STYLES, MUD_STYLES } from '@/lib/hall';

describe('panelRecipes', () => {
  for (const key of ['berlin', 'leipzig', 'kyoto'] as const) {
    const rs = panelRecipes(observatory.places[key]);
    it(`${key}: gives every microseason its own composition`, () => {
      expect(rs).toHaveLength(72);
      const sig = rs.map((r) => `${r.algae}|${r.mud}|${r.horizon.toFixed(2)}|${r.tilt.toFixed(2)}|${r.rough.toFixed(2)}`);
      for (let i = 1; i < 72; i++) expect(sig[i]).not.toBe(sig[i - 1]);
    });
    it(`${key}: uses a real variety of cultures and muds across the year`, () => {
      expect(new Set(rs.map((r) => r.algae)).size).toBeGreaterThanOrEqual(4);
      expect(new Set(rs.map((r) => r.mud)).size).toBeGreaterThanOrEqual(3);
    });
    it(`${key}: stays inside the glass`, () => {
      for (const r of rs) {
        expect(r.horizon).toBeGreaterThanOrEqual(0.22 - 1e-9);
        expect(r.horizon).toBeLessThanOrEqual(0.62 + 1e-9);
        expect(Math.abs(r.tilt)).toBeLessThanOrEqual(1);
        expect(ALGAE_STYLES).toContain(r.algae);
        expect(MUD_STYLES).toContain(r.mud);
      }
    });
  }
  it('lets the warm green months run at full colour and keeps winter quiet', () => {
    const rs = panelRecipes(observatory.places.berlin);
    expect(rs.filter((r) => r.vivid > 0.7).length).toBeGreaterThanOrEqual(8);
    expect(rs.filter((r) => r.vivid < 0.1).length).toBeGreaterThanOrEqual(12);
    for (const r of rs) expect(r.vivid).toBeGreaterThanOrEqual(0), expect(r.vivid).toBeLessThanOrEqual(1);
  });
  it('describes a panel in a sentence', () => {
    expect(describeRecipe(panelRecipes(observatory.places.berlin)[0])).toMatch(/ over .+anode in the mud, cathode in the culture\.$/);
  });
});
