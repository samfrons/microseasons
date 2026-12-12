'use client';
/* Kept for comparison: an earlier version of the contour idea, restored from the history as it was. */

/**
 * A variation on the cabinet: a low oak table whose top is the ground around
 * the site, cut into level channels along its contours. Each band of height
 * holds a different sediment under a shallow layer of water, with glass over.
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

const TABLE = { side: 1300, h: 860, top: 90, channel: 60, mud: 30, water: 22 } as const;


const S = 0.002; // mm to scene units
const T = TABLE;
const FLOOR = T.h - T.channel; // bottom of the channels, mm above the floor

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
  const cell = (T.side - 80) / n;
  const walls = useRef<THREE.InstancedMesh>(null);
  const beds = useRef<THREE.InstancedMesh>(null);
  const oak = useOwned(() => makeMaterial('oak', tier, { repeat: [1 / 40, 1 / 40], colour: '#f3e8d8' }), [tier]);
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
        o.position.set((i - (n - 1) / 2) * cell, 0, (j - (n - 1) / 2) * cell);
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
      <instancedMesh key={`w${count.walls}`} ref={walls} args={[undefined, oak, count.walls]} position={[0, FLOOR + T.channel / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[cell + 0.2, T.channel, cell + 0.2]} />
      </instancedMesh>
      <instancedMesh
        key={`b${count.beds}`}
        ref={beds}
        args={[undefined, mud, count.beds]}
        position={[0, FLOOR + T.mud / 2, 0]}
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
        <boxGeometry args={[cell + 0.2, T.mud, cell + 0.2]} />
      </instancedMesh>
    </group>
  );
}

function Carcass({ tier }: { tier: Tier }) {
  const oak = useOwned(() => makeMaterial('oak', tier, { repeat: [4, 2] }), [tier]);
  const dark = useOwned(() => makeMaterial('oak', tier, { repeat: [4, 2], colour: '#7d6a55' }), [tier]);
  const copper = useOwned(() => makeMaterial('copper', tier), [tier]);
  const glass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.05;
    if ('envMapIntensity' in m) m.envMapIntensity = 0.25;
    return m;
  }, [tier]);
  const water = useOwned(() => new THREE.MeshStandardMaterial({ color: '#9fc7c0', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0, depthWrite: false }), []);
  const inner = T.side - 80;
  return (
    <group>
      <mesh position={[0, 15, 0]} material={dark}>
        <boxGeometry args={[T.side - 60, 30, T.side - 60]} />
      </mesh>
      <mesh position={[0, 30 + (FLOOR - 30) / 2, 0]} material={oak} castShadow receiveShadow>
        <boxGeometry args={[T.side, FLOOR - 30, T.side]} />
      </mesh>
      {/* Rim round the channels. */}
      {[0, 1, 2, 3].map((q) => (
        <group key={q} rotation={[0, (q * Math.PI) / 2, 0]}>
          <mesh position={[0, FLOOR + (T.channel + 8) / 2, T.side / 2 - 20]} material={oak} castShadow receiveShadow>
            <boxGeometry args={[q % 2 ? T.side - 80 : T.side, T.channel + 8, 40]} />
          </mesh>
          {/* One copper rod along each side: the collected current of the beds on that side. */}
          <mesh position={[0, FLOOR - 40, T.side / 2 + 4]} rotation={[0, 0, Math.PI / 2]} material={copper} castShadow>
            <cylinderGeometry args={[3, 3, T.side - 160, 12]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, FLOOR + T.mud + T.water / 2, 0]} material={water} renderOrder={1}>
        <boxGeometry args={[inner, T.water, inner]} />
      </mesh>
      <mesh position={[0, FLOOR + T.channel + 5, 0]} material={glass} renderOrder={2}>
        <boxGeometry args={[inner + 30, 6, inner + 30]} />
      </mesh>
    </group>
  );
}

export default function StrataModel(props: StrataModelProps) {
  const tier = useMemo(() => probeTier(), []);
  const mid = T.h * S * 0.8;
  return (
    <Canvas
      shadows
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ position: [4.4, mid + 5.4, 6.6], fov: 27, near: 0.1, far: 80 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => tuneRenderer(gl)}
      onPointerMissed={() => props.onSelect(null)}
    >
      <Studio tier={tier} floorY={0} reach={5} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      <group scale={S}>
        <Carcass tier={tier} />
        <Top {...props} tier={tier} />
      </group>
      <OrbitControls target={[0, mid, 0]} enablePan={false} enableDamping minDistance={3} maxDistance={14} maxPolarAngle={Math.PI * 0.48} />
    </Canvas>
  );
}
