'use client';

/**
 * One place in three tiers, each view a picture you can handle. Macro: the
 * satellite's pixels and the terrain under them. Meso: the field in true
 * colour, the organisms people photographed there, the mapped soil profile.
 * Micro: a slice through a mud cell, the microbes' start-up curve, the view
 * down a microscope. Each view says whether it is measured, witnessed,
 * modelled or drawn.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { microseasons } from '@/data/microseasons';
import { RELIABILITY, lookFor, modelVoltage, V_PLATEAU, type Place, type PlaceKey } from '@/lib/observatory';
import { PICTURE_ROOT, SOIL_PROPS, fine, pictureNear, pictureTiming, soil, soilSpread, witnessedIn, type SoilProp } from '@/lib/place';
import { SCALES, TIERS, areas, daysToPlateau, elevationAt, startupVoltage, usableShare, type ScaleKey } from '@/lib/scales';
import { SOUND_VIEWS, hasNoise, isSound, noise, type SoundKey } from '@/lib/noise';
import { SoundPanel, SoundStage, soundCaption, type HearingMode } from './Sound';
import { sized } from '@/lib/img';

const ACID = '#dfff3d';
/** How long each view holds while the zoom plays, and how long the zoom between two views takes. */
const DWELL_MS = 4200;
const ZOOM_OUT_MS = 520;
const ZOOM_IN_MS = 900;
/** The ruler runs from the satellite square (about 10 km), or the city where its noise is mapped (48 km), down to a bacterium's world (about 10 µm). */
const LOG_BOTTOM = Math.log10(5e-5);
const along = (metres: number, top: number) => (Math.log10(top) - Math.log10(metres)) / (Math.log10(top) - LOG_BOTTOM);
const RULER: [number, string][] = [[1e4, '10 km'], [1e3, '1 km'], [1e2, '100 m'], [10, '10 m'], [1, '1 m'], [0.1, '10 cm'], [0.01, '1 cm'], [1e-3, '1 mm'], [1e-4, '100 µm']];
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

/** iNaturalist's broad groups, in plain words. */
const LIFE: Record<string, string> = { Plantae: 'Plants', Insecta: 'Insects', Aves: 'Birds', Fungi: 'Fungi and lichens', Arachnida: 'Spiders and mites', Mammalia: 'Mammals', Mollusca: 'Snails and slugs', Amphibia: 'Amphibians', Reptilia: 'Reptiles', Actinopterygii: 'Fish', Animalia: 'Other animals', Protozoa: 'Protozoa', Chromista: 'Algae and kin', Other: 'Other' };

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
    const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }');
    const fs = sh(gl.FRAGMENT_SHADER, GL_FRAG);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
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
      // Keep drawing only while the picture is on screen; scrolled away, it stops and waits.
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    let visible = true;
    const watch = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });
    watch.observe(cv);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      // The canvas stays and is drawn again when the view comes back: free this round's program rather than pile them up.
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [canvas, on]);
}

export default function Scales({ placeKey, place, ko: koIn, annotate, tour = false }: { placeKey: PlaceKey; place: Place; ko: number; annotate?: (target: string) => React.ReactNode; /** On the homepage: open on a microseason with a full set of four photographs, and zoom through the eight views by itself, moving on a microseason each time round, until the reader takes over. */ tour?: boolean }) {
  // This section shows only microseasons every source covers here: the satellite saw the site in those days and someone shared a photograph.
  const complete = useMemo(
    () => place.spans.map((sp, i) => i + 1).filter((k) => lookFor(place.looks, place.spans[k - 1].from, place.spans[k - 1].to).inSpan && witnessedIn(placeKey, k).photos.length > 0),
    [place, placeKey],
  );
  const [own, setOwn] = useState<number | null>(null);
  useEffect(() => setOwn(null), [koIn, placeKey]);
  // The page's microseason if it is complete, otherwise the nearest complete one round the year.
  const round = (a: number, b: number) => Math.min(Math.abs(a - b), 72 - Math.abs(a - b));
  const nearest = (among: number[]) => among.reduce((best, k) => (round(k, koIn) < round(best, koIn) ? k : best), among[0]);
  const full = useMemo(() => complete.filter((k) => witnessedIn(placeKey, k).photos.length >= 4), [complete, placeKey]);
  const ko = own ?? (tour && full.length ? nearest(full) : complete.length ? nearest(complete) : koIn);
  const step = (d: number) => complete.length && setOwn(complete[(complete.indexOf(ko) + d + complete.length) % complete.length]);
  const [scale, setScale] = useState<ScaleKey | SoundKey>('life');
  // Sound: the city's noise maps, where a place has them.
  const sounds = hasNoise(placeKey);
  const [noiseYear, setNoiseYear] = useState(2022);
  const [hearing, setHearing] = useState<HearingMode>('bands');
  const [soundBand, setSoundBand] = useState<number | null>(null);
  useEffect(() => {
    if (!sounds) setScale((s) => (isSound(s) ? 'life' : s));
  }, [sounds]);
  const [look, setLook] = useState(1);
  const [overlay, setOverlay] = useState(false);
  const [slice, setSlice] = useState(0.35);
  const [focus, setFocus] = useState(0.5);
  const [stain, setStain] = useState(true);
  const [temp, setTemp] = useState<number | null>(null);
  const [colour, setColour] = useState(false);
  const [near, setNear] = useState(true);
  const [prop, setProp] = useState<SoilProp>('soc');
  const [hover, setHover] = useState<{ u: number; v: number } | null>(null);
  // The zoom from orbit to a cell: each view grows into the next, round the eight in order.
  const [phase, setPhase] = useState<'still' | 'out' | 'enter' | 'in'>('still');
  const [playing, setPlaying] = useState(false);
  const [touched, setTouched] = useState(false);
  const section = useRef<HTMLElement>(null);
  const timers = useRef<number[]>([]);
  const flat = useRef<HTMLCanvasElement>(null);
  const glc = useRef<HTMLCanvasElement>(null);
  const area = areas[placeKey];
  const span = place.spans[ko - 1];
  const sound = sounds && isSound(scale) ? scale : null;
  // In the order they are listed: tier by tier, the sound views after the others of their tier.
  const views = (Object.keys(TIERS) as (keyof typeof TIERS)[]).flatMap((tier) => [...SCALES, ...(sounds ? SOUND_VIEWS : [])].filter((s) => s.tier === tier));
  const rulerTop = sounds ? 48000 : 11400;
  const meta = views.find((s) => s.key === scale) ?? SCALES[3];
  const isGL = scale === 'tomography' || scale === 'microscopy';
  const soilT = temp ?? span.soilT;
  const s2 = fine[placeKey];
  const pic = s2.pictures[look];
  // Only four pictures are kept for a place, so most seasons have none of their own:
  // open on the one nearest the days being read, and say how far away it is.
  useEffect(() => {
    const mid = new Date((Date.parse(span.from) + Date.parse(span.to)) / 2).toISOString().slice(0, 10);
    setLook(pictureNear(placeKey, mid).index);
  }, [placeKey, span.from, span.to]);
  const picWhen = pictureTiming(pic.day, span.from, span.to);
  const picNote = picWhen.within
    ? `Picture ${picWhen.text}.`
    : `Not a picture of these days: ${picWhen.text}. Four clear-day pictures are kept for the year.`;
  const seen = witnessedIn(placeKey, ko);
  const ground = soil[placeKey];
  // Views that are a photograph or a set of them, laid over the canvas.
  const photo = scale === 'field' ? (near ? pic.near : pic.wide) : scale === 'satellite' && colour ? pic.wide : null;
  const gridded = scale === 'satellite' || scale === 'terrain';

  useEffect(() => setTemp(null), [ko, placeKey]);
  useGL(glc, isGL, { mode: scale === 'microscopy' ? 1 : 0, a: scale === 'microscopy' ? focus : slice, b: scale === 'microscopy' ? (stain ? 1 : 0) : 1, seed: ko * 0.37 });

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = useCallback(
    (next: ScaleKey | SoundKey) => {
      timers.current.forEach(clearTimeout);
      if (reduced) {
        setScale(next);
        return;
      }
      setPhase('out');
      timers.current = [
        window.setTimeout(() => {
          setScale(next);
          setPhase('enter');
        }, ZOOM_OUT_MS),
        window.setTimeout(() => setPhase('in'), ZOOM_OUT_MS + 40),
        window.setTimeout(() => setPhase('still'), ZOOM_OUT_MS + 40 + ZOOM_IN_MS),
      ];
    },
    [reduced],
  );
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // The section opens on who was seen. On the Observatory it stays there until the zoom is asked for.
  // On the homepage the zoom plays by itself while the section is on screen, unless the reader has taken over or asked for less motion.
  useEffect(() => {
    const el = section.current;
    if (!tour || !el || reduced || touched) return;
    const io = new IntersectionObserver(([e]) => setPlaying(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [tour, reduced, touched]);
  const touring = tour && playing && !touched;
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => {
      const i = SCALES.findIndex((x) => x.key === scale);
      const next = SCALES[(i + 1) % SCALES.length].key;
      go(next);
      // Each time the homepage's zoom comes back round to the photographs, it shows the next microseason's.
      if (touring && next === 'life' && complete.length > 1) window.setTimeout(() => setOwn(complete[(complete.indexOf(ko) + 1) % complete.length]), ZOOM_OUT_MS);
    }, DWELL_MS);
    return () => clearTimeout(t);
  }, [playing, scale, go, touring, complete, ko]);
  const choose = (k: ScaleKey | SoundKey) => {
    setPlaying(false);
    setTouched(true);
    if (k !== scale) go(k);
  };
  const zoom: React.CSSProperties =
    phase === 'out'
      ? { transform: 'scale(2.6)', opacity: 0, filter: 'blur(6px)', transition: `transform ${ZOOM_OUT_MS}ms cubic-bezier(.55,0,1,.45), opacity ${ZOOM_OUT_MS}ms ease-in, filter ${ZOOM_OUT_MS}ms ease-in` }
      : phase === 'enter'
        ? { transform: 'scale(0.42)', opacity: 0, filter: 'blur(4px)', transition: 'none' }
        : { transform: 'scale(1)', opacity: 1, filter: 'blur(0)', transition: `transform ${ZOOM_IN_MS}ms cubic-bezier(.16,1,.3,1), opacity ${ZOOM_IN_MS * 0.6}ms ease-out, filter ${ZOOM_IN_MS}ms ease-out` };

  const relief = useMemo(() => ({ lo: Math.min(...area.elev), hi: Math.max(...area.elev) }), [area]);

  // The three flat pictures: satellite pixels, terrain, start-up curve.
  useEffect(() => {
    const cv = flat.current;
    if (!cv || isGL || sound) return;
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
    } else if (scale === 'soil') {
      // The mapped profile: four layers to 60 cm, each with the prediction and its 5 % to 95 % range.
      const meta = SOIL_PROPS[prop];
      const layers = ground.layers[prop].depths;
      const m = { l: 0.2 * S, r: 0.07 * S, t: 0.12 * S, b: 0.14 * S };
      const X = (v: number) => m.l + (v / meta.max) * (S - m.l - m.r);
      const Y = (cm: number) => m.t + (cm / 60) * (S - m.t - m.b);
      const edges = [0, 5, 15, 30, 60];
      const earth = ['#3a2c1f', '#33271c', '#2b2118', '#231b14'];
      g.font = `${Math.round(11 * dpr)}px ${getComputedStyle(cv).fontFamily}`;
      layers.forEach((d, i) => {
        g.fillStyle = earth[i];
        g.fillRect(m.l, Y(edges[i]), S - m.l - m.r, Y(edges[i + 1]) - Y(edges[i]) - 2 * dpr);
        g.fillStyle = '#8a8a8a';
        g.textAlign = 'right';
        g.fillText(`${edges[i]} TO ${edges[i + 1]} CM`, m.l - 10 * dpr, (Y(edges[i]) + Y(edges[i + 1])) / 2 + 4 * dpr);
        if (d.mean === null || d.lo === null || d.hi === null) return;
        const y = (Y(edges[i]) + Y(edges[i + 1])) / 2;
        g.fillStyle = 'rgba(255,255,255,0.16)';
        g.fillRect(X(d.lo), y - 7 * dpr, X(Math.min(meta.max, d.hi)) - X(d.lo), 14 * dpr);
        g.strokeStyle = '#fff';
        g.lineWidth = 1;
        g.beginPath();
        for (const v of [d.lo, Math.min(meta.max, d.hi)]) {
          g.moveTo(X(v), y - 7 * dpr);
          g.lineTo(X(v), y + 7 * dpr);
        }
        g.stroke();
        g.fillStyle = ACID;
        g.beginPath();
        g.arc(X(d.mean), y, 6 * dpr, 0, 6.3);
        g.fill();
        g.textAlign = X(d.mean) > S * 0.7 ? 'right' : 'left';
        g.fillStyle = '#fff';
        g.fillText(`${d.mean}`, X(d.mean) + (X(d.mean) > S * 0.7 ? -12 : 12) * dpr, y - 12 * dpr);
      });
      g.fillStyle = '#8a8a8a';
      for (let k = 0; k <= 4; k++) {
        const v = (meta.max * k) / 4;
        g.textAlign = k === 0 ? 'left' : k === 4 ? 'right' : 'center';
        g.fillText(`${+v.toFixed(1)}`, X(v), Y(60) + 20 * dpr);
      }
      g.textAlign = 'left';
      g.fillText(`${meta.label.toUpperCase()}${meta.unit ? ', ' : ''}`, m.l, m.t - 16 * dpr);
      const w = g.measureText(`${meta.label.toUpperCase()}${meta.unit ? ', ' : ''}`).width;
      g.fillText(meta.unit, m.l + w, m.t - 16 * dpr);
      g.textAlign = 'right';
      g.fillText('DOT: PREDICTION | BAND: 5% TO 95%', S - m.r, m.t - 16 * dpr);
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
    if (gridded) {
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
  }, [scale, area, look, overlay, isGL, sound, relief, soilT, place, prop, ground, gridded]);

  // What is under the pointer.
  let readout: string[] = [];
  if (hover && gridded && !photo) {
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

  const soundText = sound ? soundCaption(sound, noiseYear, place.name, noise[placeKey]?.years[String(noiseYear)]?.allFloor ?? 55) : '';
  const captions: Record<ScaleKey, string> = {
    satellite: colour
      ? `The same 11 km square in true colour from ESA's Sentinel-2, at 10 m: what the greenness pixels are averaging. ${picNote} Contains modified Copernicus Sentinel data.`
      : `Every square is one ${area.pixelM} m pixel of NASA's MODIS instrument, ${area.n} across. Pale squares are cloud or snow: the satellite looked and the ground was hidden. The outlined pixel is the one this calendar follows.`,
    terrain: `The same ground as relief: ${relief.lo} to ${relief.hi} m above sea level, lit from the north-west, with contour lines. Surface heights, so buildings and treetops count. ${placeKey === 'kyoto' ? 'SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey' : 'Produced using Copernicus data and information funded by the European Union, EU-DEM layers'}, via Terrain Tiles.`,
    field: `The same place through a finer instrument: ESA's Sentinel-2, 10 m pixels, in true colour. ${picNote} The white square is the single ${area.pixelM} m pixel the coarse satellite reports as one number. Everything inside it is averaged away up there. Contains modified Copernicus Sentinel data.`,
    life: `What people photographed within ${3} km of the site in these five days and shared on iNaturalist. A record means someone was there, looked, and had a phone. It shows presence, never absence, and it follows where people walk.`,
    soil: `The soil under the site according to SoilGrids, a global map at ${ground.cellM} m predicted by machine learning from profiles dug elsewhere. Nobody sampled here. The band is the range the map itself gives: where it is wider than the dot's value, the map barely knows.`,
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
  const caption = sound ? soundText : captions[scale as ScaleKey];

  return (
    <section ref={section} id="scales" className="obs-dark px-5 py-16 md:px-10 md:py-24">
      <p className="obs-label">One place | macro, meso, micro | {place.name}</p>
      <h2 className="obs-title mt-4 max-w-[16ch] text-[clamp(2.2rem,5vw,4.6rem)]">
        From orbit to a single cell.<sup className="count">{views.length}</sup>
      </h2>

      {complete.length > 0 && (
        <div role="group" aria-label="Move through the year" className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl p-3 md:p-4" style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.18)' }}>
          <button type="button" className="obs-label inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors hover:!bg-white" style={{ borderColor: ACID, background: ACID, color: '#000', fontSize: 16 }} onClick={() => { setTouched(true); step(-1); }} aria-label="Previous microseason with every source">
            ←
          </button>
          <button type="button" className="obs-label inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition-colors hover:!bg-white" style={{ borderColor: ACID, background: ACID, color: '#000', fontSize: 16 }} onClick={() => { setTouched(true); step(1); }} aria-label="Next microseason with every source">
            →
          </button>
          <p className="m-0 text-[1.2rem] tracking-[-0.02em]" aria-live="polite">
            <span className="obs-label mr-3" style={{ color: ACID }}>
              {String(ko).padStart(2, '0')} / 72
            </span>
            {microseasons[ko - 1].nameEn}
          </p>
          <input
            type="range"
            min={0}
            max={complete.length - 1}
            step={1}
            value={Math.max(0, complete.indexOf(ko))}
            onChange={(e) => {
              setTouched(true);
              setOwn(complete[+e.target.value]);
            }}
            aria-label="Move through the year"
            aria-valuetext={`Microseason ${ko}, ${microseasons[ko - 1].nameEn}`}
            className="min-h-[44px] w-full min-w-0 basis-full md:basis-auto md:w-[220px] lg:w-[300px]"
            style={{ accentColor: ACID }}
          />
          <p className="obs-label m-0 basis-full" style={{ color: '#8a8a8a', textTransform: 'none' }}>
            {touring ? 'Zooming from orbit to a cell, one microseason after another; use the arrows or the slider to choose. ' : ''}
            {complete.length} of 72 microseasons have a satellite look and a shared photograph here. Only those are shown{!tour && ko !== koIn && own === null ? `; ${koIn} is not one, so this is the nearest` : ''}.
          </p>
        </div>
      )}

      <div className="mt-10 grid grid-cols-12 gap-x-6 gap-y-8">
        <div className="col-span-12 md:col-span-3" role="tablist" aria-label="Scale">
          {(Object.keys(TIERS) as (keyof typeof TIERS)[]).map((tier) => (
            <div key={tier} className="mb-6">
              <p className="obs-label mb-2 flex justify-between" style={{ color: '#fff' }}>
                <span>{tier}</span>
                <span style={{ color: '#6a6a6a' }}>{TIERS[tier]}</span>
              </p>
              {views.filter((s) => s.tier === tier).map((s) => (
                <button
                  key={s.key}
                  role="tab"
                  aria-selected={scale === s.key}
                  onClick={() => choose(s.key)}
                  className="flex w-full items-baseline justify-between gap-3 border-t py-2.5 text-left transition-colors"
                  style={{ borderColor: scale === s.key ? ACID : '#2e2e2e', color: scale === s.key ? '#fff' : '#8a8a8a' }}
                >
                  <span>
                    <span className="obs-label mr-3" style={{ color: scale === s.key ? ACID : '#6a6a6a' }}>
                      {String(views.indexOf(s) + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[1.2rem] tracking-[-0.02em]">{s.name}</span>
                  </span>
                  <span className="obs-label whitespace-nowrap" style={{ textTransform: 'none' }}>
                    {s.size}
                  </span>
                </button>
              ))}
            </div>
          ))}
          <p className="obs-label mt-6 hidden md:block" style={{ color: '#6a6a6a' }}>
            Eight orders of magnitude between the first and the last. Three measured, one witnessed, two modelled, two drawn.{sounds ? ' Here also three views of sound, computed by the city from counted traffic, and one of counts made on the field.' : ''}
          </p>
        </div>

        <div className="col-span-12 md:col-span-6">
          <div
            className="relative aspect-square w-full overflow-hidden"
            style={{ borderRadius: 10, background: '#050505', cursor: (gridded && !photo) || sound ? 'crosshair' : 'default' }}
            onPointerMove={pointer}
            onPointerLeave={() => setHover(null)}
          >
            <div className="absolute inset-0" style={{ ...zoom, transformOrigin: '50% 50%', willChange: 'transform, opacity' }}>
            <canvas ref={flat} className="obs-label absolute inset-0 h-full w-full" style={{ display: isGL || sound ? 'none' : 'block', imageRendering: 'auto' }} role="img" aria-label={caption} />
            <canvas ref={glc} className="absolute inset-0 h-full w-full" style={{ display: isGL ? 'block' : 'none' }} role="img" aria-label={caption} />
            {sound && <SoundStage placeKey={placeKey} view={sound} year={noiseYear} mode={hearing} backdrop={{ src: PICTURE_ROOT + pic.wide, km: s2.wideKm }} pixelM={area.pixelM} hover={hover} label={caption} onBand={setSoundBand} />}
            {photo && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...sized(PICTURE_ROOT + photo, '(min-width: 1024px) 50vw, 100vw')} alt={caption} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                {(() => {
                  // The coarse satellite's one pixel, drawn to scale on the finer picture.
                  const w = ((area.pixelM / 1000) / (scale === 'field' && near ? s2.nearKm : s2.wideKm)) * 100;
                  return <span className="pointer-events-none absolute" style={{ left: `${50 - w / 2}%`, top: `${50 - w / 2}%`, width: `${w}%`, height: `${w}%`, minWidth: 6, minHeight: 6, border: '2px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,0.5)' }} />;
                })()}
              </>
            )}
            {scale === 'life' && (
              <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-px" style={{ background: '#050505' }}>
                {seen.photos.length === 0 ? (
                  <div className="col-span-2 row-span-2 flex flex-col justify-end p-6">
                    <p className="text-[clamp(1.6rem,3vw,2.4rem)] leading-[1.05] tracking-[-0.02em]" style={{ color: '#8a8a8a' }}>
                      No shareable photograph from these five days.
                    </p>
                    <p className="mt-3" style={{ color: '#6a6a6a' }}>
                      {seen.observations === 0 ? 'Nobody recorded anything here. That is a gap in the looking, not in the living.' : `${seen.observations} records exist, none of them confirmed and openly licensed.`}
                    </p>
                  </div>
                ) : (
                  seen.photos.map((ph, i) => (
                    <a key={ph.page} href={ph.page} target="_blank" rel="noreferrer" className={`group relative block overflow-hidden ${seen.photos.length === 1 ? 'col-span-2 row-span-2' : seen.photos.length === 2 ? 'row-span-2' : seen.photos.length === 3 && i === 0 ? 'row-span-2' : ''}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={ph.url} alt={`${ph.common ?? ph.name}, photographed on ${ph.on}`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                      <span className="absolute inset-x-0 bottom-0 p-3" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.82))', color: '#fff' }}>
                        <span className="block text-[1.05rem] leading-tight tracking-[-0.01em]">{ph.common ?? ph.name}</span>
                        <span className="block italic" style={{ color: '#c9c9c9', fontSize: 12 }}>{ph.name}</span>
                        <span className="obs-label mt-1 block" style={{ color: '#c9c9c9', textTransform: 'none', fontSize: 10 }}>
                          {ph.on} | {ph.credit}
                        </span>
                      </span>
                    </a>
                  ))
                )}
              </div>
            )}
            </div>
            <span className="obs-label absolute left-3 top-3 rounded-full px-2.5 py-1" style={{ background: meta.kind === 'Measured' ? ACID : meta.kind === 'Witnessed' ? '#fff' : 'rgba(0,0,0,0.7)', color: meta.kind === 'Measured' || meta.kind === 'Witnessed' ? '#000' : '#fff', border: meta.kind === 'Measured' || meta.kind === 'Witnessed' ? 'none' : '1px dashed #fff' }}>
              {meta.kind}
            </span>
            {scale !== 'kinetics' && scale !== 'soil' && scale !== 'life' && !sound && (
              <span className="obs-label absolute bottom-3 right-3 flex items-center gap-2" style={{ color: '#fff', textShadow: '0 0 6px #000', textTransform: 'none' }}>
                <span style={{ display: 'inline-block', width: scale === 'microscopy' || scale === 'field' ? '20%' : 64, minWidth: 48, height: 2, background: '#fff' }} />
                {scale === 'field' ? (near ? `${Math.round(s2.nearKm * 200)} m` : `${(s2.wideKm * 0.2).toFixed(1)} KM`) : gridded ? `${((area.km * 64) / 600).toFixed(1)} KM` : scale === 'tomography' ? '1 CM' : '10 µm'}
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
            {playing && <span key={scale} aria-hidden className="scales-dwell absolute bottom-0 left-0 h-[3px]" style={{ background: ACID, animationDuration: `${DWELL_MS}ms` }} />}
          </div>

          {/* Where this view sits between orbit and cell, on a scale of powers of ten. */}
          <div className="mt-5" aria-hidden>
            <div className="relative h-8">
              <div className="absolute inset-x-0 top-3 h-px" style={{ background: '#3a3a3a' }} />
              {RULER.map(([m, label], i) => (
                <span key={label} className={`obs-label absolute top-0 -translate-x-1/2 whitespace-nowrap ${i % 2 ? 'hidden sm:block' : ''}`} style={{ left: `${along(m, rulerTop) * 100}%`, color: '#6a6a6a', fontSize: 9, paddingTop: 16 }}>
                  <span className="absolute left-1/2 top-[9px] h-2 w-px" style={{ background: '#5a5a5a' }} />
                  {label}
                </span>
              ))}
              <span
                className="absolute top-[7px] h-[13px] w-[13px] -translate-x-1/2 rounded-full"
                style={{ left: `${along(meta.metres, rulerTop) * 100}%`, background: ACID, boxShadow: '0 0 0 4px rgba(223,255,61,0.18)', transition: reduced ? 'none' : `left ${ZOOM_OUT_MS + ZOOM_IN_MS}ms cubic-bezier(.65,0,.35,1)` }}
              />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="obs-label m-0" style={{ color: '#fff' }} aria-live="polite">
              {meta.tier} | {TIERS[meta.tier]} | {meta.name}, {meta.size.toLowerCase()}
            </p>
            {!reduced && (
              <button type="button" className="obs-label inline-flex min-h-[44px] items-center rounded-full border px-4" style={chip(playing)} aria-pressed={playing} onClick={() => { setTouched(true); setPlaying((v) => !v); }}>
                {playing ? 'Pause the zoom' : 'Play the zoom, orbit to cell'}
              </button>
            )}
          </div>
        </div>

        <div className="col-span-12 flex flex-col gap-6 md:col-span-3">
          <p style={{ color: '#c9c9c9' }}>{caption}</p>

          {sound && <SoundPanel placeKey={placeKey} view={sound} year={noiseYear} setYear={setNoiseYear} mode={hearing} setMode={setHearing} seen={seen} ko={ko} band={soundBand} />}

          {scale === 'satellite' && (
            <div className="flex flex-wrap gap-2">
              <button className="obs-label rounded-full border px-3 py-1.5" style={chip(!colour)} aria-pressed={!colour} onClick={() => setColour(false)}>
                Greenness, 232 m
              </button>
              <button className="obs-label rounded-full border px-3 py-1.5" style={chip(colour)} aria-pressed={colour} onClick={() => setColour(true)}>
                True colour, 10 m
              </button>
            </div>
          )}

          {scale === 'satellite' && colour && (
            <div>
              <p className="obs-label mb-2" style={{ color: '#8a8a8a' }}>
                Date of the pass
              </p>
              <div className="flex flex-wrap gap-2">
                {s2.pictures.map((pp, i) => (
                  <button key={pp.day} className="obs-label rounded-full border px-3 py-1.5" style={chip(look === i)} aria-pressed={look === i} onClick={() => setLook(i)}>
                    {new Date(pp.day + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
                  </button>
                ))}
              </div>
            </div>
          )}

          {scale === 'field' && (
            <div>
              <div className="flex flex-wrap gap-2">
                <button className="obs-label rounded-full border px-3 py-1.5" style={chip(near)} aria-pressed={near} onClick={() => setNear(true)}>
                  1.2 km
                </button>
                <button className="obs-label rounded-full border px-3 py-1.5" style={chip(!near)} aria-pressed={!near} onClick={() => setNear(false)}>
                  11 km
                </button>
              </div>
              <p className="obs-label mb-2 mt-5" style={{ color: '#8a8a8a' }}>
                Date of the pass
              </p>
              <div className="flex flex-wrap gap-2">
                {s2.pictures.map((pp, i) => (
                  <button key={pp.day} className="obs-label rounded-full border px-3 py-1.5" style={chip(look === i)} aria-pressed={look === i} onClick={() => setLook(i)}>
                    {new Date(pp.day + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
                  </button>
                ))}
              </div>
              <p className="obs-label mt-4" style={{ color: '#fff' }}>
                {pic.sceneCloud}% cloud over the whole scene that day
              </p>
            </div>
          )}

          {scale === 'life' && (
            <div>
              <p className="text-[2.6rem] leading-none tracking-[-0.03em] tabular-nums">{seen.species}</p>
              <p className="obs-label mt-2" style={{ color: '#fff' }}>
                Kinds of organism in {seen.observations} records | microseason {ko}
              </p>
              <ul className="mt-4">
                {Object.entries(seen.groups).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([gname, c]) => (
                  <li key={gname} className="obs-label flex justify-between border-t py-1.5" style={{ borderColor: '#2e2e2e', color: '#c9c9c9' }}>
                    <span>{LIFE[gname] ?? gname}</span>
                    <span className="tabular-nums">{c}</span>
                  </li>
                ))}
              </ul>
              {seen.top.length > 0 && (
                <p className="mt-4" style={{ color: '#8a8a8a' }}>
                  Most recorded: {seen.top.slice(0, 3).map((t) => t.common ?? t.name).join(', ')}.
                </p>
              )}
            </div>
          )}

          {scale === 'soil' && (
            <div>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SOIL_PROPS) as SoilProp[]).map((k) => (
                  <button key={k} className="obs-label rounded-full border px-3 py-1.5" style={chip(prop === k)} aria-pressed={prop === k} onClick={() => setProp(k)}>
                    {SOIL_PROPS[k].label}
                  </button>
                ))}
              </div>
              {(() => {
                const top = ground.layers[prop].depths[0];
                const sp = soilSpread(top);
                return (
                  <p className="obs-label mt-4" style={{ color: '#fff', textTransform: 'none' }}>
                    TOP 5 CM: {top.mean} {SOIL_PROPS[prop].unit} | RANGE {top.lo} TO {top.hi}
                    {sp !== null && sp > 1 ? ' | THE RANGE IS WIDER THAN THE VALUE' : ''}
                  </p>
                );
              })()}
            </div>
          )}

          {gridded && !(scale === 'satellite' && colour) && (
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
                {Math.round(usableShare(area.looks[look]) * 100)}% of this square seen on {new Date(area.looks[look].date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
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
          {annotate && (
            // Writing a note stops the zoom, so the view being written about stays put.
            <div onClickCapture={() => { setPlaying(false); setTouched(true); }}>{annotate(`scale.${scale}`)}</div>
          )}
        </div>
      </div>
    </section>
  );
}
