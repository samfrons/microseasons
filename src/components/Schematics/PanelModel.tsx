'use client';

/**
 * One panel as a technical illustration you can take apart: white bodies,
 * black edges, blue for whatever is selected, arriving or flowing. The same
 * model serves the parts explorer (explode, cut, select) and the build
 * sequence (parts arrive in the order of the steps).
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { PANEL, PARTS, type Part } from '@/lib/twin/fabrication';

const INK = '#111827';
const BLUE = '#1D4ED8';
const S = 0.01; // mm to scene units
const MID = PANEL.d / 2;

const FILL: Record<string, { color: string; opacity: number }> = {
  housing: { color: '#ffffff', opacity: 1 },
  bezel: { color: '#ffffff', opacity: 1 },
  back: { color: '#f3f4f6', opacity: 0.55 },
  'anode-frame': { color: '#f3f4f6', opacity: 0.45 },
  'pbr-frame': { color: '#f3f4f6', opacity: 0.45 },
  clamp: { color: '#f3f4f6', opacity: 0.55 },
  glass: { color: '#dbeafe', opacity: 0.3 },
  gasket: { color: '#9ca3af', opacity: 1 },
  anode: { color: '#1f2937', opacity: 1 },
  cathode: { color: '#374151', opacity: 1 },
  membrane: { color: '#93c5fd', opacity: 0.7 },
  rods: { color: '#ffffff', opacity: 1 },
  barbs: { color: '#ffffff', opacity: 1 },
  septum: { color: '#6b7280', opacity: 1 },
  'edge-led': { color: '#ffffff', opacity: 1 },
  'day-strip': { color: '#ffffff', opacity: 1 },
  'anode-lead': { color: INK, opacity: 1 },
};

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
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
  g.translate(0, 0, -t / 2);
  return g;
}

/** The solids of one part, each with its centre in mm (z measured from the back of the housing). */
function solids(p: Part): { geo: THREE.BufferGeometry; pos: [number, number, number] }[] {
  const out: { geo: THREE.BufferGeometry; pos: [number, number, number] }[] = [];
  const cyl = (r: number, len: number, axis: 'x' | 'z') => {
    const g = new THREE.CylinderGeometry(r, r, len, 20);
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
function explodeOffset(p: Part, zc: number): [number, number, number] {
  if (p.id === 'housing') return [0, 0, -70];
  if (p.id === 'rods') return [0, 0, -150];
  if (p.id === 'barbs') return [0, -70, 0];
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
}

function PartMesh({ p, i, props }: { p: Part; i: number; props: PanelModelProps }) {
  const group = useRef<THREE.Group>(null);
  const built = useMemo(() => solids(p).map((s) => ({ ...s, edges: new THREE.EdgesGeometry(s.geo, 25) })), [p]);
  const on = props.present.includes(p.id);
  const fresh = props.fresh?.includes(p.id) ?? false;
  const sel = props.selected === p.id;
  const zc = p.at[0].z + p.at[0].t / 2;
  const off = explodeOffset(p, zc);
  const shown = useRef(on ? 1 : 0);
  const clip = useMemo(() => (props.cut && p.id !== 'anode-lead' ? [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.25)] : []), [props.cut, p.id]);
  const fill = FILL[p.id] ?? { color: '#fff', opacity: 1 };
  const face = useMemo(() => new THREE.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, side: THREE.DoubleSide }), []);
  const line = useMemo(() => new THREE.LineBasicMaterial(), []);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const k = 1 - Math.exp(-dt * 6);
    shown.current += ((on ? 1 : 0) - shown.current) * k;
    // A part that is not yet in place waits further out along its own explode path.
    const away = 1 - shown.current;
    const e = props.explode + away * 1.6;
    g.position.lerp(new THREE.Vector3(off[0] * e * S, off[1] * e * S, off[2] * e * S), k * 1.4);
    g.visible = shown.current > 0.02;
    const hot = sel || fresh;
    face.color.set(sel ? BLUE : fresh ? '#bfdbfe' : fill.color);
    face.opacity = (sel ? 0.92 : fill.opacity) * shown.current;
    face.transparent = face.opacity < 0.999;
    face.depthWrite = face.opacity > 0.9;
    face.clippingPlanes = clip;
    line.color.set(hot ? BLUE : INK);
    line.opacity = shown.current;
    line.transparent = shown.current < 0.999;
    line.clippingPlanes = clip;
  });

  return (
    <group ref={group}>
      {built.map((s, j) => (
        <group key={j} position={[s.pos[0] * S, s.pos[1] * S, (s.pos[2] - MID) * S]} scale={S}>
          <mesh
            geometry={s.geo}
            material={face}
            onClick={(e) => {
              e.stopPropagation();
              props.onSelect(sel ? null : p.id);
            }}
            onPointerOver={() => (document.body.style.cursor = 'pointer')}
            onPointerOut={() => (document.body.style.cursor = '')}
          />
          <lineSegments geometry={s.edges} material={line} />
        </group>
      ))}
      {props.balloons && on && (
        <Html position={[(p.w / 2 - 8 - (i % 4) * 22) * S, (i % 2 ? p.h / 2 + 6 : -p.h / 2 - 6) * S, (zc - MID) * S]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'auto' }}>
          <button
            onClick={() => props.onSelect(sel ? null : p.id)}
            aria-label={`${p.n}: ${p.name}`}
            aria-pressed={sel}
            style={{ width: 22, height: 22, borderRadius: 11, border: `1.5px solid ${sel ? BLUE : INK}`, background: sel ? BLUE : '#fff', color: sel ? '#fff' : INK, font: '500 11px var(--font-plex-mono), monospace', cursor: 'pointer', lineHeight: 1, padding: 0 }}
          >
            {p.n}
          </button>
        </Html>
      )}
    </group>
  );
}

/** The liquids, and what moves once the cell is running. */
function Wet({ fills, live, explode, cut }: { fills: NonNullable<PanelModelProps['fills']>; live: boolean; explode: number; cut: boolean }) {
  const dots = useRef<THREE.InstancedMesh>(null);
  const clip = useMemo(() => (cut ? [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.25)] : []), [cut]);
  // Electrons: anode, out the back, round the resistor, to the cathode. Culture: in low on the left, out high on the right.
  const paths = useMemo(() => {
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x * S, y * S, (z - MID) * S);
    return {
      // Drawn up and over the housing so it can be seen; in the object both wires go to the bus behind.
      electrons: new THREE.CatmullRomCurve3([v(-60, 0, 34), v(-60, -20, 22), v(-60, -20, -8), v(-60, 40, -12), v(-40, 78, -10), v(0, 82, -10), v(40, 78, -10), v(60, 40, -12), v(60, 10, -8), v(60, 0, 20), v(60, 0, 47.5)], false, 'catmullrom', 0.2),
      culture: new THREE.CatmullRomCurve3([v(-100, -30, 64), v(-72, -30, 64), v(-40, -22, 64), v(0, 0, 64), v(40, 22, 64), v(72, 30, 64), v(100, 30, 64)]),
    };
  }, []);
  const wire = useMemo(() => new THREE.TubeGeometry(paths.electrons, 60, 0.006, 6), [paths]);
  useFrame(({ clock }) => {
    const m = dots.current;
    if (!m) return;
    const t = clock.getElapsedTime();
    const o = new THREE.Object3D();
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
  const box = (z0: number, t: number, color: string, opacity: number, key: string) => (
    <mesh key={key} position={[0, 0, (z0 + t / 2 - MID) * S]} scale={S} visible={vis}>
      <boxGeometry args={[149, 79, t - 0.6]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} clippingPlanes={clip} />
    </mesh>
  );
  return (
    <group>
      {fills.includes('water') && [box(25, 20, '#bfdbfe', 0.35, 'w1'), box(48.2, 32, '#60a5fa', 0.35, 'w2')]}
      {fills.includes('anolyte') && box(25, 20, '#94a3b8', 0.45, 'a')}
      {fills.includes('culture') && box(48.2, 32, '#3b82f6', 0.4, 'c')}
      {live && vis && (
        <mesh geometry={wire}>
          <meshBasicMaterial color={INK} />
        </mesh>
      )}
      {live && vis && (
        <mesh position={[0, 82 * S, (-10 - MID) * S]} scale={S}>
          <boxGeometry args={[26, 9, 9]} />
          <meshBasicMaterial color="#fff" />
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(26, 9, 9)]} />
            <lineBasicMaterial color={INK} />
          </lineSegments>
        </mesh>
      )}
      <instancedMesh ref={dots} args={[undefined, undefined, 24]}>
        <sphereGeometry args={[0.022, 10, 10]} />
        <meshBasicMaterial color={BLUE} />
      </instancedMesh>
    </group>
  );
}

function Setup() {
  const { gl } = useThree();
  useEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);
  return null;
}

export default function PanelModel(props: PanelModelProps) {
  return (
    <Canvas orthographic camera={{ position: [3.2, 2.2, 4.4], zoom: 150, near: -50, far: 100 }} dpr={[1, 2]} gl={{ antialias: true }} style={{ background: '#fff' }} onPointerMissed={() => props.onSelect(null)}>
      <Setup />
      {PARTS.map((p, i) => (
        <PartMesh key={p.id} p={p} i={i} props={props} />
      ))}
      <Wet fills={props.fills ?? []} live={props.live ?? false} explode={props.explode} cut={props.cut} />
      <OrbitControls enablePan={false} minZoom={70} maxZoom={420} />
    </Canvas>
  );
}
