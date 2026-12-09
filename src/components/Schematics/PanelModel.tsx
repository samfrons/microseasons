'use client';

/**
 * One hanging panel you can take apart, drawn in its materials: anodised
 * frame, glass, silicone, graphite felt, mud, and the green water with its
 * clumps of cells and rising bubbles. Blue marks whatever is selected,
 * arriving or flowing. The same model serves the parts explorer (explode,
 * cut, select) and the build sequence (parts arrive in the order of the
 * steps).
 *
 * An illustration of a design. Colours and surfaces are chosen to read as
 * the named materials; nothing here was photographed or measured.
 */
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FirstFrames, Studio, tuneRenderer, useOwned, useReducedMotion } from '@/components/Model/SceneKit';
import { makeMaterial, probeTier, type Tier } from '@/lib/three/materials';
import { CAVITY, MUD_H, PANEL, PARTS, WATER_H, part, type Part, type Solid } from '@/lib/twin/fabrication';

const INK = '#111827';
const ACID = '#dfff3d';
const ACID_LINE = '#a9c700'; // the accent, dark enough to read as a line on pale ground
const S = 0.004; // mm to scene units
const MID = PANEL.d / 2;
const FLOOR = -(PANEL.h / 2 + 60) * S;
const CUT = () => [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.02)];

/*
 * The numbered balloons sit closer together than their 44 px touch targets,
 * so the targets overlap. A tap therefore goes to the balloon whose number is
 * nearest the finger, not to whichever target happens to lie on top; and a
 * drag that turns the model is not a tap at all.
 */
let pressedAt: [number, number] | null = null;

function balloonFor(e: React.MouseEvent<HTMLButtonElement>): HTMLElement | null {
  const own = e.currentTarget;
  if (e.detail === 0) return own; // keyboard, or a tap handed on from a neighbour
  const [x, y] = [e.clientX, e.clientY];
  if (pressedAt && Math.hypot(x - pressedAt[0], y - pressedAt[1]) > 8) return null;
  let best: HTMLElement = own;
  let nearest = Infinity;
  for (const el of document.elementsFromPoint(x, y)) {
    if (!(el instanceof HTMLElement) || el.dataset.balloon === undefined) continue;
    const r = el.getBoundingClientRect();
    const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
    if (d < nearest) [best, nearest] = [el, d];
  }
  return best;
}

function frameGeometry(w: number, h: number, wall: number, t: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -h / 2);
  shape.lineTo(w / 2, -h / 2);
  shape.lineTo(w / 2, h / 2);
  shape.lineTo(-w / 2, h / 2);
  shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-w / 2 + wall, -h / 2 + wall);
  hole.lineTo(-w / 2 + wall, h / 2 - wall);
  hole.lineTo(w / 2 - wall, h / 2 - wall);
  hole.lineTo(w / 2 - wall, -h / 2 + wall);
  hole.closePath();
  shape.holes.push(hole);
  // A small bevel catches the light along every edge.
  const b = 1;
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -t / 2 + b);
  return g;
}

/** A solid as geometry, and where its centre sits, mm. Tubes carry their own coordinates. */
function build(s: Solid): { geo: THREE.BufferGeometry; pos: [number, number, number] } {
  if (s.kind === 'frame') return { geo: frameGeometry(s.w, s.h, s.wall, s.t), pos: [0, 0, s.z + s.t / 2] };
  if (s.kind === 'box') return { geo: new THREE.BoxGeometry(s.w, s.h, Math.max(s.t, 0.8)), pos: [s.x, s.y, s.z + s.t / 2] };
  if (s.kind === 'cyl') {
    const g = new THREE.CylinderGeometry(s.r, s.r, s.len, 20);
    if (s.axis === 'x') g.rotateZ(Math.PI / 2);
    if (s.axis === 'z') g.rotateX(Math.PI / 2);
    return { geo: g, pos: [s.x, s.y, s.z] };
  }
  const curve = new THREE.CatmullRomCurve3(s.pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.3);
  return { geo: new THREE.TubeGeometry(curve, Math.max(24, s.pts.length * 14), s.r, 10), pos: [0, 0, 0] };
}

/** Where a balloon points: the middle of a part's first solid. */
function anchor(s: Solid, n: number): [number, number, number] {
  if (s.kind === 'frame') return [s.w / 2 - s.wall / 2, s.h * 0.2, s.z + s.t / 2];
  // Large sheets share a centre: spread their balloons along the top edge instead.
  if (s.kind === 'box' && s.h > 400 && s.w > 400) return [s.x - s.w / 2 + 50 + (n % 5) * 95, s.y + s.h / 2 - 46, s.z + s.t / 2];
  if (s.kind === 'box') return [s.x + (s.w > 300 ? s.w / 2 - 40 : 0), s.y, s.z + s.t / 2];
  if (s.kind === 'cyl') return [s.x, s.y, s.z];
  const m = s.pts[Math.floor(s.pts.length / 2)];
  return [m[0], m[1], m[2]];
}

export interface PanelModelProps {
  /** Parts in place. */
  present: string[];
  /** Parts arriving in this step: highlighted. */
  fresh?: string[];
  /** 0 assembled, 1 fully apart. */
  explode: number;
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** Slice the right half away. */
  cut: boolean;
  fills?: 'water'[];
  live?: boolean;
  balloons?: boolean;
  /** From the frame: the first frames are drawn; and whether to keep drawing. */
  onReady?: () => void;
  active?: boolean;
}

const SEE_THROUGH = new Set(['glass', 'acrylic', 'film']);

/** Clumps of cells drifting and bubbles rising in the water: what makes it read as alive. */
function Life({ still, clip, shown }: { still: boolean; clip: THREE.Plane[]; shown: React.MutableRefObject<number> }) {
  const flocs = useRef<THREE.InstancedMesh>(null);
  const bubbles = useRef<THREE.InstancedMesh>(null);
  const NF = 70;
  const NB = 16;
  const seeds = useMemo(() => Array.from({ length: NF + NB }, (_, i) => ({ a: (i * 0.618) % 1, b: (i * 0.371 + 0.13) % 1, c: (i * 0.777 + 0.4) % 1 })), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const w = CAVITY.w - 30;
  const h = WATER_H - 30;
  useFrame(({ clock }) => {
    const t = still ? 3 : clock.getElapsedTime();
    const on = shown.current > 0.6 ? 1 : 0;
    seeds.forEach((s, i) => {
      const isBubble = i >= NF;
      const m = isBubble ? bubbles.current : flocs.current;
      if (!m) return;
      if (isBubble) {
        const u = (s.a + t * (0.05 + 0.04 * s.b)) % 1;
        o.position.set((s.b - 0.5) * w + 8 * Math.sin(t * 1.4 + i), (u - 0.5) * h, (s.c - 0.5) * 22);
        o.scale.setScalar(on * (2.2 + 3.2 * s.c) * (0.6 + 0.4 * u));
      } else {
        // A slow roll: up the middle, down the sides, as light and bubbles stir the water.
        const ang = t * (0.05 + 0.05 * s.c) + s.a * Math.PI * 2;
        o.position.set((s.b - 0.5) * w + 26 * Math.cos(ang), (s.a - 0.5) * h + 34 * Math.sin(ang + s.b * 6), (s.c - 0.5) * 30);
        o.scale.setScalar(on * (2.5 + 5 * s.c));
      }
      o.updateMatrix();
      m.setMatrixAt(isBubble ? i - NF : i, o.matrix);
    });
    for (const m of [flocs.current, bubbles.current]) if (m) m.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={flocs} args={[undefined, undefined, NF]} frustumCulled={false} raycast={() => null} renderOrder={1}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#1f4d14" roughness={0.9} transparent opacity={0.85} clippingPlanes={clip} />
      </instancedMesh>
      <instancedMesh ref={bubbles} args={[undefined, undefined, NB]} frustumCulled={false} raycast={() => null} renderOrder={1}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#f2fbea" roughness={0.1} metalness={0} transparent opacity={0.55} emissive="#cfe9b8" emissiveIntensity={0.4} clippingPlanes={clip} />
      </instancedMesh>
    </>
  );
}

function PartMesh({ p, props, tier, still }: { p: Part; props: PanelModelProps; tier: Tier; still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const built = useMemo(() => p.solids.map((s) => build(s)).map((s) => ({ ...s, edges: new THREE.EdgesGeometry(s.geo, 30) })), [p]);
  const on = props.present.includes(p.id);
  const fresh = props.fresh?.includes(p.id) ?? false;
  const sel = props.selected === p.id;
  const shown = useRef(on ? 1 : 0);
  const clear = SEE_THROUGH.has(p.surface);
  const wet = p.id === 'culture';
  // The leads and the hanging gear are thin and tell the story of the circuit: never cut them.
  const clip = useMemo(() => (props.cut && !['anode-lead', 'cathode-lead', 'cables', 'clamps', 'posts'].includes(p.id) ? CUT() : []), [props.cut, p.id]);
  const first = p.solids[0];
  const extruded = first.kind === 'frame';
  const face = useOwned(() => makeMaterial(p.surface, tier, p.surface === 'culture' || p.surface === 'mud' ? {} : { repeat: extruded ? [1 / 160, 1 / 160] : [3, 3] }), [p.surface, tier, extruded]);
  const base = useMemo(() => ({ opacity: face.opacity, colour: face.color.clone() }), [face]);
  const line = useOwned(() => new THREE.LineBasicMaterial({ color: ACID_LINE, transparent: true }), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const a = anchor(first, p.n);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 6);
    shown.current += ((on ? 1 : 0) - shown.current) * k;
    // A part that is not yet in place waits further out along its own explode path.
    const e = props.explode + (1 - shown.current) * 1.5;
    target.set(p.out[0] * e * S, p.out[1] * e * S, p.out[2] * e * S);
    g.position.lerp(target, Math.min(1, k * 1.4));
    g.visible = shown.current > 0.02;
    const hot = sel || fresh;
    const o = (sel && clear ? 0.55 : base.opacity) * shown.current;
    face.opacity = o;
    face.transparent = o < 0.999;
    face.depthWrite = !clear && !wet && o > 0.9;
    face.color.copy(base.colour);
    if (sel && clear) face.color.set(ACID);
    if (p.surface === 'led') {
      // Mains-fed edge light: on once the panel is running.
      face.emissiveIntensity = props.live ? 2.4 : 0;
    } else if (wet) {
      // Lit from its edges, the water glows a little once the lights are on; the accent tints it when chosen.
      face.emissive.set(hot ? ACID : '#ffffff');
      face.emissiveIntensity = hot ? 0.35 : props.live ? 0.5 : 0.12;
    } else {
      face.emissive.set(hot ? ACID : '#000000');
      face.emissiveIntensity = sel ? 0.55 : fresh ? 0.3 : 0;
    }
    face.clippingPlanes = clip;
    face.side = props.cut || clear ? THREE.DoubleSide : THREE.FrontSide;
    line.opacity = hot ? shown.current : 0;
    line.visible = hot;
    line.clippingPlanes = clip;
  });

  return (
    <group ref={group}>
      {built.map((s, j) => (
        <group key={j} position={[s.pos[0] * S, s.pos[1] * S, (s.pos[2] - MID) * S]} scale={S}>
          <mesh
            geometry={s.geo}
            material={face}
            castShadow={!clear && !wet}
            receiveShadow
            renderOrder={clear ? 3 : 0}
            onClick={(e) => {
              e.stopPropagation();
              props.onSelect(sel ? null : p.id);
            }}
            onPointerOver={() => (document.body.style.cursor = 'pointer')}
            onPointerOut={() => (document.body.style.cursor = '')}
          />
          <lineSegments geometry={s.edges} material={line} renderOrder={4} />
          {wet && j === 0 && <Life still={still} clip={clip} shown={shown} />}
        </group>
      ))}
      {props.balloons && on && (
        <Html position={[a[0] * S, a[1] * S, (a[2] - MID) * S]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'auto' }}>
          <button
            data-balloon=""
            onPointerDown={(e) => (pressedAt = [e.clientX, e.clientY])}
            onClick={(e) => {
              // Keep the click from the canvas behind, which would read it as a click on nothing and deselect.
              e.stopPropagation();
              const b = balloonFor(e);
              if (b === e.currentTarget) props.onSelect(sel ? null : p.id);
              else b?.click();
            }}
            aria-label={`${p.n}: ${p.name}`}
            aria-pressed={sel}
            style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', border: 0, background: 'transparent', padding: 0, cursor: 'pointer' }}
          >
            {/* The balloon stays 22 px so the numbers don't hide the model; the button around it is the 44 px touch target. */}
            <span style={{ width: 22, height: 22, display: 'grid', placeItems: 'center', borderRadius: 11, border: `1.5px solid ${INK}`, background: sel ? ACID : '#fff', color: INK, font: '500 11px var(--font-plex-mono), monospace', lineHeight: 1, boxShadow: '0 1px 4px rgba(17,24,39,.18)' }}>{p.n}</span>
          </button>
        </Html>
      )}
    </group>
  );
}

/** The test water, and what moves once the cell is running. */
function Wet({ fills, live, explode, cut, tier, still }: { fills: 'water'[]; live: boolean; explode: number; cut: boolean; tier: Tier; still: boolean }) {
  const dots = useRef<THREE.InstancedMesh>(null);
  const clip = useMemo(() => (cut ? CUT() : []), [cut]);
  const mats = useOwned(() => {
    const m = { water: makeMaterial('water', tier), copper: makeMaterial('copper', tier) };
    return { ...m, dispose: () => Object.values(m).forEach((x) => x.dispose()) };
  }, [tier]);
  mats.water.clippingPlanes = clip;
  // Electrons: out of the mud by the right post, through the load, back in by the left post.
  // Water: out of the cavity high on one side, through the coil, back in low on the other.
  const paths = useMemo(() => {
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x * S, y * S, (z - MID) * S);
    const coil = part('coil').solids[0];
    return {
      electrons: new THREE.CatmullRomCurve3([v(240, 456, 35), v(236, 520, 35), v(150, 560, 35), v(0, 566, 35), v(-150, 560, 35), v(-236, 520, 35), v(-240, 456, 35)], false, 'catmullrom', 0.3),
      water: new THREE.CatmullRomCurve3(coil.kind === 'tube' ? coil.pts.map((p) => v(p[0], p[1], p[2])) : [v(0, 0, 0), v(1, 0, 0)], false, 'catmullrom', 0.3),
    };
  }, []);
  const wire = useMemo(() => new THREE.TubeGeometry(paths.electrons, 60, 0.012, 8), [paths]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const m = dots.current;
    if (!m) return;
    const t = still ? 0 : clock.getElapsedTime();
    for (let i = 0; i < 24; i++) {
      const onWire = i < 10;
      const u = ((onWire ? t * 0.12 : t * 0.04) + (onWire ? i / 10 : (i - 10) / 14)) % 1;
      o.position.copy((onWire ? paths.electrons : paths.water).getPointAt(u));
      o.scale.setScalar(live && explode < 0.15 ? (onWire ? 1 : 0.8) : 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  const vis = explode < 0.15;
  const level = MUD_H + WATER_H;
  return (
    <group>
      {fills.includes('water') && (
        <mesh position={[0, (CAVITY.bottom + level / 2) * S, (CAVITY.z + CAVITY.t / 2 - MID) * S]} scale={S} visible={vis} material={mats.water} renderOrder={1}>
          <boxGeometry args={[CAVITY.w - 1, level, CAVITY.t - 1]} />
        </mesh>
      )}
      {live && vis && <mesh geometry={wire} material={mats.copper} castShadow />}
      {live && vis && (
        <mesh position={[0, 566 * S, 0]} scale={S} castShadow>
          <boxGeometry args={[70, 24, 24]} />
          <meshStandardMaterial color="#e9e4d6" roughness={0.6} />
        </mesh>
      )}
      <instancedMesh ref={dots} args={[undefined, undefined, 24]} frustumCulled={false} raycast={() => null}>
        <sphereGeometry args={[0.032, 12, 12]} />
        <meshBasicMaterial color={ACID} />
      </instancedMesh>
    </group>
  );
}

export default function PanelModel(props: PanelModelProps) {
  const tier = useMemo(() => probeTier(), []);
  const still = useReducedMotion();
  return (
    <Canvas
      shadows
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ position: [9.4, 2.4, 9.4], fov: 27, near: 0.1, far: 80 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => tuneRenderer(gl)}
      onPointerMissed={() => props.onSelect(null)}
    >
      <Studio tier={tier} floorY={FLOOR} reach={7} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      {PARTS.map((p) => (
        <PartMesh key={p.id} p={p} props={props} tier={tier} still={still} />
      ))}
      <Wet fills={props.fills ?? []} live={props.live ?? false} explode={props.explode} cut={props.cut} tier={tier} still={still} />
      <OrbitControls target={[0, 0.25, 0]} enablePan={false} enableDamping minDistance={3} maxDistance={26} maxPolarAngle={Math.PI * 0.55} />
    </Canvas>
  );
}
