'use client';

/**
 * Observatory v2: the standing calendar. Its own model, kept apart from the
 * one on the schematics page so the two can change independently.
 *
 * The whole object: seventy-two panels in an oak frame on an open steel stand
 * (the height and footprint the drawings give the plinth), thirty-six to a face, with one glass tube carrying the culture through every panel of
 * a face in turn and copper bus rods up the posts.
 *
 * Each panel is drawn as the single panel is, turned landscape: a black
 * anodised frame, a glass front, the green culture above a band of mud. Warm
 * light from the service cavity shows in the gaps, and the oak is fumed dark
 * so the lit grid is what reads.
 *
 * An illustration of a design: sizes come from MONOLITH in build-calendar.ts,
 * the tube route from the serpentine order of the panels. Nothing is built.
 */
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FirstFrames, Studio, tuneRenderer, useOwned, useReducedMotion } from '@/components/Model/SceneKit';
import { makeMaterial, pictureField, probeTier, type Tier } from '@/lib/three/materials';
import { MONOLITH, envelopeOf } from '@/lib/twin/build-calendar';
import type { CalendarPanel } from '@/lib/twin/spec';
import { seasonMarks } from '@/data/seasonMarks';
import { waterFor, type Water } from '@/lib/twin/water';

const S = 0.002; // mm to scene units
const BLUE = '#1D4ED8';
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
/** The panel's own frame, and how its window divides: culture above, mud below, as in the single panel. */
const WALL = 8;
const WIN_W = M.mm.w - 2 * WALL;
const WIN_H = M.mm.h - 2 * WALL;
const MUD_H = Math.round(WIN_H * 0.3);
const CULT_H = WIN_H - MUD_H;
const FUMED = '#4a3b31';
/** The stand: welded black steel box section, as tall and as deep as the drawn plinth. */
const LEG = 50;
const STAND_H = M.plinth.hMm;
const FOOT_D = M.plinth.dMm;
const SHELF_Y = 150;
const VESSEL = { r: 85, h: 300 };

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
  // Up from the culture vessel on the stand's shelf, under the sill, to the first groove.
  const top = SHELF_Y + VESSEL.h;
  pts.push(new THREE.Vector3(-45, top - 60, 0), new THREE.Vector3(-45, top + 70, 0), new THREE.Vector3(-end * 0.55, M.plinth.hMm - 90, 0), new THREE.Vector3(-end + 10, M.plinth.hMm - 70, z - 40));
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

export interface StandingGridProps {
  panels: CalendarPanel[];
  /** Panel number of today's microseason: its light is on. */
  today: number;
  selected: number | null;
  onSelect: (n: number | null) => void;
  onReady?: () => void;
  active?: boolean;
}

/**
 * Draws each panel's water on the culture box from per-panel values
 * (aBright, aDeep, and aWater = density, level, pattern offset): deep near
 * the mud and bright near the top, paler and clearer when thin, a bright line
 * where the water meets the air, and the air gap above it lit from behind.
 * The upper left of the window is kept calm for the line drawing etched there.
 */
function waterShader(m: THREE.MeshStandardMaterial, clouds: THREE.Texture) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uClouds = { value: clouds };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aBright;\nattribute vec3 aDeep;\nattribute vec3 aWater;\nvarying vec3 vBright;\nvarying vec3 vDeep;\nvarying vec3 vWater;\nvarying vec2 vPanelUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBright = aBright;\nvDeep = aDeep;\nvWater = aWater;\nvPanelUv = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uClouds;\nvarying vec3 vBright;\nvarying vec3 vDeep;\nvarying vec3 vWater;\nvarying vec2 vPanelUv;')
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        float wy = vPanelUv.y;
        float dens = vWater.x;
        float lvl = vWater.y;
        float aa = max(fwidth(wy) * 1.5, 0.004);
        float inWater = 1.0 - smoothstep(lvl - aa, lvl + aa, wy);
        float t = clamp(wy / lvl, 0.0, 1.0);
        // Deep colour climbs higher the denser the culture.
        float sink = pow(1.0 - t, mix(2.6, 0.75, dens)) * mix(0.35, 1.0, dens);
        vec3 body = mix(vBright, vDeep, sink);
        // Thin water: paler and clearer, but still plainly the colour of its organism (rose, gold, brick), never grey.
        float lum = dot(vBright, vec3(0.2126, 0.7152, 0.0722));
        vec3 paleWater = mix(vec3(lum * 0.9 + 0.06), vBright, 0.72);
        body = mix(body, paleWater, (1.0 - dens) * 0.6);
        // Light falls in from the top: every window is a little brighter under its surface.
        body *= mix(0.62, 1.0, t);
        // Clumps of cells show more in a dense culture; quiet in the upper left.
        float cl = texture2D(uClouds, vPanelUv * vec2(1.0, 0.62) + vec2(vWater.z, vWater.z * 0.37)).r;
        float calm = 1.0 - 0.75 * (1.0 - smoothstep(0.25, 0.5, vPanelUv.x)) * smoothstep(0.4, 0.75, t);
        body *= 1.0 + (cl - 0.75) * 2.0 * mix(0.3, 0.45, dens) * calm;
        // Where the water meets the air: a thin bright line just under the surface.
        float meniscus = smoothstep(lvl - 0.05, lvl - aa, wy) * inWater;
        body += meniscus * 0.12 * vec3(1.0, 0.98, 0.9);
        vec3 air = vec3(0.13, 0.12, 0.10);
        diffuseColor.rgb = mix(air, body, inWater);
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        // Light from the cavity behind: through the empty air gap, and through thin water.
        totalEmissiveRadiance += mix(vec3(0.09, 0.07, 0.045), body * 0.1 * (1.0 - dens), inWater);
        `
      );
  };
  m.customProgramCacheKey = () => 'standing-water-2';
}

/**
 * Bubbles for the whole object in one draw: each panel gets a share of
 * PER_PANEL by its `bubbles` value, rising from the mud to its water line,
 * faster when busier. They rise in the right part of the window so the upper
 * left stays clear. Still under reduced motion, fewer on the low tier.
 */
function Bubbles({ panels, waters, tier, still }: { panels: CalendarPanel[]; waters: Water[]; tier: Tier; still: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const perPanel = tier === 'high' ? 8 : 3;
  const b = useMemo(() => {
    const rows: number[][] = [];
    panels.forEach((p, i) => {
      const w = waters[i];
      const k = Math.round(w.bubbles * perPanel);
      const [x, y, z] = panelCentre(p);
      const out = Math.sign(z);
      const bottom = y + MUD_H / 2 - CULT_H / 2;
      const rise = w.level * CULT_H;
      for (let j = 0; j < k; j++) {
        const h = (Math.sin((i + 1) * 12.9898 + (j + 1) * 78.233) * 43758.5453) % 1;
        const r = Math.abs(h);
        const u = 0.44 + 0.5 * ((j + 0.5) / Math.max(k, 1)) + (r - 0.5) * 0.06;
        rows.push([x + out * (-WIN_W / 2 + u * WIN_W), bottom + 4, rise - 9, z + out * (M.mm.d / 2 - 10), 10 + 36 * w.bubbles * (0.7 + 0.6 * r), r, 2.6 + 2.2 * r]);
      }
    });
    // x, y0, rise, z, speed mm/s, phase, radius
    return { n: rows.length, data: Float32Array.from(rows.flat()) };
  }, [panels, waters, perPanel]);
  const geo = useOwned(() => new THREE.SphereGeometry(1, 8, 6), []);
  const mat = useOwned(() => new THREE.MeshStandardMaterial({ color: '#eef5e6', emissive: '#ffffff', emissiveIntensity: 0.22, roughness: 0.15, transparent: true, opacity: 0.8, depthWrite: false }), []);
  const done = useRef(false);
  useEffect(() => {
    done.current = false;
  }, [b, still]);
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m || done.current) return;
    const t = still ? 0 : clock.getElapsedTime();
    const a = m.instanceMatrix.array as Float32Array;
    const d = b.data;
    for (let i = 0; i < b.n; i++) {
      const o = i * 7;
      const f = (d[o + 5] + (t * d[o + 4]) / d[o + 2]) % 1;
      // Small at the source, full size on the way up, gone at the surface.
      const s = d[o + 6] * Math.min(1, f * 6) * Math.min(1, (1 - f) * 10);
      const e = i * 16;
      a[e] = s;
      a[e + 5] = s;
      a[e + 10] = s;
      a[e + 12] = d[o] + Math.sin(t * 2.1 + d[o + 5] * 40) * 1.6;
      a[e + 13] = d[o + 1] + f * d[o + 2];
      a[e + 14] = d[o + 3];
      a[e + 15] = 1;
    }
    m.instanceMatrix.needsUpdate = true;
    if (still) done.current = true;
  });
  if (!b.n) return null;
  return <instancedMesh key={b.n} ref={mesh} args={[geo, mat, b.n]} frustumCulled={false} renderOrder={1} />;
}

/** The 72 line drawings on one sheet, nine across and eight down, each with a faint shadow so it reads on pale water and on dark. */
const ATLAS = { cols: 9, rows: 8 };
function marksAtlas(cell: number): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = ATLAS.cols * cell;
  c.height = ATLAS.rows * cell;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    seasonMarks.forEach((m, i) => {
      const k = cell / 48;
      ctx.setTransform(k, 0, 0, k, (i % ATLAS.cols) * cell, Math.floor(i / ATLAS.cols) * cell);
      const paths = m.paths.map((d) => new Path2D(d));
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.lineWidth = 4.6;
      paths.forEach((path) => ctx.stroke(path));
      ctx.strokeStyle = 'rgba(255, 253, 244, 0.96)';
      ctx.lineWidth = 2.2;
      paths.forEach((path) => ctx.stroke(path));
    });
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** How large a panel's drawing is, and where it sits: the upper left of the window, clear of the bubbles. */
const ETCH = 42;
const ETCH_INSET = 7;

/**
 * Each panel's own line drawing, etched on its glass: one drawing for every
 * microseason (src/data/seasonMarks.ts), all 72 in a single draw from one sheet.
 */
function Etchings({ panels, tier }: { panels: CalendarPanel[]; tier: Tier }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const atlas = useOwned(() => marksAtlas(tier === 'low' ? 64 : 112), [tier]);
  const mat = useOwned(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uAtlas: { value: atlas } },
        transparent: true,
        depthWrite: false,
        vertexShader: /* glsl */ `
          attribute vec2 aCell;
          varying vec2 vUv;
          void main() {
            vUv = (uv + aCell) / vec2(${ATLAS.cols}.0, ${ATLAS.rows}.0);
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uAtlas;
          varying vec2 vUv;
          void main() {
            vec4 c = texture2D(uAtlas, vUv);
            if (c.a < 0.02) discard;
            gl_FragColor = vec4(c.rgb, c.a * 0.9);
          }`,
      }),
    [atlas]
  );
  const geo = useOwned(() => {
    const g = new THREE.PlaneGeometry(ETCH, ETCH);
    const cells = new Float32Array(panels.length * 2);
    panels.forEach((p, i) => {
      const at = Math.max(0, Math.min(seasonMarks.length - 1, p.microseasonId - 1));
      cells.set([at % ATLAS.cols, ATLAS.rows - 1 - Math.floor(at / ATLAS.cols)], i * 2);
    });
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2));
    return g;
  }, [panels]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    panels.forEach((p, i) => {
      const [x, y, z] = panelCentre(p);
      o.position.set(x, y, z);
      o.rotation.set(0, z > 0 ? 0 : Math.PI, 0);
      // Along the panel's own axes, so the drawing is upper left on both faces.
      o.translateX(-WIN_W / 2 + ETCH_INSET + ETCH / 2);
      o.translateY(WIN_H / 2 - ETCH_INSET - ETCH / 2);
      o.translateZ(M.mm.d / 2 - 2.4);
      o.updateMatrix();
      mesh.current?.setMatrixAt(i, o.matrix);
    });
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, [panels]);
  // Never in the way of a click on the panel behind it.
  return <instancedMesh ref={mesh} args={[geo, mat, panels.length]} renderOrder={3} raycast={() => null} frustumCulled={false} />;
}

function Panels({ panels, today, selected, onSelect, tier, still }: StandingGridProps & { tier: Tier; still: boolean }) {
  const housings = useRef<THREE.InstancedMesh>(null);
  const cultures = useRef<THREE.InstancedMesh>(null);
  const muds = useRef<THREE.InstancedMesh>(null);
  const glasses = useRef<THREE.InstancedMesh>(null);
  const hover = useRef<number | null>(null);
  const frame = useOwned(() => makeMaterial('anodised', tier, { repeat: [1 / 60, 1 / 60] }), [tier]);
  const mud = useOwned(() => makeMaterial('mud', tier), [tier]);
  const glass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.12;
    m.side = THREE.FrontSide;
    // Less of the room mirrored in the fronts, so the water behind them keeps its colour.
    m.envMapIntensity = 0.7;
    return m;
  }, [tier]);
  // The single panel's culture picture (clouds, clumps of cells) as light and dark only,
  // so each panel's own water gives the colour. Stored as plain values (0.5 to 1), not colour.
  const clouds = useOwned(() => {
    const src = pictureField('culture');
    const out = new Uint8Array(src.length);
    let top = 1;
    for (let i = 0; i < src.length; i += 4) top = Math.max(top, 0.3 * src[i] + 0.6 * src[i + 1] + 0.1 * src[i + 2]);
    for (let i = 0; i < src.length; i += 4) {
      const v = Math.round(255 * (0.5 + 0.5 * ((0.3 * src[i] + 0.6 * src[i + 1] + 0.1 * src[i + 2]) / top)));
      out[i] = out[i + 1] = out[i + 2] = v;
      out[i + 3] = 255;
    }
    const side = Math.round(Math.sqrt(src.length / 4));
    const t = new THREE.DataTexture(out, side, side, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }, []);
  // Opaque here: seventy-two blended boxes would have to be sorted every frame.
  // Each panel's water (waterFor) is drawn in the shader from three per-panel values.
  const culture = useOwned(() => {
    const m = makeMaterial('culture', tier, { colour: '#ffffff' });
    m.transparent = false;
    m.opacity = 1;
    m.depthWrite = true;
    m.envMapIntensity = 0.35;
    waterShader(m, clouds);
    return m;
  }, [tier, clouds]);
  const waters = useMemo(() => panels.map((p) => waterFor(p.microseasonId)), [panels]);
  const cultureGeo = useOwned(() => {
    const g = new THREE.BoxGeometry(WIN_W, CULT_H, 30);
    const bright = new Float32Array(panels.length * 3);
    const deep = new Float32Array(panels.length * 3);
    const water = new Float32Array(panels.length * 3);
    const c = new THREE.Color();
    waters.forEach((w, i) => {
      c.set(w.colour).toArray(bright, i * 3);
      c.set(w.deep).toArray(deep, i * 3);
      water.set([w.density, w.level, (i * 0.618) % 1], i * 3);
    });
    g.setAttribute('aBright', new THREE.InstancedBufferAttribute(bright, 3));
    g.setAttribute('aDeep', new THREE.InstancedBufferAttribute(deep, 3));
    g.setAttribute('aWater', new THREE.InstancedBufferAttribute(water, 3));
    return g;
  }, [waters]);
  const housingGeo = useMemo(() => frameGeometry(M.mm.w, M.mm.h, WALL, M.mm.d), []);
  const mark = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    panels.forEach((p, i) => {
      const [x, y, z] = panelCentre(p);
      const out = Math.sign(z);
      o.rotation.set(0, out > 0 ? 0 : Math.PI, 0);
      o.position.set(x, y, z);
      o.updateMatrix();
      housings.current?.setMatrixAt(i, o.matrix);
      o.position.set(x, y + MUD_H / 2, z + out * (M.mm.d / 2 - 27));
      o.updateMatrix();
      cultures.current?.setMatrixAt(i, o.matrix);
      o.position.set(x, y - CULT_H / 2, z + out * (M.mm.d / 2 - 27));
      o.updateMatrix();
      muds.current?.setMatrixAt(i, o.matrix);
      o.position.set(x, y, z + out * (M.mm.d / 2 - 5));
      o.updateMatrix();
      glasses.current?.setMatrixAt(i, o.matrix);
    });
    for (const m of [housings.current, cultures.current, muds.current, glasses.current]) if (m) m.instanceMatrix.needsUpdate = true;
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
      <instancedMesh ref={housings} args={[housingGeo, frame, panels.length]} castShadow receiveShadow {...pick} />
      <instancedMesh ref={cultures} args={[cultureGeo, culture, panels.length]} {...pick} />
      <Bubbles panels={panels} waters={waters} tier={tier} still={still} />
      <instancedMesh ref={muds} args={[undefined, mud, panels.length]} {...pick}>
        <boxGeometry args={[WIN_W, MUD_H, 30]} />
      </instancedMesh>
      <instancedMesh ref={glasses} args={[undefined, glass, panels.length]} renderOrder={2}>
        <boxGeometry args={[WIN_W, WIN_H, 4]} />
      </instancedMesh>
      <Etchings panels={panels} tier={tier} />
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
          <lineBasicMaterial color={BLUE} />
        </lineSegments>
        <mesh position={[0, 0, M.mm.d / 2 + 1]}>
          <planeGeometry args={[M.mm.w + 6, M.mm.h + 6]} />
          <meshBasicMaterial color={BLUE} transparent opacity={0.18} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function Carcass({ tier }: { tier: Tier }) {
  // Fumed oak: one dark colour, the grain kept only as relief, so the timber stays quiet.
  const fumed = (colour: string, repeat: [number, number]) => {
    const m = makeMaterial('oak', tier, { repeat, colour });
    m.map = null;
    m.roughnessMap = null;
    m.roughness = 0.78;
    m.bumpScale = 0.35;
    return m;
  };
  const oak = useOwned(() => fumed(FUMED, [2, 6]), [tier]);
  const oakUp = useOwned(() => fumed('#57463a', [1, 8]), [tier]);
  const black = useOwned(() => makeMaterial('anodised', tier, { repeat: [2, 2] }), [tier]);
  const vesselGlass = useOwned(() => {
    const m = makeMaterial('glass', tier);
    m.opacity = 0.28;
    return m;
  }, [tier]);
  const liquid = useOwned(() => {
    const m = makeMaterial('culture', tier, { colour: '#5a9433' });
    m.transparent = false;
    m.opacity = 1;
    m.depthWrite = true;
    return m;
  }, [tier]);
  // The service cavity's warm light, seen through the gaps between panels.
  const glow = useOwned(() => new THREE.MeshStandardMaterial({ color: '#3a2a1c', emissive: '#ffb469', emissiveIntensity: 1.15, roughness: 1 }), []);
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
      {/* The stand: an inverted T at each end, a carrier rail under each face, one low stretcher. */}
      {[-1, 1].flatMap((sx) => {
        const x = sx * (W / 2 - LEG / 2);
        return [
          box(`foot${sx}`, [LEG, LEG, FOOT_D], [x, 12 + LEG / 2, 0], black),
          box(`leg${sx}`, [LEG, STAND_H - 12 - LEG, LEG * 1.6], [x, 12 + LEG + (STAND_H - 12 - LEG) / 2, 0], black),
          ...[-1, 1].map((sz) => (
            <mesh key={`pad${sx}${sz}`} position={[x, 6, sz * (FOOT_D / 2 - 30)]} material={steel} castShadow>
              <cylinderGeometry args={[22, 26, 12, 20]} />
            </mesh>
          )),
        ];
      })}
      {[-1, 1].map((sz) => box(`rail${sz}`, [W - 2 * LEG, LEG, LEG * 0.8], [0, STAND_H - LEG / 2, sz * (BLOCK_D / 2 - LEG * 0.4)], black))}
      {box('stretcher', [W - 2 * LEG, LEG, LEG * 0.8], [0, SHELF_Y - 40, 0], black)}
      {/* What the plinth hid: the culture vessel and the pump, on a slim shelf. */}
      {box('shelf', [520, 8, 240], [0, SHELF_Y - 4 - 8, 0], black)}
      <mesh position={[0, SHELF_Y - 8 + VESSEL.h * 0.36, 0]} material={liquid}>
        <cylinderGeometry args={[VESSEL.r - 5, VESSEL.r - 5, VESSEL.h * 0.72, 32]} />
      </mesh>
      <mesh position={[0, SHELF_Y - 8 + VESSEL.h / 2, 0]} material={vesselGlass} renderOrder={2} castShadow>
        <cylinderGeometry args={[VESSEL.r, VESSEL.r, VESSEL.h, 32]} />
      </mesh>
      {box('lid', [VESSEL.r * 2 + 10, 10, VESSEL.r * 2 + 10], [0, SHELF_Y - 8 + VESSEL.h + 5, 0], steel)}
      {box('pump', [110, 80, 90], [170, SHELF_Y - 8 + 40, 0], black)}
      <mesh position={[170, SHELF_Y - 8 + 40, 55]} rotation={[Math.PI / 2, 0, 0]} material={steel} castShadow>
        <cylinderGeometry args={[30, 30, 22, 24]} />
      </mesh>
      {box('sill', [W, sec, BLOCK_D], [0, y0 + sec / 2, 0], oak)}
      {box('head', [W, sec, BLOCK_D], [0, y0 + BLOCK_H - sec / 2, 0], oak)}
      {box('postL', [sec, INNER_H, BLOCK_D], [-W / 2 + sec / 2, y0 + sec + INNER_H / 2, 0], oakUp)}
      {box('postR', [sec, INNER_H, BLOCK_D], [W / 2 - sec / 2, y0 + sec + INNER_H / 2, 0], oakUp)}
      {/* Set back behind the panels, so the gaps between them read as grooves. */}
      {box('core', [INNER_W, INNER_H, BLOCK_D - 50], [0, y0 + sec + INNER_H / 2, 0], glow)}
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

export default function StandingGrid(props: StandingGridProps) {
  const tier = useMemo(() => probeTier(), []);
  const still = useReducedMotion();
  const mid = (ENV.hMm / 2) * S;
  // Open on the face that holds today's panel.
  const side = props.panels[props.today - 1]?.face === 'B' ? -1 : 1;
  return (
    <Canvas
      shadows
      frameloop={props.active === false ? 'never' : 'always'}
      camera={{ position: [2.1, mid + 0.75, 7.9], fov: 27, near: 0.1, far: 80 }}
      dpr={tier === 'high' ? [1, 2] : 1}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => tuneRenderer(gl)}
      onPointerMissed={() => props.onSelect(null)}
    >
      <Studio tier={tier} floorY={0} reach={5} />
      {props.onReady && <FirstFrames onReady={props.onReady} />}
      <group scale={S} rotation={[0, side < 0 ? Math.PI : 0, 0]}>
        <Carcass tier={tier} />
        <Panels {...props} tier={tier} still={still} />
        <Loop tier={tier} still={still} />
        <group rotation={[0, Math.PI, 0]}>
          <Loop tier={tier} still={still} />
        </group>
      </group>
      <OrbitControls target={[0, mid, 0]} enablePan={false} enableDamping minDistance={3} maxDistance={14} maxPolarAngle={Math.PI * 0.52} />
    </Canvas>
  );
}
