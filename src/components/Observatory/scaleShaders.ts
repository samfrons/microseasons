/**
 * The two drawn views of the micro tier: a CT slice through one panel and the
 * view down a microscope. Both are illustrations (nothing is built), but they
 * are drawn from the panel's own build sheet and from published values, so
 * that sizes, positions and greys are the ones a real instrument would give.
 *
 * CT slice: a cut through the thickness of the panel in `lib/twin/fabrication`
 * (two 6 mm panes 42 mm apart, mud below, water above), 110 mm square, moved
 * up and down the panel. Every material's grey is its X-ray attenuation at
 * 80 keV from `lib/xray`. Grain content follows the mapped soil of the place.
 *
 * Microscope: either a 50 µm field on a fibre of the felt anode (fluorescence
 * with a live/dead stain, or a scanning electron microscope), or a 200 µm
 * field of the water in a counting chamber (phase contrast, or fluorescence).
 * Fibres about 9 µm across, rod bacteria about 0.5 × 2 µm, algal cells 3 to
 * 8 µm: sizes as published for graphite felt, Geobacter and Chlorella.
 */
import { CAVITY, MUD_H, PANEL, WATER_H, part } from '@/lib/twin/fabrication';
import { MU, MU_WHITE, feltMu } from '@/lib/xray';

/** Width and height of the CT slice, mm. */
export const CT_FOV = 110;
/** Where the left edge of the slice is, mm from the panel's outer face. The glass coil hangs 26 mm outside that face. */
export const CT_Z0 = -32;

const box = (id: string, i = 0) => {
  const s = part(id).solids[i];
  if (s.kind !== 'box') throw new Error(`${id} is not a box`);
  return { z0: s.z, z1: s.z + s.t, y0: s.y - s.h / 2, y1: s.y + s.h / 2 };
};
const OUTER = box('rear');
const INNER = box('front');
const ANODE = box('anode');
const CATHODE = box('cathode');
const LID = box('lid');
const coil = part('coil').solids[0];
/** Heights of the three passes of the coil across the outer pane, and where its centre line runs. */
const COIL_Y = [330, 110, -110];
const COIL = { z: -18, r: coil.kind === 'tube' ? coil.r : 8, wall: 1.5 };

/** The panel from bottom to top, mm from its centre. */
export const CT = {
  bottom: -PANEL.h / 2,
  top: PANEL.h / 2,
  cavityBottom: CAVITY.bottom,
  mudTop: CAVITY.bottom + MUD_H,
  waterTop: CAVITY.bottom + MUD_H + WATER_H,
  cavityTop: CAVITY.bottom + CAVITY.h,
  cavityZ: [CAVITY.z, CAVITY.z + CAVITY.t] as const,
  outer: OUTER,
  inner: INNER,
  anode: ANODE,
  cathode: CATHODE,
  lid: LID,
  coilY: COIL_Y,
  coil: COIL,
  /** Heights at which the titanium wire passes through the felt: six passes. */
  wires: Array.from({ length: 6 }, (_, k) => ANODE.y0 + 10 + (k * (ANODE.y1 - ANODE.y0 - 20)) / 5),
} as const;

/** How far up the panel the slice can be moved: its centre, mm from the panel's centre. */
export const CT_RANGE = [CT.bottom + 45, CT.top - 35] as const;
/** Where the slice opens: the top of the anode, the mud over it, and the line where the water begins. */
export const CT_START = (CT.anode.y1 + CT.mudTop) / 2;

export interface CtLabel {
  text: string;
  /** Where the label points: mm from the outer face, and mm from the panel's centre. */
  z: number;
  y: number;
}

/** What is in a slice centred at a given height, for labelling: each part that shows, with a point inside it. */
export function ctLabels(centre: number): CtLabel[] {
  const lo = centre - CT_FOV / 2 + 7;
  const hi = centre + CT_FOV / 2 - 12;
  // A point part of the way up the stretch of a part that shows; null if too little of it does.
  const mid = (a: number, b: number, up = 0.5) => {
    const y0 = Math.max(a, lo);
    const y1 = Math.min(b, hi);
    return y1 - y0 < 5 ? null : y0 + (y1 - y0) * up;
  };
  const midZ = (CT.cavityZ[0] + CT.cavityZ[1]) / 2;
  const out: CtLabel[] = [];
  const add = (text: string, z: number, y: number | null) => y !== null && out.push({ text, z, y });
  add('Frame', 35, mid(CT.bottom, CT.bottom + 6));
  add('Seal', midZ, mid(CT.bottom + 14, CT.cavityBottom));
  add('Mud', CT.cavityZ[0] + 8, mid(CT.cavityBottom, CT.mudTop, 0.72));
  add('Anode felt', CT.anode.z0 + 3, mid(CT.anode.y0, CT.anode.y1, 0.4));
  for (const y of CT.wires) if (y > lo && y < hi) { out.push({ text: 'Titanium wire', z: (CT.anode.z0 + CT.anode.z1) / 2, y }); break; }
  add('Water', CT.cavityZ[0] + 8, mid(CT.mudTop, CT.waterTop, 0.3));
  add('Cathode', CT.cathode.z0 + 2.5, mid(CT.cathode.y0, CT.cathode.y1, 0.6));
  add('Air', midZ, mid(CT.waterTop, CT.cavityTop));
  add('Lid', midZ, mid(CT.lid.y0, CT.lid.y1));
  add('Frame', 35, mid(CT.top - 6, CT.top));
  for (const y of CT.coilY) if (y > lo + 12 && y < hi) out.push({ text: 'Coil', z: CT.coil.z - CT.coil.r, y: y + CT.coil.r + 5 });
  // From the top down, and never two labels on one line: a label too close to the one above keeps its part but moves down within it.
  out.sort((a, b) => b.y - a.y);
  return out.filter((l, i) => i === 0 || l.text === 'Coil' || out[i - 1].text === 'Coil' || out[i - 1].y - l.y >= 6);
}

/** In plain words, what the slice is centred on. */
export function ctWhere(centre: number): string {
  if (centre > CT.waterTop) return 'the air under the lid';
  if (centre > CT.cathode.y0 - 10 && centre < CT.cathode.y1 + 10) return 'the cathode, in the water';
  if (centre > CT.mudTop + 25) return 'the water';
  if (centre > CT.mudTop - 25) return 'where mud meets water';
  if (centre > CT.anode.y0 - 10 && centre < CT.anode.y1 + 25) return 'the anode, in the mud';
  return 'the mud';
}

const f = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
const grey = (mu: number) => f(+(mu / MU_WHITE).toFixed(4));

const COMMON = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform float uMode;
uniform float uA;
uniform float uSeed;
uniform vec4 uP;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
float capsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}
// An angular grain, chip or crumb inside one square of a grid: a shape cut by five straight sides.
// Returns how far inside the point is (1 inside, 0 outside); tone is a number of its own for each grain, facet for each side.
float chip(vec2 p, float cell, float prob, float salt, float soft, out float tone, out float facet) {
  vec2 g = p / cell + salt;
  vec2 id = floor(g);
  vec2 q = fract(g) - 0.5;
  tone = hash(id + 5.1);
  facet = 0.0;
  if (hash(id + 1.7) > prob) return 0.0;
  float r = mix(0.08, 0.30, pow(hash(id + 3.3), 2.0));
  // Scattered as far as the square allows without the grain crossing its edge.
  q -= (vec2(hash(id + 2.3), hash(id + 7.9)) - 0.5) * 2.0 * (0.46 - r * 1.12);
  float a0 = hash(id + 4.4) * 6.283;
  float d = -1.0;
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    float a = a0 + fk * 1.2566 + (hash(id + fk * 3.1 + 8.0) - 0.5) * 0.7;
    float e = dot(q, vec2(cos(a), sin(a))) - r * (0.75 + 0.35 * hash(id + fk + 11.0));
    if (e > d) { d = e; facet = hash(id + fk * 1.9 + 21.0); }
  }
  return smoothstep(soft / cell, -soft / cell, d);
}
`;

/** The CT slice. uA: height of the centre, mm. uP: sand share, grey of the mud, organic share. */
export const TOMO_FRAG = `${COMMON}
const float FOV = ${f(CT_FOV)};
const float G_WATER = ${grey(MU.water)};
const float G_GLASS = ${grey(MU.glass)};
const float G_BORO = ${grey(MU.borosilicate)};
const float G_QUARTZ = ${grey(MU.quartz)};
const float G_ALU = ${grey(MU.aluminium)};
const float G_SEAL = ${grey(MU.silicone)};
const float G_LID = ${grey(MU.acrylic)};
const float G_FELT_WATER = ${grey(feltMu(MU.water))};
const float G_DEBRIS = ${grey(MU.debris)};
const float G_TI = ${grey(MU.titanium)};
const float G_STEEL = ${grey(MU.steel)};
const float MUD_TOP = ${f(CT.mudTop)};
const float WATER_TOP = ${f(CT.waterTop)};

float rect(vec2 p, float z0, float z1, float y0, float y1) {
  vec2 c = vec2(z0 + z1, y0 + y1) * 0.5;
  vec2 d = abs(p - c) - vec2(z1 - z0, y1 - y0) * 0.5;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

// Wet sediment: a fine matrix too small for the scanner to resolve, sand and grit it can, plant fragments and gas.
float mud(vec2 p, float px) {
  float sand = uP.x;
  float organic = uP.z;
  vec2 s = p + uSeed * 31.0;
  float g = uP.y * (0.92 + 0.16 * fbm(s * 0.085)) + 0.02 * (noise(s * 2.4) - 0.5);
  // Spooned in a few centimetres at a time: faint lifts.
  g += 0.012 * sin(p.y * 0.21 + 2.0 * noise(vec2(p.x * 0.05, p.y * 0.02) + uSeed));
  float tone, facet;
  // Each size of grain on a grid of its own, turned a different way, so no rows show.
  float fine = chip(mat2(0.82, 0.57, -0.57, 0.82) * s, 0.9, 0.08 + 0.80 * sand, 3.0, px, tone, facet);
  g = mix(g, G_QUARTZ * (0.72 + 0.12 * tone), fine);
  float medium = chip(mat2(0.93, -0.37, 0.37, 0.93) * s, 2.3, 0.10 + 0.62 * sand, 11.0, px, tone, facet);
  g = mix(g, G_QUARTZ * (0.90 + 0.12 * tone), medium);
  // Grit up to the 5 mm of the sieve; one grain in twelve is a dense, iron-rich one.
  float grit = chip(mat2(0.98, 0.21, -0.21, 0.98) * s, 6.5, 0.05 + 0.22 * sand, 23.0, px, tone, facet);
  g = mix(g, G_QUARTZ * (tone > 0.92 ? 1.45 : 0.94 + 0.10 * tone), grit);
  // Plant fragments: thin, dark, lying every way.
  vec2 c = s / 7.0 + 40.0;
  vec2 id = floor(c);
  vec2 q = fract(c) - 0.5;
  if (hash(id + 2.0) < 0.12 + 0.6 * organic) {
    float a = hash(id + 6.0) * 3.1416;
    vec2 dir = vec2(cos(a), sin(a)) * (0.08 + 0.26 * hash(id + 9.0));
    float d = capsule(q, -dir, dir, 0.018 + 0.028 * hash(id + 12.0)) * 7.0;
    g = mix(g, G_DEBRIS, smoothstep(px, -px, d));
  }
  // Gas the mud makes: bubbles held where they form.
  c = s / 9.0 + 70.0;
  id = floor(c);
  q = fract(c) - 0.5;
  if (hash(id + 4.0) < 0.06 + 0.34 * organic) {
    q -= (vec2(hash(id + 1.0), hash(id + 3.0)) - 0.5) * 0.5;
    float d = (length(q * vec2(1.0, 0.8 + 0.4 * hash(id + 5.0))) - (0.03 + 0.14 * pow(hash(id + 8.0), 2.0))) * 9.0;
    g = mix(g, 0.0, smoothstep(px, -px, d));
  }
  return g;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(${f(CT_Z0)} + uv.x * FOV, uA + (uv.y - 0.5) * FOV);
  float px = FOV / uRes.y * 0.8;
  float z = p.x;
  float y = p.y;
  float g = 0.0;
  bool inside = z > 0.0 && z < ${f(PANEL.d)} && y > ${f(CT.bottom)} && y < ${f(CT.top)};

  // The wet space between the panes.
  float cav = rect(p, ${f(CT.cavityZ[0])}, ${f(CT.cavityZ[1])}, ${f(CT.cavityBottom)}, ${f(CT.cavityTop)});
  if (cav < px) {
    float line = MUD_TOP + 2.2 * (noise(vec2(z * 0.11 + uSeed, 3.1)) - 0.5) + 0.8 * (noise(vec2(z * 0.6, 9.0 + uSeed)) - 0.5);
    float fill;
    if (y > WATER_TOP + 1.5) fill = 0.0;
    else if (y > line + 5.0) {
      // Water, with a meniscus climbing the glass at the surface. Algae are too small and too close to water to show.
      float rise = 1.6 * (exp(-(z - ${f(CT.cavityZ[0])}) / 1.3) + exp(-(${f(CT.cavityZ[1])} - z) / 1.3));
      fill = G_WATER * smoothstep(px, -px, y - WATER_TOP - rise);
    } else {
      // A loose layer of settled floc a few millimetres deep, then the mud.
      float floc = smoothstep(4.0, 0.0, y - line);
      fill = mix(G_WATER, G_WATER + (uP.y - G_WATER) * 0.45, floc * floc);
      fill = mix(fill, mud(p, px), smoothstep(px, -px, y - line));
    }
    // Anode: graphite felt, nearly all pore. Its pores hold water, so it reads darker than the mud packed round it.
    float ragged = 0.35 * (noise(p * 1.7 + uSeed) - 0.5);
    float an = rect(p, ${f(CT.anode.z0)}, ${f(CT.anode.z1)}, ${f(CT.anode.y0)}, ${f(CT.anode.y1)}) + ragged;
    float felt = G_FELT_WATER + 0.035 * noise(p * vec2(2.0, 9.0)) + 0.05 * smoothstep(1.2, 0.0, -an) * noise(p * 3.0);
    fill = mix(fill, felt, smoothstep(px, -px, an));
    // Cathode: the same felt in water, where it hardly differs from the water; small bubbles cling in it.
    float ca = rect(p, ${f(CT.cathode.z0)}, ${f(CT.cathode.z1)}, ${f(CT.cathode.y0)}, ${f(CT.cathode.y1)});
    float cfelt = G_FELT_WATER + 0.02 * noise(p * vec2(2.0, 9.0));
    cfelt *= 1.0 - smoothstep(0.80, 0.86, noise(p * 2.6 + uSeed * 3.0));
    fill = mix(fill, cfelt, smoothstep(px, -px, ca));
    g = mix(g, fill, smoothstep(px, -px, cav));
  }

  // Glass panes, seal, lid.
  g = mix(g, G_GLASS, smoothstep(px, -px, rect(p, ${f(CT.outer.z0)}, ${f(CT.outer.z1)}, ${f(CT.outer.y0)}, ${f(CT.outer.y1)})));
  g = mix(g, G_GLASS, smoothstep(px, -px, rect(p, ${f(CT.inner.z0)}, ${f(CT.inner.z1)}, ${f(CT.inner.y0)}, ${f(CT.inner.y1)})));
  g = mix(g, G_SEAL, smoothstep(px, -px, rect(p, ${f(CT.cavityZ[0])}, ${f(CT.cavityZ[1])}, ${f(CT.outer.y0)}, ${f(CT.cavityBottom)})));
  g = mix(g, G_LID, smoothstep(px, -px, rect(p, ${f(CT.cavityZ[0])}, ${f(CT.cavityZ[1])}, ${f(CT.lid.y0)}, ${f(CT.lid.y1)})));
  // Frame: an aluminium channel, 3 mm thick, open towards the glass.
  float ys = abs(y);
  vec2 pf = vec2(z, ys);
  float fr = min(rect(pf, 0.0, ${f(PANEL.d)}, ${f(CT.top - 3)}, ${f(CT.top)}), min(rect(pf, 0.0, 3.0, ${f(CT.top - PANEL.wall)}, ${f(CT.top)}), rect(pf, ${f(PANEL.d - 3)}, ${f(PANEL.d)}, ${f(CT.top - PANEL.wall)}, ${f(CT.top)})));
  g = mix(g, G_ALU, smoothstep(px, -px, fr));

  // The glass coil on the outer face: three passes, water running inside.
  for (int k = 0; k < 3; k++) {
    float cy = k == 0 ? ${f(CT.coilY[0])} : k == 1 ? ${f(CT.coilY[1])} : ${f(CT.coilY[2])};
    float d = length(p - vec2(${f(CT.coil.z)}, cy)) - ${f(CT.coil.r)};
    if (d < px) {
      g = mix(g, G_BORO, smoothstep(px, -px, d));
      g = mix(g, G_WATER, smoothstep(px, -px, d + ${f(CT.coil.wall)}));
    }
  }

  // Metal. Titanium wire woven through the anode felt, cut six times.
  float streak = 0.0;
  float ay0 = ${f(CT.wires[0])};
  float pitch = ${f(CT.wires[1] - CT.wires[0])};
  float wk = clamp(floor((y - ay0) / pitch + 0.5), 0.0, 5.0);
  vec2 wire = vec2(${f((CT.anode.z0 + CT.anode.z1) / 2)} + (mod(wk, 2.0) < 0.5 ? -1.6 : 1.6), ay0 + wk * pitch);
  float wd = length(p - wire) - 0.5;
  g = mix(g, G_TI, smoothstep(px, -px, wd));
  if (abs(y - wire.y) < 4.0) {
    // A wire is far denser than anything round it. The reconstruction overshoots: a dark rim, and streaks in the plane of the cut, which this slice crosses as bands.
    float dz = abs(z - wire.x);
    g -= 0.16 * exp(-wd * wd / 1.6) * step(0.0, wd);
    streak += 0.11 * exp(-pow((y - wire.y) / 0.55, 2.0)) * sin(dz * 1.25 + wk * 2.0) * (0.5 + noise(vec2(dz * 0.4, wk * 7.0))) / (1.0 + dz * 0.10) * step(0.5, dz);
  }
  // Stainless mesh folded round the cathode felt: a wire every 2.5 mm on both faces.
  float my = clamp(floor((y - ${f(CT.cathode.y0)}) / 2.5 + 0.5), 0.0, ${f(Math.round((CT.cathode.y1 - CT.cathode.y0) / 2.5))});
  float mwy = ${f(CT.cathode.y0)} + my * 2.5;
  float md = min(length(p - vec2(${f(CT.cathode.z0 - 0.35)}, mwy)), length(p - vec2(${f(CT.cathode.z1 + 0.35)}, mwy))) - 0.3;
  g = mix(g, G_STEEL, smoothstep(px, -px, md));
  if (y > ${f(CT.cathode.y0 - 2)} && y < ${f(CT.cathode.y1 + 2)}) {
    float dz = abs(z - ${f((CT.cathode.z0 + CT.cathode.z1) / 2)});
    float band = exp(-pow((y - mwy) / 0.5, 2.0));
    g -= 0.22 * exp(-md * md / 1.2) * step(0.0, md);
    streak += band * (0.10 * sin(dz * 0.9 + my * 1.7 + 3.0 * noise(vec2(dz * 0.15, my * 3.0))) + 0.04) * (0.4 + 1.2 * noise(vec2(dz * 0.22, my * 5.0 + 2.0))) / (1.0 + dz * 0.05);
    // Between the two rows of steel the beam is starved and the picture sinks.
    streak -= 0.04 * smoothstep(4.5, 1.0, dz);
  }

  // Streaks run on into the air beside the panel and die away there.
  g += streak * smoothstep(52.0, 34.0, abs(z - 35.0));
  if (inside) {
    // Beam hardening: the outside of a dense object reads a little brighter than its middle.
    g *= 1.0 + 0.05 * pow(abs(z - 35.0) / 35.0, 2.0);
    // Ring artefacts: rings round the scanner's axis in the cut plane, so faint upright stripes in this slice, mirrored about the axis.
    g += 0.014 * (hash(vec2(floor(abs(z - 35.0) / 0.3), 3.0)) - 0.5) * exp(-abs(z - 35.0) / 22.0);
  }
  // Photon noise: grainier where the beam crossed more material.
  float n = hash(floor(gl_FragCoord.xy / 1.5) + uSeed) + hash(floor(gl_FragCoord.xy / 1.5) + 17.0 + uSeed) - 1.0;
  g += n * (inside ? 0.045 : 0.014);
  g = clamp(g, 0.0, 1.0);
  // Air is not quite black on a reconstruction.
  gl_FragColor = vec4(vec3(0.025 + 0.975 * g), 1.0);
}`;

/**
 * The microscope. uMode: 1 anode in fluorescence, 2 anode in the electron
 * microscope, 3 water in phase contrast, 4 water in fluorescence.
 * uA: focus, 0 to 1. uP.x: share of the anode settled, 0 to 1.
 */
export const MICRO_FRAG = `${COMMON}
// Three fibres of the felt crossing the field at different depths. Index 0 is deepest.
void fibre(int k, out vec2 c, out float ang, out float r, out float zc) {
  float w = sin(uSeed * 1.7 + float(k) * 2.1);
  if (k == 0) { c = vec2(-7.0, 10.0); ang = -0.62 + 0.22 * w; r = 4.2; zc = -11.0; }
  else if (k == 1) { c = vec2(10.0, -5.0); ang = 1.22 + 0.20 * w; r = 4.9; zc = -4.5; }
  else { c = vec2(-2.0, -4.0); ang = 0.30 + 0.18 * w; r = 4.5; zc = 0.0; }
}

// A fibre of the anode with what lives on it. 50 micrometres across the picture.
vec3 anode(vec2 uv, bool sem) {
  vec2 P = (uv - 0.5) * 50.0;
  float zf = 4.5 + (uA - 0.5) * 28.0;
  float cov = clamp(uP.x, 0.0, 1.0);
  float px = 50.0 / uRes.y;
  vec3 col = sem ? vec3(0.02 + 0.025 * fbm(P * 0.08 + uSeed)) : vec3(0.006, 0.012, 0.009) + vec3(0.0, 0.012, 0.004) * cov;
  for (int k = 0; k < 3; k++) {
    vec2 c; float ang; float r; float zc;
    fibre(k, c, ang, r, zc);
    vec2 t = vec2(cos(ang), sin(ang));
    vec2 nrm = vec2(-t.y, t.x);
    float d = dot(P - c, nrm);
    float s = dot(P - c, t);
    float edge = r - abs(d);
    if (edge < -9.0) continue;
    if (edge < 0.0) {
      // Beside a nearer fibre: the electron microscope sees less of what lies under it; in fluorescence its own cells glow out of focus.
      if (sem) col *= 1.0 - 0.45 * smoothstep(-3.0, 0.0, edge);
      else col += vec3(0.08, 0.28, 0.10) * cov * exp(edge * 0.55) * smoothstep(-9.0, -4.0, edge) / (1.0 + 0.2 * abs(zc - zf));
      continue;
    }
    float x = clamp(d / r, -0.999, 0.999);
    float cz = sqrt(1.0 - x * x);
    // Unrolled surface of the cylinder, in micrometres, and the height of this point of it.
    vec2 q = vec2(s, asin(x) * r) + float(k) * 37.0 + uSeed * 3.0;
    float h = zc + r * cz;
    float clump = smoothstep(0.28, 0.66, fbm(q * 0.16 + 9.0));
    // Rods about 0.5 by 2 micrometres, lying on the fibre. A second layer once most of it is settled.
    float rod = 9.0;
    float who = 0.0;
    for (int L = 0; L < 2; L++) {
      float fl = float(L);
      float pr = cov * (0.22 + 1.05 * clump) * (L == 0 ? 1.0 : smoothstep(0.55, 1.0, cov));
      vec2 gq = q / 2.3 + fl * vec2(5.3, 2.7);
      vec2 id = floor(gq);
      vec2 fq = fract(gq);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 cid = id + vec2(float(i), float(j));
        float hh = hash(cid + fl * 13.0 + 0.5);
        if (hh > pr) continue;
        vec2 ctr = vec2(float(i), float(j)) + 0.5 + (vec2(hash(cid + 3.1), hash(cid + 8.7)) - 0.5) * 0.6;
        float a = (hash(cid + 5.5) - 0.5) * 2.4;
        vec2 dir = vec2(cos(a), sin(a)) * (0.26 + 0.12 * hash(cid + 6.6));
        float dd = capsule(fq, ctr - dir, ctr + dir, 0.112) * 2.3;
        if (dd < rod) { rod = dd; who = hash(cid + 12.3); }
      }
    }
    float tone, facet;
    float crumb = chip(q, 5.5, 0.26, 17.0, px, tone, facet);
    float film = smoothstep(0.52, 0.78, fbm(q * 0.24 + 3.0)) * smoothstep(0.25, 0.9, cov);
    vec3 fc;
    if (sem) {
      // Secondary electrons: surfaces tilted away from the detector and thin edges are brighter.
      float base = 0.24 + 0.46 * pow(1.0 - cz, 1.5);
      base *= 0.80 + 0.40 * noise(vec2(q.y * 4.2, q.x * 0.07));
      base *= 0.92 + 0.16 * noise(q * 3.0);
      // The slime the cells make dries to a smooth skin that hides the grooves of the fibre.
      base = mix(base, 0.36 + 0.10 * noise(q * 1.4), film * 0.65);
      base *= 1.0 - 0.38 * smoothstep(0.30, 0.0, rod);
      float body = 0.56 + 0.34 * smoothstep(-0.27, 0.0, rod);
      base = mix(base, body, smoothstep(0.05, -0.05, rod));
      base = mix(base, 0.50 + 0.42 * facet, crumb);
      base *= mix(0.50, 1.0, clamp((zc + 12.0) / 12.0, 0.0, 1.0));
      fc = vec3(base);
    } else {
      // Carbon is black in fluorescence; what lights is the stain in the cells, sharp only at the height in focus.
      float blur = abs(h - zf);
      // Far from focus a cell is a wide dim disc; past a micrometre or so of spread it is left to the haze below.
      float soft = min(0.10 + 0.34 * blur, 1.1);
      float lit = smoothstep(soft, -0.15, rod) / (1.0 + 0.45 * blur * blur);
      vec3 dye = who < 0.09 ? vec3(1.0, 0.20, 0.10) : vec3(0.28, 1.0, 0.32);
      // The fibre itself shows only as a faint body: a little of the lamp scattered back from its grooved surface.
      float body = (0.022 + 0.05 * pow(1.0 - cz, 2.0)) * (0.8 + 0.4 * noise(vec2(q.y * 4.2, q.x * 0.07))) / (1.0 + 0.10 * blur);
      fc = vec3(0.75, 0.95, 1.0) * body;
      fc += dye * lit * 1.25;
      // Out of focus cells do not vanish; they spread into a haze.
      fc += vec3(0.05, 0.20, 0.07) * cov * (0.25 + 0.75 * smoothstep(0.2, 0.8, fbm(q * 0.07 + 9.0))) * (1.0 - exp(-blur * 0.5)) / (1.0 + 0.10 * blur);
      fc += vec3(0.03, 0.10, 0.04) * film / (1.0 + blur);
      fc += vec3(0.10, 0.08, 0.04) * crumb / (1.0 + 2.0 * blur * blur);
    }
    col = mix(col, fc, smoothstep(0.0, sem ? 0.12 : 0.5, edge));
  }
  return col;
}

// The water above the mud in a counting chamber 0.1 mm deep: 200 micrometres across the picture, lines every 50.
vec3 water(vec2 uv, bool fluo) {
  vec2 P = (uv - 0.5) * 200.0 + vec2(62.0, 41.0);
  float zf = (uA - 0.5) * 40.0;
  // Ruled lines: single every 50 micrometres, triple where a group of sixteen squares ends.
  vec2 m = abs(mod(P + 25.0, 50.0) - 25.0);
  vec2 m3 = abs(abs(mod(P + 100.0, 200.0) - 100.0) - 3.2);
  float lineD = min(min(m.x, m.y), min(m3.x, m3.y));
  float ruled = smoothstep(0.75 + 0.05 * abs(zf), 0.15, lineD) / (1.0 + 0.02 * zf * zf);
  vec3 col = fluo ? vec3(0.006) + vec3(0.012, 0.014, 0.016) * ruled : vec3(0.50 + 0.035 * fbm(P * 0.02 + uSeed)) + 0.10 * ruled - 0.05 * smoothstep(1.8, 0.7, lineD) * (1.0 - ruled);
  // Bacteria loose in the water: too small to show a shape, jostled by the water.
  vec2 bg = P / 21.0 + uSeed * 5.0 + 90.0;
  vec2 bid = floor(bg);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 cid = bid + vec2(float(i), float(j));
    float hh = hash(cid + 1.0);
    if (hh > 0.55) continue;
    vec2 ctr = (cid + 0.5 + (vec2(hash(cid + 2.0), hash(cid + 3.0)) - 0.5) * 0.8) * 21.0
      + 1.4 * vec2(sin(uTime * (1.3 + hh) + hh * 50.0) + sin(uTime * 2.9 + hh * 20.0), cos(uTime * (1.1 + hh) + hh * 31.0) + cos(uTime * 3.3 + hh * 70.0));
    float a = hh * 40.0 + 0.6 * sin(uTime * 1.7 + hh * 9.0);
    vec2 dir = vec2(cos(a), sin(a)) * 0.7;
    vec2 rel = P + uSeed * 105.0 + 1890.0 - ctr;
    float bz = (hash(cid + 4.0) - 0.3) * 40.0;
    float blur = abs(bz - zf);
    float dd = capsule(rel, -dir, dir, 0.32);
    float on = smoothstep(0.25 + 0.2 * blur, -0.1, dd) / (1.0 + 0.02 * blur * blur);
    if (fluo) col += vec3(0.25, 0.95, 0.35) * on * 0.9;
    else col = mix(col, vec3(0.22), on * 0.8) + 0.10 * smoothstep(1.2, 0.3, dd) * (1.0 - on) / (1.0 + 0.1 * blur);
  }
  // Algal cells, 3 to 8 micrometres: most have sunk to the floor of the chamber, a few are still on the way down.
  vec2 g = P / 13.0 + uSeed * 7.0;
  vec2 gid = floor(g);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 cid = gid + vec2(float(i), float(j));
    float hh = hash(cid + 7.0);
    if (hh > 0.34) continue;
    float h2 = hash(cid + 5.0);
    vec2 ctr = (cid + 0.5 + (vec2(hash(cid + 1.0), hash(cid + 2.0)) - 0.5) * 0.7) * 13.0 + 0.10 * vec2(sin(uTime * 0.9 + h2 * 40.0), cos(uTime * 0.7 + h2 * 23.0));
    vec2 rel = P + uSeed * 91.0 - ctr;
    float r = 1.5 + 2.8 * pow(h2, 1.6);
    float cz = hash(cid + 9.0) < 0.8 ? 0.0 : 6.0 + 26.0 * hash(cid + 11.0);
    float blur = abs(cz - zf);
    float d = length(rel) - r;
    float soft = 0.22 + 0.30 * blur;
    float in_ = smoothstep(soft, -soft, d);
    // The chloroplast is a cup that fills most of the cell; the nucleus sits in its opening.
    vec2 cupDir = vec2(cos(h2 * 50.0), sin(h2 * 50.0));
    float cup = smoothstep(0.80, 0.30, dot(rel / r, cupDir));
    // A mother cell about to release four daughters.
    bool mother = r > 3.4 && hash(cid + 13.0) < 0.35;
    if (mother) {
      vec2 qd = abs(rel) - r * 0.36;
      cup = smoothstep(r * 0.36, r * 0.20, length(qd));
    }
    float fade = 1.0 / (1.0 + 0.03 * blur * blur);
    if (fluo) {
      // Chlorophyll lights red by itself; a DNA stain lights the nucleus and the bacteria green.
      col += vec3(1.0, 0.12, 0.06) * in_ * cup * (0.85 + 0.3 * noise(rel * 1.6 + h2 * 9.0)) * fade;
      col += vec3(0.5, 0.05, 0.03) * exp(-max(d, 0.0) / (1.2 + 0.5 * blur)) * 0.22 * fade;
      if (!mother) col += vec3(0.25, 0.95, 0.35) * smoothstep(soft + 0.1, -0.1, length(rel - cupDir * r * 0.55) - r * 0.18) * 0.8 * fade;
    } else {
      // Phase contrast: a cell denser than water is dark, ringed by a bright halo; the chloroplast darker still.
      vec3 cell = mix(vec3(0.33, 0.37, 0.27), vec3(0.13, 0.19, 0.09), cup) * (0.9 + 0.2 * noise(rel * 1.8 + h2 * 9.0));
      cell = mix(cell, vec3(0.08, 0.10, 0.06), smoothstep(0.30, 0.0, abs(d + 0.18)) * 0.8);
      col += 0.30 * exp(-max(d, 0.0) / (0.9 + 0.5 * blur)) * (1.0 - in_) * fade;
      col = mix(col, cell, in_ * (0.35 + 0.65 * fade));
    }
  }
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = uMode < 2.5 ? anode(uv, uMode > 1.5) : water(uv, uMode > 3.5);
  bool sem = uMode > 1.5 && uMode < 2.5;
  // Camera noise; an electron micrograph is a single slow scan, so its grain does not move.
  float t = sem ? 0.0 : floor(uTime * 12.0);
  c += (sem ? 0.07 : 0.03) * (hash(gl_FragCoord.xy + t * 7.0) - 0.5);
  if (!sem) {
    // A light microscope's field darkens a little towards its edge.
    vec2 v = uv - 0.5;
    c *= 1.0 - 0.9 * dot(v, v) * dot(v, v) * 4.0;
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
