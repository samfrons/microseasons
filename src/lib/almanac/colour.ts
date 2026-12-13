/**
 * The colour of each span on the wheel. The plan names four colours, one per
 * quarter of the year; the 72 spans run smoothly through them, and each is
 * lifted or deepened a little by how much sun that span usually gets. Mixing
 * is done in OKLab so the steps look even.
 */
import type { Design, SpanClimate } from './types';

type Lab = [number, number, number];

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (v: unknown): v is string => typeof v === 'string' && HEX.test(v);

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToLab(hex: string): Lab {
  const n = parseInt(hex.slice(1), 16);
  const r = toLinear(((n >> 16) & 255) / 255);
  const g = toLinear(((n >> 8) & 255) / 255);
  const b = toLinear((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

export function labToHex([L, a, b]: Lab): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return `#${rgb.map((c) => Math.round(Math.min(1, Math.max(0, toSrgb(c))) * 255).toString(16).padStart(2, '0')).join('')}`;
}

/** Used when a plan's colours cannot be read: the site's own quiet greens and ochres. */
export const FALLBACK_DESIGN: Design = {
  accent: '#c2410c',
  quarters: ['#8fae8b', '#d9b44a', '#b8683f', '#7f93a8'],
  paper: '#f7f5ef',
  motif: '',
};

/** 72 colours, one per span. */
export function spanColours(design: Design, climate: SpanClimate[] | null): string[] {
  const anchors = design.quarters.map(hexToLab);
  const sun = climate?.map((s) => s.sun) ?? [];
  const lo = Math.min(...sun);
  const hi = Math.max(...sun);
  return Array.from({ length: 72 }, (_, i) => {
    // Each quarter's colour sits at the middle of its quarter: spans 9.5, 27.5, 45.5, 63.5.
    const pos = (((i + 0.5 - 9) / 18) % 4 + 4) % 4;
    const q = Math.floor(pos);
    const f = pos - q;
    const ease = f * f * (3 - 2 * f);
    const a = anchors[q];
    const b = anchors[(q + 1) % 4];
    const lift = sun.length && hi > lo ? ((sun[i] - lo) / (hi - lo) - 0.5) * 0.07 : 0;
    return labToHex([a[0] + (b[0] - a[0]) * ease + lift, a[1] + (b[1] - a[1]) * ease, a[2] + (b[2] - a[2]) * ease]);
  });
}

/** Black or white, whichever reads better on a colour. */
export function inkOn(hex: string): '#0b0b0b' | '#ffffff' {
  return hexToLab(hex)[0] > 0.62 ? '#0b0b0b' : '#ffffff';
}
