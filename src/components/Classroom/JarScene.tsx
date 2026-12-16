'use client';

/**
 * One classroom mud cell as a model you can turn: a litre jar with mud under
 * water, a felt electrode buried in the mud and another just under the water
 * surface, two wires out through the lid to a resistor on the bench, and a
 * meter across it. A quarter of the jar can be cut away to show the buried
 * electrode; small yellow-green dots are the electrons on their way round.
 *
 * An illustration of a design. Nothing here was photographed or measured; the
 * meter shows the page's made-up cell (see lib/mudCellModel).
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FirstFrames, Studio, tuneRenderer, useOwned, useReducedMotion } from '@/components/Model/SceneKit';
import { makeMaterial, probeTier, type Tier } from '@/lib/three/materials';

const ACID = '#dfff3d';
const GLOW = new THREE.Color('#a9c700');
const DARK = new THREE.Color('#000000');

// The jar, in scene units (1 unit is about 7 cm).
const R = 0.9;
const H = 2.5;
const MUD_TOP = 1.25;
const WATER_TOP = 2.2;
const ANODE_Y = 0.5;
const CATHODE_Y = 2.06;
// On the bench beside the jar: the two posts the resistor clips between.
const POST_A: [number, number, number] = [-1.55, 0.06, 0.95];
const POST_B: [number, number, number] = [-1.55, 0.06, 0.35];
/** What the camera has to keep in view, and where it looks. */
const TARGET = new THREE.Vector3(-0.72, 1.32, 0.25);
const HALF_W = 2.05;
const HALF_H = 1.62;
const FOV = 27;

export interface JarSceneProps {
  /** A quarter of the jar cut away. */
  cut: boolean;
  /** The resistor clipped across the wires: current flows. */
  load: boolean;
  /** Daylight on the jar: the algae give off oxygen. */
  lit: boolean;
  /** The numbered part to pick out (1 to 7), or null. */
  highlight: number | null;
  /** Quarter-turns asked for with the buttons. */
  turn: number;
  /** What the meter reads, e.g. "0.30 V". */
  reading: string;
  onReady?: () => void;
  active?: boolean;
}

const v3 = (p: number[]) => new THREE.Vector3(p[0], p[1], p[2]);

const ANODE_WIRE = [
  [-0.42, ANODE_Y, 0.28],
  [-0.6, 0.95, 0.3],
  [-0.62, 1.8, 0.3],
  [-0.62, H + 0.16, 0.3],
  [-0.95, H + 0.32, 0.45],
  [-1.3, 1.5, 0.75],
  [-1.5, 0.3, 0.93],
  POST_A,
];
const CATHODE_WIRE = [
  [-0.3, CATHODE_Y, -0.22],
  [-0.34, H + 0.16, -0.22],
  [-0.8, H + 0.36, -0.1],
  [-1.3, 1.6, 0.2],
  [-1.5, 0.3, 0.35],
  POST_B,
];

function meterTexture(): { tex: THREE.CanvasTexture; draw: (s: string) => void } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 112;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (s: string) => {
    const g = c.getContext('2d');
    if (!g) return;
    g.fillStyle = '#dfe5d2';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#0b0b0b';
    g.font = '600 64px ui-monospace, Menlo, Consolas, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s, c.width / 2, c.height / 2 + 4);
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

/** Looks at the jar from a distance that fits the whole bench into any shape of view; drag or the buttons turn it. */
function Rig({ turn, still }: { turn: number; still: boolean }) {
  const { gl, size } = useThree();
  const s = useRef({ az: 0.72, drag: 0, down: false, x: 0 });

  useEffect(() => {
    const el = gl.domElement;
    // A swipe up or down still scrolls the page; only a sideways drag turns the jar.
    el.style.touchAction = 'pan-y';
    el.style.cursor = 'grab';
    const down = (e: PointerEvent) => {
      s.current.down = true;
      s.current.x = e.clientX;
      el.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      if (!s.current.down) return;
      s.current.drag += (e.clientX - s.current.x) * -0.008;
      s.current.x = e.clientX;
    };
    const up = () => {
      s.current.down = false;
      el.style.cursor = 'grab';
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [gl]);

  useFrame((state, dt) => {
    const cam = state.camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const t = Math.tan((FOV / 2) * (Math.PI / 180));
    const dist = Math.max(HALF_H / t, HALF_W / (t * aspect)) * 1.08;
    const want = 0.72 + turn * (Math.PI / 4) + s.current.drag + (still ? 0 : Math.sin(state.clock.getElapsedTime() * 0.25) * 0.05);
    s.current.az = still ? want : s.current.az + (want - s.current.az) * Math.min(1, dt * 5);
    const el = 0.2;
    cam.position.set(TARGET.x + dist * Math.sin(s.current.az) * Math.cos(el), TARGET.y + dist * Math.sin(el), TARGET.z + dist * Math.cos(s.current.az) * Math.cos(el));
    cam.lookAt(TARGET);
  });
  return null;
}

function Jar({ cut, load, lit, highlight, reading, tier, still }: Omit<JarSceneProps, 'turn' | 'onReady' | 'active'> & { tier: Tier; still: boolean }) {
  const mats = useOwned(() => {
    const m = {
      glass: makeMaterial('glass', tier),
      lid: makeMaterial('steel', tier),
      water: makeMaterial('water', tier),
      mud: makeMaterial('mud', tier),
      anode: makeMaterial('felt', tier),
      cathode: makeMaterial('felt', tier),
      wireDark: makeMaterial('butyl', tier),
      wireLight: makeMaterial('nylon', tier),
      resistor: makeMaterial('nylon', tier, {}),
      meter: makeMaterial('anodised', tier),
      post: makeMaterial('brass', tier),
      algae: new THREE.MeshStandardMaterial({ color: '#6f8f3a', transparent: true, opacity: 0.5, roughness: 0.8, side: THREE.DoubleSide, depthWrite: false }),
    };
    m.water.side = THREE.DoubleSide;
    m.mud.side = THREE.DoubleSide;
    // The shared mud picture is drawn for a flat panel; darker and greyer it reads as wet mud in a jar.
    m.mud.color.set('#8f8a84');
    return { ...m, dispose: () => Object.values(m).forEach((x) => x.dispose()) };
  }, [tier]);

  const screen = useOwned(() => {
    const t = meterTexture();
    return { ...t, dispose: () => t.tex.dispose() };
  }, []);
  useEffect(() => screen.draw(reading), [screen, reading]);

  // Pick out the chosen part: solid things glow a little, see-through things turn the accent colour.
  useEffect(() => {
    const glow = (m: THREE.MeshStandardMaterial, on: boolean) => {
      m.emissive = on ? GLOW : DARK;
      m.emissiveIntensity = on ? 0.9 : 0;
    };
    mats.glass.color.set(highlight === 1 ? ACID : '#d5e8e2');
    mats.glass.opacity = highlight === 1 ? 0.5 : 0.2;
    glow(mats.lid, highlight === 1);
    mats.water.color.set(highlight === 2 ? ACID : '#cfe4ee');
    mats.water.opacity = highlight === 2 ? 0.6 : 0.3;
    glow(mats.cathode, highlight === 3);
    glow(mats.mud, highlight === 4);
    glow(mats.anode, highlight === 5);
    glow(mats.resistor, highlight === 6);
    glow(mats.meter, highlight === 7);
  }, [mats, highlight]);

  const geo = useOwned(() => {
    const start = cut ? Math.PI / 2 : 0;
    const len = cut ? Math.PI * 1.5 : Math.PI * 2;
    const tube = (pts: number[][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v3), false, 'catmullrom', 0.35), 80, r, 8);
    const g = {
      wall: new THREE.CylinderGeometry(R, R, H, 64, 1, true, start, len),
      base: new THREE.CylinderGeometry(R, R, 0.04, 64, 1, false, start, len),
      mud: new THREE.CylinderGeometry(R - 0.035, R - 0.035, MUD_TOP - 0.04, 64, 1, false, start, len),
      water: new THREE.CylinderGeometry(R - 0.035, R - 0.035, WATER_TOP - MUD_TOP, 64, 1, false, start, len),
      algae: new THREE.CylinderGeometry(R - 0.04, R - 0.04, 0.5, 64, 1, true, start, len),
      anodeWire: tube(ANODE_WIRE, 0.022),
      cathodeWire: tube(CATHODE_WIRE, 0.022),
    };
    return { ...g, dispose: () => Object.values(g).forEach((x) => x.dispose()) };
  }, [cut]);

  // The way round for the electrons: up from the mud, through the resistor, down to the water.
  const path = useMemo(() => new THREE.CatmullRomCurve3([...ANODE_WIRE, [-1.55, 0.2, 0.65], ...[...CATHODE_WIRE].reverse()].map(v3), false, 'catmullrom', 0.35), []);
  const dots = useRef<THREE.InstancedMesh>(null);
  const bubbles = useRef<THREE.InstancedMesh>(null);
  const clip = useRef<THREE.Group>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const NE = 14;
  const NB = 12;

  useFrame(({ clock }, dt) => {
    const t = still ? 2 : clock.getElapsedTime();
    if (dots.current) {
      for (let i = 0; i < NE; i++) {
        o.position.copy(path.getPointAt((t * 0.07 + i / NE) % 1));
        o.scale.setScalar(load ? 1 : 0);
        o.updateMatrix();
        dots.current.setMatrixAt(i, o.matrix);
      }
      dots.current.instanceMatrix.needsUpdate = true;
    }
    if (bubbles.current) {
      for (let i = 0; i < NB; i++) {
        const a = (i * 0.618) % 1;
        const b = (i * 0.371 + 0.13) % 1;
        const u = (a + t * (0.12 + 0.08 * b)) % 1;
        // Kept to the half of the jar that is never cut away.
        const ang = Math.PI * (0.6 + 0.8 * b) + Math.PI / 2;
        const rad = 0.2 + 0.5 * a;
        o.position.set(Math.sin(ang) * rad, CATHODE_Y - 0.3 + u * (WATER_TOP - CATHODE_Y + 0.28), Math.cos(ang) * rad);
        o.scale.setScalar(lit ? 0.6 + 0.6 * b : 0);
        o.updateMatrix();
        bubbles.current.setMatrixAt(i, o.matrix);
      }
      bubbles.current.instanceMatrix.needsUpdate = true;
    }
    // The resistor lifts clear of its posts when it is unclipped.
    if (clip.current) {
      const want = load ? 0.2 : 0.62;
      clip.current.position.y = still ? want : clip.current.position.y + (want - clip.current.position.y) * Math.min(1, dt * 6);
    }
  });

  const face = R - 0.035;
  return (
    <group>
      {/* glass and lid */}
      <mesh geometry={geo.wall} material={mats.glass} position={[0, H / 2, 0]} renderOrder={5} />
      <mesh geometry={geo.base} material={mats.glass} position={[0, 0.02, 0]} renderOrder={5} />
      <mesh material={mats.lid} position={[0, H + 0.07, 0]} castShadow>
        <cylinderGeometry args={[R + 0.05, R + 0.05, 0.14, 64]} />
      </mesh>

      {/* mud, with its two cut faces */}
      <mesh geometry={geo.mud} material={mats.mud} position={[0, 0.04 + (MUD_TOP - 0.04) / 2, 0]} castShadow />
      {cut && (
        <>
          <mesh material={mats.mud} position={[0, 0.04 + (MUD_TOP - 0.04) / 2, face / 2]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[face, MUD_TOP - 0.04]} />
          </mesh>
          <mesh material={mats.mud} position={[face / 2, 0.04 + (MUD_TOP - 0.04) / 2, 0]}>
            <planeGeometry args={[face, MUD_TOP - 0.04]} />
          </mesh>
        </>
      )}

      {/* electrodes: whole, so the buried one shows in the cut */}
      <mesh material={mats.anode} position={[0, ANODE_Y, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.62, 0.12, 48]} />
      </mesh>
      <mesh material={mats.cathode} position={[0, CATHODE_Y, 0]} renderOrder={1}>
        <cylinderGeometry args={[0.62, 0.62, 0.07, 48]} />
      </mesh>

      {/* water and the green film of algae on the glass */}
      <mesh geometry={geo.water} material={mats.water} position={[0, (MUD_TOP + WATER_TOP) / 2, 0]} renderOrder={3} />
      <mesh geometry={geo.algae} material={mats.algae} position={[0, WATER_TOP - 0.25, 0]} renderOrder={4} />
      <instancedMesh ref={bubbles} args={[undefined, undefined, NB]} frustumCulled={false} renderOrder={2}>
        <sphereGeometry args={[0.03, 10, 10]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.85} roughness={0.1} />
      </instancedMesh>

      {/* wires, posts, resistor */}
      <mesh geometry={geo.anodeWire} material={mats.wireDark} castShadow />
      <mesh geometry={geo.cathodeWire} material={mats.wireLight} castShadow />
      {[POST_A, POST_B].map((p, i) => (
        <mesh key={i} material={mats.post} position={[p[0], 0.1, p[2]]} castShadow>
          <cylinderGeometry args={[0.045, 0.055, 0.2, 16]} />
        </mesh>
      ))}
      <group ref={clip} position={[-1.55, 0.2, 0.65]}>
        <mesh material={mats.resistor} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.3, 20]} />
        </mesh>
        {[-0.08, -0.02, 0.05].map((z, i) => (
          <mesh key={i} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.072, 0.072, 0.03, 20]} />
            <meshStandardMaterial color={i === 1 ? '#0b0b0b' : '#6b4a2b'} roughness={0.6} />
          </mesh>
        ))}
        <mesh material={mats.post} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.62, 8]} />
        </mesh>
      </group>

      {/* the meter, leaning back to face the reader */}
      <group position={[-2.3, 0.0, 0.75]} rotation={[0, 0.55, 0]}>
        <group rotation={[-0.5, 0, 0]} position={[0, 0.36, 0]}>
          <mesh material={mats.meter} castShadow>
            <boxGeometry args={[0.62, 0.8, 0.12]} />
          </mesh>
          <mesh position={[0, 0.18, 0.062]}>
            <planeGeometry args={[0.5, 0.22]} />
            <meshBasicMaterial map={screen.tex} toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.16, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.04, 28]} />
            <meshStandardMaterial color="#e9e4d6" roughness={0.6} />
          </mesh>
        </group>
      </group>
      {[POST_A, POST_B].map((p, i) => (
        <mesh key={i} castShadow material={i === 0 ? mats.wireDark : mats.wireLight}>
          <tubeGeometry
            args={[new THREE.CatmullRomCurve3([v3([p[0], 0.18, p[2]]), v3([p[0] - 0.3, 0.06, p[2] + (i ? 0.25 : 0.3)]), v3([-2.2 + i * 0.12, 0.05, 1.0])], false, 'catmullrom', 0.4), 24, 0.014, 6]}
          />
        </mesh>
      ))}

      <instancedMesh ref={dots} args={[undefined, undefined, NE]} frustumCulled={false} raycast={() => null} renderOrder={6}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshBasicMaterial color={ACID} depthTest={false} />
      </instancedMesh>
    </group>
  );
}

export default function JarScene(props: JarSceneProps) {
  const tier = useMemo(() => probeTier(), []);
  const still = useReducedMotion();
  return (
    <Canvas
      shadows
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ position: [6, 3, 8], fov: FOV, near: 0.1, far: 80 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => tuneRenderer(gl)}
    >
      <Studio tier={tier} floorY={0} reach={5} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      <Rig turn={props.turn} still={still} />
      <Jar cut={props.cut} load={props.load} lit={props.lit} highlight={props.highlight} reading={props.reading} tier={tier} still={still} />
    </Canvas>
  );
}
