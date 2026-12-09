import { CASSETTE, OPEN_QUESTIONS, PANEL, PARTS, PHASES, STEPS, allTools, buildTime, chamberLitres, orderFor, part, partsAt, stackDepth, stepOf } from '@/lib/twin/fabrication';
import { CULTURE_L_PER_PANEL } from '@/lib/twin/build-calendar';

describe('the parts', () => {
  it('are numbered 1 to n without gaps or repeats', () => {
    expect(PARTS.map((p) => p.n)).toEqual(PARTS.map((_, i) => i + 1));
    expect(new Set(PARTS.map((p) => p.id)).size).toBe(PARTS.length);
  });
  it('fit inside the housing', () => {
    for (const p of PARTS) {
      expect(p.w).toBeLessThanOrEqual(PANEL.w);
      expect(p.h).toBeLessThanOrEqual(PANEL.h);
      for (const l of p.at) expect(l.z + l.t).toBeLessThanOrEqual(PANEL.d + 1e-6);
      if (!['housing', 'bezel', 'barbs'].includes(p.id)) expect(p.w).toBeLessThanOrEqual(CASSETTE.w);
    }
    expect(PANEL.w - 2 * PANEL.wall).toBeGreaterThanOrEqual(CASSETTE.w);
    expect(stackDepth().rearVoid).toBeGreaterThanOrEqual(15);
  });
  it('stack without overlapping or leaving a gap in the sealed part', () => {
    const order = ['back', 'gasket', 'anode-frame', 'gasket', 'membrane', 'gasket', 'cathode', 'pbr-frame', 'gasket', 'glass', 'clamp', 'bezel'];
    const used: Record<string, number> = {};
    let z = part('back').at[0].z;
    for (const id of order) {
      const i = used[id] ?? 0;
      used[id] = i + 1;
      const l = part(id).at[i];
      expect(l.z).toBeCloseTo(z, 5);
      z = l.z + l.t;
    }
    expect(z).toBeCloseTo(PANEL.d, 5);
    expect(part('gasket').qty).toBe(part('gasket').at.length);
  });
  it('give the chambers the volumes the sheet asks for, within 10 %', () => {
    expect(Math.abs(chamberLitres(part('pbr-frame')) - CULTURE_L_PER_PANEL) / CULTURE_L_PER_PANEL).toBeLessThan(0.1);
    expect(Math.abs(chamberLitres(part('anode-frame')) - 0.25) / 0.25).toBeLessThan(0.1);
  });
  it('keep metal from bridging the electrodes', () => {
    expect(part('rods').material).toMatch(/nylon/i);
    expect(part('anode-lead').material).toMatch(/titanium/i);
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
  it('never stack a part before it is made', () => {
    const prepared = (id: string) => stepOf(id);
    expect(prepared('membrane')).toBeLessThan(STEPS.findIndex((s) => s.id === 'stack-cell'));
    expect(prepared('anode')).toBeLessThan(STEPS.findIndex((s) => s.id === 'stack-anode'));
    expect(STEPS.findIndex((s) => s.id === 'leak')).toBeLessThan(STEPS.findIndex((s) => s.id === 'charge'));
  });
  it('accumulate parts and finish complete, wet and live', () => {
    expect(partsAt(0)).toEqual(STEPS[0].adds);
    expect(partsAt(STEPS.length - 1)).toHaveLength(PARTS.length);
    const last = STEPS[STEPS.length - 1];
    expect(last.live).toBe(true);
    expect(last.fills).toEqual(['anolyte', 'culture']);
  });
  it('state an acceptance voltage the chemistry allows', () => {
    const v = (STEPS[STEPS.length - 1].check.match(/(\d\.\d) and (\d\.\d) V/) ?? []).slice(1).map(Number);
    expect(v[0]).toBeGreaterThanOrEqual(0.5);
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
    expect(o.find((r) => r.part.id === 'rods')?.total).toBe(576);
    expect(o.find((r) => r.part.id === 'gasket')?.total).toBe(288);
  });
  it('says where it disagrees with the sheet', () => {
    expect(OPEN_QUESTIONS.length).toBeGreaterThanOrEqual(4);
    for (const q of OPEN_QUESTIONS) expect(q.why.length).toBeGreaterThan(30);
  });
});
