'use client';

/**
 * One place at five scales, each a picture you can handle: the satellite's
 * own pixels, the terrain under them, a slice through a mud cell, the
 * microbes' start-up curve, and the view down a microscope. The first two
 * are measured data; the curve is a model; the slice and the microscope view
 * are illustrations of what those instruments would show, and say so.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { RELIABILITY, modelVoltage, V_PLATEAU, type Place, type PlaceKey } from '@/lib/observatory';
import { SCALES, areas, daysToPlateau, elevationAt, startupVoltage, usableShare, type ScaleKey } from '@/lib/scales';

const ACID = '#dfff3d';
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

/** Bare ground to full canopy. */
function green(ndvi: number): [number, number, number] {
  const t = Math.pow(clamp((ndvi - 0.1) / 0.72), 1.15);
  const stops: [number, number, number][] = [
    [26, 22, 17],
    [74, 64, 38],
    [84, 142, 48],
    [223, 255, 61],
  ];
  const x = t * 3;
  const i = Math.min(2, Math.floor(x));
  const f = x - i;
  return [0, 1, 2].map((k) => Math.round(stops[i][k] + (stops[i + 1][k] - stops[i][k]) * f)) as [number, number, number];
}

const GL_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uMode;
uniform float uA;
uniform float uB;
uniform float uSeed;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
vec2 voro(vec2 p) {
  vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    float d = length(g + vec2(hash(i + g), hash(i + g + 17.3)) - f);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
  }
  return vec2(d1, d2 - d1);
}
float capsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r;
}

// A slice through a cell, drawn the way an X-ray CT shows density: dense is bright.
vec3 tomography(vec2 uv) {
  vec2 p = uv * 2.0 - 1.0;
  float z = uA * 3.0 + uSeed;
  float r = length(p);
  float d = 0.03;
  float wall = smoothstep(0.012, 0.0, abs(r - 0.9)) + smoothstep(0.9, 0.905, r) * 0.0;
  if (r < 0.9) {
    // Mud line across the slice, tilted a little, moving with depth.
    float h = -0.12 + 0.10 * sin(p.x * 2.3 + z) + 0.08 * (noise(vec2(p.x * 3.0, z)) - 0.5);
    if (p.y < h) {
      vec2 q = p * 9.0 + vec2(z * 1.7, -z);
      vec2 v = voro(q);
      float grain = (0.50 + 0.28 * noise(q * 0.9 + 3.0) + 0.10 * (1.0 - v.x)) * (0.72 + 0.28 * smoothstep(0.0, 0.07, v.y));
      float pore = smoothstep(0.62, 0.70, fbm(p * 6.0 + z));
      vec2 t = p * vec2(6.0, 9.0) + z + 0.8 * vec2(fbm(p * 2.5 + z), fbm(p * 2.5 - z));
      float gallery = smoothstep(0.030, 0.012, abs(noise(t) - 0.5));
      d = mix(grain, 0.10, max(pore * 0.8, gallery));
      // Carbon felt anode: a band of fine fibres, lighter than pore water.
      float band = smoothstep(0.05, 0.03, abs(p.y - (h - 0.42)));
      float fibre = smoothstep(0.45, 0.5, noise(vec2(p.x * 60.0 + z * 9.0, p.y * 240.0)));
      d = mix(d, 0.30 + 0.35 * fibre, band * step(abs(p.x), 0.66));
    } else {
      // Culture: mostly water, a little denser where cells have settled.
      d = 0.16 + 0.05 * fbm(p * 5.0 + vec2(0.0, z)) + 0.10 * smoothstep(0.10, 0.0, p.y - h);
      float mesh = smoothstep(0.012, 0.004, abs(p.y - 0.42)) * step(abs(p.x), 0.66) * step(0.5, fract(p.x * 26.0));
      d = mix(d, 0.95, mesh);
    }
  }
  d = max(d, wall * 0.85);
  // What a scanner adds: rings, streaks from the metal, and grain.
  d += 0.007 * sin(r * 160.0) * step(r, 0.9);
  d += 0.05 * (hash(uv * uRes + uTime) - 0.5);
  d *= 1.0 - 0.25 * smoothstep(0.6, 1.3, r);
  vec3 c = vec3(d);
  // The slice currently read, as a thin acid line.
  c = mix(c, vec3(0.87, 1.0, 0.24), uB * smoothstep(0.004, 0.0, abs(uv.y - fract(uTime * 0.05))) * 0.6);
  return c;
}

// A field of view about 50 micrometres wide: rods on carbon fibres, round algal cells.
vec3 microscopy(vec2 uv) {
  vec2 p = uv * vec2(uRes.x / uRes.y, 1.0);
  float blur = 0.004 + abs(uA - 0.5) * 0.09;
  vec2 drift = vec2(uTime * 0.004, sin(uTime * 0.1) * 0.004);
  float rods = 0.0;
  float fibres = 0.0;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float ang = 0.5 + fk * 1.1 + uSeed;
    vec2 n = vec2(cos(ang), sin(ang));
    float off = 0.25 + fk * 0.27;
    float fd = abs(dot(p - 0.5, n) + off - 0.5);
    fibres = max(fibres, smoothstep(0.05 + blur, 0.05, fd));
    // Rods settle near the fibres.
    vec2 g = (p + drift * (1.0 + fk)) * (15.0 + fk * 4.0) + fk * 13.0 + uSeed;
    vec2 id = floor(g); vec2 f = fract(g) - 0.5;
    float a = hash(id) * 6.283 + 0.4 * sin(uTime * 0.6 + hash(id + 3.0) * 6.283);
    vec2 dir = vec2(cos(a), sin(a)) * 0.24;
    float near = smoothstep(0.24, 0.04, fd);
    float keep = step(1.0 - (0.18 + 0.75 * near), hash(id + 9.0));
    float dd = capsule(f, -dir, dir, 0.065);
    rods = max(rods, keep * smoothstep(blur * 16.0, 0.0, dd));
  }
  // Algal cells: round, with a bright wall.
  vec2 ag = (p + drift * 0.5) * 6.0 + uSeed * 2.0;
  vec2 aid = floor(ag); vec2 af = fract(ag) - 0.5;
  float ar = 0.22 + 0.14 * hash(aid + 5.0);
  float ad = length(af - (vec2(hash(aid + 1.0), hash(aid + 2.0)) - 0.5) * 0.4) - ar;
  float cellOn = step(0.55, hash(aid + 7.0));
  float cell = cellOn * smoothstep(blur * 6.0, 0.0, ad);
  float wall = cellOn * smoothstep(blur * 6.0 + 0.03, 0.0, abs(ad));
  float inner = cellOn * smoothstep(0.0, -0.1, ad) * (0.6 + 0.4 * noise(af * 14.0 + aid));
  vec3 c;
  if (uB < 0.5) {
    // Phase contrast: grey field, dark fibres, bright halos.
    c = vec3(0.42 + 0.06 * fbm(p * 3.0));
    c = mix(c, vec3(0.07), fibres * 0.92);
    c = mix(c, vec3(0.16), rods * 0.9);
    c += rods * smoothstep(0.0, 1.0, 1.0 - rods) * 0.5;
    c = mix(c, vec3(0.30, 0.36, 0.22), cell * 0.8);
    c += wall * 0.35;
  } else {
    // Fluorescence: black field; a DNA stain lights the rods, chlorophyll glows red by itself.
    c = vec3(0.006);
    c += fibres * vec3(0.02, 0.025, 0.03);
    c += rods * vec3(0.55, 1.0, 0.25);
    c += inner * vec3(1.0, 0.16, 0.10) + wall * vec3(0.25, 0.04, 0.03);
  }
  c += 0.035 * (hash(uv * uRes + uTime) - 0.5);
  vec2 v = uv - 0.5;
  c *= 1.0 - 1.5 * dot(v, v) * dot(v, v) * 4.0;
  return c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = uMode < 0.5 ? tomography(uv) : microscopy(uv);
  gl_FragColor = vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

function useGL(canvas: React.RefObject<HTMLCanvasElement>, on: boolean, u: { mode: number; a: number; b: number; seed: number }) {
  const uniforms = useRef(u);
  uniforms.current = u;
  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !on) return;
    const gl = cv.getContext('webgl', { antialias: false });
    if (!gl) return;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram() as WebGLProgram;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, GL_FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const t0 = performance.now();
    const frame = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(cv.clientWidth * dpr);
      const h = Math.round(cv.clientHeight * dpr);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      gl.viewport(0, 0, w, h);
      const c = uniforms.current;
      gl.uniform2f(U('uRes'), w, h);
      gl.uniform1f(U('uTime'), still ? 0 : (performance.now() - t0) / 1000);
      gl.uniform1f(U('uMode'), c.mode);
      gl.uniform1f(U('uA'), c.a);
      gl.uniform1f(U('uB'), c.b);
      gl.uniform1f(U('uSeed'), c.seed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [canvas, on]);
}

export default function Scales({ placeKey, place, ko, annotate }: { placeKey: PlaceKey; place: Place; ko: number; annotate?: (target: string) => React.ReactNode }) {
  const [scale, setScale] = useState<ScaleKey>('satellite');
  const [look, setLook] = useState(1);
  const [overlay, setOverlay] = useState(false);
  const [slice, setSlice] = useState(0.35);
  const [focus, setFocus] = useState(0.5);
  const [stain, setStain] = useState(true);
  const [temp, setTemp] = useState<number | null>(null);
  const [hover, setHover] = useState<{ u: number; v: number } | null>(null);
  const flat = useRef<HTMLCanvasElement>(null);
  const glc = useRef<HTMLCanvasElement>(null);
  const area = areas[placeKey];
  const span = place.spans[ko - 1];
  const meta = SCALES.find((s) => s.key === scale) as (typeof SCALES)[number];
  const isGL = scale === 'tomography' || scale === 'microscopy';
  const soilT = temp ?? span.soilT;

  useEffect(() => setTemp(null), [ko, placeKey]);
  useGL(glc, isGL, { mode: scale === 'microscopy' ? 1 : 0, a: scale === 'microscopy' ? focus : slice, b: scale === 'microscopy' ? (stain ? 1 : 0) : 1, seed: ko * 0.37 });

  const relief = useMemo(() => ({ lo: Math.min(...area.elev), hi: Math.max(...area.elev) }), [area]);

  // The three flat pictures: satellite pixels, terrain, start-up curve.
  useEffect(() => {
    const cv = flat.current;
    if (!cv || isGL) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const S = Math.round(cv.clientWidth * dpr);
    cv.width = S;
    cv.height = S;
    const g = cv.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#050505';
    g.fillRect(0, 0, S, S);
    const L = area.looks[look];
    const n = area.n;

    if (scale === 'satellite') {
      const c = Math.floor(S / n);
      const o = Math.floor((S - c * n) / 2);
      const gap = Math.max(1, Math.round(c * 0.1));
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const k = j * n + i;
          const r = L.rel[k];
          const x = o + i * c;
          const y = o + j * c;
          const w = c - gap;
          if (r === 0 || r === 1) {
            const [R, G, B] = green(L.ndvi[k] / 100);
            g.fillStyle = `rgb(${R},${G},${B})`;
            g.fillRect(x, y, w, w);
          } else if (r === 3 || r === 2) {
            // Cloud or snow: the satellite looked and the ground was hidden.
            g.fillStyle = r === 3 ? '#e4e4de' : '#ffffff';
            g.globalAlpha = 0.16 + 0.1 * ((i + j) % 2);
            g.fillRect(x, y, w, w);
            g.globalAlpha = 1;
          } else {
            g.strokeStyle = '#333';
            g.lineWidth = 1;
            g.strokeRect(x + 0.5, y + 0.5, w - 1, w - 1);
          }
        }
    } else if (scale === 'terrain') {
      const R = 420;
      const img = new ImageData(R, R);
      const range = Math.max(1, relief.hi - relief.lo);
      const step = [1, 2, 5, 10, 20, 50, 100].find((s) => range / s <= 16) ?? 100;
      const E = new Float32Array((R + 1) * (R + 1));
      for (let j = 0; j <= R; j++) for (let i = 0; i <= R; i++) E[j * (R + 1) + i] = elevationAt(area, i / R, j / R);
      for (let j = 0; j < R; j++)
        for (let i = 0; i < R; i++) {
          const e = E[j * (R + 1) + i];
          const ex = E[j * (R + 1) + i + 1];
          const ey = E[(j + 1) * (R + 1) + i];
          // Light from the north-west.
          const shade = clamp(0.5 + ((e - ex) + (e - ey)) * (9 / range) * 3, 0.08, 1);
          const t = (e - relief.lo) / range;
          let r = (14 + 70 * t) * (0.45 + 0.9 * shade);
          let gg = (15 + 72 * t) * (0.45 + 0.9 * shade);
          let b = (14 + 62 * t) * (0.45 + 0.9 * shade);
          if (overlay) {
            const k = Math.min(n - 1, Math.floor((j / R) * n)) * n + Math.min(n - 1, Math.floor((i / R) * n));
            if (L.rel[k] === 0 || L.rel[k] === 1) {
              const [cr, cg, cb] = green(L.ndvi[k] / 100);
              r = cr * (0.3 + 0.85 * shade);
              gg = cg * (0.3 + 0.85 * shade);
              b = cb * (0.3 + 0.85 * shade);
            }
          }
          const lv = Math.floor(e / step);
          const line = lv !== Math.floor(ex / step) || lv !== Math.floor(ey / step);
          if (line) {
            const index = Math.max(lv, Math.floor(ex / step), Math.floor(ey / step)) % 5 === 0;
            if (index) [r, gg, b] = [223, 255, 61];
            else [r, gg, b] = [r + 70, gg + 70, b + 64];
          }
          const o = (j * R + i) * 4;
          img.data[o] = r;
          img.data[o + 1] = gg;
          img.data[o + 2] = b;
          img.data[o + 3] = 255;
        }
      const off = document.createElement('canvas');
      off.width = off.height = R;
      (off.getContext('2d') as CanvasRenderingContext2D).putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(off, 0, 0, S, S);
    } else if (scale === 'kinetics') {
      const m = { l: 0.11 * S, r: 0.05 * S, t: 0.1 * S, b: 0.14 * S };
      const X = (d: number) => m.l + (d / 30) * (S - m.l - m.r);
      const Y = (v: number) => S - m.b - (v / V_PLATEAU) * (S - m.t - m.b);
      g.font = `${Math.round(11 * dpr)}px ${getComputedStyle(cv).fontFamily}`;
      g.strokeStyle = '#2a2a2a';
      g.fillStyle = '#8a8a8a';
      g.lineWidth = 1;
      for (let d = 0; d <= 30; d += 5) {
        g.beginPath();
        g.moveTo(X(d), Y(0));
        g.lineTo(X(d), Y(V_PLATEAU));
        g.stroke();
        g.textAlign = 'center';
        g.fillText(`${d}`, X(d), Y(0) + 18 * dpr);
      }
      for (const v of [0, 0.1, 0.2, 0.3]) {
        g.beginPath();
        g.moveTo(X(0), Y(v));
        g.lineTo(X(30), Y(v));
        g.stroke();
        g.textAlign = 'right';
        g.fillText(v.toFixed(1), X(0) - 8 * dpr, Y(v) + 4 * dpr);
      }
      g.textAlign = 'left';
      g.fillText('VOLTS, UNDER LOAD', X(0), m.t - 14 * dpr);
      g.textAlign = 'right';
      g.fillText('DAYS SINCE FILLING', X(30), Y(0) + 38 * dpr);
      // Every microseason of this place, faint: the year as a family of curves.
      const curve = (T: number) => {
        g.beginPath();
        for (let d = 0; d <= 30; d += 0.25) (d ? g.lineTo : g.moveTo).call(g, X(d), Y(startupVoltage(T, d)));
        g.stroke();
      };
      g.strokeStyle = 'rgba(255,255,255,0.13)';
      place.spans.forEach((s) => curve(s.soilT));
      g.strokeStyle = ACID;
      g.lineWidth = 2.5 * dpr;
      curve(soilT);
      const d90 = daysToPlateau(soilT);
      if (d90 !== null && d90 <= 30) {
        g.fillStyle = ACID;
        g.beginPath();
        g.arc(X(d90), Y(startupVoltage(soilT, d90)), 5 * dpr, 0, 6.3);
        g.fill();
      }
    }

    // The site itself: one pixel, outlined.
    if (scale !== 'kinetics') {
      const c = scale === 'satellite' ? Math.floor(S / n) : S / n;
      const o = scale === 'satellite' ? Math.floor((S - c * n) / 2) : 0;
      const mid = Math.floor(n / 2);
      g.translate(o, o);
      g.strokeStyle = scale === 'terrain' && !overlay ? '#fff' : '#fff';
      g.lineWidth = 2 * dpr;
      g.strokeRect(mid * c - 2 * dpr, mid * c - 2 * dpr, c + 4 * dpr, c + 4 * dpr);
      g.beginPath();
      g.moveTo((mid + 0.5) * c, 0);
      g.lineTo((mid + 0.5) * c, mid * c - 8 * dpr);
      g.moveTo(0, (mid + 0.5) * c);
      g.lineTo(mid * c - 8 * dpr, (mid + 0.5) * c);
      g.lineWidth = 1;
      g.globalAlpha = 0.45;
      g.stroke();
      g.globalAlpha = 1;
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
  }, [scale, area, look, overlay, isGL, relief, soilT, place]);

  // What is under the pointer.
  let readout: string[] = [];
  if (hover && (scale === 'satellite' || scale === 'terrain')) {
    const n = area.n;
    const i = Math.min(n - 1, Math.floor(hover.u * n));
    const j = Math.min(n - 1, Math.floor(hover.v * n));
    const k = j * n + i;
    const L = area.looks[look];
    const km = Math.hypot(i - Math.floor(n / 2), j - Math.floor(n / 2)) * (area.pixelM / 1000);
    readout =
      scale === 'satellite'
        ? [L.rel[k] === 0 || L.rel[k] === 1 ? `Greenness ${(L.ndvi[k] / 100).toFixed(2)}` : 'No value', RELIABILITY[L.rel[k]] ?? 'No data', `${km.toFixed(1)} km from the site`]
        : [`${Math.round(elevationAt(area, hover.u, hover.v))} m above sea level`, `${km.toFixed(1)} km from the site`];
  }

  const captions: Record<ScaleKey, string> = {
    satellite: `Every square is one ${area.pixelM} m pixel of NASA's MODIS instrument, ${area.n} across. Pale squares are cloud or snow: the satellite looked and the ground was hidden. The outlined pixel is the one this calendar follows.`,
    terrain: `The same ground as relief: ${relief.lo} to ${relief.hi} m above sea level, lit from the north-west, with contour lines. Surface heights, so buildings and treetops count. ${placeKey === 'kyoto' ? 'SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey' : 'Produced using Copernicus data and information funded by the European Union, EU-DEM layers'}, via Terrain Tiles.`,
    tomography: 'What an X-ray CT scan of one cell would show: dense grains bright, water and galleries dark, the felt anode a fibrous band, the cathode mesh a row of bright dots. Drawn, not scanned: no cell exists yet.',
    kinetics: `How fast microbes would colonise the anode at ${soilT.toFixed(1)} °C soil: a logistic curve whose rate doubles every 10 °C. The plateau, the rate and the starting point are all assumed. The faint lines are all 72 microseasons of ${place.name}. A model with assumed parameters; nothing is measured.`,
    microscopy: 'What a microscope would show on the anode: rod-shaped bacteria gathered along carbon fibres, and round algal cells. In fluorescence a DNA stain lights the rods and chlorophyll glows red. Drawn, not photographed.',
  };

  const pointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover({ u: clamp((e.clientX - r.left) / r.width, 0, 0.9999), v: clamp((e.clientY - r.top) / r.height, 0, 0.9999) });
  };
  const chip = (on: boolean) => ({ borderColor: '#fff', background: on ? ACID : 'transparent', color: on ? '#000' : '#fff' });
  const d90 = daysToPlateau(soilT);

  return (
    <section id="scales" className="obs-dark px-5 py-16 md:px-10 md:py-24">
      <p className="obs-label">One place | five scales | {place.name}</p>
      <h2 className="obs-title mt-4 max-w-[16ch] text-[clamp(2.2rem,5vw,4.6rem)]">
        From orbit to a single cell.<sup className="count">5</sup>
      </h2>

      <div className="mt-10 grid grid-cols-12 gap-x-6 gap-y-8">
        <div className="col-span-12 md:col-span-3" role="tablist" aria-label="Scale">
          {SCALES.map((s, i) => (
            <button
              key={s.key}
              role="tab"
              aria-selected={scale === s.key}
              onClick={() => setScale(s.key)}
              className="flex w-full items-baseline justify-between gap-3 border-t py-3 text-left transition-colors"
              style={{ borderColor: scale === s.key ? ACID : '#2e2e2e', color: scale === s.key ? '#fff' : '#8a8a8a' }}
            >
              <span>
                <span className="obs-label mr-3" style={{ color: scale === s.key ? ACID : '#6a6a6a' }}>
                  0{i + 1}
                </span>
                <span className="text-[1.25rem] tracking-[-0.02em]">{s.name}</span>
              </span>
              <span className="obs-label whitespace-nowrap" style={{ textTransform: 'none' }}>
                {s.size}
              </span>
            </button>
          ))}
          <p className="obs-label mt-6 hidden md:block" style={{ color: '#6a6a6a' }}>
            Eight orders of magnitude between the first and the last.
          </p>
        </div>

        <div className="col-span-12 md:col-span-6">
          <div
            className="relative aspect-square w-full overflow-hidden"
            style={{ borderRadius: 10, background: '#050505', cursor: scale === 'satellite' || scale === 'terrain' ? 'crosshair' : 'default' }}
            onPointerMove={pointer}
            onPointerLeave={() => setHover(null)}
          >
            <canvas ref={flat} className="obs-label absolute inset-0 h-full w-full" style={{ display: isGL ? 'none' : 'block', imageRendering: 'auto' }} role="img" aria-label={captions[scale]} />
            <canvas ref={glc} className="absolute inset-0 h-full w-full" style={{ display: isGL ? 'block' : 'none' }} role="img" aria-label={captions[scale]} />
            <span className="obs-label absolute left-3 top-3 rounded-full px-2.5 py-1" style={{ background: meta.kind === 'Measured' ? ACID : 'rgba(0,0,0,0.7)', color: meta.kind === 'Measured' ? '#000' : '#fff', border: meta.kind === 'Measured' ? 'none' : '1px dashed #fff' }}>
              {meta.kind}
            </span>
            {scale !== 'kinetics' && (
              <span className="obs-label absolute bottom-3 right-3 flex items-center gap-2" style={{ color: '#fff', textShadow: '0 0 6px #000', textTransform: 'none' }}>
                <span style={{ display: 'inline-block', width: scale === 'microscopy' ? '20%' : 64, minWidth: 48, height: 2, background: '#fff' }} />
                {scale === 'satellite' || scale === 'terrain' ? `${((area.km * 64) / 600).toFixed(1)} KM` : scale === 'tomography' ? '1 CM' : '10 µm'}
              </span>
            )}
            {readout.length > 0 && (
              <span className="obs-label pointer-events-none absolute right-3 top-3 text-right" style={{ color: '#fff', background: 'rgba(0,0,0,0.72)', padding: '6px 9px', borderRadius: 6 }}>
                {readout.map((r) => (
                  <span key={r} className="block">
                    {r}
                  </span>
                ))}
              </span>
            )}
          </div>
        </div>

        <div className="col-span-12 flex flex-col gap-6 md:col-span-3">
          <p style={{ color: '#c9c9c9' }}>{captions[scale]}</p>

          {(scale === 'satellite' || scale === 'terrain') && (
            <div>
              <p className="obs-label mb-2" style={{ color: '#8a8a8a' }}>
                {scale === 'satellite' ? 'Date of the look' : 'Lay the satellite over it'}
              </p>
              <div className="flex flex-wrap gap-2">
                {scale === 'terrain' && (
                  <button className="obs-label rounded-full border px-3 py-1.5" style={chip(!overlay)} aria-pressed={!overlay} onClick={() => setOverlay(false)}>
                    Ground only
                  </button>
                )}
                {area.looks.map((l, i) => {
                  const on = scale === 'satellite' ? look === i : overlay && look === i;
                  return (
                    <button
                      key={l.date}
                      className="obs-label rounded-full border px-3 py-1.5"
                      style={chip(on)}
                      aria-pressed={on}
                      onClick={() => {
                        setLook(i);
                        if (scale === 'terrain') setOverlay(true);
                      }}
                    >
                      {new Date(l.date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
                    </button>
                  );
                })}
              </div>
              <p className="obs-label mt-4" style={{ color: '#fff' }}>
                {Math.round(usableShare(area.looks[look]) * 100)}% of this square seen on {area.looks[look].date}
              </p>
            </div>
          )}

          {scale === 'tomography' && (
            <label className="block">
              <span className="obs-label mb-2 block" style={{ color: '#8a8a8a' }}>
                Slice through the cell
              </span>
              <input type="range" min={0} max={1} step={0.005} value={slice} onChange={(e) => setSlice(+e.target.value)} className="w-full" style={{ accentColor: ACID }} />
              <span className="obs-label mt-2 block" style={{ color: '#fff' }}>
                {(slice * 70).toFixed(0)} mm of 70 mm
              </span>
            </label>
          )}

          {scale === 'kinetics' && (
            <label className="block">
              <span className="obs-label mb-2 block" style={{ color: '#8a8a8a' }}>
                Soil temperature
              </span>
              <input type="range" min={-5} max={30} step={0.5} value={soilT} onChange={(e) => setTemp(+e.target.value)} className="w-full" style={{ accentColor: ACID }} />
              <span className="obs-label mt-2 block" style={{ color: '#fff' }}>
                {soilT.toFixed(1)} °C {temp === null ? `| modelled for microseason ${ko}` : '| set by you'}
              </span>
              <span className="obs-label mt-2 block" style={{ color: '#fff' }}>
                Plateau {modelVoltage(soilT).toFixed(2)} V | {d90 === null ? 'never starts: frozen' : `90% after ${d90.toFixed(0)} days`}
              </span>
              {temp !== null && (
                <button className="obs-label mt-3 rounded-full border px-3 py-1.5" style={chip(false)} onClick={() => setTemp(null)}>
                  Back to microseason {ko}
                </button>
              )}
            </label>
          )}

          {scale === 'microscopy' && (
            <div>
              <label className="block">
                <span className="obs-label mb-2 block" style={{ color: '#8a8a8a' }}>
                  Focus
                </span>
                <input type="range" min={0} max={1} step={0.005} value={focus} onChange={(e) => setFocus(+e.target.value)} className="w-full" style={{ accentColor: ACID }} />
              </label>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="obs-label rounded-full border px-3 py-1.5" style={chip(stain)} aria-pressed={stain} onClick={() => setStain(true)}>
                  Fluorescence
                </button>
                <button className="obs-label rounded-full border px-3 py-1.5" style={chip(!stain)} aria-pressed={!stain} onClick={() => setStain(false)}>
                  Phase contrast
                </button>
              </div>
            </div>
          )}
          {annotate?.(`scale.${scale}`)}
        </div>
      </div>
    </section>
  );
}
