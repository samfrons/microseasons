'use client';

/**
 * The whole object: seventy-two panels in an oak frame on a plinth, thirty-six
 * to a face, with one glass tube carrying the culture through every panel of
 * a face in turn and copper bus rods up the posts.
 *
 * An illustration of a design: sizes come from MONOLITH in build-calendar.ts,
 * the tube route from the serpentine order of the panels. Nothing is built.
 */
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FirstFrames, Studio, tuneRenderer, useOwned, useReducedMotion } from '@/components/Model/SceneKit';
import { makeMaterial, probeTier, type Tier } from '@/lib/three/materials';
import { MONOLITH, envelopeOf } from '@/lib/twin/build-calendar';
import type { CalendarPanel } from '@/lib/twin/spec';

const S = 0.002; // mm to scene units
const ACID = '#dfff3d';
const M = MONOLITH;
const ENV = envelopeOf();
const PITCH_X = M.mm.w + M.frame.gapMm;
const PITCH_Y = M.mm.h + M.frame.gapMm;
const INNER_W = M.cols * M.mm.w + (M.cols - 1) * M.frame.gapMm;
const INNER_H = M.rows * M.mm.h + (M.rows - 1) * M.frame.gapMm;
const BLOCK_H = INNER_H + 2 * M.frame.sectionMm;
const BLOCK_D = 2 * M.mm.d + M.cavityMm;
const FACE_Z = BLOCK_D / 2;
const TUBE_R = 6;

/** Centre of a panel, mm, with the floor at y = 0. */
export function panelCentre(p: Pick<CalendarPanel, 'face' | 'row' | 'col'>): [number, number, number] {
  const x = -INNER_W / 2 + p.col * PITCH_X + M.mm.w / 2;
  const y = M.plinth.hMm + M.frame.sectionMm + (M.rows - 1 - p.row) * PITCH_Y + M.mm.h / 2;
  const z = FACE_Z - M.mm.d / 2;
  // Face B is the same face seen from behind.
  return p.face === 'A' ? [x, y, z] : [-x, y, -z];
}

/** The culture tube of one face, mm: along the groove under each row, round the end of the row above, and on. */
export function serpentine(): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const z = FACE_Z + TUBE_R * 0.4;
  const end = INNER_W / 2 - 6;
  const r = PITCH_Y / 2;
  const line = (k: number) => M.plinth.hMm + M.frame.sectionMm - M.frame.gapMm / 2 + k * PITCH_Y;
  pts.push(new THREE.Vector3(-end, M.plinth.hMm - 40, z - 30), new THREE.Vector3(-end, M.plinth.hMm + 6, z));
  for (let k = 0; k <= M.rows; k++) {
    const ltr = k % 2 === 0;
    const y = line(k);
    for (let i = 0; i <= 6; i++) pts.push(new THREE.Vector3((ltr ? -1 : 1) * end * (1 - i / 3), y, z));
    if (k === M.rows) break;
    const cx = (ltr ? 1 : -1) * end;
    for (let i = 1; i < 8; i++) {
      const a = -Math.PI / 2 + (i / 8) * Math.PI;
      pts.push(new THREE.Vector3(cx + (ltr ? 1 : -1) * r * Math.cos(a), y + r + r * Math.sin(a), z));
    }
  }
  const last = pts[pts.length - 1];
  pts.push(new THREE.Vector3(last.x, last.y + 10, z - 40));
  return pts;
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
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelOffset: -1, bevelSegments: 2 });
  g.translate(0, 0, -t / 2 + 1);
  return g;
}

export interface MonolithModelProps {
  panels: CalendarPanel[];
  /** Panel number of today's microseason: its light is on. */
  today: number;
  selected: number | null;
  onSelect: (n: number | null) => void;
  onReady?: () => void;
  active?: boolean;
}

function Panels({ panels, today, selected, onSelect, tier }: MonolithModelProps & { tier: Tier }) {
  const housings = useRef<THREE.InstancedMesh>(null);
  const cultures = useRef<THREE.InstancedMesh>(null);
  const glasses = useRef<THREE.InstancedMesh>(null);
  const hover = useRef<number | null>(null);
  const oak = useOwned(() => makeMaterial('oak', tier, { repeat: [1 / 110, 1 / 110] }), [tier]);
  const glass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.1;
    m.side = THREE.FrontSide;
    return m;
  }, [tier]);
  // Opaque here: seventy-two blended boxes would have to be sorted every frame.
  const culture = useOwned(() => {
    const m = makeMaterial('culture', tier, { colour: '#ffffff' });
    m.transparent = false;
    m.opacity = 1;
    m.depthWrite = true;
    return m;
  }, [tier]);
  const housingGeo = useMemo(() => frameGeometry(M.mm.w, M.mm.h, 10, M.mm.d), []);
  const mark = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    panels.forEach((p, i) => {
      const [x, y, z] = panelCentre(p);
      const out = Math.sign(z);
      o.rotation.set(0, out > 0 ? 0 : Math.PI, 0);
      o.position.set(x, y, z);
      o.updateMatrix();
      housings.current?.setMatrixAt(i, o.matrix);
      o.position.set(x, y, z + out * (M.mm.d / 2 - 27));
      o.updateMatrix();
      cultures.current?.setMatrixAt(i, o.matrix);
      cultures.current?.setColorAt(i, c.set(p.tint).multiplyScalar(0.8));
      o.position.set(x, y, z + out * (M.mm.d / 2 - 5));
      o.updateMatrix();
      glasses.current?.setMatrixAt(i, o.matrix);
    });
    for (const m of [housings.current, cultures.current, glasses.current]) if (m) m.instanceMatrix.needsUpdate = true;
    if (cultures.current?.instanceColor) cultures.current.instanceColor.needsUpdate = true;
  }, [panels]);

  const place = (g: THREE.Group | null, n: number | null) => {
    if (!g) return;
    const p = n ? panels[n - 1] : undefined;
    g.visible = !!p;
    if (!p) return;
    const [x, y, z] = panelCentre(p);
    g.position.set(x, y, z);
    g.rotation.set(0, z > 0 ? 0 : Math.PI, 0);
  };
  useEffect(() => place(mark.current, selected), [selected, panels]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => place(lamp.current, today), [today, panels]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      if (e.instanceId == null) return;
      const n = panels[e.instanceId].n;
      onSelect(n === selected ? null : n);
    },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      if (hover.current !== (e.instanceId ?? null)) {
        hover.current = e.instanceId ?? null;
        document.body.style.cursor = 'pointer';
      }
    },
    onPointerOut: () => {
      hover.current = null;
      document.body.style.cursor = '';
    },
  };

  return (
    <group>
      <instancedMesh ref={housings} args={[housingGeo, oak, panels.length]} castShadow receiveShadow {...pick} />
      <instancedMesh ref={cultures} args={[undefined, culture, panels.length]} {...pick}>
        <boxGeometry args={[M.mm.w - 20, M.mm.h - 20, 30]} />
      </instancedMesh>
      <instancedMesh ref={glasses} args={[undefined, glass, panels.length]} renderOrder={2}>
        <boxGeometry args={[M.mm.w - 20, M.mm.h - 20, 4]} />
      </instancedMesh>
      {/* Today's panel: its mains-fed edge light is on. */}
      <group ref={lamp}>
        <mesh position={[0, M.mm.h / 2 - 13, M.mm.d / 2 - 12]}>
          <boxGeometry args={[M.mm.w - 30, 4, 10]} />
          <meshStandardMaterial color="#fff6e0" emissive="#ffd9a0" emissiveIntensity={3} />
        </mesh>
        <pointLight position={[0, 0, M.mm.d / 2 + 30]} color="#ffe2b0" intensity={0.5} distance={500 * S * 2} decay={2} />
      </group>
      <group ref={mark} visible={false}>
        <lineSegments position={[0, 0, M.mm.d / 2 + 1]}>
          <edgesGeometry args={[new THREE.BoxGeometry(M.mm.w + 6, M.mm.h + 6, 4)]} />
          <lineBasicMaterial color="#a9c700" />
        </lineSegments>
        <mesh position={[0, 0, M.mm.d / 2 + 1]}>
          <planeGeometry args={[M.mm.w + 6, M.mm.h + 6]} />
          <meshBasicMaterial color={ACID} transparent opacity={0.35} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function Carcass({ tier }: { tier: Tier }) {
  const oak = useOwned(() => makeMaterial('oak', tier, { repeat: [5, 3] }), [tier]);
  const oakUp = useOwned(() => makeMaterial('oak', tier, { repeat: [3, 3], colour: '#efe4d6' }), [tier]);
  const dark = useOwned(() => makeMaterial('oak', tier, { repeat: [5, 3], colour: '#7d6a55' }), [tier]);
  const copper = useOwned(() => makeMaterial('copper', tier), [tier]);
  const steel = useOwned(() => makeMaterial('steel', tier), [tier]);
  const W = ENV.wMm;
  const y0 = M.plinth.hMm;
  const sec = M.frame.sectionMm;
  const box = (key: string, size: [number, number, number], pos: [number, number, number], mat: THREE.Material) => (
    <mesh key={key} position={pos} material={mat} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
  return (
    <group>
      {box('plinth', [M.plinth.wMm, M.plinth.hMm - 30, M.plinth.dMm], [0, 30 + (M.plinth.hMm - 30) / 2, 0], oak)}
      {box('kick', [M.plinth.wMm - 40, 30, M.plinth.dMm - 40], [0, 15, 0], dark)}
      {box('sill', [W, sec, BLOCK_D], [0, y0 + sec / 2, 0], oak)}
      {box('head', [W, sec, BLOCK_D], [0, y0 + BLOCK_H - sec / 2, 0], oak)}
      {box('postL', [sec, INNER_H, BLOCK_D], [-W / 2 + sec / 2, y0 + sec + INNER_H / 2, 0], oakUp)}
      {box('postR', [sec, INNER_H, BLOCK_D], [W / 2 - sec / 2, y0 + sec + INNER_H / 2, 0], oakUp)}
      {/* Set back behind the panels, so the gaps between them read as grooves. */}
      {box('core', [INNER_W, INNER_H, BLOCK_D - 50], [0, y0 + sec + INNER_H / 2, 0], dark)}
      {/* Service door and vent in the plinth. */}
      {box('door', [520, 480, 6], [0, 330, M.plinth.dMm / 2 + 1], oakUp)}
      {box('pull', [90, 8, 14], [0, 540, M.plinth.dMm / 2 + 8], steel)}
      {/* Copper bus rods up the side of each post: collected current goes down to the plinth. */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`bus${sx}${sz}`} position={[sx * (W / 2 + 3), y0 + BLOCK_H / 2, sz * 40]} material={copper} castShadow>
            <cylinderGeometry args={[3, 3, BLOCK_H - 30, 12]} />
          </mesh>
        ))
      )}
    </group>
  );
}

function Loop({ tier, still }: { tier: Tier; still: boolean }) {
  const glass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.3;
    return m;
  }, [tier]);
  const steel = useOwned(() => makeMaterial('steel', tier), [tier]);
  const liquid = useOwned(() => {
    const m = makeMaterial('culture', tier, { colour: '#5a9433' });
    m.transparent = false;
    m.opacity = 1;
    m.depthWrite = true;
    return m;
  }, [tier]);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(serpentine(), false, 'centripetal'), []);
  const geo = useMemo(() => ({ outer: new THREE.TubeGeometry(curve, 520, TUBE_R, 12), inner: new THREE.TubeGeometry(curve, 520, TUBE_R - 1.6, 8) }), [curve]);
  const clips = useRef<THREE.InstancedMesh>(null);
  const bubbles = useRef<THREE.InstancedMesh>(null);
  const clipAt = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const line = (k: number) => M.plinth.hMm + M.frame.sectionMm - M.frame.gapMm / 2 + k * PITCH_Y;
    for (let k = 0; k <= M.rows; k++) for (let c = 0; c <= M.cols; c++) out.push(new THREE.Vector3(-INNER_W / 2 + c * PITCH_X - M.frame.gapMm / 2 + (c === 0 ? 14 : c === M.cols ? -4 : 0), line(k), FACE_Z + 2));
    return out;
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    clipAt.forEach((p, i) => {
      o.position.copy(p);
      o.scale.setScalar(1);
      o.updateMatrix();
      clips.current?.setMatrixAt(i, o.matrix);
    });
    if (clips.current) clips.current.instanceMatrix.needsUpdate = true;
  }, [clipAt, o]);
  const N = 40;
  useFrame(({ clock }) => {
    const m = bubbles.current;
    if (!m) return;
    const t = still ? 0 : clock.getElapsedTime() * 0.012;
    for (let i = 0; i < N; i++) {
      o.position.copy(curve.getPointAt((t + i / N) % 1));
      o.position.z += 2.5;
      o.scale.setScalar(0.7 + 0.5 * ((i * 7) % 5) / 5);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <mesh geometry={geo.inner} material={liquid} />
      <mesh geometry={geo.outer} material={glass} renderOrder={2} castShadow />
      <instancedMesh ref={clips} args={[undefined, steel, clipAt.length]} castShadow>
        <boxGeometry args={[9, TUBE_R * 2 + 8, TUBE_R * 2 + 3]} />
      </instancedMesh>
      <instancedMesh ref={bubbles} args={[undefined, undefined, N]} frustumCulled={false}>
        <sphereGeometry args={[2.6, 10, 10]} />
        <meshStandardMaterial color="#f4fbef" emissive="#dff5c8" emissiveIntensity={0.6} roughness={0.2} />
      </instancedMesh>
    </group>
  );
}

export default function MonolithModel(props: MonolithModelProps) {
  const tier = useMemo(() => probeTier(), []);
  const still = useReducedMotion();
  const mid = (ENV.hMm / 2) * S;
  // Open on the face that holds today's panel.
  const side = props.panels[props.today - 1]?.face === 'B' ? -1 : 1;
  return (
    <Canvas
      shadows
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ position: [3.4, mid + 1.2, 7.4], fov: 27, near: 0.1, far: 80 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => tuneRenderer(gl)}
      onPointerMissed={() => props.onSelect(null)}
    >
      <Studio tier={tier} floorY={0} reach={5} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      <group scale={S} rotation={[0, side < 0 ? Math.PI : 0, 0]}>
        <Carcass tier={tier} />
        <Panels {...props} tier={tier} />
        <Loop tier={tier} still={still} />
        <group rotation={[0, Math.PI, 0]}>
          <Loop tier={tier} still={still} />
        </group>
      </group>
      <OrbitControls target={[0, mid, 0]} enablePan={false} enableDamping minDistance={3} maxDistance={14} maxPolarAngle={Math.PI * 0.52} />
    </Canvas>
  );
}
