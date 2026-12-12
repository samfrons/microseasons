'use client';
/* Kept for comparison: an earlier version of the contour idea, restored from the history as it was. */

/**
 * A variation: an upright oak section paired with a glass panel, below it or
 * beside it and as deep. Its face is the ground around the site cut into
 * channels along its contours, each band holding a different sediment.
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

export type Pairing = 'below' | 'beside';
const TABLE = { d: 70, back: 14, cavity: 42, glass: 6, rim: 30, clear: 450, gap: 24, mudShare: 0.4 } as const;
export const SIDE: Record<Pairing, number> = { below: 550, beside: 860 };
export const pairCells = (pair: Pairing) => Math.round((SIDE[pair] - 2 * TABLE.rim) / 10);

import { CAVITY, MUD_H, PANEL, WATER_H } from '@/lib/twin/fabrication';

const S = 0.002; // mm to scene units
const T = TABLE;
const Z_BACK = -T.d / 2 + T.back; // floor of the channels
const WOOD = '#9c7a58'; // the darker oak of the cabinet

export interface StrataModelProps {
  strata: Strata;
  /** Where the contour section sits against the glass panel. */
  pair: Pairing;
  /** Selected band, 0 for the lowest ground. */
  selected: number | null;
  onSelect: (band: number | null) => void;
  onReady?: () => void;
  active?: boolean;
}

function Top({ strata, pair, selected, onSelect, tier }: StrataModelProps & { tier: Tier }) {
  const INNER = SIDE[pair] - 2 * T.rim;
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

function Carcass({ tier, side }: { tier: Tier; side: number }) {
  const INNER = side - 2 * T.rim;
  const oak = useOwned(() => makeMaterial('oak', tier, { repeat: [3, 3], colour: WOOD }), [tier]);
  const steel = useOwned(() => makeMaterial('steel', tier), [tier]);
  const copper = useOwned(() => makeMaterial('copper', tier), [tier]);
  const glass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.06;
    if ('envMapIntensity' in m) m.envMapIntensity = 0.3;
    return m;
  }, [tier]);
  return (
    <group>
      <mesh position={[0, 0, -T.d / 2 + T.back / 2]} material={oak} castShadow receiveShadow>
        <boxGeometry args={[side, side, T.back]} />
      </mesh>
      {/* Rim, the full depth of the panel. */}
      {[0, 1, 2, 3].map((q) => (
        <mesh key={q} rotation={[0, 0, (q * Math.PI) / 2]} position={[q === 1 ? -(side - T.rim) / 2 : q === 3 ? (side - T.rim) / 2 : 0, q === 0 ? (side - T.rim) / 2 : q === 2 ? -(side - T.rim) / 2 : 0, 0]} material={oak} castShadow receiveShadow>
          <boxGeometry args={[q % 2 ? INNER : side, T.rim, T.d]} />
        </mesh>
      ))}
      <mesh position={[0, 0, Z_BACK + T.cavity + T.glass / 2]} material={glass} renderOrder={2}>
        <boxGeometry args={[INNER + 16, INNER + 16, T.glass]} />
      </mesh>
      {/* One copper rod down each side collects the leads of the channels. */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (side / 2 + 5), 0, -10]} material={copper} castShadow>
          <cylinderGeometry args={[3, 3, side - 160, 12]} />
        </mesh>
      ))}
    </group>
  );
}

/** The glass panel the contour section is paired with: frame, mud, culture, two panes. Simplified from the exploded model. */
function GlassPanel({ tier }: { tier: Tier }) {
  const frame = useOwned(() => makeMaterial('anodised', tier), [tier]);
  const mud = useOwned(() => makeMaterial('mud', tier), [tier]);
  const culture = useOwned(() => {
    const m = makeMaterial('culture', tier);
    m.transparent = false;
    m.opacity = 1;
    m.depthWrite = true;
    return m;
  }, [tier]);
  const glass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.08;
    return m;
  }, [tier]);
  const P = PANEL;
  const bar = (key: string, size: [number, number, number], pos: [number, number, number]) => (
    <mesh key={key} position={pos} material={frame} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
  return (
    <group>
      {bar('t', [P.w, P.wall, P.d], [0, (P.h - P.wall) / 2, 0])}
      {bar('b', [P.w, P.wall, P.d], [0, -(P.h - P.wall) / 2, 0])}
      {bar('l', [P.wall, P.h - 2 * P.wall, P.d], [-(P.w - P.wall) / 2, 0, 0])}
      {bar('r', [P.wall, P.h - 2 * P.wall, P.d], [(P.w - P.wall) / 2, 0, 0])}
      <mesh position={[0, CAVITY.bottom + MUD_H / 2, 0]} material={mud}>
        <boxGeometry args={[CAVITY.w, MUD_H, CAVITY.t]} />
      </mesh>
      <mesh position={[0, CAVITY.bottom + MUD_H + WATER_H / 2, 0]} material={culture}>
        <boxGeometry args={[CAVITY.w, WATER_H, CAVITY.t]} />
      </mesh>
      {[-1, 1].map((sz) => (
        <mesh key={sz} position={[0, 0, sz * (CAVITY.t / 2 + 4)]} material={glass} renderOrder={2}>
          <boxGeometry args={[P.w - 2 * P.wall, P.h - 2 * P.wall, 6]} />
        </mesh>
      ))}
    </group>
  );
}

function Hang({ tier, at, top }: { tier: Tier; at: [number, number][]; top: number }) {
  const steel = useOwned(() => makeMaterial('steel', tier), [tier]);
  return (
    <group>
      {at.map(([x, y], i) => (
        <group key={i} position={[x, y, 0]}>
          <mesh position={[0, 12, 0]} material={steel} castShadow>
            <boxGeometry args={[40, 24, T.d + 10]} />
          </mesh>
          <mesh position={[0, 24 + (top - y) / 2, 0]} material={steel}>
            <cylinderGeometry args={[2, 2, top - y, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function StrataModel(props: StrataModelProps) {
  const tier = useMemo(() => probeTier(), []);
  const steel = useOwned(() => makeMaterial('steel', tier), [tier]);
  const side = SIDE[props.pair];
  const below = props.pair === 'below';
  const H = below ? PANEL.h + T.gap + side : PANEL.h;
  const W = below ? PANEL.w : PANEL.w + T.gap + side;
  const glassAt: [number, number] = below ? [0, H / 2 - PANEL.h / 2] : [-W / 2 + PANEL.w / 2, 0];
  const woodAt: [number, number] = below ? [0, -H / 2 + side / 2] : [W / 2 - side / 2, 0];
  const mid = (T.clear + H / 2) * S;
  const top = 2700 - T.clear - H / 2;
  const hang: [number, number][] = below
    ? [[-PANEL.w / 2 + 90, H / 2], [PANEL.w / 2 - 90, H / 2]]
    : [[glassAt[0] - 150, H / 2], [glassAt[0] + 150, H / 2], [woodAt[0] - side / 2 + 120, H / 2], [woodAt[0] + side / 2 - 120, H / 2]];
  return (
    <Canvas
      shadows
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ position: [3.2, mid + 0.4, 8.2], fov: 27, near: 0.1, far: 80 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => tuneRenderer(gl)}
      onPointerMissed={() => props.onSelect(null)}
    >
      <Studio tier={tier} floorY={0} reach={5} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      <group scale={S} position={[0, mid, 0]}>
        <group position={[glassAt[0], glassAt[1], 0]}>
          <GlassPanel tier={tier} />
        </group>
        <group key={props.pair} position={[woodAt[0], woodAt[1], 0]}>
          <Carcass tier={tier} side={side} />
          <Top {...props} tier={tier} />
        </group>
        {/* Two steel straps tie the pair into one piece. */}
        {[-1, 1].map((k) => (
          <mesh key={k} position={below ? [k * (PANEL.w / 2 - 60), glassAt[1] - PANEL.h / 2 - T.gap / 2, -T.d / 2 - 2] : [glassAt[0] + PANEL.w / 2 + T.gap / 2, k * (H / 2 - 90), -T.d / 2 - 2]} material={steel}>
            <boxGeometry args={below ? [30, 120, 4] : [120, 30, 4]} />
          </mesh>
        ))}
        <Hang tier={tier} at={hang} top={top} />
      </group>
      <OrbitControls target={[0, mid, 0]} enablePan={false} enableDamping minDistance={3} maxDistance={14} maxPolarAngle={Math.PI * 0.56} />
    </Canvas>
  );
}
