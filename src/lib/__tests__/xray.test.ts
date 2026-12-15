import { MU, feltMu, mudMu, MU_WHITE } from '@/lib/xray';

describe('X-ray attenuation at 80 keV', () => {
  it('matches the published values for water, titanium and steel', () => {
    expect(MU.water).toBeCloseTo(0.184, 3);
    expect(MU.titanium).toBeCloseTo(1.83, 2);
    expect(MU.steel).toBeGreaterThan(4.5);
    expect(MU.steel).toBeLessThan(5.5);
  });
  it('orders the parts of a panel the way a scan would show them', () => {
    const mud = mudMu(1.3);
    expect(MU.air).toBeLessThan(MU.debris);
    expect(MU.debris).toBeLessThan(MU.water);
    // Felt is nearly all pore: in water it is almost water, and darker than mud.
    expect(feltMu(MU.water) - MU.water).toBeLessThan(0.01);
    expect(feltMu(MU.water)).toBeLessThan(mud);
    expect(mud).toBeLessThan(MU.quartz);
    expect(Math.abs(MU.glass - MU.quartz)).toBeLessThan(0.02);
    expect(MU.glass).toBeLessThan(MU_WHITE);
    expect(MU.titanium).toBeGreaterThan(MU_WHITE);
  });
  it('makes denser mud brighter', () => {
    expect(mudMu(1.6)).toBeGreaterThan(mudMu(1.1));
    expect(mudMu(1.1)).toBeGreaterThan(MU.water);
  });
});
