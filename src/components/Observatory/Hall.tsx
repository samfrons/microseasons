'use client';

/**
 * The installation as a place: 72 glass panels hung in a ring in a dark hall,
 * a year you can walk around and between. Each panel holds backlit algae over
 * living mud; the mud is drawn the way an ant farm shows its colony, as
 * contour bands with galleries and chambers running through them. Every
 * panel's pattern is its own. The backlight follows the data: all on, only
 * the microseasons the satellite saw, or only the ones a visitor wrote on.
 *
 * One instanced box and one fragment shader draw all 72 panels. A concept
 * render: the light is a mains backlight, and no panel has been built.
 */
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ALGAE_STYLES, HALL, MUD_STYLES, RING_RADII, hallExtent, hallLayoutFor, litLevels, panelRecipes, serpentinePath, type HallLayout, type HallPanel, type LitMode } from '@/lib/hall';
import { succession } from '@/lib/succession';
import { RELIABILITY, lookFor, modelVoltage, V_PLATEAU, observatory, type Place, type PlaceKey } from '@/lib/observatory';
import { drawScreen, kindAt } from '@/lib/screenArt';
import { microseasons } from '@/data/microseasons';
import { FirstFrames, tuneRenderer, useReducedMotion } from '@/components/Model/SceneKit';
import { probeTier } from '@/lib/three/materials';

/**
 * One slow gradient round the year instead of 72 separate colours: ice, first
 * green, deep green, olive, amber, rust, grey, and back to ice. Each panel
 * leans a little toward its own microseason's colour from the calendar. A
 * design choice, not a measured pigment.
 */
const YEAR: [number, string][] = [
  [0, '#b9c6cb'], [9, '#c9cfa4'], [18, '#9dbb6c'], [29, '#4f8f58'], [39, '#7f9448'],
  [48, '#b98f4c'], [55, '#9c5f44'], [63, '#807c80'], [72, '#b9c6cb'],
];
const PALETTE = microseasons.slice(0, 72).map((m, i) => {
  const k = YEAR.findIndex(([at]) => at > i);
  const [a0, c0] = YEAR[k - 1];
  const [a1, c1] = YEAR[k];
  const tone = new THREE.Color(c0).lerp(new THREE.Color(c1), (i - a0) / (a1 - a0)).lerp(new THREE.Color(m.colors[1] ?? m.colors[0]), 0.16);
  const hsl = { h: 0, s: 0, l: 0 };
  tone.getHSL(hsl);
  const bright = new THREE.Color().setHSL(hsl.h, Math.min(0.5, hsl.s * 1.15), 0.56);
  const deep = new THREE.Color().setHSL(hsl.h, Math.min(0.45, hsl.s), 0.035);
  return { deep, bright };
});


/**
 * Where the 72 hang right now. The hall can be re-hung (three rings, or a
 * serpentine walk); while it moves, Mover eases every panel toward its new
 * place and bumps MOVE.stamp, and everything fixed to a panel re-lays itself.
 */
const PANELS: HallPanel[] = hallLayoutFor('rings').map((p) => ({ ...p }));
const MOVE = { stamp: 0 };
const EXTENT: Record<HallLayout, number> = { rings: hallExtent('rings'), serpentine: hallExtent('serpentine') };
/** How far in front of a panel a person stands to read it. */
const STAND = 1.5;

function Mover({ layout }: { layout: HallLayout }) {
  const run = useRef<{ from: HallPanel[]; to: HallPanel[]; t: number } | null>(null);
  const first = useRef(true);
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useEffect(() => {
    const to = hallLayoutFor(layout);
    if (first.current || still) {
      first.current = false;
      to.forEach((p, i) => Object.assign(PANELS[i], p));
      MOVE.stamp++;
      return;
    }
    run.current = { from: PANELS.map((p) => ({ ...p })), to, t: 0 };
  }, [layout, still]);
  useFrame((_, dt) => {
    const r = run.current;
    if (!r) return;
    r.t += Math.min(dt, 0.05);
    let done = true;
    for (let i = 0; i < 72; i++) {
      // A wave through the year: each panel sets off a moment after the one before.
      const u = Math.max(0, Math.min(1, (r.t - i * 0.009) / 1.5));
      if (u < 1) done = false;
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const a = r.from[i];
      const b = r.to[i];
      let d = b.rotY - a.rotY;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      PANELS[i].x = a.x + (b.x - a.x) * e;
      PANELS[i].z = a.z + (b.z - a.z) * e;
      PANELS[i].rotY = a.rotY + d * e;
      PANELS[i].arc = b.arc;
    }
    MOVE.stamp++;
    if (done) run.current = null;
  });
  return null;
}

/** Runs `lay` once, and again on every frame in which the panels moved. */
function useRelay(lay: () => void) {
  const seen = useRef(-1);
  useEffect(() => {
    seen.current = MOVE.stamp;
    lay();
  }, [lay]);
  useFrame(() => {
    if (seen.current === MOVE.stamp) return;
    seen.current = MOVE.stamp;
    lay();
  });
}
const TOP = HALL.eye + HALL.panelH / 2;

const WHITE = new THREE.Color(1, 1, 1);
const RICH_DEEP = new THREE.Color(0, 0.09, 0.035);
const RICH_BRIGHT = new THREE.Color(0.74, 1, 0.16);
const RICH_EARTH = new THREE.Color(0.23, 0.14, 0.055);

const VERT = /* glsl */ `
attribute float aLit;
attribute float aGreen;
attribute float aMud;
attribute vec4 aShape;
attribute vec4 aStyle;
attribute vec3 aDeep;
attribute vec3 aBright;
attribute vec3 aEarth;
attribute vec4 aBand;
varying vec4 vBand;
varying vec2 vUv;
varying vec3 vN;
varying float vSeed;
varying float vLit;
varying float vGreen;
varying float vMud;
varying float vSel;
varying float vDepth;
varying vec4 vShape;
varying vec3 vStyle;
varying vec3 vDeep;
varying vec3 vBright;
varying vec3 vEarth;
void main() {
  vUv = uv; vN = normal; vSeed = aStyle.w; vLit = aLit; vGreen = aGreen; vMud = aMud; vSel = aShape.w;
  vShape = aShape; vStyle = aStyle.xyz; vDeep = aDeep; vBright = aBright; vEarth = aEarth; vBand = aBand;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uFog;
uniform float uFogD;
varying vec2 vUv;
varying vec3 vN;
varying float vSeed;
varying float vLit;
varying float vGreen;
varying float vMud;
varying float vSel;
varying float vDepth;
varying vec4 vShape;
varying vec3 vStyle;
varying vec3 vDeep;
varying vec3 vBright;
varying vec3 vEarth;
varying vec4 vBand;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
// Cells: x = distance to the nearest point, y = distance to the nearest wall.
vec2 voro(vec2 p) {
  vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    float d = length(g + vec2(hash(i + g), hash(i + g + 17.3)) - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  return vec2(d1, d2 - d1);
}

void main() {
  const vec3 ACID = vec3(0.74, 1.0, 0.16);
  float aspect = ${(HALL.panelW / HALL.panelH).toFixed(4)};
  vec2 bw = vec2(0.020, 0.013);
  vec2 edge = min(vUv, 1.0 - vUv);
  bool face = abs(vN.z) > 0.5;
  vec3 col;

  if (!face || edge.x < bw.x || edge.y < bw.y) {
    // Frame: near-black metal; the chosen panel's frame is the acid accent.
    col = mix(vec3(0.010), ACID, vSel * (face ? 0.95 : 0.4));
  } else {
    vec2 p = (vUv - bw) / (1.0 - 2.0 * bw);
    vec2 q = vec2(p.x * aspect, p.y);
    float s = vSeed * 31.7;
    int algae = int(vStyle.x + 0.5);
    int mud = int(vStyle.y + 0.5);
    float vivid = vStyle.z;

    // The mud line: its height, lean and roughness are this microseason's.
    float hx = mud == 1 ? (floor(p.x * 6.0) + 0.5) / 6.0 : p.x;
    float h = vShape.x + vShape.y * 0.20 * (hx - 0.5)
      + vShape.z * (0.07 * sin(hx * 5.0 + s) + 0.12 * (noise(vec2(hx * 4.0 + s, s)) - 0.5));
    bool inMud = p.y < h;
    // Wet seasons lift clods of mud into the culture.
    if (mud == 3 && p.y < h + 0.22 && fbm(q * 5.0 + s) > 0.63 + 0.5 * (p.y - h)) inMud = true;

    if (inMud) {
      // Mud, as a map of itself: contour lines over earth bands.
      vec2 m = q * 4.2 + s;
      m += 0.6 * vec2(fbm(m + 3.1), fbm(m + 7.7));
      float n = fbm(m);
      float band = floor(n * 6.0) / 6.0;
      float f = fract(n * 18.0);
      float fine = smoothstep(0.10, 0.0, min(f, 1.0 - f));
      float fb = fract(n * 6.0);
      float bold = smoothstep(0.035, 0.0, min(fb, 1.0 - fb));
      vec3 sand = mix(vEarth * 4.2, vBright, 0.22);
      col = mix(vEarth * 0.09, vEarth, band * band * 2.2);
      col += fine * sand * mix(0.11, 0.22, vivid) + bold * sand * mix(0.26, 0.5, vivid);

      float gallery = 0.0;
      float flow = 0.0;
      if (mud == 0) {
        // Galleries and chambers, the way an ant farm shows its colony.
        vec2 t1 = q * vec2(13.0, 19.0) + s * 1.7 + 0.8 * vec2(fbm(q * 3.0 + s), fbm(q * 3.0 - s));
        float g1 = abs(noise(t1) - 0.5);
        float g2 = abs(noise(q * vec2(29.0, 41.0) + s * 4.3) - 0.5);
        float side = smoothstep(0.030, 0.012, g2) * smoothstep(0.16, 0.05, g1);
        float chamber = smoothstep(0.80, 0.83, noise(q * vec2(9.0, 13.0) + s * 2.9)) * smoothstep(0.12, 0.03, g1);
        gallery = max(max(smoothstep(0.026, 0.012, g1), side * 0.7), chamber * 0.8);
        flow = noise(t1 * 1.7);
      } else if (mud == 1) {
        // Dry: the mud cracks into plates, each its own tone.
        vec2 v = voro(q * 8.5 + s);
        gallery = smoothstep(0.022, 0.006, v.y);
        col *= 0.85 + 0.3 * hash(floor(q * 8.5 + s) + 3.0);
        flow = v.x * 2.0;
      } else if (mud == 2) {
        // Cold: nothing moves; only the contours and a few old runs.
        float g1 = abs(noise(q * vec2(9.0, 13.0) + s * 1.7) - 0.5);
        gallery = smoothstep(0.022, 0.010, g1) * 0.35;
        col += bold * sand * 0.25;
      } else {
        // Wet: braided channels running across.
        vec2 t1 = vec2(q.x * 3.0, q.y * 21.0) + s + vec2(0.0, 2.4 * fbm(q * vec2(2.5, 1.0) + s));
        float g1 = abs(noise(t1) - 0.5);
        float g2 = abs(noise(t1 * vec2(1.7, 1.3) + 9.0) - 0.5);
        gallery = max(smoothstep(0.045, 0.02, g1), smoothstep(0.028, 0.010, g2) * 0.6);
        flow = noise(t1 * 1.3) + q.x * 0.4;
      }
      gallery = clamp(gallery, 0.0, 1.0);
      // Slow sparks along the runs: livelier where the model says warmer soil.
      float spark = pow(0.5 + 0.5 * sin(flow * 50.0 - uTime * 1.4), 12.0) * vMud * (0.35 + 1.3 * smoothstep(0.22, 0.0, abs(p.y - max(0.07, vShape.x * 0.42))));
      col = mix(col, sand * mix(0.62, 0.9, vivid), gallery * 0.9);
      col += gallery * spark * mix(vec3(1.0, 0.50, 0.16), vBright, 0.4) * mix(0.9, 1.6, vivid);
      // Bacteria and minerals band the mud against the glass, in blotches: a
      // wide patchy band a little below the surface, and black sulfide lower down.
      float depth = clamp((h - p.y) / max(h, 0.05), 0.0, 1.0);
      float blot = fbm(q * vec2(5.0, 9.0) + s * 2.3);
      float bandAt = smoothstep(0.30, 0.0, abs(depth - 0.26 - 0.10 * (blot - 0.5)));
      col = mix(col, vBand.rgb * (0.55 + 0.9 * blot), bandAt * smoothstep(0.32, 0.62, blot + 0.25 * vBand.a) * vBand.a);
      float sulf = smoothstep(0.62, 0.78, fbm(q * vec2(7.0, 6.0) - s)) * smoothstep(0.45, 0.8, depth);
      col = mix(col, vec3(0.012), sulf * 0.7);
      // A thin living film where mud meets water.
      col = mix(col, mix(vBright, vEarth, 0.5) * 0.7, smoothstep(0.05, 0.0, depth) * 0.5);
      col *= 0.6 + 0.4 * clamp(p.y / max(h, 0.05), 0.0, 1.0);
    } else if (p.y < 0.93) {
      // The culture. g is how much light gets through at this point.
      float g = 0.0;
      vec3 add = vec3(0.0);
      bool bubbles = false;
      if (algae == 0) {
        // Frozen: still, pale, cracked like lake ice.
        vec2 v = voro(q * 5.5 + s);
        vec2 v2 = voro(q * 15.0 - s);
        g = 0.30 + 0.30 * fbm(q * 3.0 + s) + 0.10 * hash(floor(q * 5.5 + s));
        add = (smoothstep(0.016, 0.0, v.y) * 0.5 + smoothstep(0.012, 0.0, v2.y) * 0.14) * mix(vBright, vec3(1.0), 0.6);
      } else if (algae == 1) {
        // Rain: long vertical streaks running down the culture.
        float st = noise(vec2(q.x * 46.0 + s, q.y * 2.4 + uTime * 0.5));
        float st2 = noise(vec2(q.x * 19.0 - s, q.y * 1.3 + uTime * 0.3));
        g = 0.20 + 0.45 * fbm(q * 2.5 + s) + 0.55 * pow(st, 3.0) + 0.25 * pow(st2, 2.0);
        bubbles = true;
      } else if (algae == 2) {
        // Bloom: thick, slowly turning.
        vec2 a = q * 3.5 + s; a.y -= uTime * 0.02;
        float w = fbm(a * 1.3 + uTime * 0.03);
        g = smoothstep(0.20, 0.75, fbm(a + 2.2 * w)) * 1.05;
        bubbles = true;
      } else if (algae == 3) {
        // Filaments: strands hanging in the water.
        float sway = 0.25 * sin(q.y * 6.0 + s + uTime * 0.25) + 0.9 * fbm(q * 1.7 + s);
        float st = noise(vec2((q.x + 0.05 * sway) * 34.0 + s, q.y * 1.6));
        float fine = noise(vec2((q.x + 0.04 * sway) * 90.0 - s, q.y * 3.0));
        g = 0.12 + 0.75 * smoothstep(0.45, 0.85, st) + 0.28 * smoothstep(0.6, 0.9, fine);
        g *= 0.55 + 0.6 * fbm(q * 2.2 - s);
        bubbles = true;
      } else if (algae == 4) {
        // Cells: round colonies, drifting.
        vec2 v = voro(q * 10.0 + s + vec2(0.0, -uTime * 0.03));
        float size = 0.25 + 0.22 * fbm(q * 2.0 + s);
        g = 0.16 + 0.8 * smoothstep(size, size - 0.14, v.x);
        add = smoothstep(0.012, 0.0, abs(v.x - size)) * vBright * 0.25;
      } else {
        // Snow: a milky culture with flakes sinking through it.
        g = 0.34 + 0.28 * fbm(q * 2.4 + s + vec2(0.0, uTime * 0.015));
        vec2 gp = vec2(p.x * 13.0, p.y * 20.0 + uTime * 0.25 + s);
        vec2 id = floor(gp); vec2 fr = fract(gp) - 0.5;
        if (hash(id + s) > 0.6) {
          vec2 off = (vec2(hash(id + 1.3), hash(id + 2.7)) - 0.5) * 0.6;
          add = vec3(smoothstep(0.07, 0.02, length(fr - off)) * 0.5);
        }
      }
      col = mix(vDeep, vBright, clamp(g * g, 0.0, 1.0)) * (0.40 + 0.85 * vGreen) + add * (0.5 + 0.5 * vGreen);
      if (bubbles) {
        vec2 gp = vec2(p.x * 9.0, p.y * 14.0 - uTime * 0.35 - s);
        vec2 id = floor(gp); vec2 fr = fract(gp) - 0.5;
        if (hash(id + s) > 0.78) {
          vec2 off = (vec2(hash(id + 1.3), hash(id + 2.7)) - 0.5) * 0.5;
          float rad = 0.03 + 0.05 * hash(id + 5.1);
          float dd = length(fr - off);
          col += (smoothstep(rad, rad * 0.75, dd) * 0.04 + smoothstep(0.012, 0.0, abs(dd - rad * 0.85)) * mix(0.2, 0.42, vivid)) * vBright;
        }
      }
      // Cells settle: the culture is denser and darker toward the mud, paler at the top.
      col *= mix(0.62, 1.12, smoothstep(h, 0.93, p.y));
      col = mix(col, vEarth * 1.1, smoothstep(h + 0.06, h, p.y) * 0.65);
    } else {
      col = vDeep * 0.25 + vec3(0.008);
    }
    col += smoothstep(0.003, 0.0, abs(p.y - 0.93)) * vBright * 0.4;

    col *= mix(0.022, 1.15, vLit);
    // A streak of reflection so it reads as glass even when dark.
    col += smoothstep(0.03, 0.0, abs(p.x - p.y * 0.35 - 0.22)) * 0.035;
    vec2 v = p - 0.5;
    col *= 1.0 - 0.5 * dot(v, v);
  }

  col = mix(col, uFog, 1.0 - exp(-vDepth * uFogD));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.32)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface SceneProps {
  place: Place;
  ko: number;
  mode: LitMode;
  written: number[];
  walking: boolean;
  /** How the 72 are hung. */
  layout: HallLayout;
  onPick: (id: number) => void;
  /** Draw the hall in daylight on pale ground, without the dark room, its wall screens or the glow round the panels. */
  day?: boolean;
  /** From ModelFrame: called once the first frames are drawn. */
  onReady?: () => void;
  /** From ModelFrame: false while the hall is off screen. */
  active?: boolean;
}

function Panels({ place, ko, mode, written, onPick, onTube, day }: SceneProps & { onTube?: (i: number, c: THREE.Color) => void }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const halo = useRef<THREE.InstancedMesh>(null);
  const pool = useRef<THREE.InstancedMesh>(null);
  const still = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const glow = useMemo(glowTexture, []);

  const geometry = useMemo(() => {
    const g = new THREE.BoxGeometry(HALL.panelW, HALL.panelH, HALL.panelD);
    const f = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(72).fill(n), 1);
    g.setAttribute('aLit', f(1));
    g.setAttribute('aGreen', f(0.6));
    g.setAttribute('aMud', f(0.5));
    g.setAttribute('aShape', new THREE.InstancedBufferAttribute(new Float32Array(72 * 4), 4));
    // x, y, z: how the culture and mud are drawn; w: the panel's own seed (packed here to stay within 16 vertex attributes).
    const style = new Float32Array(72 * 4);
    for (let i = 0; i < 72; i++) style[i * 4 + 3] = ((i * 0.6180339) % 1) + i * 0.013;
    g.setAttribute('aStyle', new THREE.InstancedBufferAttribute(style, 4));
    for (const n of ['aDeep', 'aBright', 'aEarth']) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(72 * 3), 3));
    g.setAttribute('aBand', new THREE.InstancedBufferAttribute(new Float32Array(72 * 4), 4));
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: { uTime: { value: 0 }, uFog: { value: new THREE.Color('#030303') }, uFogD: { value: 0.022 } },
      }),
    []
  );

  // Hang the panels, their halos and the pools of light on the floor.
  const hang = useCallback(() => {
    const o = new THREE.Object3D();
    PANELS.forEach((p, i) => {
      o.position.set(p.x, HALL.eye, p.z);
      o.rotation.set(0, p.rotY, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      mesh.current?.setMatrixAt(i, o.matrix);
      halo.current?.setMatrixAt(i, o.matrix);
      o.position.set(p.x, 0.012, p.z);
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.updateMatrix();
      pool.current?.setMatrixAt(i, o.matrix);
    });
    for (const m of [mesh, halo, pool]) if (m.current) m.current.instanceMatrix.needsUpdate = true;
  }, []);
  useRelay(hang);

  // Data to light: backlight level, greenness, soil liveliness, selection.
  useEffect(() => {
    const lit = litLevels(place, mode, written);
    const A = (name: string) => geometry.getAttribute(name) as THREE.InstancedBufferAttribute;
    const c = new THREE.Color();
    const recipes = panelRecipes(place);
    const earth = new THREE.Color();
    const tubeColor = new THREE.Color();
    place.spans.forEach((s, i) => {
      const r = recipes[i];
      // Warm, green microseasons return to the full green and the deep contrast.
      // The colour is the organism that leads these days (a design proposal),
      // leaning a little toward the year's gradient and, when warm, toward full green.
      const who = succession[i];
      const deep = new THREE.Color(who.organism.deep).lerp(PALETTE[i].deep, 0.2).lerp(RICH_DEEP, r.vivid * 0.12);
      const bright = new THREE.Color(who.organism.bright).lerp(PALETTE[i].bright, 0.14).lerp(RICH_BRIGHT, r.vivid * 0.1);
      const band = new THREE.Color(who.sediment.band);
      // Earth: grey clay when cold, red-brown when warm; pale when dry, dark when wet.
      const warm = Math.max(0, Math.min(1, s.soilT / 24));
      const wet = Math.max(0, Math.min(1, (s.soilM - 0.05) / 0.3));
      earth.setHSL(0.09 + 0.02 * (1 - warm), 0.14 + 0.3 * warm, 0.17 - 0.08 * wet).lerp(new THREE.Color(who.sediment.earth).multiplyScalar(0.42), 0.6).lerp(RICH_EARTH, r.vivid * 0.25);
      A('aBand').setXYZW(i, band.r, band.g, band.b, who.sediment.strength * (0.55 + 0.45 * warm));
      A('aLit').setX(i, lit[i]);
      A('aGreen').setX(i, r.density);
      A('aMud').setX(i, modelVoltage(s.soilT) / V_PLATEAU);
      A('aShape').setXYZW(i, r.horizon, r.tilt, r.rough, s.id === ko ? 1 : 0);
      A('aStyle').setXYZ(i, ALGAE_STYLES.indexOf(r.algae), MUD_STYLES.indexOf(r.mud), r.vivid);
      A('aDeep').setXYZ(i, deep.r, deep.g, deep.b);
      A('aBright').setXYZ(i, bright.r, bright.g, bright.b);
      A('aEarth').setXYZ(i, earth.r, earth.g, earth.b);
      const k = (lit[i] > 0.5 ? lit[i] : 0) * (0.45 + 0.55 * r.density);
      tubeColor.copy(bright).multiplyScalar(0.12 + 0.75 * lit[i]);
      onTube?.(i, tubeColor);
      c.copy(bright).lerp(WHITE, 0.35).multiplyScalar(0.17 * k);
      halo.current?.setColorAt(i, c);
      c.copy(bright).lerp(WHITE, 0.35).multiplyScalar(0.1 * k);
      pool.current?.setColorAt(i, c);
    });
    for (const n of ['aLit', 'aGreen', 'aMud', 'aShape', 'aStyle', 'aDeep', 'aBright', 'aEarth', 'aBand']) A(n).needsUpdate = true;
    for (const m of [halo, pool]) if (m.current?.instanceColor) m.current.instanceColor.needsUpdate = true;
  }, [place, mode, written, ko, geometry]);

  useFrame((_, dt) => {
    if (!still) material.uniforms.uTime.value += Math.min(dt, 0.05);
  });

  const pick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 5 || e.instanceId === undefined) return;
    e.stopPropagation();
    onPick(e.instanceId + 1);
  };

  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[geometry, material, 72]}
        frustumCulled={false}
        onClick={pick}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      />
      <instancedMesh ref={halo} args={[undefined, undefined, 72]} visible={!day} frustumCulled={false} raycast={() => null}>
        <planeGeometry args={[HALL.panelW * 2.4, HALL.panelH * 1.9]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
      </instancedMesh>
      <instancedMesh ref={pool} args={[undefined, undefined, 72]} visible={!day} frustumCulled={false} raycast={() => null}>
        <planeGeometry args={[3.2, 3.2]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </instancedMesh>
    </>
  );
}

/** Where a point on a panel's glass (0 to 1 across and up) sits in the panel's own space. */
const faceX = (u: number) => (u - 0.5) * HALL.panelW * 0.96;
const faceY = (v: number) => (v - 0.5) * HALL.panelH * 0.974;

/**
 * The cell as objects you can walk round: a carbon-felt anode bar through the
 * mud, a steel cathode bar through the culture, copper leads up the inner
 * face to brass terminals, and on the outer face a glass coil the culture
 * circulates through. The same in every panel; only the heights follow the
 * panel's mud line.
 */
function Hardware({ place, coil }: { place: Place; coil: React.RefObject<THREE.InstancedMesh> }) {
  const anode = useRef<THREE.InstancedMesh>(null);
  const rod = useRef<THREE.InstancedMesh>(null);
  const cathode = useRef<THREE.InstancedMesh>(null);
  const leads = useRef<THREE.InstancedMesh>(null);
  const posts = useRef<THREE.InstancedMesh>(null);
  const clips = useRef<THREE.InstancedMesh>(null);

  const coilGeo = useMemo(() => {
    // Three passes across, in a unit square: scaled per panel to its culture.
    const pts: THREE.Vector3[] = [];
    const rows = [0.86, 0.5, 0.14];
    rows.forEach((y, r) => {
      const dir = r % 2 ? -1 : 1;
      pts.push(new THREE.Vector3(-0.42 * dir, y, 0), new THREE.Vector3(0.42 * dir, y, 0));
      if (r < rows.length - 1) pts.push(new THREE.Vector3(0.5 * dir, (y + rows[r + 1]) / 2, 0));
    });
    pts.unshift(new THREE.Vector3(-0.42, 1.12, 0));
    pts.push(new THREE.Vector3(0.42, -0.1, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35), 90, 0.016, 7);
  }, []);

  // An open steel mesh for the cathode: wires with gaps you can see through.
  const mesh = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 32;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.strokeStyle = '#fff';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 510, 30);
    g.lineWidth = 1.2;
    for (let x = 8; x < 512; x += 8) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 32);
      g.stroke();
    }
    for (const y of [11, 21]) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    return t;
  }, []);

  const lay = useCallback(() => {
    const recipes = panelRecipes(place);
    const base = new THREE.Object3D();
    const part = new THREE.Object3D();
    const m = new THREE.Matrix4();
    const put = (mesh: THREE.InstancedMesh | null, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
      part.position.set(x, y, z);
      part.scale.set(sx, sy, sz);
      part.updateMatrix();
      mesh?.setMatrixAt(i, m.multiplyMatrices(base.matrix, part.matrix));
    };
    const D = HALL.panelD;
    PANELS.forEach((p, i) => {
      const h = recipes[i].horizon;
      base.position.set(p.x, HALL.eye, p.z);
      base.rotation.set(0, p.rotY, 0);
      base.updateMatrix();
      const ya = faceY(Math.max(0.07, h * 0.42));
      const yc = faceY(h + (0.93 - h) * 0.56);
      const top = HALL.panelH / 2;
      put(anode.current, i, 0, ya, 0, HALL.panelW * 0.74, 0.02, D + 0.05);
      put(rod.current, i, 0, ya + 0.015, D / 2 + 0.018, HALL.panelW * 0.8, 1, 1);
      put(cathode.current, i, 0, yc, 0, HALL.panelW * 0.74, 0.034, D + 0.03);
      // Leads: anode on the right, cathode on the left, up the inner face.
      [ya, yc].forEach((y0, e) => {
        const x = faceX(e ? 0.045 : 0.955);
        put(leads.current, i * 2 + e, x, (y0 + top) / 2 + 0.01, D / 2 + 0.012, 1, top - y0 + 0.02, 1);
        put(posts.current, i * 2 + e, x, top + 0.016, D / 2 - 0.012, 1, 1, 1);
      });
      [-1, 1].forEach((side, k) => put(clips.current, i * 2 + k, side * HALL.panelW * 0.3, top - 0.03, -D / 2 - 0.012, 1, 1, 1));
      const y0 = faceY(h + 0.05);
      const y1 = faceY(0.9);
      put(coil.current, i, 0, y0, -D / 2 - 0.022, -HALL.panelW * 0.86, y1 - y0, 1);
    });
    for (const r of [anode, rod, cathode, leads, posts, clips, coil]) if (r.current) r.current.instanceMatrix.needsUpdate = true;
  }, [place, coil]);
  useRelay(lay);

  const none = () => null;
  return (
    <>
      <instancedMesh ref={anode} args={[undefined, undefined, 72]} frustumCulled={false} raycast={none}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#161616" roughness={1} emissive="#0a0a0a" />
      </instancedMesh>
      <instancedMesh ref={rod} args={[undefined, undefined, 72]} frustumCulled={false} raycast={none}>
        <cylinderGeometry args={[0.0035, 0.0035, 1, 6]} onUpdate={(g) => g.rotateZ(Math.PI / 2)} />
        <meshStandardMaterial color="#a8744a" roughness={0.4} metalness={0.3} emissive="#3d2413" />
      </instancedMesh>
      <instancedMesh ref={cathode} args={[undefined, undefined, 72]} frustumCulled={false} raycast={none}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial map={mesh} transparent alphaTest={0.3} side={THREE.DoubleSide} color="#c4cbc6" />
      </instancedMesh>
      <instancedMesh ref={leads} args={[undefined, undefined, 144]} frustumCulled={false} raycast={none}>
        <cylinderGeometry args={[0.002, 0.002, 1, 6]} />
        <meshStandardMaterial color="#a8744a" roughness={0.4} metalness={0.3} emissive="#3d2413" />
      </instancedMesh>
      <instancedMesh ref={posts} args={[undefined, undefined, 144]} frustumCulled={false} raycast={none}>
        <cylinderGeometry args={[0.011, 0.011, 0.032, 10]} />
        <meshStandardMaterial color="#b89b52" roughness={0.35} metalness={0.4} emissive="#4a3d1c" />
      </instancedMesh>
      <instancedMesh ref={clips} args={[undefined, undefined, 144]} frustumCulled={false} raycast={none}>
        <boxGeometry args={[0.05, 0.034, 0.04]} />
        <meshStandardMaterial color="#0b0b0b" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={coil} args={[coilGeo, undefined, 72]} frustumCulled={false} raycast={none}>
        <meshBasicMaterial transparent opacity={0.82} fog={false} toneMapped={false} />
      </instancedMesh>
    </>
  );
}

/** The small screen on each panel's glass, metres, and the sheet all 72 are drawn on. */
const TAG = { w: 0.2, h: 0.125, x: HALL.panelW / 2 - 0.03 - 0.1, y: -0.07, cols: 9, rows: 8, px: 256, py: 160 };
const TAG_VERT = /* glsl */ `
attribute vec2 aCell;
varying vec2 vUv;
void main() {
  vUv = (uv + aCell) / vec2(${TAG.cols}.0, ${TAG.rows}.0);
  vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`;
const TAG_FRAG = /* glsl */ `
uniform sampler2D map;
varying vec2 vUv;
void main() {
  gl_FragColor = vec4(texture2D(map, vUv).rgb * 0.9, 1.0);
  #include <colorspace_fragment>
}`;

/**
 * A small screen on every panel, low on the glass at hand height, on both
 * faces so it reads from inside the ring and from outside. Each shows one of
 * the eight views of the place, from the square seen from orbit to the inside
 * of one cell, for its own microseason, and moves on to the next in turn.
 * All 72 are drawn onto one sheet and each screen shows its own part.
 */
function Tags({ place }: { place: Place }) {
  const face = useRef<THREE.InstancedMesh>(null);
  const bezel = useRef<THREE.InstancedMesh>(null);
  const key = useMemo(() => (Object.keys(observatory.places) as PlaceKey[]).find((k) => observatory.places[k] === place) ?? 'berlin', [place]);
  const still = useReducedMotion();
  // 'never' while the hall is off screen or covered: the screens then stop being repainted too.
  const drawing = useThree((s) => s.frameloop) !== 'never';
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = TAG.cols * TAG.px;
    c.height = TAG.rows * TAG.py;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  // Every few seconds each screen moves on to the next of the eight views, so
  // the ring always shows all of them side by side and each panel shows each in turn.
  const step = useRef(0);
  const paintedFor = useRef<string | null>(null);
  useEffect(() => {
    const g = (map.image as HTMLCanvasElement).getContext('2d') as CanvasRenderingContext2D;
    const paint = () => {
      for (let i = 0; i < 72; i++) drawScreen(g, (i % TAG.cols) * TAG.px, Math.floor(i / TAG.cols) * TAG.py, TAG.px, TAG.py, kindAt(i, step.current), key, i);
      map.needsUpdate = true;
      step.current++;
    };
    // A new place starts the screens from the first view; pausing and resuming carries on where they were.
    if (paintedFor.current !== key) {
      step.current = 0;
      paint();
      paintedFor.current = key;
    }
    if (still || !drawing) return;
    const id = window.setInterval(() => !document.hidden && paint(), 6000);
    return () => window.clearInterval(id);
  }, [map, key, still, drawing]);

  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(TAG.w, TAG.h);
    const cell = new Float32Array(144 * 2);
    for (let i = 0; i < 72; i++)
      for (let f = 0; f < 2; f++) {
        cell[(i * 2 + f) * 2] = i % TAG.cols;
        cell[(i * 2 + f) * 2 + 1] = TAG.rows - 1 - Math.floor(i / TAG.cols);
      }
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  const uniforms = useMemo(() => ({ map: { value: map } }), [map]);

  const lay = useCallback(() => {
    const o = new THREE.Object3D();
    const z = HALL.panelD / 2 + 0.014;
    PANELS.forEach((p, i) => {
      const sin = Math.sin(p.rotY);
      const cos = Math.cos(p.rotY);
      for (let f = 0; f < 2; f++) {
        // The second screen is on the other face, turned round, so it too sits low on its reader's right.
        const lx = f ? -TAG.x : TAG.x;
        const lz = f ? -z : z;
        o.position.set(p.x + lx * cos + lz * sin, HALL.eye + TAG.y, p.z - lx * sin + lz * cos);
        o.rotation.set(0, p.rotY + (f ? Math.PI : 0), 0);
        o.updateMatrix();
        face.current?.setMatrixAt(i * 2 + f, o.matrix);
        o.position.set(p.x + lx * cos + (lz * 0.9) * sin, HALL.eye + TAG.y, p.z - lx * sin + (lz * 0.9) * cos);
        o.updateMatrix();
        bezel.current?.setMatrixAt(i * 2 + f, o.matrix);
      }
    });
    for (const r of [face, bezel]) if (r.current) r.current.instanceMatrix.needsUpdate = true;
  }, []);
  useRelay(lay);

  const none = () => null;
  return (
    <>
      <instancedMesh ref={bezel} args={[undefined, undefined, 144]} frustumCulled={false} raycast={none}>
        <boxGeometry args={[TAG.w + 0.012, TAG.h + 0.012, 0.008]} />
        <meshBasicMaterial color="#0b0b0b" />
      </instancedMesh>
      <instancedMesh ref={face} args={[geo, undefined, 144]} frustumCulled={false} raycast={none}>
        <shaderMaterial vertexShader={TAG_VERT} fragmentShader={TAG_FRAG} uniforms={uniforms} toneMapped={false} />
      </instancedMesh>
    </>
  );
}

const SCREEN = { w: 21, h: 4.4, y: 5.0, z: 11.6, px: 2100, py: 440 };

/**
 * The view from above, hung behind the ring on both sides of the hall: the
 * same year as one satellite pixel saw it. It follows the place and the panel
 * you choose, and a scan line crosses it the way the sensor crosses the year.
 */
function Screens({ place, ko }: { place: Place; ko: number }) {
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = SCREEN.px;
    c.height = SCREEN.py;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);
  const fonts = useMemo(() => {
    const f = (sel: string, fb: string) => {
      const el = document.querySelector(sel);
      return el ? getComputedStyle(el).fontFamily : fb;
    };
    return { title: f('.obs-title', 'sans-serif'), mono: f('.obs-label', 'monospace') };
  }, []);
  const clock = useRef({ t: 0, last: -1 });

  const draw = (scan: number) => {
    const g = canvas.getContext('2d') as CanvasRenderingContext2D;
    const W = SCREEN.px;
    const H = SCREEN.py;
    const ACID = '#dfff3d';
    g.fillStyle = '#050505';
    g.fillRect(0, 0, W, H);
    const span = place.spans[ko - 1];
    const ms = microseasons[ko - 1];
    const label = (text: string, x: number, y: number, color = '#9a9a9a', align: CanvasTextAlign = 'left') => {
      g.font = `500 19px ${fonts.mono}`;
      g.fillStyle = color;
      g.textAlign = align;
      g.fillText(text.toUpperCase().split('').join(' '), x, y);
    };
    label(`From above | NASA MODIS MOD13Q1 | one pixel, ${place.pixelM} m | ${place.name}`, 48, 52, '#fff');
    label('Satellite: measured. Temperature: model.', W - 48, 52, '#9a9a9a', 'right');

    // Left: the microseason in hand.
    g.textAlign = 'left';
    g.fillStyle = '#fff';
    g.font = `400 150px ${fonts.title}`;
    const num = String(ko).padStart(2, '0');
    g.fillText(num, 42, 230);
    const nw = g.measureText(num).width;
    label('/72', 54 + nw, 138, '#fff');
    g.font = `400 34px ${fonts.title}`;
    g.fillStyle = '#fff';
    let name = ms.nameEn;
    while (g.measureText(name).width > 470 && name.length > 8) name = name.slice(0, -2);
    g.fillText(name === ms.nameEn ? name : `${name.trimEnd()}…`, 48, 300);
    g.font = `400 30px ${fonts.title}`;
    g.fillStyle = '#9a9a9a';
    g.fillText(ms.nameJa, 48, 346);
    label(`${span.from} to ${span.to}`, 48, 396);

    // Middle: the year as 72 columns. Lit where the satellite got a usable look.
    const x0 = 580;
    const x1 = 1690;
    const cw = (x1 - x0) / 72;
    const base = 372;
    const top = 110;
    const temps = place.spans.map((s) => s.tMean);
    const tLo = Math.min(...temps);
    const tHi = Math.max(...temps);
    let seen = 0;
    place.spans.forEach((s, i) => {
      const l = lookFor(place.looks, s.from, s.to);
      const x = x0 + i * cw;
      if (l.inSpan) {
        seen++;
        const hgt = 30 + Math.max(0, Math.min(1, ((l.inSpan.ndvi ?? 0.3) - 0.1) / 0.75)) * (base - top - 30);
        g.fillStyle = ACID;
        g.fillRect(x + 2, base - hgt, cw - 4, hgt);
      } else if (l.blocked) {
        g.strokeStyle = '#6a6a6a';
        g.lineWidth = 1;
        g.strokeRect(x + 2.5, base - 44.5, cw - 5, 44);
        g.beginPath();
        for (let k = -44; k < cw; k += 6) {
          g.moveTo(Math.max(x + 2, x + 2 + k), base - 44 + Math.max(0, -k));
          g.lineTo(Math.min(x + cw - 2, x + 2 + k + 44), base - 44 + Math.min(44, cw - 4 - k));
        }
        g.stroke();
      } else {
        g.fillStyle = '#3a3a3a';
        g.fillRect(x + 2, base - 3, cw - 4, 3);
      }
      if (s.id === ko) {
        g.strokeStyle = '#fff';
        g.lineWidth = 2;
        g.strokeRect(x, top - 10, cw, base - top + 20);
      }
    });
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5;
    g.beginPath();
    place.spans.forEach((s, i) => {
      const y = base - 20 - ((s.tMean - tLo) / (tHi - tLo)) * (base - top - 40);
      if (i) g.lineTo(x0 + (i + 0.5) * cw, y);
      else g.moveTo(x0 + 0.5 * cw, y);
    });
    g.stroke();
    ['Feb', 'May', 'Aug', 'Nov'].forEach((mth, k) => label(mth, x0 + k * 18 * cw, 408));
    // The scan line.
    const sx = x0 + scan * (x1 - x0);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillRect(sx, top - 24, 2, base - top + 36);

    // Right: the pixel itself for this microseason.
    const here = lookFor(place.looks, span.from, span.to);
    const bx = 1760;
    const bs = 262;
    if (here.inSpan) {
      const v = Math.max(0, Math.min(1, ((here.inSpan.ndvi ?? 0.3) - 0.1) / 0.75));
      g.fillStyle = `rgb(${Math.round(40 + 183 * v)}, ${Math.round(60 + 195 * v)}, ${Math.round(30 + 31 * v)})`;
      g.fillRect(bx, top, bs, bs);
      label(`Greenness ${(here.inSpan.ndvi ?? 0).toFixed(2)}`, bx, 408, '#fff');
    } else {
      g.strokeStyle = '#6a6a6a';
      g.lineWidth = 1;
      g.strokeRect(bx + 0.5, top + 0.5, bs, bs);
      g.save();
      g.beginPath();
      g.rect(bx, top, bs, bs);
      g.clip();
      g.beginPath();
      for (let k = -bs; k < bs; k += 12) {
        g.moveTo(bx + k, top + bs);
        g.lineTo(bx + k + bs, top);
      }
      g.stroke();
      g.restore();
      label(here.blocked ? `Looked, met ${RELIABILITY[here.blocked.reliability]}` : 'No look in these days', bx, 408, '#fff');
    }
    label(`${seen} of 72 seen`, x1, 408, ACID, 'right');
    texture.needsUpdate = true;
  };

  useEffect(() => {
    draw(clock.current.t % 1);
    // Fonts may still be loading on the first draw.
    const again = () => draw(clock.current.t % 1);
    document.fonts?.ready.then(again);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, ko]);

  useFrame((_, dt) => {
    if (still) return;
    const c = clock.current;
    c.t += dt / 40;
    const step = Math.floor(c.t * 400);
    if (step !== c.last) {
      c.last = step;
      draw(c.t % 1);
    }
  });

  return (
    <>
      {[1, -1].map((side) => (
        <group key={side} position={[0, SCREEN.y, -side * SCREEN.z]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
          <mesh raycast={() => null}>
            <planeGeometry args={[SCREEN.w, SCREEN.h]} />
            <meshBasicMaterial map={texture} fog={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** One wash of light per season, the average of its 18 panels. */
const ARC_LIGHT = [0, 1, 2, 3].map((a) => {
  const c = new THREE.Color(0, 0, 0);
  PALETTE.slice(a * 18, a * 18 + 18).forEach((p) => c.add(p.bright));
  return c.multiplyScalar(1 / 18).lerp(WHITE, 0.4);
});

/** Cables to the ceiling, and the culture line sagging from panel to panel. */
function Rigging() {
  const cables = useRef<THREE.InstancedMesh>(null);
  const N = 10;
  // Tubing joins the three panels of each solar term.
  const line = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(48 * N * 2 * 3), 3));
    return g;
  }, []);
  const lay = useCallback(() => {
    const o = new THREE.Object3D();
    const len = HALL.ceiling - TOP;
    PANELS.forEach((p, i) => {
      for (const side of [-1, 1]) {
        const dx = Math.cos(p.rotY) * side * HALL.panelW * 0.42;
        const dz = -Math.sin(p.rotY) * side * HALL.panelW * 0.42;
        o.position.set(p.x + dx, TOP + len / 2, p.z + dz);
        o.scale.set(1, len, 1);
        o.updateMatrix();
        cables.current?.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), o.matrix);
      }
    });
    if (cables.current) cables.current.instanceMatrix.needsUpdate = true;
    const pos = line.getAttribute('position') as THREE.BufferAttribute;
    let n = 0;
    for (let i = 0; i < 72; i++) {
      if (i % 3 === 2) continue;
      const a = PANELS[i];
      const b = PANELS[i + 1];
      for (let k = 0; k < N; k++)
        for (const t of [k / N, (k + 1) / N]) {
          const sag = 0.16 * 4 * t * (1 - t);
          pos.setXYZ(n++, a.x + (b.x - a.x) * t, TOP + 0.03 - sag, a.z + (b.z - a.z) * t);
        }
    }
    pos.needsUpdate = true;
  }, [line]);
  useRelay(lay);

  return (
    <>
      <instancedMesh ref={cables} args={[undefined, undefined, 144]} frustumCulled={false} raycast={() => null}>
        <cylinderGeometry args={[0.004, 0.004, 1, 5]} />
        <meshBasicMaterial color="#3a3a3a" />
      </instancedMesh>
      <lineSegments geometry={line} frustumCulled={false} raycast={() => null}>
        <lineBasicMaterial color="#b9d89a" transparent opacity={0.4} />
      </lineSegments>
    </>
  );
}

/** A plain concrete hall: floor, columns, beams. Not a named venue. */
function Architecture({ level, day }: { level: number; day?: boolean }) {
  const cols = useRef<THREE.InstancedMesh>(null);
  const beams = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const o = new THREE.Object3D();
    let n = 0;
    // Columns stand only round the edge of the hall, well outside the circle the camera travels, so none can pass in front of the view.
    for (const x of [-34, -17, 0, 17, 34])
      for (const z of [-34, -17, 0, 17, 34]) {
        if (Math.max(Math.abs(x), Math.abs(z)) < 34) continue;
        o.position.set(x, HALL.ceiling / 2, z);
        o.updateMatrix();
        cols.current?.setMatrixAt(n++, o.matrix);
      }
    if (cols.current) cols.current.instanceMatrix.needsUpdate = true;
    [-26, -13, 0, 13, 26].forEach((z, i) => {
      o.position.set(0, HALL.ceiling + 0.3, z);
      o.updateMatrix();
      beams.current?.setMatrixAt(i, o.matrix);
    });
    if (beams.current) beams.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color={day ? '#eceee8' : '#0d0d0d'} roughness={day ? 0.95 : 0.42} metalness={day ? 0 : 0.25} />
      </mesh>
      <instancedMesh ref={cols} args={[undefined, undefined, 16]} visible={!day} raycast={() => null}>
        <boxGeometry args={[0.7, HALL.ceiling, 0.7]} />
        <meshStandardMaterial color="#141414" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={beams} args={[undefined, undefined, 5]} visible={!day} raycast={() => null}>
        <boxGeometry args={[60, 0.6, 0.5]} />
        <meshStandardMaterial color="#101010" roughness={0.9} />
      </instancedMesh>
      <ambientLight intensity={day ? 1.5 : 0.22} />
      <pointLight position={[0, 2.2, 0]} color="#e9ecd8" intensity={3 + 16 * level} distance={34} decay={1.8} />
      {[0, 1, 2, 3].map((i) => (
        <pointLight key={i} position={[Math.sin((i + 0.5) * 1.5708) * 11.5, 1.4, -Math.cos((i + 0.5) * 1.5708) * 11.5]} color={ARC_LIGHT[i]} intensity={3 + 18 * level} distance={16} decay={1.8} />
      ))}
    </>
  );
}

/**
 * Seventy-two visitors, one reading each panel, for scale. Silhouettes only;
 * one in nine is a child. The one at the chosen panel steps aside when you
 * walk up, since you are standing where they stood.
 */
const VISITORS = Array.from({ length: 72 }, (_, i) => {
  const u = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1);
  return { h: i % 9 === 4 ? 1.12 + u * 0.2 : 1.56 + u * 0.3, d: 0.8 + u * 0.3, side: (i % 2 ? 1 : -1) * (0.34 + u * 0.14) };
});
function Figures({ ko, walking, day }: { ko: number; walking: boolean; day?: boolean }) {
  const body = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.InstancedMesh>(null);
  const lay = useCallback(() => {
    const o = new THREE.Object3D();
    PANELS.forEach((p, i) => {
      const v = VISITORS[i];
      const k = v.h / 1.7;
      const gone = walking && i === ko - 1;
      const x = p.x + Math.sin(p.rotY) * v.d + Math.cos(p.rotY) * v.side;
      const z = p.z + Math.cos(p.rotY) * v.d - Math.sin(p.rotY) * v.side;
      o.rotation.set(0, p.rotY, 0);
      o.scale.set(gone ? 0 : k * 0.72, gone ? 0 : k, gone ? 0 : k * 0.72);
      o.position.set(x, 0.78 * k, z);
      o.updateMatrix();
      body.current?.setMatrixAt(i, o.matrix);
      o.position.set(x, 1.6 * k, z);
      o.updateMatrix();
      head.current?.setMatrixAt(i, o.matrix);
    });
    for (const m of [body, head]) if (m.current) m.current.instanceMatrix.needsUpdate = true;
  }, [ko, walking]);
  useRelay(lay);
  return (
    <>
      <instancedMesh ref={body} args={[undefined, undefined, 72]} frustumCulled={false} raycast={() => null}>
        <capsuleGeometry args={[0.17, 1.12, 4, 10]} />
        <meshBasicMaterial color={day ? '#7a7e76' : '#020202'} />
      </instancedMesh>
      <instancedMesh ref={head} args={[undefined, undefined, 72]} frustumCulled={false} raycast={() => null}>
        <sphereGeometry args={[0.105, 12, 10]} />
        <meshBasicMaterial color={day ? '#7a7e76' : '#020202'} />
      </instancedMesh>
    </>
  );
}

/** The solar term's name, drawn once as a small sprite. */
function termTexture(text: string) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 72;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.font = '500 34px "IBM Plex Mono", ui-monospace, monospace';
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text.toUpperCase(), 256, 38);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * The 24 solar terms, marked on the floor. In rings: three circles and a
 * spoke between each term and the next. As a serpentine: the walk itself,
 * dashed, through all 72 in order. Each term's name stands by its three
 * panels. The two sets of marks cross-fade when the hall is re-hung.
 */
function Marks({ layout }: { layout: HallLayout }) {
  const terms = useMemo(() => Array.from({ length: 24 }, (_, t) => `${String(t + 1).padStart(2, '0')} ${microseasons[t * 3].solarTerm}`), []);
  const textures = useMemo(() => terms.map(termTexture), [terms]);
  const spots = useMemo(() => {
    const serp = hallLayoutFor('serpentine');
    const outer = RING_RADII[2] + 1.5;
    return {
      rings: terms.map((_, t) => [outer * Math.sin((t * Math.PI) / 12), -outer * Math.cos((t * Math.PI) / 12)] as [number, number]),
      // Beside the row, on its outer side, clear of the lane.
      serpentine: terms.map((_, t) => {
        const m = serp[t * 3 + 1];
        const e = serp[t * 3 + (t % 2 ? 0 : 2)];
        const k = 1.75;
        return [m.x + (e.x - m.x) * k, m.z + (e.z - m.z) * k] as [number, number];
      }),
    };
  }, [terms]);
  const ringLines = useMemo(() => {
    const pts: number[] = [];
    for (let t = 0; t < 24; t++) {
      const a = ((t - 0.5) * Math.PI) / 12;
      pts.push(Math.sin(a) * (RING_RADII[0] - 1), 0.02, -Math.cos(a) * (RING_RADII[0] - 1), Math.sin(a) * (RING_RADII[2] + 0.9), 0.02, -Math.cos(a) * (RING_RADII[2] + 0.9));
    }
    for (const r of RING_RADII)
      for (let k = 0; k < 96; k++)
        for (const j of [k, k + 1]) pts.push(r * Math.sin((j / 96) * Math.PI * 2), 0.02, -r * Math.cos((j / 96) * Math.PI * 2));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  const walk = useMemo(() => {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(serpentinePath().map((p) => new THREE.Vector3(p.x, 0.02, p.z))),
      new THREE.LineDashedMaterial({ color: '#dfff3d', dashSize: 0.3, gapSize: 0.22, transparent: true, opacity: 0 })
    );
    line.computeLineDistances();
    line.raycast = () => null;
    return line;
  }, []);
  const ringMat = useRef<THREE.LineBasicMaterial>(null);
  const sprites = useRef<(THREE.Sprite | null)[]>([]);
  const fade = useRef(layout === 'rings' ? 1 : 0);
  useFrame((_, dt) => {
    const want = layout === 'rings' ? 1 : 0;
    const f = (fade.current += (want - fade.current) * Math.min(1, dt * 2.2));
    if (ringMat.current) ringMat.current.opacity = 0.16 * f;
    (walk.material as THREE.LineDashedMaterial).opacity = 0.5 * (1 - f);
    const e = f * f * (3 - 2 * f);
    sprites.current.forEach((sp, t) => {
      if (!sp) return;
      const a = spots.rings[t];
      const b = spots.serpentine[t];
      sp.position.set(b[0] + (a[0] - b[0]) * e, 0.3, b[1] + (a[1] - b[1]) * e);
    });
  });
  return (
    <>
      <lineSegments geometry={ringLines} raycast={() => null}>
        <lineBasicMaterial ref={ringMat} color="#ffffff" transparent opacity={0.16} depthWrite={false} />
      </lineSegments>
      <primitive object={walk} />
      {terms.map((name, t) => (
        <sprite key={name} ref={(el) => {
          sprites.current[t] = el;
        }} scale={[1.9, 0.27, 1]} raycast={() => null}>
          <spriteMaterial map={textures[t]} transparent opacity={0.6} depthWrite={false} fog={false} />
        </sprite>
      ))}
    </>
  );
}

/**
 * Camera: from outside the ring it circles slowly and can be dragged round;
 * walking up, it stands 1.9 m in front of the chosen panel at eye height and
 * a drag turns the head.
 */
/**
 * How far back the orbit sits, and how wide the lens is, for a viewport's
 * shape. Landscape keeps the composed view; on a portrait phone the lens
 * widens a little and the camera steps back and up until the whole ring fits
 * across the screen, instead of cropping to the middle few panels.
 */
export function orbitFor(aspect: number, extent: number = HALL.radius + HALL.stagger): { fov: number; dist: number; height: number; lift: number } {
  const far = extent / (HALL.radius + HALL.stagger);
  const BASE = { fov: 48, dist: 16.5 * far + (far > 1 ? 2.5 : 0), height: 3.4 * Math.max(1, far) + (far > 1 ? 1.2 : 0.9), lift: 0 };
  if (aspect >= 1.3) return BASE;
  const k = Math.min(1, (1.3 - aspect) / 0.7);
  const fov = 48 + 14 * k;
  const halfH = Math.atan(Math.tan(((fov / 2) * Math.PI) / 180) * aspect);
  const dist = Math.min(28, Math.max(BASE.dist, (extent + 1) / Math.tan(halfH)));
  // Lift the picture so the ring sits in the clear band above the entry text.
  return { fov, dist, height: BASE.height * (dist / BASE.dist), lift: 0.1 * k };
}

function Rig({ ko, walking, layout }: { ko: number; walking: boolean; layout: HallLayout }) {
  const { camera, gl, size } = useThree();
  const orbit = useMemo(() => orbitFor(size.width / Math.max(1, size.height), EXTENT[layout]), [size.width, size.height, layout]);
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.fov = orbit.fov;
    if (orbit.lift) c.setViewOffset(size.width, size.height, 0, orbit.lift * size.height, size.width, size.height);
    else c.clearViewOffset();
    c.updateProjectionMatrix();
  }, [camera, orbit, size.width, size.height]);
  const s = useRef({ az: 0.5, look: 0, drag: false, x: 0, idle: 0 });
  const pos = useRef(new THREE.Vector3(8, 3.2, 15));
  const at = useRef(new THREE.Vector3(0, 1.6, 0));
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => {
    s.current.look = 0;
  }, [ko, walking]);

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      s.current.drag = true;
      s.current.x = e.clientX;
    };
    const move = (e: PointerEvent) => {
      const st = s.current;
      if (!st.drag) return;
      const d = (e.clientX - st.x) * 0.005;
      st.x = e.clientX;
      st.idle = 0;
      if (walking) st.look = Math.max(-1.3, Math.min(1.3, st.look - d));
      else st.az -= d;
    };
    const up = () => (s.current.drag = false);
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [gl, walking]);

  useFrame((_, dt) => {
    const st = s.current;
    const want = new THREE.Vector3();
    const look = new THREE.Vector3();
    if (walking) {
      const p = PANELS[ko - 1];
      const nx = Math.sin(p.rotY);
      const nz = Math.cos(p.rotY);
      want.set(p.x + nx * STAND, HALL.eye + 0.05, p.z + nz * STAND);
      const a = p.rotY + Math.PI + st.look;
      look.set(want.x + Math.sin(a) * 2, HALL.eye, want.z + Math.cos(a) * 2);
    } else {
      if (!st.drag && !still && st.idle++ > 90) st.az += dt * 0.03;
      want.set(Math.sin(st.az) * orbit.dist, orbit.height, Math.cos(st.az) * orbit.dist);
      look.set(0, 1.5, 0);
    }
    const k = still ? 1 : 1 - Math.exp(-dt * 2.6);
    pos.current.lerp(want, k);
    at.current.lerp(look, k);
    camera.position.copy(pos.current);
    camera.lookAt(at.current);
  });
  return null;
}

export default function Hall(props: SceneProps) {
  const level = useMemo(() => {
    const lit = litLevels(props.place, props.mode, props.written);
    return lit.filter((v) => v > 0.5).length / 72;
  }, [props.place, props.mode, props.written]);
  const coil = useRef<THREE.InstancedMesh>(null);
  const tier = useMemo(() => probeTier(), []);
  return (
    <Canvas
      frameloop={props.active === false ? 'never' : 'always'}
      dpr={tier === 'high' ? [1, 1.75] : [1, 1.5]}
      camera={{ fov: 48, near: 0.1, far: 120, position: [8, 3.2, 15] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl, scene }) => {
        tuneRenderer(gl);
        gl.setClearColor(props.day ? '#eef0ea' : '#030303');
        scene.fog = new THREE.FogExp2(props.day ? '#eef0ea' : '#030303', props.day ? 0.02 : 0.03);
      }}
      aria-label="A dark hall with 72 glass panels hung in a ring, each a cell of algae above patterned mud with its electrodes, and a wide screen behind showing the year as a satellite saw it."
    >
      <Mover layout={props.layout} />
      <Architecture level={level} day={props.day} />
      <Hardware place={props.place} coil={coil} />
      <Tags place={props.place} />
      <Panels
        {...props}
        onTube={(i, c) => {
          const m = coil.current;
          if (!m) return;
          m.setColorAt(i, c);
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
        }}
      />
      {!props.day && <Screens place={props.place} ko={props.ko} />}
      <Rigging />
      {!props.day && <Marks layout={props.layout} />}
      <Figures ko={props.ko} walking={props.walking} day={props.day} />
      <Rig ko={props.ko} walking={props.walking} layout={props.layout} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
    </Canvas>
  );
}
