'use client';

/**
 * One panel you can take apart, drawn in its materials: oiled oak, cast
 * acrylic, low-iron glass, graphite felt, carbon cloth, silicone, nylon.
 * Blue marks whatever is selected, arriving or flowing. The same model serves
 * the parts explorer (explode, cut, select) and the build sequence (parts
 * arrive in the order of the steps).
 *
 * An illustration of a design. Colours and surfaces are chosen to read as
 * the named materials; nothing here was photographed or measured.
 */
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FirstFrames, Studio, useOwned, useReducedMotion } from '@/components/Model/SceneKit';
import { PART_SURFACE, makeMaterial, probeTier, type Tier } from '@/lib/three/materials';
import { PANEL, PARTS, type Part } from '@/lib/twin/fabrication';

const INK = '#111827';
const BLUE = '#1D4ED8';
const S = 0.01; // mm to scene units
const MID = PANEL.d / 2;
const FLOOR = -(PANEL.h / 2 + 4) * S;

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
  // A small bevel catches the light along every edge; thin gaskets stay square.
  const b = t > 3 ? 0.5 : 0;
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -t / 2 + b);
  return g;
}

/** The solids of one part, each with its centre in mm (z measured from the back of the housing). */
function solids(p: Part): { geo: THREE.BufferGeometry; pos: [number, number, number] }[] {
  const out: { geo: THREE.BufferGeometry; pos: [number, number, number] }[] = [];
  const cyl = (r: number, len: number, axis: 'x' | 'z') => {
    const g = new THREE.CylinderGeometry(r, r, len, 24);
    if (axis === 'x') g.rotateZ(Math.PI / 2);
    else g.rotateX(Math.PI / 2);
    return g;
  };
  for (const l of p.at) {
    const zc = l.z + l.t / 2;
    if (p.shape === 'housing' || p.shape === 'frame') out.push({ geo: frameGeometry(p.w, p.h, p.wall ?? 8, l.t), pos: [0, 0, zc] });
    else if (p.shape === 'plate' || p.shape === 'sheet' || p.shape === 'block') out.push({ geo: new THREE.BoxGeometry(p.w, p.h, Math.max(l.t, 0.6)), pos: [0, 0, zc] });
    else if (p.shape === 'rods') for (const x of [-78.5, -26, 26, 78.5]) for (const y of [-43.5, 43.5]) out.push({ geo: cyl(2, l.t, 'z'), pos: [x, y, zc] });
    else if (p.shape === 'barbs') {
      out.push({ geo: cyl(4, 22, 'x'), pos: [-86, -30, zc] });
      out.push({ geo: cyl(4, 22, 'x'), pos: [86, 30, zc] });
    } else if (p.shape === 'port') out.push({ geo: cyl(6.5, l.t, 'z'), pos: [58, 30, zc] });
    else if (p.shape === 'strip') out.push({ geo: new THREE.BoxGeometry(p.w, p.h, l.t), pos: [0, p.id === 'edge-led' ? 38 : -47, zc] });
    else if (p.shape === 'wire') {
      const pts = [new THREE.Vector3(-60, 0, 34.5), new THREE.Vector3(-60, 0, 26), new THREE.Vector3(-60, -20, 22), new THREE.Vector3(-60, -20, 6)];
      out.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.9, 8), pos: [0, 0, 0] });
    }
  }
  return out;
}

/** Where a part goes when the model is pulled apart, mm. */
function explodeOffset(p: Part, zc: number, x = 0): [number, number, number] {
  if (p.id === 'housing') return [0, 0, -70];
  if (p.id === 'rods') return [0, 0, -150];
  if (p.id === 'barbs') return [Math.sign(x) * 70, 0, 0];
  if (p.id === 'septum') return [0, 0, -105];
  if (p.id === 'anode-lead') return [0, 0, -40];
  if (p.id === 'edge-led') return [0, 60, (zc - 30) * 2.6];
  if (p.id === 'day-strip') return [0, -45, 150];
  if (p.id === 'bezel') return [0, 0, 190];
  return [0, 0, (zc - 30) * 2.6];
}

export interface PanelModelProps {
  /** Parts in place. */
  present: string[];
  /** Parts arriving in this step: drawn blue. */
  fresh?: string[];
  /** 0 assembled, 1 fully apart. */
  explode: number;
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** Slice the right half away. */
  cut: boolean;
  fills?: ('water' | 'anolyte' | 'culture')[];
  live?: boolean;
  balloons?: boolean;
  /** From the frame: the first frames are drawn; and whether to keep drawing. */
  onReady?: () => void;
  active?: boolean;
}

const SEE_THROUGH = new Set(['glass', 'acrylic', 'membrane']);

function PartMesh({ p, i, props, tier }: { p: Part; i: number; props: PanelModelProps; tier: Tier }) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const built = useMemo(() => solids(p).map((s) => ({ ...s, edges: new THREE.EdgesGeometry(s.geo, 30), off: explodeOffset(p, p.at[0].z + p.at[0].t / 2, s.pos[0]) })), [p]);
  const on = props.present.includes(p.id);
  const fresh = props.fresh?.includes(p.id) ?? false;
  const sel = props.selected === p.id;
  const zc = p.at[0].z + p.at[0].t / 2;
  const shown = useRef(on ? 1 : 0);
  const surface = PART_SURFACE[p.id] ?? 'pvdf';
  const clear = SEE_THROUGH.has(surface);
  const clip = useMemo(() => (props.cut && p.id !== 'anode-lead' ? [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.25)] : []), [props.cut, p.id]);
  // Extruded parts carry UVs in millimetres; boxes carry 0..1.
  const extruded = p.shape === 'housing' || p.shape === 'frame';
  const face = useOwned(() => makeMaterial(surface, tier, { repeat: extruded ? [1 / 110, 1 / 110] : [p.w / 70, p.h / 70] }), [surface, tier, extruded, p.w, p.h]);
  const base = useMemo(() => ({ opacity: face.opacity, colour: face.color.clone() }), [face]);
  const line = useOwned(() => new THREE.LineBasicMaterial({ color: BLUE, transparent: true }), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 6);
    shown.current += ((on ? 1 : 0) - shown.current) * k;
    // A part that is not yet in place waits further out along its own explode path.
    const e = props.explode + (1 - shown.current) * 1.6;
    const hot = sel || fresh;
    built.forEach((s, j) => {
      const g = groups.current[j];
      if (!g) return;
      target.set((s.pos[0] + s.off[0] * e) * S, (s.pos[1] + s.off[1] * e) * S, (s.pos[2] - MID + s.off[2] * e) * S);
      g.position.lerp(target, Math.min(1, k * 1.4));
      g.visible = shown.current > 0.02;
    });
    const o = (sel && clear ? 0.6 : base.opacity) * shown.current;
    face.opacity = o;
    face.transparent = o < 0.999;
    face.depthWrite = !clear && o > 0.9;
    face.color.copy(base.colour);
    if (sel && clear) face.color.set(BLUE);
    if (surface !== 'led') {
      face.emissive.set(hot ? BLUE : '#000000');
      face.emissiveIntensity = sel ? 0.55 : fresh ? 0.3 : 0;
    } else {
      // Mains-fed edge light: on once the panel is running.
      face.emissiveIntensity = props.live ? 2.2 : 0;
    }
    face.clippingPlanes = clip;
    face.side = props.cut || clear ? THREE.DoubleSide : THREE.FrontSide;
    line.opacity = hot ? shown.current : 0;
    line.visible = hot;
    line.clippingPlanes = clip;
  });

  return (
    <group>
      {built.map((s, j) => (
        <group key={j} ref={(g) => { groups.current[j] = g; }} position={[s.pos[0] * S, s.pos[1] * S, (s.pos[2] - MID) * S]} scale={S}>
          <mesh
            geometry={s.geo}
            material={face}
            castShadow={!clear}
            receiveShadow
            renderOrder={clear ? 2 : 0}
            onClick={(e) => {
              e.stopPropagation();
              props.onSelect(sel ? null : p.id);
            }}
            onPointerOver={() => (document.body.style.cursor = 'pointer')}
            onPointerOut={() => (document.body.style.cursor = '')}
          />
          <lineSegments geometry={s.edges} material={line} renderOrder={3} />
          {p.id === 'day-strip' && [-2, -1, 0, 1, 2].map((d) => (
            <mesh key={d} position={[d * 22, 0, 1.3]}>
              <boxGeometry args={[4, 2.4, 1]} />
              <meshStandardMaterial color="#f6f1e4" emissive="#ffd9a0" emissiveIntensity={props.live && d === 0 ? 3 : 0.05} />
            </mesh>
          ))}
          {props.balloons && on && j === 0 && (
            <Html position={[p.w / 2 - 8 - (i % 4) * 22 - s.pos[0], (i % 2 ? p.h / 2 + 6 : -p.h / 2 - 6) - s.pos[1], 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'auto' }}>
              <button
                onClick={() => props.onSelect(sel ? null : p.id)}
                aria-label={`${p.n}: ${p.name}`}
                aria-pressed={sel}
                style={{ width: 22, height: 22, borderRadius: 11, border: `1.5px solid ${sel ? BLUE : INK}`, background: sel ? BLUE : '#fff', color: sel ? '#fff' : INK, font: '500 11px var(--font-plex-mono), monospace', cursor: 'pointer', lineHeight: 1, padding: 0, boxShadow: '0 1px 4px rgba(17,24,39,.18)' }}
              >
                {p.n}
              </button>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}

/** The liquids, and what moves once the cell is running. */
function Wet({ fills, live, explode, cut, tier, still }: { fills: NonNullable<PanelModelProps['fills']>; live: boolean; explode: number; cut: boolean; tier: Tier; still: boolean }) {
  const dots = useRef<THREE.InstancedMesh>(null);
  const clip = useMemo(() => (cut ? [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.25)] : []), [cut]);
  const mats = useOwned(() => {
    const m = { water: makeMaterial('water', tier), anolyte: makeMaterial('anolyte', tier), culture: makeMaterial('culture', tier), copper: makeMaterial('copper', tier) };
    return { ...m, dispose: () => Object.values(m).forEach((x) => 'dispose' in x && typeof x.dispose === 'function' && x.dispose()) };
  }, [tier]);
  mats.water.clippingPlanes = mats.anolyte.clippingPlanes = mats.culture.clippingPlanes = clip;
  // Lit from its edge, the culture glows a little once the light is on.
  mats.culture.emissive.set('#3f7a1f');
  mats.culture.emissiveIntensity = live ? 0.55 : 0;
  // Electrons: anode, out the back, round the resistor, to the cathode. Culture: in low on the left, out high on the right.
  const paths = useMemo(() => {
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x * S, y * S, (z - MID) * S);
    return {
      // Drawn up and over the housing so it can be seen; in the object both wires go to the bus behind.
      electrons: new THREE.CatmullRomCurve3([v(-60, 0, 34), v(-60, -20, 22), v(-60, -20, -8), v(-60, 40, -12), v(-40, 78, -10), v(0, 82, -10), v(40, 78, -10), v(60, 40, -12), v(60, 10, -8), v(60, 0, 20), v(60, 0, 47.5)], false, 'catmullrom', 0.2),
      culture: new THREE.CatmullRomCurve3([v(-100, -30, 64), v(-72, -30, 64), v(-40, -22, 64), v(0, 0, 64), v(40, 22, 64), v(72, 30, 64), v(100, 30, 64)]),
    };
  }, []);
  const wire = useMemo(() => new THREE.TubeGeometry(paths.electrons, 80, 0.009, 8), [paths]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const m = dots.current;
    if (!m) return;
    const t = still ? 0 : clock.getElapsedTime();
    for (let i = 0; i < 24; i++) {
      const onWire = i < 12;
      const u = ((onWire ? t * 0.12 : t * 0.07) + (i % 12) / 12) % 1;
      o.position.copy((onWire ? paths.electrons : paths.culture).getPointAt(u));
      o.scale.setScalar(live && explode < 0.15 ? (onWire ? 1 : 1.5) : 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  const vis = explode < 0.15;
  const box = (z0: number, t: number, mat: THREE.Material, key: string) => (
    <mesh key={key} position={[0, 0, (z0 + t / 2 - MID) * S]} scale={S} visible={vis} material={mat} renderOrder={1}>
      <boxGeometry args={[149, 79, t - 0.6]} />
    </mesh>
  );
  return (
    <group>
      {fills.includes('water') && [box(25, 20, mats.water, 'w1'), box(48.2, 32, mats.water, 'w2')]}
      {fills.includes('anolyte') && box(25, 20, mats.anolyte, 'a')}
      {fills.includes('culture') && box(48.2, 32, mats.culture, 'c')}
      {live && vis && <mesh geometry={wire} material={mats.copper} castShadow />}
      {live && vis && (
        <mesh position={[0, 82 * S, (-10 - MID) * S]} scale={S} castShadow>
          <boxGeometry args={[26, 9, 9]} />
          <meshStandardMaterial color="#e9e4d6" roughness={0.6} />
        </mesh>
      )}
      <instancedMesh ref={dots} args={[undefined, undefined, 24]} frustumCulled={false}>
        <sphereGeometry args={[0.024, 12, 12]} />
        <meshBasicMaterial color={BLUE} />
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
      camera={{ position: [3.0, 2.0, 4.9], fov: 27, near: 0.1, far: 60 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => props.onSelect(null)}
    >
      <Studio tier={tier} floorY={FLOOR} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      {PARTS.map((p, i) => (
        <PartMesh key={p.id} p={p} i={i} props={props} tier={tier} />
      ))}
      <Wet fills={props.fills ?? []} live={props.live ?? false} explode={props.explode} cut={props.cut} tier={tier} still={still} />
      <OrbitControls target={[0, 0, 0.25]} enablePan={false} enableDamping minDistance={3} maxDistance={13} maxPolarAngle={Math.PI * 0.55} />
    </Canvas>
  );
}
