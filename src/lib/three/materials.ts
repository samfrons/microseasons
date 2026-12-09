/**
 * Materials for the models of the object: oak, glass, acrylic, felt, cloth,
 * silicone, metal, liquids. Every texture is generated in the browser from a
 * seed, so a model costs no image downloads and looks the same on every
 * visit. Glass and acrylic are alpha-blended with a clearcoat instead of
 * transmissive: a transmissive surface hides every other see-through surface
 * behind it, and this object is layers of them.
 */
import * as THREE from 'three';

export type Tier = 'low' | 'high';

export type Surface =
  | 'oak'
  | 'glass'
  | 'acrylic'
  | 'silicone'
  | 'felt'
  | 'cloth'
  | 'membrane'
  | 'nylon'
  | 'pvdf'
  | 'butyl'
  | 'titanium'
  | 'copper'
  | 'steel'
  | 'anodised'
  | 'brass'
  | 'film'
  | 'mud'
  | 'pcb'
  | 'led'
  | 'culture'
  | 'anolyte'
  | 'water';

const SIZE = 256;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tileable value noise, 0..1. */
export function noise(size: number, xCells: number, yCells: number, seed: number): Float32Array {
  const r = rng(seed);
  const grid = new Float32Array(xCells * yCells);
  for (let i = 0; i < grid.length; i++) grid[i] = r();
  const out = new Float32Array(size * size);
  const s = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) {
    const gy = (y / size) * yCells;
    const y0 = Math.floor(gy) % yCells;
    const y1 = (y0 + 1) % yCells;
    const fy = s(gy - Math.floor(gy));
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * xCells;
      const x0 = Math.floor(gx) % xCells;
      const x1 = (x0 + 1) % xCells;
      const fx = s(gx - Math.floor(gx));
      const a = grid[y0 * xCells + x0] * (1 - fx) + grid[y0 * xCells + x1] * fx;
      const b = grid[y1 * xCells + x0] * (1 - fx) + grid[y1 * xCells + x1] * fx;
      out[y * size + x] = a * (1 - fy) + b * fy;
    }
  }
  return out;
}

/** Height fields, 0..1, by name. Pure, so they can be tested without a canvas. */
export function heightField(kind: 'oak' | 'felt' | 'cloth' | 'brushed' | 'grain', size = SIZE): Float32Array {
  const out = new Float32Array(size * size);
  if (kind === 'oak') {
    // Long grain along x: stretched noise, plus fine pores and a few darker rays.
    const a = noise(size, 3, 28, 11);
    const b = noise(size, 6, 96, 12);
    const c = noise(size, 48, 128, 13);
    for (let i = 0; i < out.length; i++) out[i] = Math.min(1, Math.max(0, 0.5 * a[i] + 0.32 * b[i] + 0.18 * c[i]));
  } else if (kind === 'felt') {
    const r = rng(21);
    // Short fibres laid at random angles.
    for (let n = 0; n < 2600; n++) {
      let x = r() * size;
      let y = r() * size;
      const ang = r() * Math.PI * 2;
      const len = 6 + r() * 18;
      const v = 0.35 + r() * 0.65;
      for (let k = 0; k < len; k++) {
        const xi = ((Math.floor(x) % size) + size) % size;
        const yi = ((Math.floor(y) % size) + size) % size;
        out[yi * size + xi] = Math.max(out[yi * size + xi], v);
        x += Math.cos(ang);
        y += Math.sin(ang);
      }
    }
  } else if (kind === 'cloth') {
    // Plain weave: over and under, 32 threads a tile.
    const n = 32;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x / size) * n;
        const v = (y / size) * n;
        const over = (Math.floor(u) + Math.floor(v)) % 2 === 0;
        const fu = Math.sin((u % 1) * Math.PI);
        const fv = Math.sin((v % 1) * Math.PI);
        out[y * size + x] = over ? 0.45 + 0.55 * fu * (0.6 + 0.4 * fv) : 0.2 + 0.5 * fv * (0.6 + 0.4 * fu);
      }
  } else if (kind === 'brushed') {
    const a = noise(size, 2, 128, 31);
    const b = noise(size, 4, 256, 32);
    for (let i = 0; i < out.length; i++) out[i] = 0.6 * a[i] + 0.4 * b[i];
  } else {
    const a = noise(size, 64, 64, 41);
    const b = noise(size, 128, 128, 42);
    for (let i = 0; i < out.length; i++) out[i] = 0.5 * a[i] + 0.5 * b[i];
  }
  return out;
}

const cache = new Map<string, THREE.DataTexture>();

function texture(key: string, build: () => Uint8Array<ArrayBuffer>, srgb: boolean): THREE.DataTexture {
  const hit = cache.get(key);
  if (hit) return hit;
  const t = new THREE.DataTexture(build(), SIZE, SIZE, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  cache.set(key, t);
  return t;
}

function gray(kind: Parameters<typeof heightField>[0], lo = 0, hi = 1) {
  return texture(`g:${kind}:${lo}:${hi}`, () => {
    const h = heightField(kind);
    const d = new Uint8Array(SIZE * SIZE * 4);
    for (let i = 0; i < h.length; i++) {
      const v = Math.round(255 * (lo + (hi - lo) * h[i]));
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
      d[i * 4 + 3] = 255;
    }
    return d;
  }, false);
}

/** Oiled oak: a warm base with darker grain. */
function oakColour() {
  return texture('c:oak', () => {
    const h = heightField('oak');
    const d = new Uint8Array(SIZE * SIZE * 4);
    const light = [208, 168, 118];
    const dark = [160, 116, 72];
    for (let i = 0; i < h.length; i++) {
      const t = Math.pow(h[i], 1.4);
      for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.round(dark[c] + (light[c] - dark[c]) * t);
      d[i * 4 + 3] = 255;
    }
    return d;
  }, true);
}

/**
 * Pictures, not tiles: the mud as strata with burrows, the water as a cloudy
 * green culture with clumps of cells. Colour per pixel, 0..255, for a 256 square.
 * Drawn the way the panels in the hall are drawn; an illustration.
 */
export function pictureField(kind: 'mud' | 'culture', size = SIZE): Uint8Array<ArrayBuffer> {
  const d = new Uint8Array(size * size * 4);
  const a = noise(size, 5, 5, 61);
  const b = noise(size, 14, 14, 62);
  const c = noise(size, 90, 90, 63);
  const r = rng(kind === 'mud' ? 71 : 72);
  // Clumps of cells, or burrows: a few hundred soft dots.
  const dots = Array.from({ length: kind === 'mud' ? 0 : 420 }, () => ({ x: r() * size, y: r() * size, rad: 0.8 + r() * 2.6, v: 0.35 + r() * 0.5 }));
  const spot = new Float32Array(size * size);
  for (const p of dots) {
    const R = Math.ceil(p.rad);
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        const q = Math.hypot(dx, dy) / p.rad;
        if (q > 1) continue;
        const i = (((Math.round(p.y) + dy + size) % size) * size + ((Math.round(p.x) + dx + size) % size));
        spot[i] = Math.max(spot[i], p.v * (1 - q * q));
      }
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      // Row 0 of a DataTexture is the bottom of the face.
      const up = y / (size - 1);
      let col: [number, number, number];
      if (kind === 'mud') {
        const depth = 1 - up;
        const band = 0.5 + 0.5 * Math.sin((depth * 7 + a[i] * 1.6) * Math.PI * 2);
        const burrow = Math.abs(b[i] - 0.5) < 0.018 ? 0.45 : 1;
        const k = (0.62 + 0.45 * band) * burrow * (0.92 + 0.16 * c[i]);
        const top = Math.max(0, (up - 0.95) / 0.05);
        col = [(42 + 62 * (1 - depth * 0.7)) * k * (1 - top * 0.4), (30 + 42 * (1 - depth * 0.7)) * k + top * 34, (20 + 24 * (1 - depth * 0.7)) * k];
      } else {
        const cloud = 0.6 * a[i] + 0.4 * b[i];
        const through = Math.exp(-2.6 * (0.35 + cloud) * (1.1 - 0.4 * up));
        const k = Math.min(1, through * 2.1);
        const s = spot[i];
        col = [(8 + 96 * k) * (1 - 0.55 * s), (30 + 150 * k) * (1 - 0.4 * s), (10 + 46 * k) * (1 - 0.6 * s)];
        if (up < 0.04) col = col.map((v) => v * (0.55 + 11 * up)) as [number, number, number];
      }
      d[i * 4] = Math.min(255, col[0]);
      d[i * 4 + 1] = Math.min(255, col[1]);
      d[i * 4 + 2] = Math.min(255, col[2]);
      d[i * 4 + 3] = 255;
    }
  return d;
}

function picture(kind: 'mud' | 'culture') {
  const t = texture(`p:${kind}`, () => pictureField(kind), true);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** A texture whose tile covers `mm` of the object, for geometry whose UVs are in millimetres. */
function tiled(t: THREE.DataTexture, repeatX: number, repeatY: number): THREE.DataTexture {
  const key = `${t.uuid}:${repeatX}:${repeatY}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = t.clone();
  c.repeat.set(repeatX, repeatY);
  c.needsUpdate = true;
  cache.set(key, c);
  return c;
}

export interface MaterialOptions {
  /** Texture repeats across the UV square. Extruded parts have UVs in mm, so pass 1/mm-per-tile. */
  repeat?: [number, number];
  colour?: string;
}

/** A new material for a surface. Callers own it (opacity and emissive are animated per part). */
export function makeMaterial(surface: Surface, tier: Tier, o: MaterialOptions = {}): THREE.MeshStandardMaterial {
  const hi = tier === 'high';
  const [rx, ry] = o.repeat ?? [1, 1];
  const P = (p: THREE.MeshPhysicalMaterialParameters) => (hi ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(stripPhysical(p)));
  switch (surface) {
    case 'oak':
      return P({ color: o.colour ?? '#ffffff', map: tiled(oakColour(), rx, ry), bumpMap: tiled(gray('oak'), rx, ry), bumpScale: 0.6, roughnessMap: tiled(gray('oak', 0.75, 1), rx, ry), roughness: 0.62, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.7 });
    case 'glass':
      return P({ color: '#d5e8e2', transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.52, reflectivity: 0.6, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
    case 'acrylic':
      return P({ color: '#e3eef2', transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.06, ior: 1.49, envMapIntensity: 1.3, depthWrite: false, side: THREE.DoubleSide });
    case 'silicone':
      return P({ color: '#d8d6cf', roughness: 0.7, metalness: 0, sheen: 0.4, sheenRoughness: 0.7, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 0.5 });
    case 'felt':
      return P({ color: '#1b1c1f', roughness: 1, metalness: 0, bumpMap: tiled(gray('felt'), rx * 2, ry * 2), bumpScale: 1.2, sheen: 0.5, sheenRoughness: 0.9, sheenColor: new THREE.Color('#5b6068'), specularIntensity: 0.4, envMapIntensity: 0.35 });
    case 'cloth':
      return P({ color: '#26272b', roughness: 0.9, metalness: 0.05, bumpMap: tiled(gray('cloth'), rx * 3, ry * 3), bumpScale: 0.8, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#8a8f98'), envMapIntensity: 0.5 });
    case 'membrane':
      return P({ color: '#e6dcae', transparent: true, opacity: 0.62, roughness: 0.22, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.2, ior: 1.36, envMapIntensity: 1.1, depthWrite: false, side: THREE.DoubleSide });
    case 'nylon':
      return P({ color: '#ebe6d8', roughness: 0.45, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.4, envMapIntensity: 0.6 });
    case 'pvdf':
      return P({ color: '#f1efe7', roughness: 0.4, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 0.7 });
    case 'butyl':
      return P({ color: '#2a2a2d', roughness: 0.85, metalness: 0, envMapIntensity: 0.4 });
    case 'titanium':
      return P({ color: '#9a9ca1', roughness: 0.38, metalness: 1, bumpMap: tiled(gray('grain'), rx, ry), bumpScale: 0.15, envMapIntensity: 1.3 });
    case 'copper':
      return P({ color: '#c47a45', roughness: 0.28, metalness: 1, envMapIntensity: 1.4 });
    case 'steel':
      return P({ color: '#c9ccd0', roughness: 0.32, metalness: 1, bumpMap: tiled(gray('brushed'), rx, ry), bumpScale: 0.12, anisotropy: 0.4, envMapIntensity: 1.4 });
    case 'anodised':
      return P({ color: '#17181a', roughness: 0.42, metalness: 0.85, bumpMap: tiled(gray('brushed'), rx, ry), bumpScale: 0.08, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 1.1 });
    case 'brass':
      return P({ color: '#c9a558', roughness: 0.3, metalness: 1, envMapIntensity: 1.3 });
    case 'film':
      return P({ color: '#eef2ff', transparent: true, opacity: 0.05, roughness: 0.35, metalness: 0, envMapIntensity: 0.8, depthWrite: false, side: THREE.DoubleSide });
    case 'mud':
      return P({ color: '#ffffff', map: picture('mud'), bumpMap: tiled(gray('grain'), 3, 2), bumpScale: 0.5, roughness: 0.95, metalness: 0, envMapIntensity: 0.25 });
    case 'pcb':
      return P({ color: '#1d3b2e', roughness: 0.5, metalness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.3, envMapIntensity: 0.7 });
    case 'led':
      return P({ color: '#f6f1e4', roughness: 0.4, metalness: 0, emissive: new THREE.Color('#ffd9a0'), emissiveIntensity: 0 });
    case 'culture':
      // A dense culture is nearly opaque over a 32 mm light path.
      return P({ color: o.colour ?? '#ffffff', map: o.colour ? null : picture('culture'), emissiveMap: o.colour ? null : picture('culture'), emissive: new THREE.Color(o.colour ? '#000000' : '#ffffff'), emissiveIntensity: 0, transparent: true, opacity: 0.94, roughness: 0.25, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.6, depthWrite: false });
    case 'anolyte':
      return P({ color: '#6a5b43', transparent: true, opacity: 0.72, roughness: 0.3, metalness: 0, envMapIntensity: 0.5, depthWrite: false });
    case 'water':
      return P({ color: '#cfe4ee', transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0, clearcoat: 0.6, envMapIntensity: 1.2, depthWrite: false });
  }
}

const PHYSICAL_ONLY = ['clearcoat', 'clearcoatRoughness', 'sheen', 'sheenRoughness', 'sheenColor', 'ior', 'reflectivity', 'specularIntensity', 'anisotropy'] as const;

function stripPhysical(p: THREE.MeshPhysicalMaterialParameters): THREE.MeshStandardMaterialParameters {
  const out: Record<string, unknown> = { ...p };
  for (const k of PHYSICAL_ONLY) delete out[k];
  return out as THREE.MeshStandardMaterialParameters;
}

export interface DeviceHint {
  renderer: string;
  cores: number;
  memoryGb: number;
  phone: boolean;
}

/** Low for software renderers, phones and small machines; high otherwise. */
export function tierFor(d: DeviceHint): Tier {
  if (/swiftshader|llvmpipe|software|basic render/i.test(d.renderer)) return 'low';
  if (d.phone) return 'low';
  if (d.cores > 0 && d.cores <= 4 && d.memoryGb > 0 && d.memoryGb <= 4) return 'low';
  return 'high';
}

let probed: Tier | null = null;

export function probeTier(): Tier {
  if (probed) return probed;
  if (typeof window === 'undefined') return 'high';
  let renderer = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl2') as WebGL2RenderingContext | null;
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      renderer = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    renderer = 'software';
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  probed = tierFor({ renderer, cores: nav.hardwareConcurrency ?? 0, memoryGb: nav.deviceMemory ?? 0, phone: /iPhone|Android.+Mobile/i.test(nav.userAgent) });
  return probed;
}
