'use client';

/**
 * The light-box panel as a 3D scene: two shallow pale boxes on a shelf against
 * a wall, this season and the next (one box on an upright phone).
 *
 * Each box is built back to front from real pieces, so the light and the
 * shadows are worked out, not painted:
 *  - the back of the box is our panel: a glass tank of living culture over
 *    layered mud, lit from behind, in the season's colour, fill and liveliness;
 *  - strips of light run along the inside of the frame;
 *  - three boards of plywood with an opening cut through them step forward;
 *  - loose sheets of tinted lucite lie among them, bright along their cut
 *    edges, and the culture's tube runs down the side;
 *  - a pale wing and a leaf of lucite fins hang in front of them;
 *  - the season's drawing, cut out dark, hangs in the light of the opening;
 *  - two steps cut to the real ground stand at the front, with a peg a day.
 *
 * The shapes are the same ones the flat drawing uses (`lightBoxShapes.ts`).
 * The view sways with the pointer; with reduced motion nothing moves.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FirstFrames, tuneRenderer, useReducedMotion } from '@/components/Model/SceneKit';
import { seasonMarks } from '@/data/seasonMarks';
import { probeTier, type Tier } from '@/lib/three/materials';
import { H, HOLE, LEAF_D, PEGS, W, boxShapes, closed, mix, rng, type LightBoxSeason } from './lightBoxShapes';

/** One unit of the drawing (a 360 x 400 window) in the scene. */
const S = 0.01;
const HALF_W = (W * S) / 2;
const HALF_H = (H * S) / 2;
/** Thickness of the box's frame, how deep the box is, and the gap between two boxes. */
const FRAME = 0.15;
const DEPTH = 1.42;
const GAP = 0.8;
const BOX_W = W * S + FRAME * 2;

/** Loose sheets of tinted lucite laid among the boards: where each sits against the opening, its size, how far forward, and whether it takes the culture's colour or amber. */
const SHARDS = [
  { dx: 44, dy: 74, rx: 92, ry: 70, z: 47, amber: false },
  { dx: -36, dy: -96, rx: 78, ry: 56, z: 63.5, amber: true },
  { dx: 86, dy: -40, rx: 46, ry: 84, z: 66, amber: false },
] as const;
/** The culture's tube, in the drawing's units: from the top of the tank, forward and down the side to the mud. */
const TUBES: [number, number, number][][] = [
  [
    [286, 8, 16],
    [300, 30, 70],
    [332, 120, 112],
    [338, 260, 118],
    [326, 384, 128],
  ],
];

const loader = new SVGLoader();

/** A path of the drawing as flat shapes, ready to be given thickness. */
function shapesOf(d: string, evenodd = false): THREE.Shape[] {
  const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"${evenodd ? ' fill-rule="evenodd"' : ''}/></svg>`);
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}

/** Lines of the drawing as flat ribbons of the given width, with round ends and corners. */
function strokeOf(paths: string[], width: number): THREE.BufferGeometry {
  const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke="#000" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${paths.map((d) => `<path d="${d}"/>`).join('')}</g></svg>`);
  const parts: THREE.BufferGeometry[] = [];
  for (const p of data.paths) {
    for (const sub of p.subPaths) {
      const g = SVGLoader.pointsToStroke(sub.getPoints(20), p.userData?.style);
      if (g) parts.push(g);
    }
  }
  const merged = parts.length ? mergeGeometries(parts) : null;
  parts.forEach((g) => g.dispose());
  return merged ?? new THREE.BufferGeometry();
}

/** Pictures drawn once in the browser and shared by every box: wood grain, the lines of the plies, and a soft round glow. */
function makeTextures() {
  const canvas = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d') as CanvasRenderingContext2D] as const;
  };
  const [gc, g] = canvas(512, 512);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 512, 512);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 512;
    g.strokeStyle = `rgba(110, 70, 30, ${0.05 + rnd() * 0.16})`;
    g.lineWidth = 0.6 + rnd() * 1.6;
    g.beginPath();
    g.moveTo(-10, y);
    g.bezierCurveTo(140, y + (rnd() - 0.5) * 14, 360, y + (rnd() - 0.5) * 14, 522, y + (rnd() - 0.5) * 8);
    g.stroke();
  }
  const grain = new THREE.CanvasTexture(gc);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(1 / 170, 1 / 170);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.anisotropy = 4;
  const frame = grain.clone();
  frame.repeat.set(1.2, 1.2);

  const [pc, p] = canvas(4, 64);
  for (let i = 0; i < 8; i++) {
    p.fillStyle = i % 2 ? '#8f6a3c' : '#f3e2bf';
    p.fillRect(0, i * 8, 4, 8);
  }
  const ply = new THREE.CanvasTexture(pc);
  ply.wrapS = ply.wrapT = THREE.RepeatWrapping;
  ply.repeat.set(1, 1 / 6.2);
  ply.colorSpace = THREE.SRGBColorSpace;

  const [oc, o] = canvas(256, 256);
  const rg = o.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, 'rgba(255,255,255,1)');
  rg.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  o.fillStyle = rg;
  o.fillRect(0, 0, 256, 256);
  const glow = new THREE.CanvasTexture(oc);
  glow.colorSpace = THREE.SRGBColorSpace;
  return { grain, frame, ply, glow };
}
type Textures = ReturnType<typeof makeTextures>;

const TANK_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** Our panel, seen lit from behind: culture over layered mud, with its surface line and rising bubbles. */
const TANK_FRAG = /* glsl */ `
uniform vec3 uColour;
uniform vec3 uDeep;
uniform float uDensity;
uniform float uLevel;
uniform float uBubbles;
uniform float uTime;
uniform float uSeed;
uniform vec2 uLamp;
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
  vec3 col;
  float wob = (fbm(uv * vec2(5.0, 3.0) + uSeed) - 0.45) * 0.03;
  float lamp = exp(-2.4 * length((uv - uLamp) * vec2(0.9, 1.0)));
  if (uv.y < MUD + wob) {
    float d = (uv.y - wob) / MUD;
    float bands = fbm(vec2(uv.x * 3.0 + uSeed, d * 9.0));
    float line = smoothstep(0.42, 0.5, fract(d * 5.0 + bands * 0.7));
    col = mix(vec3(0.045, 0.028, 0.016), vec3(0.2, 0.12, 0.065), d * 0.55 + line * 0.4);
    col += vec3(0.3, 0.2, 0.1) * smoothstep(0.86, 1.0, d) * 0.6;
  } else {
    float y = (uv.y - MUD) / (1.0 - MUD);
    if (y > uLevel) {
      col = mix(vec3(1.0, 0.97, 0.9), uColour, 0.14) * (0.8 + 0.3 * lamp);
    } else {
      float depth = 1.0 - y / uLevel;
      float cloud = fbm(uv * vec2(3.0, 4.0) + vec2(uSeed, -uTime * 0.02));
      float thick = clamp(0.1 + uDensity * (0.45 + 0.45 * depth) + (cloud - 0.45) * 0.55 * (0.3 + uDensity), 0.0, 1.0);
      vec3 thin = mix(vec3(1.0), uColour, 0.5);
      vec3 c = mix(thin, uColour, smoothstep(0.0, 0.5, thick));
      c = mix(c, uDeep, smoothstep(0.5, 1.0, thick) * 0.8);
      c *= 0.62 + 0.75 * lamp * (1.0 - 0.4 * uDensity);
      c = mix(c, vec3(1.0, 0.99, 0.94), smoothstep(0.55, 1.0, lamp) * 0.55 * (1.0 - 0.6 * uDensity));
      c += vec3(1.0) * smoothstep(0.012, 0.0, abs(y - uLevel)) * 0.7;
      float air = 0.0;
      for (int k = 0; k < 2; k++) {
        vec2 g = vec2(9.0 + float(k) * 5.0, 5.0 + float(k) * 3.0);
        vec2 q = uv * g;
        float column = floor(q.x);
        q.y -= uTime * (0.05 + 0.12 * hash(vec2(column, float(k) + uSeed))) * g.y + hash(vec2(column, 7.0)) * 10.0;
        vec2 id = floor(q);
        vec2 w = (fract(q) - 0.5) * vec2(3.6 / g.x, 4.0 / g.y);
        float on = step(1.0 - uBubbles * 0.8 - 0.1, hash(id + float(k) * 17.0));
        float r = 0.028 + 0.034 * hash(id + 3.0);
        float d = length(w + vec2((hash(id) - 0.5) * 0.1, 0.0));
        air += on * smoothstep(r, r * 0.75, d) * (0.3 + 0.7 * smoothstep(r * 0.4, r, d));
      }
      col = c + vec3(1.0) * air * 0.6;
    }
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

function Box({ season, ridges, x, tier, still, tex }: { season: LightBoxSeason; ridges: number[][]; x: number; tier: Tier; still: boolean; tex: Textures }) {
  const flip = season.id % 2 === 0;
  const mark = seasonMarks[season.id - 1];

  // The cut pieces, given thickness. Rebuilt when the season changes, and released when it goes.
  const geo = useMemo(() => {
    const g = boxShapes(season.id, season.bubbles, ridges, false);
    const curveSegments = tier === 'high' ? 14 : 7;
    const cut = (d: string, depth: number, evenodd = false) => new THREE.ExtrudeGeometry(shapesOf(d, evenodd), { depth, bevelEnabled: false, curveSegments });
    return {
      rings: g.rings.map((d) => cut(d, 5, true)),
      wing: cut(g.wing, 4),
      leaf: cut(LEAF_D, 2),
      fins: g.fins.map((fin) => ({ body: cut(fin.d, 4), edge: strokeOf([fin.edge], 3.4 - 1.5 * fin.t), t: fin.t })),
      back: cut(g.back.d, 12),
      front: cut(g.front.d, 14),
      figure: mark ? strokeOf(mark.paths, 3.5) : null,
      figureBack: mark ? strokeOf(mark.paths, 6.4) : null,
      shards: SHARDS.map((sh, k) => {
        const r = rng(season.id * 31 + k);
        const pts = Array.from({ length: 7 }, (_, i): [number, number] => {
          const a = (i / 7) * Math.PI * 2 + k;
          const j = 0.78 + r() * 0.44;
          return [HOLE[0] + sh.dx + Math.cos(a) * sh.rx * j, HOLE[1] + sh.dy + Math.sin(a) * sh.ry * j];
        });
        return cut(closed(pts), 3);
      }),
      tubes: TUBES.map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([px, py, pz]) => new THREE.Vector3(px, py, pz))), 40, 2.1, 8)),
      pegs: Array.from({ length: season.days }, (_, i) => ({ x: 30 + i * 13, y: g.front.y(30 + i * 13) })),
      comb: g.comb.map((h, i) => ({ x: 150 + i * 6.2, y: g.back.y(150 + i * 6.2), h })),
    };
  }, [season.id, season.bubbles, season.days, ridges, tier, mark]);
  useEffect(
    () => () => {
      [...geo.rings, ...geo.shards, ...geo.tubes, geo.wing, geo.leaf, geo.back, geo.front, geo.figure, geo.figureBack, ...geo.fins.flatMap((fin) => [fin.body, fin.edge])].forEach((g) => g?.dispose());
    },
    [geo],
  );

  // The culture: paler and clearer when thin, dark and saturated when dense.
  const body = mix(season.colour, mix(season.deep, '#06140f', 0.4), 0.3 + 0.65 * season.density);
  const light = mix(season.colour, '#ffffff', 0.45);

  const mats = useMemo(() => {
    const wood = (colour: string) => [new THREE.MeshStandardMaterial({ color: colour, map: tex.grain, roughness: 0.78 }), new THREE.MeshStandardMaterial({ color: mix(colour, '#b88e58', 0.35), map: tex.ply, roughness: 0.85 })];
    return {
      rings: ['#b98f58', '#d3ac74', '#e8c890'].map(wood),
      wing: wood('#f2dcae'),
      steps: [wood('#e2c08a'), wood('#b07c45')],
      frame: new THREE.MeshStandardMaterial({ color: '#ecd4a4', map: tex.frame, roughness: 0.7 }),
      figure: new THREE.MeshStandardMaterial({ color: '#2a190d', roughness: 0.62, side: THREE.DoubleSide }),
      figureBack: new THREE.MeshStandardMaterial({ color: '#f3e0b4', map: tex.grain, roughness: 0.8, side: THREE.DoubleSide }),
      edge: new THREE.MeshBasicMaterial({ color: '#fff6dc', side: THREE.DoubleSide, toneMapped: false }),
      comb: new THREE.MeshStandardMaterial({ color: '#f0dcb0', roughness: 0.8 }),
      mud: new THREE.MeshStandardMaterial({ color: '#2f1f13', roughness: 0.95 }),
    };
  }, [tex]);
  useEffect(() => () => Object.values(mats).flat(2).forEach((m) => (m as THREE.Material).dispose()), [mats]);

  const lucite = useMemo(
    () => ({
      full: new THREE.MeshPhysicalMaterial({ color: body, emissive: season.colour, emissiveIntensity: 0.4, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.93 }),
      clear: new THREE.MeshPhysicalMaterial({ color: mix(season.colour, '#ffffff', 0.75), emissive: mix(season.colour, '#ffffff', 0.6), emissiveIntensity: 0.95, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.94 }),
      // A sheet of lucite is nearly clear on its face and bright along its cut edge, where the light inside it escapes.
      sheet: [new THREE.MeshPhysicalMaterial({ color: season.colour, emissive: season.colour, emissiveIntensity: 0.2, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.4, depthWrite: false }), new THREE.MeshBasicMaterial({ color: mix(season.colour, '#ffffff', 0.55), toneMapped: false })],
      amber: [new THREE.MeshPhysicalMaterial({ color: '#ffb84a', emissive: '#ff9a2e', emissiveIntensity: 0.2, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.36, depthWrite: false }), new THREE.MeshBasicMaterial({ color: '#ffe2a6', toneMapped: false })],
      finEdge: new THREE.MeshBasicMaterial({ color: mix(season.colour, '#ffffff', 0.35), toneMapped: false }),
      tube: new THREE.MeshPhysicalMaterial({ color: mix(season.colour, '#ffffff', 0.45), emissive: season.colour, emissiveIntensity: 0.25, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.8 }),
      backing: new THREE.MeshStandardMaterial({ color: mix(body, '#000000', 0.45), roughness: 0.5 }),
      strip: new THREE.MeshBasicMaterial({ color: mix(season.colour, '#ffffff', 0.72), toneMapped: false }),
      spill: new THREE.MeshBasicMaterial({ map: tex.glow, color: light, transparent: true, opacity: 0.56, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      halo: new THREE.MeshBasicMaterial({ map: tex.glow, color: season.colour, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      tank: new THREE.ShaderMaterial({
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
          uLamp: { value: new THREE.Vector2(HOLE[0] / W, 1 - HOLE[1] / H) },
        },
      }),
    }),
    [season.colour, season.deep, season.density, season.level, season.bubbles, season.id, body, light, tex],
  );
  useEffect(() => () => Object.values(lucite).flat().forEach((m) => m.dispose()), [lucite]);

  useFrame((state) => {
    if (!still) lucite.tank.uniforms.uTime.value = state.clock.elapsedTime;
  });

  const holeX = (HOLE[0] - W / 2) * S;
  const holeY = (H / 2 - HOLE[1]) * S;
  const figureX = flip ? W - 198 - 137 : 198;
  /** A group in the drawing's own units, y downwards, with its origin at the window's top left. */
  const drawing = { position: [-HALF_W, HALF_H, 0] as [number, number, number], scale: [S, -S, S] as [number, number, number] };

  return (
    <group position={[x, 0, 0]}>
      {/* The pale box */}
      {[
        [0, HALF_H + FRAME / 2, BOX_W, FRAME],
        [0, -HALF_H - FRAME / 2, BOX_W, FRAME],
        [-HALF_W - FRAME / 2, 0, FRAME, H * S],
        [HALF_W + FRAME / 2, 0, FRAME, H * S],
      ].map(([px, py, w, h], i) => (
        <mesh key={i} position={[px, py, DEPTH / 2 - 0.06]} material={mats.frame} castShadow receiveShadow>
          <boxGeometry args={[w, h, DEPTH]} />
        </mesh>
      ))}
      <mesh position={[0, 0, -0.05]} material={mats.frame} castShadow>
        <boxGeometry args={[BOX_W, H * S + FRAME * 2, 0.04]} />
      </mesh>

      {/* The colour of the culture thrown on the wall behind and the shelf below */}
      <mesh position={[0, 0, -0.085]} material={lucite.halo}>
        <planeGeometry args={[8.4, 8.4]} />
      </mesh>
      <mesh position={[0, -HALF_H - FRAME - 0.004, 0.9]} rotation={[-Math.PI / 2, 0, 0]} material={lucite.halo}>
        <planeGeometry args={[5.4, 2.6]} />
      </mesh>

      <group scale={[flip ? -1 : 1, 1, 1]}>
        {/* Our panel at the back: culture over mud, lit from behind */}
        <mesh position={[0, 0, 0.02]} material={lucite.tank}>
          <planeGeometry args={[W * S, H * S]} />
        </mesh>
        <pointLight position={[holeX, holeY, 0.2]} color={light} intensity={3.2} distance={5} decay={2} />
        <pointLight position={[holeX - 0.2, holeY - 0.4, 0.86]} color={light} intensity={1.6} distance={3.6} decay={2} />
        <pointLight position={[-HALF_W + 0.9, HALF_H - 1.1, 1.05]} color={light} intensity={0.35} distance={3} decay={2} />

        {/* Strips of light inside the frame, along the top and both sides */}
        <mesh position={[0, HALF_H - 0.025, 0.14]} material={lucite.strip}>
          <boxGeometry args={[W * S - 0.2, 0.03, 0.07]} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * (HALF_W - 0.025), 0.1, 0.14]} material={lucite.strip}>
            <boxGeometry args={[0.03, H * S - 0.5, 0.07]} />
          </mesh>
        ))}

        <group {...drawing}>
          {/* Three boards of plywood, the hole in each a little larger than the one behind */}
          {geo.rings.map((g, i) => (
            <mesh key={i} geometry={g} material={mats.rings[i]} position={[0, 0, 24 + i * 15]} castShadow receiveShadow />
          ))}
          {/* Light spilling out of the opening */}
          <mesh position={[HOLE[0], HOLE[1], 60.5]} material={lucite.spill}>
            <planeGeometry args={[330, 400]} />
          </mesh>
          {/* Loose sheets of tinted lucite among the boards, bright along their cut edges */}
          {geo.shards.map((g, k) => (
            <mesh key={k} geometry={g} material={SHARDS[k].amber ? lucite.amber : lucite.sheet} position={[0, 0, SHARDS[k].z]} />
          ))}
          {/* The culture's tubes */}
          {geo.tubes.map((g, k) => (
            <mesh key={k} geometry={g} material={lucite.tube} castShadow />
          ))}
          {/* The pale wing, then the leaf of lucite fins, the lower fins lying over the upper */}
          <mesh geometry={geo.wing} material={mats.wing} position={[0, 0, 70]} castShadow receiveShadow />
          <mesh geometry={geo.leaf} material={lucite.backing} position={[0, 0, 77]} castShadow />
          {geo.fins.map((fin, i) => {
            const z = 80 + (geo.fins.length - i) * 0.55;
            return (
              <group key={i} position={[0, 0, z]}>
                <mesh geometry={fin.body} material={[fin.t <= season.level ? lucite.full : lucite.clear, lucite.finEdge]} castShadow />
                <mesh geometry={fin.edge} material={mats.edge} position={[0, 0, 4.15]} />
              </group>
            );
          })}
          {/* The far step, cut to the ground, with a comb of thin sticks at the foot of the leaf */}
          <mesh geometry={geo.back} material={mats.steps[0]} position={[0, 0, 92]} castShadow receiveShadow />
          {geo.comb.map((c, i) => (
            <mesh key={i} position={[c.x, c.y - c.h / 2 + 2, 98]} material={mats.comb} castShadow>
              <boxGeometry args={[2.6, c.h + 4, 2.6]} />
            </mesh>
          ))}
          {/* The near step with a peg for each day, over the dark strip of mud with the one small light it runs */}
          <mesh geometry={geo.front} material={mats.steps[1]} position={[0, 0, 110]} castShadow receiveShadow />
          {geo.pegs.map((peg, i) => (
            <mesh key={i} position={[peg.x, peg.y - 6, 117]} castShadow>
              <boxGeometry args={[6.4, 14, 6.4]} />
              <meshStandardMaterial color={PEGS[i % PEGS.length]} emissive={PEGS[i % PEGS.length]} emissiveIntensity={0.25} roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[W / 2, 391, 120]} material={mats.mud} castShadow receiveShadow>
            <boxGeometry args={[W, 18, 12]} />
          </mesh>
          <mesh position={[W - 34, 389, 127]}>
            <sphereGeometry args={[2.8, 16, 12]} />
            <meshBasicMaterial color="#f4ff9a" toneMapped={false} />
          </mesh>
        </group>
        <pointLight position={[HALF_W - 0.34, -HALF_H + 0.14, 1.34]} color="#e6ff5a" intensity={0.05} distance={0.9} decay={2} />
      </group>

      {/* The season's drawing, cut out dark and hung in the light of the opening: never mirrored */}
      {geo.figure && (
        <group {...drawing}>
          {/* A wider copy in pale veneer behind it, so the dark figure has a lit outline */}
          <mesh geometry={geo.figureBack as THREE.BufferGeometry} material={mats.figureBack} position={[figureX, 124, 97.5]} scale={[2.86, 2.86, 1]} castShadow />
          {[0, 1, 2, 3, 4, 5, 6].map((k) => (
            <mesh key={k} geometry={geo.figure as THREE.BufferGeometry} material={mats.figure} position={[figureX, 124, 100 + k * 1.1]} scale={[2.86, 2.86, 1]} castShadow />
          ))}
        </group>
      )}
    </group>
  );
}

/** The wall, the shelf, the daylight from the upper right, and a soft room for the lucite to reflect. */
function Room({ tier, wide }: { tier: Tier; wide: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.18;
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
      <hemisphereLight args={['#fff6e6', '#b9ad9c', 0.22]} />
      <directionalLight position={[5.5, 6.5, 9]} color="#ffe9c4" intensity={1.25} castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0003} shadow-normalBias={0.012}>
        <orthographicCamera attach="shadow-camera" args={[-wide, wide, 4.5, -4.5, 0.1, 40]} />
      </directionalLight>
      <directionalLight position={[-6, 2, 6]} color="#dfe6f0" intensity={0.12} />
      <mesh position={[0, 0.6, -0.1]} receiveShadow>
        <planeGeometry args={[40, 20]} />
        <meshStandardMaterial color="#d8d3ca" roughness={1} />
      </mesh>
      <mesh position={[0, shelfY - 0.11, 0.85]} castShadow receiveShadow>
        <boxGeometry args={[40, 0.22, 2.3]} />
        <meshStandardMaterial color="#c79f69" roughness={0.6} />
      </mesh>
    </>
  );
}

/** Stands back far enough to show both boxes (or the one), and sways a little with the pointer. */
function Rig({ wide, still }: { wide: number; still: boolean }) {
  const aim = useRef({ yaw: 0, pitch: 0 });
  useFrame((state, dt) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / Math.max(1, state.size.height);
    const need = Math.max((wide * 2) / aspect, 5.9);
    const dist = need / (2 * Math.tan((cam.fov * Math.PI) / 360));
    const idle = still ? 0 : Math.sin(state.clock.elapsedTime * 0.35) * 0.09;
    const yaw = still ? 0 : state.pointer.x * 0.34 + idle;
    const pitch = still ? 0 : state.pointer.y * 0.12;
    const k = Math.min(1, dt * 3.5);
    aim.current.yaw += (yaw - aim.current.yaw) * k;
    aim.current.pitch += (pitch - aim.current.pitch) * k;
    const { yaw: a, pitch: b } = aim.current;
    cam.position.set(Math.sin(a) * dist, -0.12 + Math.sin(b) * dist + 1.5, 0.6 + Math.cos(a) * Math.cos(b) * dist);
    cam.lookAt(0, -0.12, 0.6);
  });
  return null;
}

function Scene({ now, next, ridges, tier, onReady }: { now: LightBoxSeason; next: LightBoxSeason; ridges: number[][]; tier: Tier; onReady?: () => void }) {
  const still = useReducedMotion();
  const tex = useMemo(makeTextures, []);
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);
  // An upright screen has room for one box; a wide one shows the pair.
  const upright = useThree((s) => s.size.width < s.size.height);
  const offset = BOX_W / 2 + GAP / 2;
  const wide = upright ? BOX_W / 2 + 0.7 : BOX_W + GAP / 2 + 1.1;
  return (
    <>
      <Room tier={tier} wide={wide + 1.5} />
      <Rig wide={wide} still={still} />
      <Box key={`a${now.id}`} season={now} ridges={ridges} x={upright ? 0 : -offset} tier={tier} still={still} tex={tex} />
      {!upright && <Box key={`b${next.id}`} season={next} ridges={ridges} x={offset} tier={tier} still={still} tex={tex} />}
      {onReady && <FirstFrames onReady={onReady} />}
    </>
  );
}

export interface LightBoxSceneProps {
  now: LightBoxSeason;
  next: LightBoxSeason;
  ridges: number[][];
  onReady?: () => void;
  active?: boolean;
}

export default function LightBoxScene({ now, next, ridges, onReady, active }: LightBoxSceneProps) {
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
      <color attach="background" args={['#cfcac1']} />
      <Scene now={now} next={next} ridges={ridges} tier={tier} onReady={onReady} />
    </Canvas>
  );
}
