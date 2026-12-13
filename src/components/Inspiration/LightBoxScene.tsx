'use client';

/**
 * The light-box panel as a 3D scene: two shallow oak boxes on a shelf, this
 * season and the next (one box on an upright phone).
 *
 * Each box is our panel with the ground stacked in front of it, built from the
 * same oak, glass, culture and mud as the panel's own model
 * (`src/lib/three/materials.ts`), so the two look like one family:
 *  - at the back, the panel: living culture over mud behind glass, lit from
 *    behind, in the season's colour, fill and liveliness;
 *  - in front of it, five boards of oak, each with the ground below one height
 *    cut out of it, so the low ground is a deep opening the light comes up
 *    through and the high ground stands nearest;
 *  - small lights between the boards, in the culture's colour;
 *  - the season's drawing, cut out dark, in front of the deepest opening;
 *  - a row of small lights on the frame, one for each day of the season.
 *
 * The boards are cut once from the real ground (`lightBoxShapes.ts`) and
 * shared by both boxes. The view sways with the pointer; with reduced motion
 * nothing moves.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FirstFrames, tuneRenderer, useReducedMotion } from '@/components/Model/SceneKit';
import { seasonMarks } from '@/data/seasonMarks';
import { heightField, makeMaterial, probeTier, type Tier } from '@/lib/three/materials';
import { H, W, boardPath, heightAt, lowPoint, mix, type Ground, type LightBoxSeason } from './lightBoxShapes';

/** One unit of the cuts (a 360 x 400 window, about a millimetre each) in the scene. */
const S = 0.01;
const HALF_W = (W * S) / 2;
const HALF_H = (H * S) / 2;
/** Thickness of the box's frame, how deep the box is, and the gap between two boxes. */
const FRAME = 0.12;
const DEPTH = 1.1;
const GAP = 0.9;
const BOX_W = W * S + FRAME * 2;
/** The share of the ground cut out of each board, back to front, and each board's tint of oak. */
const CUTS = [0.34, 0.47, 0.6, 0.72, 0.84];
const TONES = ['#ffffff', '#f8efe0', '#efe1ca', '#e5d2b5', '#dac3a0'];
/** Each board's thickness, where the first sits, and the step to the next, in the cuts' units. */
const BOARD = 6;
const BOARD_Z = 20;
const BOARD_STEP = 14;
const FRONT = BOARD_Z + (CUTS.length - 1) * BOARD_STEP + BOARD;
/** A season's drawing is 48 units square; this is how much larger it is cut. */
const FIGURE = 1.9;

const loader = new SVGLoader();

/** A path of the cuts as flat shapes, ready to be given thickness. */
function shapesOf(d: string): THREE.Shape[] {
  const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}" fill-rule="evenodd"/></svg>`);
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}

/**
 * Lines of a drawing as flat ribbons of the given width, with round ends and
 * corners. A dot in a drawing is a line of no length; the ribbon made for one
 * has corners far off or not numbers at all, which showed as a black block
 * over the whole view. So a dot is cut as a small disc, and any triangle that
 * strays outside the drawing's 48-unit square is left out.
 */
function strokeOf(paths: string[], width: number): THREE.BufferGeometry {
  const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#000" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${paths.map((d) => `<path d="${d}"/>`).join('')}</g></svg>`);
  const kept: number[] = [];
  const take = (g: THREE.BufferGeometry, dx = 0, dy = 0) => {
    const from = g.getAttribute('position').array as Float32Array;
    for (let i = 0; i + 8 < from.length; i += 9) {
      const tri = [from[i] + dx, from[i + 1] + dy, 0, from[i + 3] + dx, from[i + 4] + dy, 0, from[i + 6] + dx, from[i + 7] + dy, 0];
      if (tri.every((v) => Number.isFinite(v) && v > -12 && v < 60)) kept.push(...tri);
    }
    g.dispose();
  };
  for (const p of data.paths) {
    for (const sub of p.subPaths) {
      const pts = sub.getPoints(20);
      if (!pts.length) continue;
      const span = Math.max(...pts.map((q) => Math.abs(q.x - pts[0].x) + Math.abs(q.y - pts[0].y)));
      if (span < 0.05) {
        take(new THREE.CircleGeometry(width / 2, 14).toNonIndexed(), pts[0].x, pts[0].y);
      } else {
        const g = SVGLoader.pointsToStroke(pts, p.userData?.style);
        if (g) take(g);
      }
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(kept, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(kept.length).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  return out;
}

/**
 * The site's oak grain (`heightField('oak')`), painted in the pale tones of
 * birch ply: the timber of the owner's light boxes. One picture; each use
 * takes a copy with its own repeat.
 */
function paleGrain(): THREE.DataTexture {
  const h = heightField('oak');
  const n = Math.round(Math.sqrt(h.length));
  const d = new Uint8Array(h.length * 4);
  const light = [246, 230, 200];
  const dark = [214, 186, 146];
  for (let i = 0; i < h.length; i++) {
    const t = Math.pow(h[i], 1.4);
    for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.round(dark[c] + (light[c] - dark[c]) * t);
    d[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** The lines of the plies along a board's cut edge. */
function plyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 48;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  ['#f3e2c0', '#b08a5a', '#f5e6c8', '#b89262', '#f1dfbb', '#b08a5a'].forEach((colour, i) => {
    g.fillStyle = colour;
    g.fillRect(0, i * 8, 4, 8);
  });
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 1 / BOARD);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const TANK_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/**
 * Our panel, seen lit from behind: culture over banded mud, as the panel's own
 * model paints them, with the culture's surface line and rising bubbles. A
 * thin culture lets the light through pale; a dense one is dark with lit
 * patches.
 */
const TANK_FRAG = /* glsl */ `
uniform vec3 uColour;
uniform vec3 uDeep;
uniform float uDensity;
uniform float uLevel;
uniform float uBubbles;
uniform float uTime;
uniform float uSeed;
uniform float uGain;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03) + 0.125 * noise(p * 4.01); }
void main() {
  vec2 uv = vUv;
  const float MUD = 0.2;
  float wob = (fbm(uv * vec2(5.0, 3.0) + uSeed) - 0.44) * 0.025;
  vec3 col;
  if (uv.y < MUD + wob) {
    float up = clamp((uv.y - wob) / MUD, 0.0, 1.0);
    float band = 0.5 + 0.5 * sin((up * 7.0 + fbm(vec2(uv.x * 3.0 + uSeed, up * 3.0)) * 1.8) * 6.2832);
    float k = (0.6 + 0.45 * band) * (0.9 + 0.2 * noise(uv * 60.0));
    float lit = 0.3 + 0.7 * up;
    col = vec3(0.03 + 0.12 * lit, 0.018 + 0.065 * lit, 0.008 + 0.03 * lit) * k;
    col = mix(col, uColour * 0.5, smoothstep(0.93, 1.0, up) * 0.45);
  } else {
    float y = (uv.y - MUD) / (1.0 - MUD);
    if (y > uLevel) {
      col = mix(vec3(0.5, 0.53, 0.48), uColour, 0.14) * (0.92 + 0.1 * fbm(uv * vec2(2.0, 9.0) + uSeed));
    } else {
      float up = y / uLevel;
      float cloud = 0.6 * fbm(uv * vec2(3.0, 4.0) + vec2(uSeed, -uTime * 0.012)) + 0.4 * fbm(uv * vec2(8.0, 10.0) - uSeed);
      float through = exp(-(0.7 + 3.4 * uDensity) * (0.3 + cloud) * (1.15 - 0.45 * up));
      float k = clamp(through * 2.0, 0.0, 1.0);
      vec3 dark = mix(uDeep, vec3(0.004, 0.02, 0.01), 0.5);
      vec3 c = mix(dark, uColour, smoothstep(0.0, 0.7, k));
      c = mix(c, mix(uColour, vec3(1.0, 1.0, 0.9), 0.4), smoothstep(0.6, 1.0, k));
      vec2 q = uv * vec2(34.0, 38.0);
      vec2 id = floor(q);
      vec2 f = fract(q) - 0.5 + (vec2(hash(id), hash(id + 9.0)) - 0.5) * 0.6;
      c *= 1.0 - 0.3 * step(0.78, hash(id + 3.0)) * smoothstep(0.2, 0.08, length(f));
      c += vec3(1.0) * smoothstep(0.008, 0.0, abs(y - uLevel)) * 0.45;
      float air = 0.0;
      for (int n = 0; n < 2; n++) {
        vec2 g = vec2(13.0 + float(n) * 6.0, 8.0 + float(n) * 4.0);
        vec2 b = uv * g;
        float column = floor(b.x);
        b.y -= uTime * (0.04 + 0.1 * hash(vec2(column, float(n) + uSeed))) * g.y + hash(vec2(column, 7.0)) * 10.0;
        vec2 cell = floor(b);
        vec2 w = (fract(b) - 0.5) * vec2(3.6 / g.x, 4.0 / g.y);
        float on = step(1.0 - uBubbles * 0.7 - 0.06, hash(cell + float(n) * 17.0));
        float r = 0.016 + 0.02 * hash(cell + 3.0);
        float d = length(w + vec2((hash(cell) - 0.5) * 0.1, 0.0));
        air += on * smoothstep(r, r * 0.7, d) * (0.25 + 0.75 * smoothstep(r * 0.35, r, d));
      }
      col = c + vec3(1.0) * air * 0.4;
    }
  }
  gl_FragColor = vec4(clamp(col * uGain, 0.0, 6.0), 1.0);
  #include <colorspace_fragment>
}`;

/** The cut pieces and the materials both boxes share. */
interface Shared {
  boards: THREE.BufferGeometry[];
  boardMats: THREE.Material[][];
  frame: THREE.Material;
  lip: THREE.Material;
  glass: THREE.Material;
  figure: THREE.Material;
  day: THREE.Material;
  figureAt: [number, number];
  textures: THREE.Texture[];
}

function Box({ season, x, tier, still, shared }: { season: LightBoxSeason; x: number; tier: Tier; still: boolean; shared: Shared }) {
  const mark = seasonMarks[season.id - 1];
  const figure = useMemo(() => (mark ? strokeOf(mark.paths, 3.6) : null), [mark]);
  useEffect(() => () => figure?.dispose(), [figure]);

  const tank = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: TANK_VERT,
        fragmentShader: TANK_FRAG,
        toneMapped: false,
        uniforms: {
          uColour: { value: new THREE.Color(season.colour) },
          uDeep: { value: new THREE.Color(season.deep) },
          uDensity: { value: season.density },
          uLevel: { value: season.level },
          uBubbles: { value: season.bubbles },
          uTime: { value: 0 },
          uSeed: { value: season.id * 1.37 },
          // With the glow on, the picture is toned down as a whole afterwards, so the lit culture is given more to start with.
          uGain: { value: tier === 'high' ? 1.65 : 1.15 },
        },
      }),
    [season.colour, season.deep, season.density, season.level, season.bubbles, season.id, tier],
  );
  useEffect(() => () => tank.dispose(), [tank]);
  useFrame((state) => {
    if (!still) tank.uniforms.uTime.value = state.clock.elapsedTime;
  });

  // The small lights between the boards take the culture's colour, warmed towards white.
  const lamp = mix(season.colour, '#fff0d2', 0.35);
  const lamps: [number, number, number][] =
    tier === 'high'
      ? [
          [-0.95, 1.0, 0.4],
          [0.95, -0.9, 0.4],
          [0.85, 1.1, 0.7],
          [-0.85, -1.0, 0.7],
        ]
      : [
          [-0.95, 1.0, 0.4],
          [0.85, -1.0, 0.7],
        ];
  const mid = DEPTH / 2 - 0.05;
  /** A group in the cuts' own units, y downwards, with its origin at the window's top left. */
  const cuts = { position: [-HALF_W, HALF_H, 0] as [number, number, number], scale: [S, -S, S] as [number, number, number] };
  const [fx, fy] = shared.figureAt;

  return (
    <group position={[x, 0, 0]}>
      {/* The oak box: top and bottom, the two sides (turned, so the grain runs along them), and the back */}
      {[1, -1].map((side) => (
        <mesh key={`h${side}`} position={[0, side * (HALF_H + FRAME / 2), mid]} material={shared.frame} castShadow receiveShadow>
          <boxGeometry args={[BOX_W, FRAME, DEPTH]} />
        </mesh>
      ))}
      {[1, -1].map((side) => (
        <mesh key={`v${side}`} position={[side * (HALF_W + FRAME / 2), 0, mid]} rotation={[0, 0, Math.PI / 2]} material={shared.frame} castShadow receiveShadow>
          <boxGeometry args={[H * S, FRAME, DEPTH]} />
        </mesh>
      ))}
      <mesh position={[0, 0, -0.07]} material={shared.frame} castShadow>
        <boxGeometry args={[BOX_W, H * S + FRAME * 2, 0.04]} />
      </mesh>

      {/* Our panel at the back: culture over mud, lit from behind */}
      <mesh position={[0, 0, 0.02]} material={tank}>
        <planeGeometry args={[W * S, H * S]} />
      </mesh>
      {lamps.map((p, i) => (
        <pointLight key={i} position={p} color={lamp} intensity={0.8} distance={3.4} decay={2} />
      ))}

      <group {...cuts}>
        {/* The ground in five boards of oak, the lowest ground cut out of the first and more of it out of each one after */}
        {shared.boards.map((g, i) => (
          <mesh key={i} geometry={g} material={shared.boardMats[i]} position={[0, 0, BOARD_Z + i * BOARD_STEP]} castShadow receiveShadow />
        ))}
        {/* The season's drawing, cut out dark, in front of the deepest opening */}
        {figure &&
          [0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} geometry={figure} material={shared.figure} position={[fx - 24 * FIGURE, fy - 24 * FIGURE, FRONT + 5 + k * 0.9]} scale={[FIGURE, FIGURE, 1]} castShadow />
          ))}
      </group>

      {/* The glass at the front, held by a thin dark lip as on the panel */}
      {[1, -1].map((side) => (
        <mesh key={`lh${side}`} position={[0, side * (HALF_H - 0.012), DEPTH - 0.075]} material={shared.lip}>
          <boxGeometry args={[W * S, 0.024, 0.03]} />
        </mesh>
      ))}
      {[1, -1].map((side) => (
        <mesh key={`lv${side}`} position={[side * (HALF_W - 0.012), 0, DEPTH - 0.075]} material={shared.lip}>
          <boxGeometry args={[0.024, H * S, 0.03]} />
        </mesh>
      ))}
      {tier === 'high' && (
        <mesh position={[0, 0, DEPTH - 0.08]} material={shared.glass}>
          <planeGeometry args={[W * S - 0.04, H * S - 0.04]} />
        </mesh>
      )}

      {/* One small light on the frame for each day of the season */}
      {Array.from({ length: season.days }, (_, i) => (
        <mesh key={i} position={[HALF_W - 0.08 - i * 0.1, -HALF_H - FRAME / 2, DEPTH - 0.048]} material={shared.day}>
          <circleGeometry args={[0.016, 16]} />
        </mesh>
      ))}
    </group>
  );
}

/** The wall, the shelf, the daylight from the upper right, and a soft room for the glass to reflect. */
function Room({ tier, wide }: { tier: Tier; wide: number }) {
  const { gl, scene } = useThree();
  const shelf = useMemo(() => makeMaterial('oak', tier, { repeat: [6, 0.5], colour: '#efe4d3' }), [tier]);
  useEffect(() => () => shelf.dispose(), [shelf]);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  const size = tier === 'high' ? 2048 : 1024;
  const shelfY = -HALF_H - FRAME;
  return (
    <>
      <hemisphereLight args={['#ffffff', '#d6d0c6', 0.45]} />
      <directionalLight position={[4.5, 6.5, 8.5]} color="#fff1dc" intensity={1.2} castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0003} shadow-normalBias={0.012}>
        <orthographicCamera attach="shadow-camera" args={[-wide, wide, 4.5, -4.5, 0.1, 40]} />
      </directionalLight>
      <directionalLight position={[-6, 2, 6]} color="#e6ebf2" intensity={0.14} />
      <mesh position={[0, 0.6, -0.1]} receiveShadow>
        <planeGeometry args={[40, 20]} />
        <meshStandardMaterial color="#e2ded7" roughness={1} />
      </mesh>
      <mesh position={[0, shelfY - 0.09, 0.9]} material={shelf} castShadow receiveShadow>
        <boxGeometry args={[40, 0.18, 2.4]} />
      </mesh>
    </>
  );
}

/**
 * Any pixel that came out as "not a number" (a glint worked out from a
 * division by nothing) is made black before the glow spreads it: one such
 * pixel, spread, blacks out the whole picture.
 */
const CLEAN = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(tDiffuse, vUv);
  bool ok = c.r >= 0.0 && c.g >= 0.0 && c.b >= 0.0 && c.r < 1.0e4 && c.g < 1.0e4 && c.b < 1.0e4;
  gl_FragColor = ok ? vec4(min(c.rgb, vec3(8.0)), 1.0) : vec4(0.0, 0.0, 0.0, 1.0);
}`,
};

/**
 * The glow of the lit culture: the brightest parts of the picture spread a
 * little into what is around them, as a bright thing does to the eye or a
 * lens. Only on machines with power to spare; elsewhere the scene is drawn
 * plain.
 */
function Glow() {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new ShaderPass(CLEAN));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.36, 0.7, 1.18));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera]);
  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
  }, [composer, gl, size]);
  useEffect(() => () => composer.dispose(), [composer]);
  // Taking a place after the others in the frame hands the drawing of the picture to this.
  useFrame(() => composer.render(), 1);
  return null;
}

/** Stands back far enough to show both boxes (or the one), and sways a little with the pointer. */
function Rig({ wide, still }: { wide: number; still: boolean }) {
  const aim = useRef({ yaw: 0, pitch: 0 });
  useFrame((state, dt) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const need = Math.max((wide * 2) / aspect, 5.7);
    const dist = need / (2 * Math.tan((cam.fov * Math.PI) / 360));
    const idle = still ? 0 : Math.sin(state.clock.elapsedTime * 0.35) * 0.08;
    const yaw = still ? 0 : state.pointer.x * 0.36 + idle;
    const pitch = still ? 0 : state.pointer.y * 0.12;
    const k = Math.min(1, dt * 3.5);
    aim.current.yaw += (yaw - aim.current.yaw) * k;
    aim.current.pitch += (pitch - aim.current.pitch) * k;
    const { yaw: a, pitch: b } = aim.current;
    cam.position.set(Math.sin(a) * dist, -0.1 + Math.sin(b) * dist + 0.9, 0.55 + Math.cos(a) * Math.cos(b) * dist);
    cam.lookAt(0, -0.1, 0.55);
  });
  return null;
}

function Scene({ now, next, ground, tier, onReady }: { now: LightBoxSeason; next: LightBoxSeason; ground: Ground; tier: Tier; onReady?: () => void }) {
  const still = useReducedMotion();
  const shared = useMemo<Shared>(() => {
    const ply = plyTexture();
    const grain = paleGrain();
    const textures: THREE.Texture[] = [ply, grain];
    /** The site's oak, with its grain repainted pale. */
    const timber = (tone: string, repeat: [number, number]) => {
      const m = makeMaterial('oak', tier, { repeat, colour: tone });
      const map = grain.clone();
      map.repeat.set(repeat[0], repeat[1]);
      map.needsUpdate = true;
      textures.push(map);
      m.map = map;
      return m;
    };
    const glass = makeMaterial('glass', tier);
    glass.opacity = 0.07;
    return {
      boards: CUTS.map((share) => new THREE.ExtrudeGeometry(shapesOf(boardPath(ground, heightAt(ground, share))), { depth: BOARD, bevelEnabled: false })),
      boardMats: TONES.map((tone) => [timber(tone, [1 / 150, 1 / 150]), new THREE.MeshStandardMaterial({ color: tone, map: ply, roughness: 0.8 })]),
      frame: timber('#f4e9d6', [1.6, 0.4]),
      lip: makeMaterial('anodised', tier),
      glass,
      figure: new THREE.MeshStandardMaterial({ color: '#17110c', roughness: 0.6, side: THREE.DoubleSide }),
      day: new THREE.MeshBasicMaterial({ color: '#fff0c8', toneMapped: false }),
      figureAt: lowPoint(ground),
      textures,
    };
  }, [ground, tier]);
  useEffect(
    () => () => {
      shared.boards.forEach((g) => g.dispose());
      shared.textures.forEach((t) => t.dispose());
      [...shared.boardMats.flat(), shared.frame, shared.lip, shared.glass, shared.figure, shared.day].forEach((m) => m.dispose());
    },
    [shared],
  );
  // An upright screen has room for one box; a wide one shows the pair.
  const upright = useThree((s) => s.size.width < s.size.height);
  const offset = BOX_W / 2 + GAP / 2;
  const wide = upright ? BOX_W / 2 + 0.6 : BOX_W + GAP / 2 + 1;
  return (
    <>
      <Room tier={tier} wide={wide + 1.5} />
      <Rig wide={wide} still={still} />
      <Box key={`a${now.id}`} season={now} x={upright ? 0 : -offset} tier={tier} still={still} shared={shared} />
      {!upright && <Box key={`b${next.id}`} season={next} x={offset} tier={tier} still={still} shared={shared} />}
      {tier === 'high' && <Glow />}
      {onReady && <FirstFrames onReady={onReady} />}
    </>
  );
}

export interface LightBoxSceneProps {
  now: LightBoxSeason;
  next: LightBoxSeason;
  ground: Ground;
  onReady?: () => void;
  active?: boolean;
}

export default function LightBoxScene({ now, next, ground, onReady, active }: LightBoxSceneProps) {
  const tier = useMemo(() => probeTier(), []);
  return (
    <Canvas
      shadows
      frameloop={active === false ? 'never' : 'always'}
      camera={{ position: [0, 0, 14], fov: 26, near: 0.1, far: 80 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => tuneRenderer(gl)}
    >
      <color attach="background" args={['#dcd8d1']} />
      <Scene now={now} next={next} ground={ground} tier={tier} onReady={onReady} />
    </Canvas>
  );
}
