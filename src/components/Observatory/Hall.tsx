'use client';

/**
 * The installation as a place: 72 glass panels hung in a ring in a dark hall,
 * a year you can walk around and between. Each panel holds backlit algae over
 * living mud; the mud is drawn the way an ant farm shows its colony, as
 * contour bands with galleries and chambers running through them. Every
 * panel's pattern is its own. The backlight follows the data: all on, only
 * the microseasons the satellite saw, or only the ones a visitor wrote on.
 *
 * One instanced box and one fragment shader draw all 72 panels. A concept
 * render: the light is a mains backlight, and no panel has been built.
 */
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { HALL, hallLayout, litLevels, type LitMode } from '@/lib/hall';
import { lookFor, modelVoltage, V_PLATEAU, usable, type Place } from '@/lib/observatory';

const PANELS = hallLayout();
const TOP = HALL.eye + HALL.panelH / 2;

const VERT = /* glsl */ `
attribute float aSeed;
attribute float aLit;
attribute float aGreen;
attribute float aMud;
attribute float aSel;
varying vec2 vUv;
varying vec3 vN;
varying float vSeed;
varying float vLit;
varying float vGreen;
varying float vMud;
varying float vSel;
varying float vDepth;
void main() {
  vUv = uv; vN = normal; vSeed = aSeed; vLit = aLit; vGreen = aGreen; vMud = aMud; vSel = aSel;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uFog;
uniform float uFogD;
varying vec2 vUv;
varying vec3 vN;
varying float vSeed;
varying float vLit;
varying float vGreen;
varying float vMud;
varying float vSel;
varying float vDepth;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }

void main() {
  const vec3 ACID = vec3(0.74, 1.0, 0.16);
  float aspect = ${(HALL.panelW / HALL.panelH).toFixed(4)};
  vec2 bw = vec2(0.042, 0.027);
  vec2 edge = min(vUv, 1.0 - vUv);
  bool face = abs(vN.z) > 0.5;
  vec3 col;

  if (!face || edge.x < bw.x || edge.y < bw.y) {
    // Frame: near-black metal; the chosen panel's frame is the acid accent.
    col = mix(vec3(0.012), ACID, vSel * (face ? 1.0 : 0.6));
  } else {
    vec2 p = (vUv - bw) / (1.0 - 2.0 * bw);
    vec2 q = vec2(p.x * aspect, p.y);
    float s = vSeed * 31.7;
    float h = 0.40 + 0.05 * sin(p.x * 5.0 + s) + 0.05 * (noise(vec2(p.x * 4.0 + s, s)) - 0.5);

    if (p.y < h) {
      // Mud, as a map of itself: fine contour lines over earth bands, with
      // two scales of gallery and small chambers where they meet.
      vec2 m = q * 4.2 + s;
      m += 0.6 * vec2(fbm(m + 3.1), fbm(m + 7.7));
      float n = fbm(m);
      float band = floor(n * 6.0) / 6.0;
      float f = fract(n * 18.0);
      float fine = smoothstep(0.10, 0.0, min(f, 1.0 - f));
      float fb = fract(n * 6.0);
      float bold = smoothstep(0.035, 0.0, min(fb, 1.0 - fb));
      col = mix(vec3(0.020, 0.012, 0.007), vec3(0.23, 0.14, 0.055), band * band * 2.2);
      col += fine * vec3(0.55, 0.37, 0.15) * 0.22 + bold * vec3(0.75, 0.52, 0.22) * 0.5;

      vec2 t1 = q * vec2(13.0, 19.0) + s * 1.7 + 0.8 * vec2(fbm(q * 3.0 + s), fbm(q * 3.0 - s));
      float g1 = abs(noise(t1) - 0.5);
      float main = smoothstep(0.034, 0.016, g1);
      float g2 = abs(noise(q * vec2(29.0, 41.0) + s * 4.3) - 0.5);
      float side = smoothstep(0.030, 0.012, g2) * smoothstep(0.16, 0.05, g1);
      float chamber = smoothstep(0.80, 0.83, noise(q * vec2(9.0, 13.0) + s * 2.9)) * smoothstep(0.12, 0.03, g1);
      float gallery = clamp(max(max(main, side * 0.8), chamber), 0.0, 1.0);
      // Slow sparks along the galleries: livelier where the model says warmer soil.
      float spark = pow(0.5 + 0.5 * sin(noise(t1 * 1.7) * 50.0 - uTime * 1.4), 12.0) * vMud;
      vec3 sand = vec3(1.0, 0.78, 0.44);
      col = mix(col, sand * 0.85, gallery);
      col += gallery * spark * vec3(1.0, 0.40, 0.08) * 1.6;
      col *= 0.6 + 0.4 * (p.y / h);
    } else if (p.y < 0.93) {
      // Algae: slow green weather, backlit.
      vec2 a = q * 3.5 + s; a.y -= uTime * 0.02;
      float w = fbm(a * 1.3 + uTime * 0.03);
      float d = fbm(a + 1.5 * w);
      float g = smoothstep(0.25, 0.85, d);
      col = mix(vec3(0.0, 0.09, 0.035), ACID, g * g) * (0.35 + 0.9 * vGreen);
      vec2 gp = vec2(p.x * 9.0, p.y * 14.0 - uTime * 0.35 - s);
      vec2 id = floor(gp); vec2 fr = fract(gp) - 0.5;
      float r = hash(id + s);
      if (r > 0.78) {
        vec2 off = (vec2(hash(id + 1.3), hash(id + 2.7)) - 0.5) * 0.5;
        float rad = 0.05 + 0.07 * hash(id + 5.1);
        float dd = length(fr - off);
        col += (smoothstep(rad, rad * 0.75, dd) * 0.10 + smoothstep(0.02, 0.0, abs(dd - rad * 0.85)) * 0.45) * ACID;
      }
      col = mix(col, vec3(0.26, 0.20, 0.07), smoothstep(h + 0.07, h, p.y) * 0.65);
    } else {
      col = vec3(0.012, 0.022, 0.016);
    }
    col += smoothstep(0.006, 0.0, abs(p.y - 0.93)) * ACID * 0.5;
    col *= mix(0.022, 1.15, vLit);
    // A streak of reflection so it reads as glass even when dark.
    col += smoothstep(0.03, 0.0, abs(p.x - p.y * 0.35 - 0.22)) * 0.035;
    vec2 v = p - 0.5;
    col *= 1.0 - 0.5 * dot(v, v);
  }

  col = mix(col, uFog, 1.0 - exp(-vDepth * uFogD));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.32)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface SceneProps {
  place: Place;
  ko: number;
  mode: LitMode;
  written: number[];
  walking: boolean;
  onPick: (id: number) => void;
}

function Panels({ place, ko, mode, written, onPick }: SceneProps) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const halo = useRef<THREE.InstancedMesh>(null);
  const pool = useRef<THREE.InstancedMesh>(null);
  const still = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const glow = useMemo(glowTexture, []);

  const geometry = useMemo(() => {
    const g = new THREE.BoxGeometry(HALL.panelW, HALL.panelH, HALL.panelD);
    const f = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(72).fill(n), 1);
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: 72 }, (_, i) => ((i * 0.6180339) % 1) + i * 0.013), 1));
    g.setAttribute('aLit', f(1));
    g.setAttribute('aGreen', f(0.6));
    g.setAttribute('aMud', f(0.5));
    g.setAttribute('aSel', f(0));
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: { uTime: { value: 0 }, uFog: { value: new THREE.Color('#030303') }, uFogD: { value: 0.022 } },
      }),
    []
  );

  // Hang the panels, their halos and the pools of light on the floor.
  useEffect(() => {
    const o = new THREE.Object3D();
    PANELS.forEach((p, i) => {
      o.position.set(p.x, HALL.eye, p.z);
      o.rotation.set(0, p.rotY, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      mesh.current?.setMatrixAt(i, o.matrix);
      halo.current?.setMatrixAt(i, o.matrix);
      o.position.set(p.x, 0.012, p.z);
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.updateMatrix();
      pool.current?.setMatrixAt(i, o.matrix);
    });
    for (const m of [mesh, halo, pool]) if (m.current) m.current.instanceMatrix.needsUpdate = true;
  }, []);

  // Data to light: backlight level, greenness, soil liveliness, selection.
  useEffect(() => {
    const lit = litLevels(place, mode, written);
    const A = (name: string) => geometry.getAttribute(name) as THREE.InstancedBufferAttribute;
    const c = new THREE.Color();
    const usableLooks = place.looks.filter(usable);
    place.spans.forEach((s, i) => {
      const l = lookFor(place.looks, s.from, s.to);
      const ndvi = l.inSpan?.ndvi ?? l.nearest?.look.ndvi ?? usableLooks[0]?.ndvi ?? 0.5;
      const green = Math.max(0.12, Math.min(1, ((ndvi ?? 0.5) - 0.2) / 0.65));
      A('aLit').setX(i, lit[i]);
      A('aGreen').setX(i, green);
      A('aMud').setX(i, modelVoltage(s.soilT) / V_PLATEAU);
      A('aSel').setX(i, s.id === ko ? 1 : 0);
      const k = lit[i] > 0.5 ? lit[i] : 0;
      c.setRGB(0.16 * k, 0.24 * k, 0.05 * k);
      halo.current?.setColorAt(i, c);
      c.setRGB(0.1 * k, 0.14 * k, 0.035 * k);
      pool.current?.setColorAt(i, c);
    });
    for (const n of ['aLit', 'aGreen', 'aMud', 'aSel']) A(n).needsUpdate = true;
    for (const m of [halo, pool]) if (m.current?.instanceColor) m.current.instanceColor.needsUpdate = true;
  }, [place, mode, written, ko, geometry]);

  useFrame((_, dt) => {
    if (!still) material.uniforms.uTime.value += Math.min(dt, 0.05);
  });

  const pick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 5 || e.instanceId === undefined) return;
    e.stopPropagation();
    onPick(e.instanceId + 1);
  };

  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[geometry, material, 72]}
        frustumCulled={false}
        onClick={pick}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      />
      <instancedMesh ref={halo} args={[undefined, undefined, 72]} frustumCulled={false} raycast={() => null}>
        <planeGeometry args={[HALL.panelW * 2.4, HALL.panelH * 1.9]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
      </instancedMesh>
      <instancedMesh ref={pool} args={[undefined, undefined, 72]} frustumCulled={false} raycast={() => null}>
        <planeGeometry args={[3.2, 3.2]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </instancedMesh>
    </>
  );
}

/** Cables to the ceiling, and the culture line sagging from panel to panel. */
function Rigging() {
  const cables = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const o = new THREE.Object3D();
    const len = HALL.ceiling - TOP;
    PANELS.forEach((p, i) => {
      for (const side of [-1, 1]) {
        const dx = Math.cos(p.rotY) * side * HALL.panelW * 0.42;
        const dz = -Math.sin(p.rotY) * side * HALL.panelW * 0.42;
        o.position.set(p.x + dx, TOP + len / 2, p.z + dz);
        o.scale.set(1, len, 1);
        o.updateMatrix();
        cables.current?.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), o.matrix);
      }
    });
    if (cables.current) cables.current.instanceMatrix.needsUpdate = true;
  }, []);

  const line = useMemo(() => {
    const pts: number[] = [];
    const N = 14;
    PANELS.forEach((a, i) => {
      const b = PANELS[i + 1];
      if (!b || b.arc !== a.arc) return;
      for (let k = 0; k < N; k++) {
        for (const t of [k / N, (k + 1) / N]) {
          const sag = 0.22 * 4 * t * (1 - t);
          pts.push(a.x + (b.x - a.x) * t, TOP + 0.03 - sag, a.z + (b.z - a.z) * t);
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);

  return (
    <>
      <instancedMesh ref={cables} args={[undefined, undefined, 144]} frustumCulled={false} raycast={() => null}>
        <cylinderGeometry args={[0.004, 0.004, 1, 5]} />
        <meshBasicMaterial color="#3a3a3a" />
      </instancedMesh>
      <lineSegments geometry={line} raycast={() => null}>
        <lineBasicMaterial color="#b9d89a" transparent opacity={0.4} />
      </lineSegments>
    </>
  );
}

/** A plain concrete hall: floor, columns, beams. Not a named venue. */
function Architecture({ level }: { level: number }) {
  const cols = useRef<THREE.InstancedMesh>(null);
  const beams = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const o = new THREE.Object3D();
    let n = 0;
    for (const x of [-26, -13, 0, 13, 26])
      for (const z of [-26, -13, 0, 13, 26]) {
        if (x === 0 && z === 0) continue;
        o.position.set(x, HALL.ceiling / 2, z);
        o.updateMatrix();
        cols.current?.setMatrixAt(n++, o.matrix);
      }
    if (cols.current) cols.current.instanceMatrix.needsUpdate = true;
    [-26, -13, 0, 13, 26].forEach((z, i) => {
      o.position.set(0, HALL.ceiling + 0.3, z);
      o.updateMatrix();
      beams.current?.setMatrixAt(i, o.matrix);
    });
    if (beams.current) beams.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial color="#0d0d0d" roughness={0.42} metalness={0.25} />
      </mesh>
      <instancedMesh ref={cols} args={[undefined, undefined, 24]} raycast={() => null}>
        <boxGeometry args={[0.7, HALL.ceiling, 0.7]} />
        <meshStandardMaterial color="#141414" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={beams} args={[undefined, undefined, 5]} raycast={() => null}>
        <boxGeometry args={[60, 0.6, 0.5]} />
        <meshStandardMaterial color="#101010" roughness={0.9} />
      </instancedMesh>
      <ambientLight intensity={0.22} />
      <pointLight position={[0, 2.2, 0]} color="#b6f05a" intensity={4 + 22 * level} distance={34} decay={1.8} />
      {[0, 1, 2, 3].map((i) => (
        <pointLight key={i} position={[Math.sin((i + 0.5) * 1.5708) * 11.5, 1.4, -Math.cos((i + 0.5) * 1.5708) * 11.5]} color="#c9e87a" intensity={3 + 16 * level} distance={16} decay={1.8} />
      ))}
    </>
  );
}

/** Three standing figures, 1.7 m, for scale. Silhouettes only. */
function Figures() {
  const spots: [number, number, number][] = [
    [5.6, -3.4, 2.1],
    [-9.9, 2.6, -1.2],
    [-1.4, 5.9, 3.0],
  ];
  return (
    <>
      {spots.map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <mesh position={[0, 0.78, 0]} raycast={() => null}>
            <capsuleGeometry args={[0.17, 1.12, 4, 10]} />
            <meshBasicMaterial color="#020202" />
          </mesh>
          <mesh position={[0, 1.6, 0]} raycast={() => null}>
            <sphereGeometry args={[0.105, 12, 10]} />
            <meshBasicMaterial color="#020202" />
          </mesh>
        </group>
      ))}
    </>
  );
}

/**
 * Camera: from outside the ring it circles slowly and can be dragged round;
 * walking up, it stands 1.9 m in front of the chosen panel at eye height and
 * a drag turns the head.
 */
function Rig({ ko, walking }: { ko: number; walking: boolean }) {
  const { camera, gl } = useThree();
  const s = useRef({ az: 0.5, look: 0, drag: false, x: 0, idle: 0 });
  const pos = useRef(new THREE.Vector3(8, 3.2, 15));
  const at = useRef(new THREE.Vector3(0, 1.6, 0));
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => {
    s.current.look = 0;
  }, [ko, walking]);

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => {
      s.current.drag = true;
      s.current.x = e.clientX;
    };
    const move = (e: PointerEvent) => {
      const st = s.current;
      if (!st.drag) return;
      const d = (e.clientX - st.x) * 0.005;
      st.x = e.clientX;
      st.idle = 0;
      if (walking) st.look = Math.max(-1.3, Math.min(1.3, st.look - d));
      else st.az -= d;
    };
    const up = () => (s.current.drag = false);
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [gl, walking]);

  useFrame((_, dt) => {
    const st = s.current;
    const want = new THREE.Vector3();
    const look = new THREE.Vector3();
    if (walking) {
      const p = PANELS[ko - 1];
      const nx = Math.sin(p.rotY);
      const nz = Math.cos(p.rotY);
      want.set(p.x + nx * 1.9, HALL.eye + 0.05, p.z + nz * 1.9);
      const a = p.rotY + Math.PI + st.look;
      look.set(want.x + Math.sin(a) * 2, HALL.eye, want.z + Math.cos(a) * 2);
    } else {
      if (!st.drag && !still && st.idle++ > 90) st.az += dt * 0.03;
      want.set(Math.sin(st.az) * 16.5, 3.4, Math.cos(st.az) * 16.5);
      look.set(0, 1.5, 0);
    }
    const k = still ? 1 : 1 - Math.exp(-dt * 2.6);
    pos.current.lerp(want, k);
    at.current.lerp(look, k);
    camera.position.copy(pos.current);
    camera.lookAt(at.current);
  });
  return null;
}

export default function Hall(props: SceneProps) {
  const level = useMemo(() => {
    const lit = litLevels(props.place, props.mode, props.written);
    return lit.filter((v) => v > 0.5).length / 72;
  }, [props.place, props.mode, props.written]);
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ fov: 48, near: 0.1, far: 120, position: [8, 3.2, 15] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor('#030303');
        scene.fog = new THREE.FogExp2('#030303', 0.03);
      }}
      aria-label="A dark hall with 72 glass panels hung in a ring. Each holds green algae above patterned mud."
    >
      <Architecture level={level} />
      <Panels {...props} />
      <Rigging />
      <Figures />
      <Rig ko={props.ko} walking={props.walking} />
    </Canvas>
  );
}
