import { hallLayout, hallLayoutFor, hallExtent, litLevels, HALL, HALL_LAYOUTS, RING_RADII } from '@/lib/hall';
import { succession } from '@/lib/succession';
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

describe('hallLayoutFor', () => {
  it.each(HALL_LAYOUTS)('%s hangs 72 panels in 24 solar terms of three, in order', (kind) => {
    const panels = hallLayoutFor(kind);
    expect(panels.map((p) => p.id)).toEqual(Array.from({ length: 72 }, (_, i) => i + 1));
    panels.forEach((p, i) => expect(p.arc).toBe(Math.floor(i / 3)));
  });

  it.each(HALL_LAYOUTS)('%s keeps every pair of panels at least a panel apart', (kind) => {
    const panels = hallLayoutFor(kind);
    for (let i = 0; i < 72; i++)
      for (let j = i + 1; j < 72; j++) expect(Math.hypot(panels[i].x - panels[j].x, panels[i].z - panels[j].z)).toBeGreaterThan(HALL.panelW + 0.3);
  });

  it('rings put a term on one spoke, inner to outer, facing the centre', () => {
    const panels = hallLayoutFor('rings');
    panels.forEach((p, i) => {
      expect(Math.hypot(p.x, p.z)).toBeCloseTo(RING_RADII[i % 3], 6);
      // The front normal points back at the centre.
      expect(Math.sin(p.rotY) * p.x + Math.cos(p.rotY) * p.z).toBeLessThan(0);
    });
    expect(Math.atan2(panels[0].x, -panels[0].z)).toBeCloseTo(Math.atan2(panels[2].x, -panels[2].z), 6);
    expect(hallExtent('rings')).toBeCloseTo(9, 6);
  });

  it('serpentine is one walk: each row of three sits within reach of the next', () => {
    const panels = hallLayoutFor('serpentine');
    for (let k = 0; k < 23; k++) {
      const a = panels[k * 3 + 1];
      const b = panels[k * 3 + 4];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(3.2);
    }
    expect(hallExtent('serpentine')).toBeLessThan(9);
  });
});

describe('succession', () => {
  it('names an organism and a sediment for every microseason', () => {
    expect(succession).toHaveLength(72);
    succession.forEach((s, i) => {
      expect(s.id).toBe(i + 1);
      expect(s.organism.bright).toMatch(/^#[0-9a-f]{6}$/);
      expect(s.sediment.band).toMatch(/^#[0-9a-f]{6}$/);
    });
  });
});
