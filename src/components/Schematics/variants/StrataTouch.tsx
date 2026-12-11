'use client';
/* Kept for comparison: an earlier version of the contour idea, restored from the history as it was. */

/**
 * A variation on the hanging panel: its bottom, where the mud is, becomes a
 * dark oak cabinet whose face is the ground around the site cut into
 * channels, each holding a different sediment. A small touch screen on the
 * glass shows what the panel stands for and what is being read from it.
 *
 * The terrain is measured (see strata.ts). The object is a proposal: nothing
 * is built and no sediment has been tested.
 */
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FirstFrames, Studio, tuneRenderer, useOwned } from '@/components/Model/SceneKit';
import { makeMaterial, probeTier, type Tier } from '@/lib/three/materials';
import { BASE, SEDIMENTS, type Strata } from '@/lib/strata';

const SCREEN = { w: 200, h: 125, d: 9 } as const;

import { CAVITY, PANEL } from '@/lib/twin/fabrication';

const S = 0.004; // mm to scene units, as in the exploded panel
const B = BASE;
const P = PANEL;
const CLEAR = 600; // floor to the foot of the panel, mm
const Z_BACK = -B.d / 2 + B.back; // floor of the channels
const WOOD = '#7a5a40'; // the dark oak of the cabinet
const BASE_Y = -P.h / 2 + B.h / 2; // centre of the oak base in the panel
const GLASS_H = P.h - B.h; // the glass part above it
const GLASS_Y = P.h / 2 - GLASS_H / 2;

export interface ScreenText {
  kicker: string;
  title: string;
  rows: [string, string][];
  foot: string;
  /** Draw the screen instead of setting the text: a 640 by 400 sheet. */
  draw?: (g: CanvasRenderingContext2D, w: number, h: number) => void;
}

export interface StrataModelProps {
  strata: Strata;
  /** Selected band, 0 for the lowest ground. */
  selected: number | null;
  onSelect: (band: number | null) => void;
  /** What the touch screen shows. */
  screen: ScreenText;
  onReady?: () => void;
  active?: boolean;
}

function Top({ strata, selected, onSelect, tier }: StrataModelProps & { tier: Tier }) {
  const { n, rows, band, wall } = strata;
  const cell = (B.w - 2 * B.rim) / n;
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
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i;
        // North at the top of the panel.
        o.position.set((i - (n - 1) / 2) * cell, -(j - (rows - 1) / 2) * cell, 0);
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
  }, [n, rows, band, wall, cell, selected]);

  // Instance order of the beds, to find the band under the pointer.
  const bedBand = useMemo(() => {
    const out: number[] = [];
    for (let k = 0; k < wall.length; k++) if (!wall[k]) out.push(band[k]);
    return out;
  }, [band, wall]);

  return (
    <group>
      <instancedMesh key={`w${count.walls}`} ref={walls} args={[undefined, oak, count.walls]} position={[0, 0, Z_BACK + B.cavity / 2]} castShadow receiveShadow>
        <boxGeometry args={[cell + 0.2, cell + 0.2, B.cavity]} />
      </instancedMesh>
      <instancedMesh
        key={`b${count.beds}`}
        ref={beds}
        args={[undefined, mud, count.beds]}
        position={[0, 0, Z_BACK + (B.cavity - 4) / 2]}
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
        <boxGeometry args={[cell + 0.2, cell + 0.2, B.cavity - 4]} />
      </instancedMesh>
    </group>
  );
}

function Base({ tier }: { tier: Tier }) {
  const oak = useOwned(() => makeMaterial('oak', tier, { repeat: [3, 1.5], colour: WOOD }), [tier]);
  const glass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.06;
    if ('envMapIntensity' in m) m.envMapIntensity = 0.3;
    return m;
  }, [tier]);
  const iw = B.w - 2 * B.rim;
  const ih = B.h - 2 * B.rim;
  const bar = (key: string, size: [number, number, number], pos: [number, number, number]) => (
    <mesh key={key} position={pos} material={oak} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
  return (
    <group>
      {bar('back', [B.w, B.h, B.back], [0, 0, -B.d / 2 + B.back / 2])}
      {bar('t', [B.w, B.rim, B.d], [0, (B.h - B.rim) / 2, 0])}
      {bar('b', [B.w, B.rim, B.d], [0, -(B.h - B.rim) / 2, 0])}
      {bar('l', [B.rim, ih, B.d], [-(B.w - B.rim) / 2, 0, 0])}
      {bar('r', [B.rim, ih, B.d], [(B.w - B.rim) / 2, 0, 0])}
      <mesh position={[0, 0, Z_BACK + B.cavity + B.glass / 2]} material={glass} renderOrder={2}>
        <boxGeometry args={[iw + 12, ih + 12, B.glass]} />
      </mesh>
    </group>
  );
}

/** The glass part of the panel above the base: frame, culture, two panes. */
function Glass({ tier }: { tier: Tier }) {
  const frame = useOwned(() => makeMaterial('anodised', tier), [tier]);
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
  const head = 46; // air above the water
  const bar = (key: string, size: [number, number, number], pos: [number, number, number]) => (
    <mesh key={key} position={pos} material={frame} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
  return (
    <group>
      {bar('t', [P.w, P.wall, P.d], [0, (GLASS_H - P.wall) / 2, 0])}
      {bar('l', [P.wall, GLASS_H - P.wall, P.d], [-(P.w - P.wall) / 2, -P.wall / 2, 0])}
      {bar('r', [P.wall, GLASS_H - P.wall, P.d], [(P.w - P.wall) / 2, -P.wall / 2, 0])}
      <mesh position={[0, -(P.wall + head) / 2, 0]} material={culture}>
        <boxGeometry args={[CAVITY.w, GLASS_H - P.wall - head, CAVITY.t]} />
      </mesh>
      {[-1, 1].map((sz) => (
        <mesh key={sz} position={[0, -P.wall / 2, sz * (CAVITY.t / 2 + 4)]} material={glass} renderOrder={2}>
          <boxGeometry args={[P.w - 2 * P.wall, GLASS_H - P.wall, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/** The touch screen, drawn from the text it is given. Mains-fed, like the lights. */
function Screen({ tier, text }: { tier: Tier; text: ScreenText }) {
  const bezel = useOwned(() => makeMaterial('anodised', tier), [tier]);
  const canvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 400;
    return c;
  }, []);
  const tex = useOwned(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [canvas]);
  useEffect(() => {
    const g = canvas.getContext('2d');
    if (!g) return;
    if (text.draw) {
      text.draw(g, 640, 400);
      tex.needsUpdate = true;
      return;
    }
    const mono = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 640, 400);
    g.fillStyle = '#dfff3d';
    g.fillRect(0, 0, 640, 54);
    g.fillStyle = '#0b0b0b';
    g.font = `500 22px ${mono}`;
    g.fillText(text.kicker.toUpperCase(), 24, 35);
    g.font = '500 40px "Hanken Grotesk", "Helvetica Neue", Arial, sans-serif';
    g.fillText(text.title, 24, 108, 592);
    g.font = `400 21px ${mono}`;
    text.rows.forEach(([k, v], i) => {
      const y = 158 + i * 44;
      g.fillStyle = '#5c5c5c';
      g.fillText(k.toUpperCase(), 24, y);
      g.fillStyle = '#0b0b0b';
      g.textAlign = 'right';
      g.fillText(v, 616, y, 380);
      g.textAlign = 'left';
      g.fillStyle = '#e4e4e4';
      g.fillRect(24, y + 14, 592, 1);
    });
    g.fillStyle = '#5c5c5c';
    g.font = `400 17px ${mono}`;
    g.fillText(text.foot, 24, 380, 592);
    tex.needsUpdate = true;
  }, [canvas, tex, text]);
  return (
    <group>
      <mesh material={bezel} castShadow>
        <boxGeometry args={[SCREEN.w + 10, SCREEN.h + 10, SCREEN.d]} />
      </mesh>
      <mesh position={[0, 0, SCREEN.d / 2 + 0.4]}>
        <planeGeometry args={[SCREEN.w, SCREEN.h]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Hang({ tier, top }: { tier: Tier; top: number }) {
  const steel = useOwned(() => makeMaterial('steel', tier), [tier]);
  return (
    <group>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (P.w / 2 - 90), P.h / 2, 0]}>
          <mesh position={[0, 10, 0]} material={steel} castShadow>
            <boxGeometry args={[36, 20, P.d + 8]} />
          </mesh>
          <mesh position={[0, 20 + top / 2, 0]} material={steel}>
            <cylinderGeometry args={[1.6, 1.6, top, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * In a tall, narrow frame the view widens so the whole panel still fits
 * across it, instead of the sides being cut off.
 */
function Fit() {
  const { camera, size } = useThree();
  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const half = Math.tan((13.5 * Math.PI) / 180);
    c.fov = aspect >= 0.8 ? 27 : Math.min(60, (2 * Math.atan((half * 0.8) / aspect) * 180) / Math.PI);
    c.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

export default function StrataModel(props: StrataModelProps) {
  const tier = useMemo(() => probeTier(), []);
  const mid = (CLEAR + P.h / 2) * S;
  return (
    <Canvas
      shadows
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ position: [3.4, mid + 0.5, 9.2], fov: 27, near: 0.1, far: 80 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => props.onSelect(null)}
      onCreated={({ gl }) => tuneRenderer(gl)}
    >
      <Fit />
      <Studio tier={tier} floorY={0} reach={6} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      <group scale={S} position={[0, mid, 0]}>
        <group position={[0, GLASS_Y, 0]}>
          <Glass tier={tier} />
        </group>
        <group position={[0, BASE_Y, 0]}>
          <Base tier={tier} />
          <Top {...props} tier={tier} />
        </group>
        {/* On the front pane, low and to the right, at hand height. */}
        <group position={[P.w / 2 - P.wall - SCREEN.w / 2 - 22, -P.h / 2 + B.h + SCREEN.h / 2 + 34, P.d / 2 + SCREEN.d / 2 + 1]}>
          <Screen tier={tier} text={props.screen} />
        </group>
        <Hang tier={tier} top={1500} />
      </group>
      <OrbitControls target={[0, mid, 0]} enablePan={false} enableDamping minDistance={3} maxDistance={16} maxPolarAngle={Math.PI * 0.56} />
    </Canvas>
  );
}
