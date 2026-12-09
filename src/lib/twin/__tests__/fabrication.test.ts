import { ANODE_COVER, CAVITY, ELECTRODE_M2, HEAD_KPA, MUD_H, MUD_L, OPEN_QUESTIONS, PANEL, PARTS, PHASES, STEPS, WATER_H, WATER_L, allTools, buildTime, orderFor, panelMassKg, part, partsAt, stepOf, type Solid } from '@/lib/twin/fabrication';

/** Extent of a solid along z, mm. */
function zRange(s: Solid): [number, number] {
  if (s.kind === 'frame' || s.kind === 'box') return [s.z, s.z + s.t];
  if (s.kind === 'cyl') return s.axis === 'z' ? [s.z - s.len / 2, s.z + s.len / 2] : [s.z - s.r, s.z + s.r];
  return [Math.min(...s.pts.map((p) => p[2])) - s.r, Math.max(...s.pts.map((p) => p[2])) + s.r];
}
const box = (id: string, i = 0) => part(id).solids[i] as Extract<Solid, { kind: 'box' }>;

describe('the parts', () => {
  it('are numbered 1 to n without gaps or repeats', () => {
    expect(PARTS.map((p) => p.n)).toEqual(PARTS.map((_, i) => i + 1));
    expect(new Set(PARTS.map((p) => p.id)).size).toBe(PARTS.length);
  });
  it('each have a surface, a shape and somewhere to go when pulled apart', () => {
    for (const p of PARTS) {
      expect(p.surface).toBeTruthy();
      expect(p.solids.length).toBeGreaterThan(0);
      expect(p.out).toHaveLength(3);
    }
  });
  it('layer from the outer pane to the inner one without overlap', () => {
    const rear = box('rear');
    const front = box('front');
    expect(rear.z + rear.t).toBeCloseTo(CAVITY.z, 5);
    expect(CAVITY.z + CAVITY.t).toBeCloseTo(front.z, 5);
    expect(front.z + front.t).toBeLessThanOrEqual(PANEL.d);
    expect(rear.z).toBeGreaterThanOrEqual(0);
    for (const s of part('spacer').solids) expect(zRange(s)).toEqual([CAVITY.z, CAVITY.z + CAVITY.t]);
  });
  it('keep everything wet inside the cavity', () => {
    for (const id of ['mud', 'culture', 'anode', 'cathode']) {
      const b = box(id);
      expect(b.z).toBeGreaterThanOrEqual(CAVITY.z);
      expect(b.z + b.t).toBeLessThanOrEqual(CAVITY.z + CAVITY.t);
      expect(Math.abs(b.x) + b.w / 2).toBeLessThanOrEqual(CAVITY.w / 2);
      expect(b.y - b.h / 2).toBeGreaterThanOrEqual(CAVITY.bottom - 1e-6);
      expect(b.y + b.h / 2).toBeLessThanOrEqual(CAVITY.bottom + CAVITY.h);
    }
  });
  it('bury the anode in the mud and hang the cathode in the water', () => {
    const mudTop = CAVITY.bottom + MUD_H;
    const a = box('anode');
    const c = box('cathode');
    expect(a.y + a.h / 2).toBeLessThan(mudTop);
    expect(ANODE_COVER).toBeGreaterThanOrEqual(60);
    expect(ANODE_COVER).toBeCloseTo(mudTop - (a.y + a.h / 2), 5);
    expect(c.y - c.h / 2).toBeGreaterThan(mudTop);
    expect(c.y + c.h / 2).toBeLessThan(mudTop + WATER_H);
    expect(ELECTRODE_M2).toBeCloseTo((a.w * a.h) / 1e6, 6);
  });
  it('put the coil outside the outer pane and the film outside the inner one', () => {
    const coil = part('coil').solids[0] as Extract<Solid, { kind: 'tube' }>;
    const passes = coil.pts.filter((p) => Math.abs(p[0]) < 250);
    for (const p of passes) expect(p[2] + coil.r).toBeLessThan(box('rear').z);
    expect(box('film').z).toBeGreaterThanOrEqual(box('front').z + box('front').t);
  });
  it('keep bare metal out of the water path between the electrodes', () => {
    expect(part('anode-lead').material).toMatch(/titanium/i);
    expect(part('anode-lead').material).toMatch(/sleeve/i);
    expect(part('cathode-lead').material).toMatch(/titanium/i);
  });
  it('add up to the volumes and the weight they claim', () => {
    expect(MUD_L).toBeCloseTo((CAVITY.w * MUD_H * CAVITY.t) / 1e6, 6);
    expect(WATER_L).toBeCloseTo((CAVITY.w * WATER_H * CAVITY.t) / 1e6, 6);
    expect(MUD_H + WATER_H).toBeLessThan(CAVITY.h);
    const m = panelMassKg();
    expect(m.total).toBeCloseTo(m.glass + m.mud + m.water + m.frame, 6);
    expect(m.total).toBeGreaterThan(25);
    expect(m.total).toBeLessThan(50);
    expect(HEAD_KPA).toBeCloseTo(7.55, 1);
  });
});

describe('the steps', () => {
  it('add every part exactly once', () => {
    const added = STEPS.flatMap((s) => s.adds);
    expect([...added].sort()).toEqual(PARTS.map((p) => p.id).sort());
    for (const p of PARTS) expect(stepOf(p.id)).toBeGreaterThanOrEqual(0);
  });
  it('run through the phases in order and each end in a check', () => {
    const idx = STEPS.map((s) => PHASES.indexOf(s.phase));
    expect(idx).toEqual([...idx].sort((a, b) => a - b));
    for (const s of STEPS) {
      expect(s.check.length).toBeGreaterThan(20);
      expect(s.how.length).toBeGreaterThan(1);
      expect(s.tools.length).toBeGreaterThan(0);
    }
  });
  it('never use a part before it is made, or fill before the leak test', () => {
    const at = (id: string) => STEPS.findIndex((s) => s.id === id);
    expect(stepOf('rear')).toBeLessThan(at('glaze'));
    expect(stepOf('anode')).toBeLessThan(at('mud'));
    expect(at('glaze')).toBeLessThan(at('leak'));
    expect(at('leak')).toBeLessThan(at('mud'));
    expect(at('mud')).toBeLessThan(at('water'));
    expect(at('water')).toBeLessThan(at('hang'));
  });
  it('accumulate parts and finish complete and live', () => {
    expect(partsAt(0)).toEqual(STEPS[0].adds);
    expect(partsAt(STEPS.length - 1)).toHaveLength(PARTS.length);
    expect(STEPS[STEPS.length - 1].live).toBe(true);
    expect(STEPS.find((s) => s.id === 'leak')?.fills).toEqual(['water']);
  });
  it('state an acceptance voltage the chemistry allows', () => {
    const wake = STEPS.find((s) => s.id === 'wake');
    const v = (wake?.check.match(/(\d\.\d) and (\d\.\d) V/) ?? []).slice(1).map(Number);
    expect(v[0]).toBeGreaterThanOrEqual(0.2);
    expect(v[1]).toBeLessThanOrEqual(1.1);
  });
  it('add up time and tools', () => {
    const t = buildTime();
    expect(t.hands).toBe(STEPS.reduce((a, s) => a + s.minutes, 0));
    expect(t.wait).toBeGreaterThan(t.hands);
    expect(allTools().length).toBe(new Set(allTools()).size);
  });
});

describe('the order', () => {
  it('multiplies one panel by the number of panels', () => {
    const o = orderFor(72);
    expect(o.find((r) => r.part.id === 'clips')?.total).toBe(432);
    expect(o.find((r) => r.part.id === 'rear')?.total).toBe(72);
  });
  it('says what is unsettled, the weight first', () => {
    expect(OPEN_QUESTIONS[0].id).toBe('weight');
    expect(OPEN_QUESTIONS.length).toBeGreaterThanOrEqual(5);
    for (const q of OPEN_QUESTIONS) expect(q.why.length).toBeGreaterThan(30);
  });
});
