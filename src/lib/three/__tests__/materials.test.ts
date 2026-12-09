import { heightField, noise, pictureField, tierFor } from '@/lib/three/materials';

describe('procedural surfaces', () => {
  it('are deterministic and stay within 0..1', () => {
    for (const k of ['oak', 'felt', 'cloth', 'brushed', 'grain'] as const) {
      const a = heightField(k, 128);
      const b = heightField(k, 128);
      expect(Array.from(a)).toEqual(Array.from(b));
      expect(Math.min(...a)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...a)).toBeLessThanOrEqual(1);
      expect(Math.max(...a) - Math.min(...a)).toBeGreaterThan(0.2);
    }
  });
  it('tile without a seam', () => {
    const n = noise(64, 4, 4, 7);
    let jump = 0;
    for (let y = 0; y < 64; y++) jump = Math.max(jump, Math.abs(n[y * 64 + 63] - n[y * 64]));
    expect(jump).toBeLessThan(0.2);
  });
  it('draws mud brown and water green', () => {
    const mean = (d: Uint8Array) => [0, 1, 2].map((c) => d.reduce((a, v, i) => (i % 4 === c ? a + v : a), 0) / (d.length / 4));
    const mud = mean(pictureField('mud', 64));
    const water = mean(pictureField('culture', 64));
    expect(mud[0]).toBeGreaterThan(mud[2]);
    expect(water[1]).toBeGreaterThan(water[0]);
    expect(water[1]).toBeGreaterThan(water[2]);
  });
});

describe('tierFor', () => {
  const base = { renderer: 'ANGLE (Apple, Apple M2)', cores: 8, memoryGb: 8, phone: false };
  it('is high on an ordinary laptop', () => expect(tierFor(base)).toBe('high'));
  it('is low on a software renderer', () => expect(tierFor({ ...base, renderer: 'Google SwiftShader' })).toBe('low'));
  it('is low on a phone', () => expect(tierFor({ ...base, phone: true })).toBe('low'));
  it('is low on a small machine', () => expect(tierFor({ ...base, cores: 4, memoryGb: 4 })).toBe('low'));
  it('does not punish a browser that hides its hardware', () => expect(tierFor({ ...base, cores: 0, memoryGb: 0 })).toBe('high'));
});
