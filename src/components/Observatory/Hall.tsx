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
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ALGAE_STYLES, HALL, MUD_STYLES, hallLayout, litLevels, panelRecipes, type LitMode } from '@/lib/hall';
import { modelVoltage, V_PLATEAU, type Place } from '@/lib/observatory';
import { microseasons } from '@/data/microseasons';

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


const PANELS = hallLayout();
const TOP = HALL.eye + HALL.panelH / 2;

const WHITE = new THREE.Color(1, 1, 1);

const VERT = /* glsl */ `
attribute float aSeed;
attribute float aLit;
attribute float aGreen;
attribute float aMud;
attribute vec4 aShape;
attribute vec2 aStyle;
attribute vec3 aDeep;
attribute vec3 aBright;
attribute vec3 aEarth;
varying vec2 vUv;
varying vec3 vN;
varying float vSeed;
varying float vLit;
varying float vGreen;
varying float vMud;
varying float vSel;
varying float vDepth;
varying vec4 vShape;
varying vec2 vStyle;
varying vec3 vDeep;
varying vec3 vBright;
varying vec3 vEarth;
void main() {
  vUv = uv; vN = normal; vSeed = aSeed; vLit = aLit; vGreen = aGreen; vMud = aMud; vSel = aShape.w;
  vShape = aShape; vStyle = aStyle; vDeep = aDeep; vBright = aBright; vEarth = aEarth;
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
varying vec2 vStyle;
varying vec3 vDeep;
varying vec3 vBright;
varying vec3 vEarth;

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
      col += fine * sand * 0.11 + bold * sand * 0.26;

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
      col = mix(col, sand * 0.62, gallery * 0.9);
      col += gallery * spark * mix(vec3(1.0, 0.62, 0.30), vBright, 0.5) * 0.9;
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
          col += (smoothstep(rad, rad * 0.75, dd) * 0.04 + smoothstep(0.012, 0.0, abs(dd - rad * 0.85)) * 0.2) * vBright;
        }
      }
      col = mix(col, vEarth * 1.1, smoothstep(h + 0.06, h, p.y) * 0.65);
    } else {
      col = vDeep * 0.25 + vec3(0.008);
    }
    col += smoothstep(0.003, 0.0, abs(p.y - 0.93)) * vBright * 0.4;

    // The cell itself, the same in every panel: a carbon-felt anode buried in
    // the mud, a mesh cathode up in the culture, and a wire from each to a
    // terminal on the frame. Dark against the backlight, with a lit edge.
    float ya = max(0.07, vShape.x * 0.42);
    float yc = vShape.x + (0.93 - vShape.x) * 0.56;
    vec3 metal = mix(vBright, vec3(1.0), 0.45);
    for (int e = 0; e < 2; e++) {
      float y0 = e == 0 ? ya : yc;
      float th = e == 0 ? 0.013 : 0.006;
      float wx = e == 0 ? 0.95 : 0.05;
      float inX = step(0.12, p.x) * step(p.x, 0.88);
      float dy = abs(p.y - y0);
      float body = step(dy, th) * inX;
      // Felt is a dense weave; the cathode an open mesh.
      vec2 cell = fract(vec2(p.x * (e == 0 ? 90.0 : 44.0), (p.y - y0) / th * (e == 0 ? 2.0 : 0.5)));
      float weave = e == 0 ? 0.35 * step(0.5, fract(cell.x + cell.y)) : step(0.72, cell.x);
      vec3 ec = mix(vec3(0.010), metal * 0.55, e == 0 ? weave * 0.25 : weave);
      col = mix(col, ec, body * (e == 0 ? 0.95 : 0.55));
      col += smoothstep(0.0022, 0.0, abs(dy - th)) * inX * metal * 0.38;
      // Lead wire up the side to its terminal in the headspace.
      float lead = smoothstep(0.0022, 0.0008, abs(p.x - wx)) * step(y0, p.y) * step(p.y, 0.965);
      float link = smoothstep(0.0018, 0.0006, dy) * step(min(wx, 0.5), p.x) * step(p.x, max(wx, 0.5)) * (1.0 - inX);
      col = mix(col, metal * 0.6, max(lead, link) * 0.8);
      float term = smoothstep(0.008, 0.005, length((p - vec2(wx, 0.965)) * vec2(aspect, 1.0)));
      col = mix(col, e == 0 ? vec3(0.25) : vec3(0.85), term);
    }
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
  onPick: (id: number) => void;
}

function Panels({ place, ko, mode, written, onPick }: SceneProps) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const halo = useRef<THREE.InstancedMesh>(null);
  const pool = useRef<THREE.InstancedMesh>(null);
  const still = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const glow = useMemo(glowTexture, []);

  const geometry = useMemo(() => {
    const g = new THREE.BoxGeometry(HALL.panelW, HALL.panelH, HALL.panelD);
    const f = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(72).fill(n), 1);
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: 72 }, (_, i) => ((i * 0.6180339) % 1) + i * 0.013), 1));
    g.setAttribute('aLit', f(1));
    g.setAttribute('aGreen', f(0.6));
    g.setAttribute('aMud', f(0.5));
    g.setAttribute('aShape', new THREE.InstancedBufferAttribute(new Float32Array(72 * 4), 4));
    g.setAttribute('aStyle', new THREE.InstancedBufferAttribute(new Float32Array(72 * 2), 2));
    for (const n of ['aDeep', 'aBright', 'aEarth']) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(72 * 3), 3));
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
  useEffect(() => {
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

  // Data to light: backlight level, greenness, soil liveliness, selection.
  useEffect(() => {
    const lit = litLevels(place, mode, written);
    const A = (name: string) => geometry.getAttribute(name) as THREE.InstancedBufferAttribute;
    const c = new THREE.Color();
    const recipes = panelRecipes(place);
    const earth = new THREE.Color();
    place.spans.forEach((s, i) => {
      const r = recipes[i];
      const { deep, bright } = PALETTE[i];
      // Earth: grey clay when cold, red-brown when warm; pale when dry, dark when wet.
      const warm = Math.max(0, Math.min(1, s.soilT / 24));
      const wet = Math.max(0, Math.min(1, (s.soilM - 0.05) / 0.3));
      earth.setHSL(0.09 + 0.02 * (1 - warm), 0.14 + 0.3 * warm, 0.17 - 0.08 * wet).lerp(bright, 0.08);
      A('aLit').setX(i, lit[i]);
      A('aGreen').setX(i, r.density);
      A('aMud').setX(i, modelVoltage(s.soilT) / V_PLATEAU);
      A('aShape').setXYZW(i, r.horizon, r.tilt, r.rough, s.id === ko ? 1 : 0);
      A('aStyle').setXY(i, ALGAE_STYLES.indexOf(r.algae), MUD_STYLES.indexOf(r.mud));
      A('aDeep').setXYZ(i, deep.r, deep.g, deep.b);
      A('aBright').setXYZ(i, bright.r, bright.g, bright.b);
      A('aEarth').setXYZ(i, earth.r, earth.g, earth.b);
      const k = (lit[i] > 0.5 ? lit[i] : 0) * (0.45 + 0.55 * r.density);
      c.copy(bright).lerp(WHITE, 0.35).multiplyScalar(0.17 * k);
      halo.current?.setColorAt(i, c);
      c.copy(bright).lerp(WHITE, 0.35).multiplyScalar(0.1 * k);
      pool.current?.setColorAt(i, c);
    });
    for (const n of ['aLit', 'aGreen', 'aMud', 'aShape', 'aStyle', 'aDeep', 'aBright', 'aEarth']) A(n).needsUpdate = true;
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
      <instancedMesh ref={halo} args={[undefined, undefined, 72]} frustumCulled={false} raycast={() => null}>
        <planeGeometry args={[HALL.panelW * 2.4, HALL.panelH * 1.9]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
      </instancedMesh>
      <instancedMesh ref={pool} args={[undefined, undefined, 72]} frustumCulled={false} raycast={() => null}>
        <planeGeometry args={[3.2, 3.2]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </instancedMesh>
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
  useEffect(() => {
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
  }, []);

  const line = useMemo(() => {
    const pts: number[] = [];
    const N = 14;
    PANELS.forEach((a, i) => {
      const b = PANELS[i + 1];
      if (!b || b.arc !== a.arc) return;
      for (let k = 0; k < N; k++) {
        for (const t of [k / N, (k + 1) / N]) {
          const sag = 0.22 * 4 * t * (1 - t);
          pts.push(a.x + (b.x - a.x) * t, TOP + 0.03 - sag, a.z + (b.z - a.z) * t);
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  return (
    <>
      <instancedMesh ref={cables} args={[undefined, undefined, 144]} frustumCulled={false} raycast={() => null}>
        <cylinderGeometry args={[0.004, 0.004, 1, 5]} />
        <meshBasicMaterial color="#3a3a3a" />
      </instancedMesh>
      <lineSegments geometry={line} raycast={() => null}>
        <lineBasicMaterial color="#b9d89a" transparent opacity={0.4} />
      </lineSegments>
    </>
  );
}

/** A plain concrete hall: floor, columns, beams. Not a named venue. */
function Architecture({ level }: { level: number }) {
  const cols = useRef<THREE.InstancedMesh>(null);
  const beams = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const o = new THREE.Object3D();
    let n = 0;
    for (const x of [-26, -13, 0, 13, 26])
      for (const z of [-26, -13, 0, 13, 26]) {
        if (x === 0 && z === 0) continue;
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
        <meshStandardMaterial color="#0d0d0d" roughness={0.42} metalness={0.25} />
      </mesh>
      <instancedMesh ref={cols} args={[undefined, undefined, 24]} raycast={() => null}>
        <boxGeometry args={[0.7, HALL.ceiling, 0.7]} />
        <meshStandardMaterial color="#141414" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={beams} args={[undefined, undefined, 5]} raycast={() => null}>
        <boxGeometry args={[60, 0.6, 0.5]} />
        <meshStandardMaterial color="#101010" roughness={0.9} />
      </instancedMesh>
      <ambientLight intensity={0.22} />
      <pointLight position={[0, 2.2, 0]} color="#e9ecd8" intensity={3 + 16 * level} distance={34} decay={1.8} />
      {[0, 1, 2, 3].map((i) => (
        <pointLight key={i} position={[Math.sin((i + 0.5) * 1.5708) * 11.5, 1.4, -Math.cos((i + 0.5) * 1.5708) * 11.5]} color={ARC_LIGHT[i]} intensity={3 + 18 * level} distance={16} decay={1.8} />
      ))}
    </>
  );
}

/** Three standing figures, 1.7 m, for scale. Silhouettes only. */
function Figures() {
  const spots: [number, number, number][] = [
    [5.6, -3.4, 2.1],
    [-9.9, 2.6, -1.2],
    [-1.4, 5.9, 3.0],
  ];
  return (
    <>
      {spots.map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <mesh position={[0, 0.78, 0]} raycast={() => null}>
            <capsuleGeometry args={[0.17, 1.12, 4, 10]} />
            <meshBasicMaterial color="#020202" />
          </mesh>
          <mesh position={[0, 1.6, 0]} raycast={() => null}>
            <sphereGeometry args={[0.105, 12, 10]} />
            <meshBasicMaterial color="#020202" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/**
 * Camera: from outside the ring it circles slowly and can be dragged round;
 * walking up, it stands 1.9 m in front of the chosen panel at eye height and
 * a drag turns the head.
 */
function Rig({ ko, walking }: { ko: number; walking: boolean }) {
  const { camera, gl } = useThree();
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
      want.set(p.x + nx * 1.9, HALL.eye + 0.05, p.z + nz * 1.9);
      const a = p.rotY + Math.PI + st.look;
      look.set(want.x + Math.sin(a) * 2, HALL.eye, want.z + Math.cos(a) * 2);
    } else {
      if (!st.drag && !still && st.idle++ > 90) st.az += dt * 0.03;
      want.set(Math.sin(st.az) * 16.5, 3.4, Math.cos(st.az) * 16.5);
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
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 48, near: 0.1, far: 120, position: [8, 3.2, 15] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor('#030303');
        scene.fog = new THREE.FogExp2('#030303', 0.03);
      }}
      aria-label="A dark hall with 72 glass panels hung in a ring. Each holds green algae above patterned mud."
    >
      <Architecture level={level} />
      <Panels {...props} />
      <Rigging />
      <Figures />
      <Rig ko={props.ko} walking={props.walking} />
    </Canvas>
  );
}
