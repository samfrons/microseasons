import {
  ALL_PRIORS,
  ANODE,
  AWAKE,
  CALENDAR_CENTRAL,
  CALENDAR_DESIGN,
  CALENDAR_PRIORS,
  MUD_CENTRAL,
  MUD_PRIORS,
  REFERENCES,
  algaeGrowth,
  arrayPower,
  awakeCount,
  bounds,
  calendarYear,
  central,
  cultureTemperature,
  designChecks,
  mudVoltage,
  mudVoltageCentral,
  mudYear,
  reference,
  supercapWh,
  warmingFactor,
} from '..';

const MID = { q10: 1.6, optC: 30, maxC: 47 };

describe('warmingFactor', () => {
  it('is 1 at the optimum and never above it', () => {
    expect(warmingFactor(30, MID)).toBeCloseTo(1, 10);
    for (let t = -5; t <= 60; t += 0.5) expect(warmingFactor(t, MID)).toBeLessThanOrEqual(1);
  });

  it('falls by the Q10 for every 10 °C below the optimum', () => {
    expect(warmingFactor(20, MID)).toBeCloseTo(1 / 1.6, 10);
    expect(warmingFactor(10, MID)).toBeCloseTo(1 / 1.6 ** 2, 10);
  });

  it('falls in a straight line to nothing at the limit, and stays there', () => {
    expect(warmingFactor(38.5, MID)).toBeCloseTo(0.5, 10);
    expect(warmingFactor(47, MID)).toBe(0);
    expect(warmingFactor(60, MID)).toBe(0);
  });

  it('keeps a cold cell inside the range measured for established cells at 4 °C', () => {
    // 9 % to 34 % of warm output: Larrosa 2010, Cheng 2011, Heidrich 2018.
    const lo = warmingFactor(4, { q10: 2.0, optC: 37, maxC: 47 });
    const hi = warmingFactor(4, { q10: 1.2, optC: 20, maxC: 47 });
    expect(lo).toBeGreaterThan(0.09);
    expect(warmingFactor(4, MID)).toBeGreaterThan(0.2);
    expect(warmingFactor(4, MID)).toBeLessThan(0.34);
    expect(hi).toBeLessThan(1);
  });
});

describe('priors and references', () => {
  it('gives every prior a unique id, a basis and an ordered range', () => {
    const ids = ALL_PRIORS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of ALL_PRIORS) {
      expect(p.basis.length).toBeGreaterThan(20);
      const [lo, hi] = bounds(p.dist);
      expect(lo).toBeLessThanOrEqual(central(p.dist));
      expect(central(p.dist)).toBeLessThanOrEqual(hi);
    }
  });

  it('cites only references that exist, and cites one for every literature range', () => {
    const known = new Set(REFERENCES.map((r) => r.id));
    for (const p of ALL_PRIORS) {
      for (const id of p.refs) expect(known.has(id)).toBe(true);
      if (p.evidence === 'literature') expect(p.refs.length).toBeGreaterThan(0);
    }
    expect(known.size).toBe(REFERENCES.length);
    expect(reference('rosso1993')?.citation).toMatch(/Rosso/);
  });

  it('claims no measurement, since nothing has been built', () => {
    expect(ALL_PRIORS.filter((p) => p.evidence === 'measured')).toEqual([]);
  });

  it('shares the anode ranges between the two models', () => {
    for (const p of ANODE) {
      expect(MUD_PRIORS).toContain(p);
      expect(CALENDAR_PRIORS).toContain(p);
    }
  });
});

describe('the mud cell', () => {
  it('reads nothing in frozen soil and the plateau at the optimum', () => {
    expect(mudVoltage(0, MUD_CENTRAL)).toBe(0);
    expect(mudVoltage(-4, MUD_CENTRAL)).toBe(0);
    expect(mudVoltage(MUD_CENTRAL['anode.tOpt'], MUD_CENTRAL)).toBeCloseTo(MUD_CENTRAL['mud.vPlateau'], 10);
    expect(mudVoltageCentral(30)).toBe(0.35);
  });

  it('counts a span as awake above half the plateau', () => {
    const half = MUD_CENTRAL['anode.tOpt'] - (10 * Math.log(1 / AWAKE)) / Math.log(MUD_CENTRAL['anode.q10']);
    expect(awakeCount([half + 0.1, half - 0.1, null, 30, -2])).toBe(2);
  });

  const year = Array.from({ length: 72 }, (_, i) => 10 - 9 * Math.cos((2 * Math.PI * (i - 3)) / 72));

  it('is the same on every run with the same seed', () => {
    const a = mudYear(year, { n: 300, seed: 't' });
    const b = mudYear(year, { n: 300, seed: 't' });
    expect(a).toEqual(b);
    expect(mudYear(year, { n: 300, seed: 'u' }).mean.p50).not.toBe(a.mean.p50);
  });

  it('orders every band and keeps the central value inside it', () => {
    const y = mudYear(year, { n: 500, seed: 't' });
    expect(y.kos).toHaveLength(72);
    for (const k of y.kos) {
      expect(k.band!.p05).toBeLessThanOrEqual(k.band!.p50);
      expect(k.band!.p50).toBeLessThanOrEqual(k.band!.p95);
      expect(k.central!).toBeGreaterThanOrEqual(k.band!.p05);
      expect(k.central!).toBeLessThanOrEqual(k.band!.p95);
    }
    expect(y.awake.p05).toBeLessThanOrEqual(y.awakeCentral);
    expect(y.awakeCentral).toBeLessThanOrEqual(y.awake.p95);
  });

  it('names the plateau as the unknown that matters most', () => {
    const y = mudYear(year, { n: 800, seed: 't' });
    expect(y.drivers[0].id).toBe('mud.vPlateau');
    expect(y.drivers[0].rho).toBeGreaterThan(0.6);
  });

  it('leaves gaps as gaps', () => {
    const gappy = year.map((t, i) => (i < 10 ? null : t));
    const y = mudYear(gappy, { n: 200, seed: 't' });
    expect(y.kos[0].band).toBeNull();
    expect(y.kos[0].central).toBeNull();
    expect(y.kos[10].band).not.toBeNull();
  });
});

describe('the calendar', () => {
  it('holds a conditioned room at its own temperature and warms a hall above the air', () => {
    const d = { ...CALENDAR_CENTRAL, 'venue.galleryC': 21, 'venue.hallOffsetC': 3 };
    expect(cultureTemperature(-5, 'gallery', d)).toBe(21);
    expect(cultureTemperature(-5, 'hall', d)).toBe(-2);
  });

  it('gives area × cells × power density at the anode optimum', () => {
    const d = CALENDAR_CENTRAL;
    const full = d['cell.powerDensity'] * CALENDAR_DESIGN.anodeAreaM2 * CALENDAR_DESIGN.cells;
    expect(arrayPower(d['anode.tOpt'], d)).toBeCloseTo(full, 10);
    expect(arrayPower(5, d)).toBeLessThan(full);
    expect(arrayPower(-1, d)).toBe(0);
  });

  it('grows algae best at their optimum and not at all outside their limits', () => {
    const d = CALENDAR_CENTRAL;
    expect(algaeGrowth(d['chlorella.tOpt'], d)).toBeCloseTo(1, 10);
    expect(algaeGrowth(d['chlorella.tMin'] - 1, d)).toBe(0);
    expect(algaeGrowth(d['chlorella.tMax'] + 1, d)).toBe(0);
  });

  const air = Array.from({ length: 72 }, (_, i) => 10 - 10 * Math.cos((2 * Math.PI * (i - 3)) / 72));

  it('gives less in an unheated hall than in a conditioned room', () => {
    const g = calendarYear(air, 'gallery', { n: 400, seed: 't' });
    const h = calendarYear(air, 'hall', { n: 400, seed: 't' });
    expect(h.power.p50).toBeLessThan(g.power.p50);
    expect(h.growth.p50).toBeLessThan(g.growth.p50);
    expect(h.inWindowCentral).toBeLessThan(g.inWindowCentral);
  });

  it('does not need outdoor air to model a conditioned room', () => {
    const g = calendarYear(air.map(() => null), 'gallery', { n: 200, seed: 't' });
    expect(g.kos.every((k) => k.power !== null)).toBe(true);
    const h = calendarYear(air.map((t, i) => (i === 0 ? null : t)), 'hall', { n: 200, seed: 't' });
    expect(h.kos[0].power).toBeNull();
  });

  it('returns well under a tenth of the design draw at the top of its band', () => {
    const g = calendarYear(air, 'gallery', { n: 800, seed: 't' });
    expect(g.returned.p95).toBeLessThan(0.1);
    expect(g.returned.p05).toBeGreaterThan(0);
    expect(g.drivers[0].id).toBe('cell.powerDensity');
  });
});

describe('design checks', () => {
  const checks = designChecks();

  it('works out what two supercapacitors hold', () => {
    // ½ C V² for 350 F at 2.7 V is 0.354 Wh; a converter uses the top three quarters; two of them.
    expect(supercapWh()).toBeCloseTo(0.53, 2);
  });

  it('gives each check a claim, a finding and a verdict', () => {
    expect(checks.map((c) => c.id)).toEqual(['power-density', 'array-power', 'current-density', 'supercap', 'returned']);
    for (const c of checks) {
      expect(c.claim.length).toBeGreaterThan(10);
      expect(c.finding.length).toBeGreaterThan(10);
      expect(['holds', 'fails', 'open']).toContain(c.verdict);
      expect(c.label.length).toBeGreaterThan(3);
    }
  });

  it('finds the sheet power above anything the priors allow', () => {
    const sheet = CALENDAR_DESIGN.cellPowerW[0] / CALENDAR_DESIGN.anodeAreaM2;
    const [, hi] = bounds(CALENDAR_PRIORS.find((p) => p.id === 'cell.powerDensity')!.dist);
    expect(sheet).toBeGreaterThan(hi * 5);
    expect(checks.find((c) => c.id === 'power-density')!.verdict).toBe('fails');
  });

  it('finds the sheet current and power rows disagree', () => {
    const fromCurrent = CALENDAR_DESIGN.cellCurrentA[0] * CALENDAR_DESIGN.cellVoltageV;
    expect(fromCurrent).toBeGreaterThan(CALENDAR_DESIGN.cellPowerW[0]);
    expect(checks.find((c) => c.id === 'current-density')!.verdict).toBe('fails');
  });
});
