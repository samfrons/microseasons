'use client';

/**
 * The object as a place: seventy-two glass panels hung in a ring, one for each
 * microseason. Every panel holds living algae over mud, and can carry a
 * projection: the site as the satellite saw it in those days, the culture as
 * a microscope would show it, or both, one above the other.
 *
 * One instanced box and one fragment shader draw all the panel faces; the
 * hardware round them (cables, clamps, glass coil, hanging ring) is lit
 * geometry. The satellite pictures are real Sentinel-2 scenes; the living and
 * microscope views are drawn, with their density taken from the greenness.
 * Nothing here is built.
 */
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { FirstFrames, tuneRenderer, useOwned, useReducedMotion } from '@/components/Model/SceneKit';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeMaterial, probeTier, type Tier } from '@/lib/three/materials';
import { HALL, hallLayout } from '@/lib/hall';
import { PICTURE_ROOT } from '@/lib/place';
import type { RingPanel, RingView } from '@/lib/ring';

const PANELS = hallLayout();
const W = HALL.panelW;
const H = HALL.panelH;
const D = HALL.panelD;
const RIG_Y = 4.6;
const VIEW_ID: Record<RingView, number> = { living: 0, satellite: 1, microscope: 2, both: 3 };

const VERT = /* glsl */ `
attribute float aSeed;
attribute float aGreen;
attribute float aPic;
attribute float aClear;
attribute float aSel;
attribute vec3 aTint;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
varying float vSeed;
varying float vGreen;
varying float vPic;
varying float vClear;
varying float vSel;
varying vec3 vTint;
void main() {
  vUv = uv; vN = normal; vSeed = aSeed; vGreen = aGreen; vPic = aPic; vClear = aClear; vSel = aSel; vTint = aTint;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uView;
uniform float uMix;
uniform float uPrev;
uniform sampler2D uAtlas;
uniform float uPics;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
varying float vSeed;
varying float vGreen;
varying float vPic;
varying float vClear;
varying float vSel;
varying vec3 vTint;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }

const float ASPECT = ${(W / H).toFixed(4)};

// Suspended flocs: three depths of soft clumps drifting on a slow swirl.
float flocs(vec2 q, float t, float seed, float amount) {
  float s = 0.0;
  for (int l = 0; l < 3; l++) {
    float fl = float(l);
    float sc = 26.0 + fl * 19.0;
    vec2 g = q * sc + vec2(sin(t * 0.05 + fl) * 0.8 + seed * 9.0, -t * (0.05 + 0.03 * fl) + fl * 3.7);
    g.x += 0.35 * sin(g.y * 0.6 + t * 0.07 + fl);
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id + fl * 17.0);
    vec2 o = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.6;
    float r = 0.10 + 0.22 * hash(id + 11.3);
    float d = length(f - o);
    s += step(h, amount * 0.75 + 0.1) * smoothstep(r, r * 0.25, d) * (0.9 - 0.25 * fl);
  }
  return s;
}

// Gas bubbles rising in a few columns: a bright rim and a dark core.
float bubbles(vec2 q, float t, float seed) {
  float s = 0.0;
  for (int l = 0; l < 2; l++) {
    float fl = float(l);
    vec2 g = vec2(q.x * (9.0 + fl * 5.0) + seed * 5.0 + fl * 2.3, q.y * (7.0 + fl * 4.0) - t * (0.35 + 0.2 * fl));
    vec2 id = floor(g), f = fract(g) - 0.5;
    float on = step(0.82, hash(vec2(id.x, 3.0 + fl))) * step(0.45, hash(id + fl));
    f.x += 0.12 * sin(t * 1.3 + id.y);
    float r = 0.10 + 0.10 * hash(id + 5.0);
    float d = length(f * vec2(1.0, ASPECT * 1.4));
    s += on * (smoothstep(r, r - 0.03, d) - 0.75 * smoothstep(r - 0.035, r - 0.07, d));
  }
  return s;
}

// The panel as it stands: backlit culture over mud.
vec3 living(vec2 p, float t) {
  vec2 q = vec2(p.x * ASPECT, p.y);
  float s = vSeed * 31.7;
  float horizon = 0.2 + 0.12 * hash(vec2(vSeed, 4.0)) + 0.035 * sin(p.x * 5.0 + s) + 0.05 * (noise(vec2(p.x * 4.0 + s, s)) - 0.5);
  vec3 deep = vTint * 0.10;
  vec3 bright = mix(vTint, vec3(0.74, 1.0, 0.16), 0.25);
  vec3 col;
  if (p.y < horizon) {
    // Mud: strata that follow the surface, darker with depth, grains and a few burrows.
    float depth = (horizon - p.y) / max(horizon, 0.001);
    float bands = 0.5 + 0.5 * sin((depth * 11.0 + fbm(q * 5.0 + s) * 2.2) * 6.2832);
    vec3 earth = mix(vec3(0.16, 0.10, 0.06), vec3(0.035, 0.028, 0.022), depth);
    col = earth * (0.7 + 0.5 * bands) + 0.03 * noise(q * 160.0);
    float burrow = smoothstep(0.035, 0.0, abs(fbm(q * 7.0 + s * 2.0) - 0.5));
    col = mix(col, vec3(0.012), burrow * 0.55);
    // The green skin where light meets mud.
    col += bright * 0.25 * smoothstep(0.05, 0.0, horizon - p.y);
  } else {
    float up = (p.y - horizon) / (1.0 - horizon);
    float dens = 0.25 + 0.75 * vGreen;
    // Beer-Lambert: denser culture passes less of the backlight.
    float cloud = fbm(q * 3.2 + vec2(s, t * 0.02)) * 0.55 + fbm(q * 9.0 - vec2(t * 0.015, s)) * 0.45;
    float through = exp(-(1.1 + 2.4 * dens) * (0.55 + cloud) * (1.15 - 0.45 * up));
    col = mix(deep, bright, through * 1.9);
    col += vec3(1.0, 0.96, 0.82) * pow(through, 2.2) * 0.9;
    float f = flocs(q, t, vSeed, dens);
    col = mix(col, deep * 1.6 + bright * 0.12, clamp(f, 0.0, 1.0) * 0.6);
    float b = bubbles(q, t, vSeed);
    col += vec3(0.9, 1.0, 0.85) * max(b, 0.0) * 0.5;
    col *= 1.0 + min(b, 0.0) * 0.4;
    // Settled cells darken the water just above the mud; the surface line is bright.
    col *= 0.6 + 0.4 * smoothstep(0.0, 0.12, up);
    col += vec3(0.8, 1.0, 0.7) * 0.25 * smoothstep(0.012, 0.0, abs(p.y - 0.955));
    if (p.y > 0.955) col = vec3(0.012, 0.016, 0.014) + 0.02 * bright;
  }
  return col;
}

// The site from orbit in these days: a real picture, or grey when no pass saw the ground.
vec3 satellite(vec2 p) {
  // Fit the square picture to the height of the area; crop its sides.
  vec2 uv = vec2(0.5 + (p.x - 0.5) * ASPECT * (1.0 / 1.0), p.y);
  float tile = clamp(floor(vPic + 0.5), 0.0, uPics - 1.0);
  vec3 c = texture2D(uAtlas, vec2((tile + clamp(uv.x, 0.002, 0.998)) / uPics, uv.y)).rgb;
  c = pow(c, vec3(0.9)) * 1.25;
  if (vClear < 0.5) {
    // No clear pass in this microseason: the picture is from another day, so it is shown veiled.
    float g = dot(c, vec3(0.3, 0.6, 0.1));
    float hatch = step(0.5, fract((p.x * ASPECT + p.y) * 26.0));
    c = mix(vec3(g) * 0.45, vec3(0.62), 0.35 + 0.12 * hatch);
  }
  return c;
}

// The culture under a microscope, bright field: an illustration.
vec3 microscope(vec2 p, float t) {
  vec2 q = vec2(p.x * ASPECT, p.y) * 15.0 + vSeed * 40.0;
  vec3 field = vec3(0.90, 0.93, 0.86) - 0.05 * fbm(q * 0.3);
  vec3 col = field;
  vec2 id = floor(q);
  float best = 9.0; vec2 bo = vec2(0.0); float bh = 0.0; float br = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = id + vec2(float(x), float(y));
    float h = hash(g + 2.0);
    vec2 c = g + 0.5 + (vec2(hash(g), hash(g + 9.1)) - 0.5) * 0.7
      + 0.05 * vec2(sin(t * 0.9 + h * 40.0), cos(t * 0.7 + h * 23.0));
    float r = 0.20 + 0.16 * hash(g + 4.4);
    float d = length(q - c) - r;
    if (h < 0.12 + 0.8 * vGreen && d < best) { best = d; bo = q - c; bh = h; br = r; }
  }
  if (best < 0.03) {
    vec3 body = mix(vec3(0.42, 0.62, 0.20), vTint * 0.9, 0.35);
    // Cup-shaped chloroplast: darker on one side; a pale spot for the pyrenoid.
    vec2 dir = vec2(cos(bh * 50.0), sin(bh * 50.0));
    float cup = smoothstep(-0.4, 0.5, dot(bo / br, dir));
    vec3 cell = mix(body * 1.25, body * 0.55, cup);
    cell = mix(cell, vec3(0.80, 0.90, 0.55), smoothstep(0.22, 0.0, length(bo / br + dir * 0.35)) * 0.6);
    float wall = smoothstep(0.03, 0.0, abs(best + 0.012));
    cell = mix(cell, vec3(0.10, 0.20, 0.06), wall * 0.8);
    col = mix(col, cell, smoothstep(0.03, 0.0, best));
  } else {
    // Soft halo round each cell, as bright-field optics give.
    col += 0.05 * smoothstep(0.12, 0.03, best);
  }
  return col;
}

vec3 viewColour(float view, vec2 p, float t) {
  if (view < 0.5) return living(p, t);
  if (view < 1.5) return satellite(p);
  if (view < 2.5) return microscope(p, t);
  // Both: the satellite above, the microscope below, a hairline between.
  if (abs(p.y - 0.5) < 0.004) return vec3(0.74, 1.0, 0.16);
  return p.y > 0.5 ? satellite(vec2(p.x, (p.y - 0.5) * 2.0 * 0.5 + 0.25)) : microscope(vec2(p.x, p.y), t);
}

void main() {
  const vec3 ACID = vec3(0.74, 1.0, 0.16);
  vec2 bw = vec2(0.022, 0.014);
  vec2 edge = min(vUv, 1.0 - vUv);
  bool face = abs(vN.z) > 0.5;
  vec3 col;
  if (!face || edge.x < bw.x || edge.y < bw.y) {
    // Frame: dark anodised metal with a soft edge light; the chosen panel's is the accent.
    float rim = pow(1.0 - abs(dot(normalize(vN), vec3(0.0, 0.0, 1.0))), 2.0);
    col = mix(vec3(0.02 + 0.05 * rim), ACID, vSel * (face ? 0.95 : 0.45));
  } else {
    vec2 p = (vUv - bw) / (1.0 - 2.0 * bw);
    // The back of a panel shows the same picture the right way round.
    if (vN.z < 0.0) p.x = 1.0 - p.x;
    vec3 a = viewColour(uPrev, p, uTime);
    vec3 b = viewColour(uView, p, uTime);
    // A projection sweeps down the glass when the view changes.
    float sweep = smoothstep(uMix * 1.3 - 0.3, uMix * 1.3, 1.0 - p.y);
    col = mix(b, a, sweep);
    col += ACID * 0.5 * smoothstep(0.03, 0.0, abs((1.0 - p.y) - uMix * 1.3 + 0.02)) * step(uMix, 0.999);
    // Glass: a sheen that slides with the eye, stronger at a glancing angle.
    float fres = pow(1.0 - clamp(abs(vView.z), 0.0, 1.0), 3.0);
    float streak = smoothstep(0.12, 0.0, abs(fract(p.x * 0.7 + p.y * 0.35 + vView.x * 0.8) - 0.5) - 0.02);
    col += vec3(0.9, 1.0, 0.95) * (0.10 * fres + 0.035 * streak);
    col *= 0.86 + 0.14 * smoothstep(0.0, 0.05, min(edge.x - bw.x, edge.y - bw.y));
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface RingModelProps {
  place: string;
  panels: RingPanel[];
  pictures: string[];
  tints: string[];
  view: RingView;
  today: number;
  selected: number | null;
  onSelect: (n: number | null) => void;
  onReady?: () => void;
  active?: boolean;
}

/** The four kept pictures side by side in one texture, so one shader can serve every panel. */
function useAtlas(pictures: string[]) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256 * Math.max(1, pictures.length);
    c.height = 256;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#20241f';
    g.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  }, [pictures.length]);
  const { invalidate } = useThree();
  useEffect(() => {
    let live = true;
    pictures.forEach((file, i) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!live) return;
        (tex.image as HTMLCanvasElement).getContext('2d')?.drawImage(img, i * 256, 0, 256, 256);
        tex.needsUpdate = true;
        invalidate();
      };
      img.src = PICTURE_ROOT + file;
    });
    return () => {
      live = false;
    };
  }, [pictures, tex, invalidate]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function Faces({ panels, pictures, tints, view, selected, today, onSelect, still }: RingModelProps & { still: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const atlas = useAtlas(pictures);
  const mat = useOwned(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: { uTime: { value: 0 }, uView: { value: 3 }, uPrev: { value: 3 }, uMix: { value: 1 }, uAtlas: { value: null }, uPics: { value: 4 } },
      }),
    []
  );
  mat.uniforms.uAtlas.value = atlas;
  mat.uniforms.uPics.value = Math.max(1, pictures.length);
  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(W, H, D);
    const n = PANELS.length;
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(PANELS.map((_, i) => ((i * 0.6180339) % 1))), 1));
    for (const [name, size] of [['aGreen', 1], ['aPic', 1], ['aClear', 1], ['aSel', 1], ['aTint', 3]] as const) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(n * size), size));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    PANELS.forEach((p, i) => {
      o.position.set(p.x, HALL.eye, p.z);
      o.rotation.set(0, p.rotY, 0);
      o.updateMatrix();
      mesh.current?.setMatrixAt(i, o.matrix);
    });
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, []);

  useLayoutEffect(() => {
    const c = new THREE.Color();
    const a = (k: string) => geo.getAttribute(k) as THREE.InstancedBufferAttribute;
    panels.forEach((p, i) => {
      a('aGreen').setX(i, p.green);
      a('aPic').setX(i, p.picture);
      a('aClear').setX(i, p.clear > 0 ? 1 : 0);
      a('aSel').setX(i, p.n === selected ? 1 : p.n === today ? 0.35 : 0);
      c.set(tints[i] ?? '#5a9433');
      a('aTint').setXYZ(i, c.r, c.g, c.b);
    });
    for (const k of ['aGreen', 'aPic', 'aClear', 'aSel', 'aTint']) a(k).needsUpdate = true;
  }, [panels, tints, selected, today, geo]);

  // When the view changes, the old one stays until the new one has swept down.
  const shown = useRef(VIEW_ID[view]);
  useEffect(() => {
    const u = mat.uniforms;
    if (shown.current === VIEW_ID[view]) return;
    u.uPrev.value = shown.current;
    u.uView.value = VIEW_ID[view];
    u.uMix.value = still ? 1 : 0;
    shown.current = VIEW_ID[view];
  }, [view, mat, still]);
  useFrame(({ clock }, dt) => {
    mat.uniforms.uTime.value = still ? 0 : clock.getElapsedTime();
    mat.uniforms.uMix.value = Math.min(1, mat.uniforms.uMix.value + dt / 1.1);
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[geo, mat, PANELS.length]}
      frustumCulled={false}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.instanceId == null) return;
        onSelect(e.instanceId + 1 === selected ? null : e.instanceId + 1);
      }}
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = '')}
    />
  );
}

/** Everything a panel hangs from and is plumbed with. */
function Hardware({ tier, tints }: { tier: Tier; tints: string[] }) {
  const cables = useRef<THREE.InstancedMesh>(null);
  const clamps = useRef<THREE.InstancedMesh>(null);
  const coils = useRef<THREE.InstancedMesh>(null);
  const cores = useRef<THREE.InstancedMesh>(null);
  const posts = useRef<THREE.InstancedMesh>(null);
  const steel = useOwned(() => makeMaterial('steel', tier), [tier]);
  const copper = useOwned(() => makeMaterial('copper', tier), [tier]);
  const glass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.32;
    m.color.set('#e8fff2');
    return m;
  }, [tier]);
  const core = useOwned(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.35 }), []);
  const dark = useOwned(() => new THREE.MeshStandardMaterial({ color: '#0d0e0d', roughness: 0.55, metalness: 0.6 }), []);
  // The glass coil on the outer face: culture passes three times across before it leaves.
  const coilGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [new THREE.Vector3(-0.42, 1.1, 0)];
    const rows = [0.86, 0.5, 0.14];
    rows.forEach((y, r) => {
      const dir = r % 2 ? -1 : 1;
      pts.push(new THREE.Vector3(-0.42 * dir, y, 0), new THREE.Vector3(0.42 * dir, y, 0));
      if (r < rows.length - 1) pts.push(new THREE.Vector3(0.5 * dir, (y + rows[r + 1]) / 2, 0));
    });
    pts.push(new THREE.Vector3(0.42, -0.08, 0));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35);
    return { outer: new THREE.TubeGeometry(curve, 96, 0.018, 10), inner: new THREE.TubeGeometry(curve, 96, 0.012, 6) };
  }, []);

  useLayoutEffect(() => {
    const base = new THREE.Object3D();
    const part = new THREE.Object3D();
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const put = (mesh: THREE.InstancedMesh | null, i: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
      part.position.set(x, y, z);
      part.scale.set(sx, sy, sz);
      part.updateMatrix();
      mesh?.setMatrixAt(i, m.multiplyMatrices(base.matrix, part.matrix));
    };
    PANELS.forEach((p, i) => {
      base.position.set(p.x, HALL.eye, p.z);
      base.rotation.set(0, p.rotY, 0);
      base.updateMatrix();
      const top = H / 2;
      const drop = RIG_Y - HALL.eye - top;
      [-1, 1].forEach((side, k) => {
        put(cables.current, i * 2 + k, side * W * 0.34, top + drop / 2, 0, 1, drop, 1);
        put(clamps.current, i * 2 + k, side * W * 0.34, top + 0.012, 0);
        put(posts.current, i * 2 + k, side * W * 0.44, top + 0.02, D / 2 - 0.014);
      });
      put(coils.current, i, 0, -H * 0.2, -D / 2 - 0.026, -W * 0.86, H * 0.62, 1);
      put(cores.current, i, 0, -H * 0.2, -D / 2 - 0.026, -W * 0.86, H * 0.62, 1);
      cores.current?.setColorAt(i, c.set(tints[i] ?? '#5a9433').multiplyScalar(0.9));
    });
    for (const r of [cables, clamps, coils, cores, posts]) if (r.current) r.current.instanceMatrix.needsUpdate = true;
    if (cores.current?.instanceColor) cores.current.instanceColor.needsUpdate = true;
  }, [tints]);

  const none = () => null;
  const n = PANELS.length;
  return (
    <group>
      <instancedMesh ref={cables} args={[undefined, steel, n * 2]} frustumCulled={false} raycast={none}>
        <cylinderGeometry args={[0.0028, 0.0028, 1, 6]} />
      </instancedMesh>
      <instancedMesh ref={clamps} args={[undefined, dark, n * 2]} frustumCulled={false} raycast={none}>
        <boxGeometry args={[0.05, 0.04, D + 0.02]} />
      </instancedMesh>
      <instancedMesh ref={posts} args={[undefined, copper, n * 2]} frustumCulled={false} raycast={none}>
        <cylinderGeometry args={[0.009, 0.009, 0.04, 12]} />
      </instancedMesh>
      <instancedMesh ref={cores} args={[coilGeo.inner, core, n]} frustumCulled={false} raycast={none} />
      <instancedMesh ref={coils} args={[coilGeo.outer, glass, n]} frustumCulled={false} raycast={none} renderOrder={2} />
      {/* The ring everything hangs from, and the floor that takes the glow. */}
      {[HALL.radius - HALL.stagger, HALL.radius + HALL.stagger].map((r) => (
        <mesh key={r} position={[0, RIG_Y, 0]} rotation={[Math.PI / 2, 0, 0]} material={dark}>
          <torusGeometry args={[r, 0.028, 10, 160]} />
        </mesh>
      ))}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <mesh key={k} position={[Math.sin(a) * HALL.radius, RIG_Y, Math.cos(a) * HALL.radius]} rotation={[0, a, Math.PI / 2]} material={dark}>
            <cylinderGeometry args={[0.02, 0.02, HALL.stagger * 2, 8]} />
          </mesh>
        );
      })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[40, 64]} />
        <meshStandardMaterial color="#0b0c0b" roughness={0.75} metalness={0} envMapIntensity={0.12} />
      </mesh>
    </group>
  );
}

/** Soft light from the panels onto the floor: one glow under each, in its own colour. */
function Glow({ tints, view }: { tints: string[]; view: RingView }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const pale = new THREE.Color('#dfe6d8');
    PANELS.forEach((p, i) => {
      o.position.set(p.x, 0.012, p.z);
      o.rotation.set(-Math.PI / 2, 0, -p.rotY);
      o.scale.set(1.5, 1.9, 1);
      o.updateMatrix();
      mesh.current?.setMatrixAt(i, o.matrix);
      c.set(tints[i] ?? '#5a9433');
      if (view !== 'living') c.lerp(pale, 0.6);
      mesh.current?.setColorAt(i, c.multiplyScalar(0.55));
    });
    if (mesh.current) {
      mesh.current.instanceMatrix.needsUpdate = true;
      if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    }
  }, [tints, view]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, PANELS.length]} frustumCulled={false} raycast={() => null}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </instancedMesh>
  );
}

/** Flies to the chosen panel and back out to the whole ring; lets go as soon as it arrives. */
function Rig({ selected, still }: { selected: number | null; still: boolean }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const goal = useRef<{ pos: THREE.Vector3; look: THREE.Vector3 } | null>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (selected) {
      const p = PANELS[selected - 1];
      const inward = new THREE.Vector3(-p.x, 0, -p.z).normalize();
      goal.current = { look: new THREE.Vector3(p.x, HALL.eye, p.z), pos: new THREE.Vector3(p.x, HALL.eye + 0.05, p.z).addScaledVector(inward, 1.9).add(new THREE.Vector3(inward.z, 0, -inward.x).multiplyScalar(0.5)) };
    } else goal.current = { look: new THREE.Vector3(0, 1.5, 0), pos: new THREE.Vector3(0, 3.6, 14.2) };
  }, [selected]);
  useFrame((_, dt) => {
    const c = controls.current;
    const g = goal.current;
    if (!c || !g) return;
    const k = still ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 3.2);
    camera.position.lerp(g.pos, k);
    c.target.lerp(g.look, k);
    c.update();
    if (camera.position.distanceTo(g.pos) < 0.02) goal.current = null;
  });
  return <OrbitControls ref={controls} target={[0, 1.5, 0]} enablePan={false} enableDamping minDistance={1.2} maxDistance={30} maxPolarAngle={Math.PI * 0.495} onStart={() => (goal.current = null)} />;
}

function Room() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.35;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

export default function RingModel(props: RingModelProps) {
  const tier = useMemo(() => probeTier(), []);
  const still = useReducedMotion();
  return (
    <Canvas frameloop={props.active === false ? 'never' : 'always'} camera={{ position: [0, 3.6, 14.2], fov: 42, near: 0.1, far: 120 }} dpr={tier === 'high' ? [1, 2] : 1} gl={{ antialias: true, powerPreference: 'high-performance' }} onCreated={({ gl }) => tuneRenderer(gl)} onPointerMissed={() => props.onSelect(null)}>
      <color attach="background" args={['#070807']} />
      <fog attach="fog" args={['#070807', 22, 60]} />
      <Room />
      <ambientLight intensity={0.25} />
      <directionalLight position={[6, 12, 8]} intensity={0.5} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      <Faces {...props} still={still} />
      <Hardware tier={tier} tints={props.tints} />
      <Glow tints={props.tints} view={props.view} />
      <Rig selected={props.selected} still={still} />
    </Canvas>
  );
}
