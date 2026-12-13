'use client';
/* Kept for comparison: an earlier version of the contour idea, restored from the history as it was. */

/**
 * A variation on the cabinet: one upright oak panel, as deep as a hanging
 * panel, whose face is the ground around the site cut into channels along
 * its contours. Each band of height holds a different sediment behind glass.
 *
 * The terrain is measured (see strata.ts). The object is a proposal: nothing
 * is built and no sediment has been tested.
 */
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FirstFrames, Studio, tuneRenderer, useOwned } from '@/components/Model/SceneKit';
import { makeMaterial, probeTier, type Tier } from '@/lib/three/materials';
import { SEDIMENTS, type Strata } from '@/lib/strata';

const TABLE = { side: 1300, d: 70, back: 14, cavity: 42, glass: 6, rim: 40, clear: 450, mudShare: 0.4 } as const;


const S = 0.002; // mm to scene units
const T = TABLE;
const INNER = T.side - 2 * T.rim;
const CY = T.clear + T.side / 2; // centre of the panel above the floor, mm
const Z_BACK = -T.d / 2 + T.back; // floor of the channels
const WOOD = '#9c7a58'; // the darker oak of the cabinet

export interface StrataModelProps {
  strata: Strata;
  /** Selected band, 0 for the lowest ground. */
  selected: number | null;
  onSelect: (band: number | null) => void;
  onReady?: () => void;
  active?: boolean;
}

function Top({ strata, selected, onSelect, tier }: StrataModelProps & { tier: Tier }) {
  const { n, band, wall } = strata;
  const cell = INNER / n;
  const walls = useRef<THREE.InstancedMesh>(null);
  const beds = useRef<THREE.InstancedMesh>(null);
  const oak = useOwned(() => makeMaterial('oak', tier, { repeat: [1 / 40, 1 / 40], colour: WOOD }), [tier]);
  const mud = useOwned(() => new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 }), []);
  const count = useMemo(() => {
    let w = 0;
    for (let k = 0; k < wall.length; k++) w += wall[k];
    return { walls: w, beds: wall.length - w };
  }, [wall]);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    let w = 0;
    let b = 0;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i;
        // North at the top of the panel.
        o.position.set((i - (n - 1) / 2) * cell, -(j - (n - 1) / 2) * cell, 0);
        o.updateMatrix();
        if (wall[k]) walls.current?.setMatrixAt(w++, o.matrix);
        else {
          beds.current?.setMatrixAt(b, o.matrix);
          c.set(SEDIMENTS[band[k]].colour);
          // A little unevenness, so a bed does not read as paint.
          c.multiplyScalar(0.9 + 0.2 * (((i * 73 + j * 151) % 17) / 17));
          if (selected !== null && selected !== band[k]) c.lerp(new THREE.Color('#d9d4cc'), 0.8);
          beds.current?.setColorAt(b++, c);
        }
      }
    for (const m of [walls.current, beds.current]) if (m) m.instanceMatrix.needsUpdate = true;
    if (beds.current?.instanceColor) beds.current.instanceColor.needsUpdate = true;
  }, [n, band, wall, cell, selected]);

  // Instance order of the beds, to find the band under the pointer.
  const bedBand = useMemo(() => {
    const out: number[] = [];
    for (let k = 0; k < wall.length; k++) if (!wall[k]) out.push(band[k]);
    return out;
  }, [band, wall]);

  return (
    <group>
      <instancedMesh key={`w${count.walls}`} ref={walls} args={[undefined, oak, count.walls]} position={[0, 0, Z_BACK + T.cavity / 2]} castShadow receiveShadow>
        <boxGeometry args={[cell + 0.2, cell + 0.2, T.cavity]} />
      </instancedMesh>
      <instancedMesh
        key={`b${count.beds}`}
        ref={beds}
        args={[undefined, mud, count.beds]}
        position={[0, 0, Z_BACK + (T.cavity - 4) / 2]}
        receiveShadow
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (e.instanceId == null) return;
          const b = bedBand[e.instanceId];
          onSelect(b === selected ? null : b);
        }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <boxGeometry args={[cell + 0.2, cell + 0.2, T.cavity - 4]} />
      </instancedMesh>
    </group>
  );
}

function Carcass({ tier }: { tier: Tier }) {
  const oak = useOwned(() => makeMaterial('oak', tier, { repeat: [3, 3], colour: WOOD }), [tier]);
  const steel = useOwned(() => makeMaterial('steel', tier), [tier]);
  const copper = useOwned(() => makeMaterial('copper', tier), [tier]);
  const glass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.06;
    if ('envMapIntensity' in m) m.envMapIntensity = 0.3;
    return m;
  }, [tier]);
  const drop = 2600 - CY - T.side / 2;
  return (
    <group>
      <mesh position={[0, 0, -T.d / 2 + T.back / 2]} material={oak} castShadow receiveShadow>
        <boxGeometry args={[T.side, T.side, T.back]} />
      </mesh>
      {/* Rim, the full depth of the panel. */}
      {[0, 1, 2, 3].map((q) => (
        <mesh key={q} rotation={[0, 0, (q * Math.PI) / 2]} position={[q === 1 ? -(T.side - T.rim) / 2 : q === 3 ? (T.side - T.rim) / 2 : 0, q === 0 ? (T.side - T.rim) / 2 : q === 2 ? -(T.side - T.rim) / 2 : 0, 0]} material={oak} castShadow receiveShadow>
          <boxGeometry args={[q % 2 ? INNER : T.side, T.rim, T.d]} />
        </mesh>
      ))}
      <mesh position={[0, 0, Z_BACK + T.cavity + T.glass / 2]} material={glass} renderOrder={2}>
        <boxGeometry args={[INNER + 16, INNER + 16, T.glass]} />
      </mesh>
      {/* Hung like the panels of the ring: two cables, two clamps. */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (T.side / 2 - 140), T.side / 2, 0]}>
          <mesh position={[0, 14, 0]} material={steel} castShadow>
            <boxGeometry args={[46, 28, T.d + 12]} />
          </mesh>
          <mesh position={[0, 28 + drop / 2, 0]} material={steel}>
            <cylinderGeometry args={[2.2, 2.2, drop, 8]} />
          </mesh>
        </group>
      ))}
      {/* One copper rod down each side collects the leads of the channels. */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (T.side / 2 + 5), 0, -10]} material={copper} castShadow>
          <cylinderGeometry args={[3, 3, T.side - 160, 12]} />
        </mesh>
      ))}
    </group>
  );
}

export default function StrataModel(props: StrataModelProps) {
  const tier = useMemo(() => probeTier(), []);
  const mid = CY * S;
  return (
    <Canvas
      shadows
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ position: [3.6, mid + 0.5, 7.6], fov: 27, near: 0.1, far: 80 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => tuneRenderer(gl)}
      onPointerMissed={() => props.onSelect(null)}
    >
      <Studio tier={tier} floorY={0} reach={5} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      <group scale={S} position={[0, mid, 0]}>
        <Carcass tier={tier} />
        <Top {...props} tier={tier} />
      </group>
      <OrbitControls target={[0, mid, 0]} enablePan={false} enableDamping minDistance={3} maxDistance={14} maxPolarAngle={Math.PI * 0.56} />
    </Canvas>
  );
}
