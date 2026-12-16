'use client';

/**
 * One place in three tiers, each view a picture you can handle. Macro: the
 * satellite's pixels and the terrain under them. Meso: the field in true
 * colour, the organisms people photographed there, the mapped soil profile.
 * Micro: a CT slice through a panel, the microbes' start-up curve, the view
 * down a microscope. Each view says whether it is measured, witnessed,
 * modelled or drawn.
 *
 * The maps are drawn north up, to scale. The satellite's pixels are put where
 * they lie on the ground: NASA's grid leans away from north (see `lean` in
 * lib/scales), so each pixel is a leaning parallelogram, not an upright square.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { microseasons } from '@/data/microseasons';
import { RELIABILITY, lookFor, modelVoltage, V_PLATEAU, type Place, type PlaceKey } from '@/lib/observatory';
import { PICTURE_ROOT, SOIL_PROPS, fine, pictureNear, pictureTiming, soil, soilSpread, witnessedIn, type SoilProp } from '@/lib/place';
import { SCALES, TIERS, areas, daysToPlateau, elevationAt, pixelAt, settledShare, sitePixel, startupVoltage, usableLandShare, usableShare, type Area, type ScaleKey } from '@/lib/scales';
import { MU_WHITE, mudMu } from '@/lib/xray';
import { CT, CT_FOV, CT_RANGE, CT_START, CT_Z0, MICRO_FRAG, TOMO_FRAG, ctLabels, ctWhere } from './scaleShaders';
import { SOUND_VIEWS, hasNoise, isSound, noise, type SoundKey } from '@/lib/noise';
import { SoundPanel, SoundStage, soundCaption, type HearingMode } from './Sound';
import { sized } from '@/lib/img';

const ACID = '#dfff3d';
/** A choice button: a pill tall enough for a thumb. */
const CHIP = 'obs-label inline-flex min-h-[44px] items-center rounded-full border px-4';
/** How long each view holds while the zoom plays, and how long the zoom between two views takes. */
const DWELL_MS = 4200;
const ZOOM_OUT_MS = 520;
const ZOOM_IN_MS = 900;
/** The ruler runs from the satellite square (about 10 km), or the city where its noise is mapped (48 km), down to a bacterium's world (about 10 µm). */
const LOG_BOTTOM = Math.log10(5e-5);
const along = (metres: number, top: number) => (Math.log10(top) - Math.log10(metres)) / (Math.log10(top) - LOG_BOTTOM);
const RULER: [number, string][] = [[1e4, '10 km'], [1e3, '1 km'], [1e2, '100 m'], [10, '10 m'], [1, '1 m'], [0.1, '10 cm'], [0.01, '1 cm'], [1e-3, '1 mm'], [1e-4, '100 µm']];
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
/** Capitals for a label, but never for the micrometre sign: a capital µ is M, and 100 µm would read as 100 MM. Use with `textTransform: 'none'`. */
const caps = (t: string) => t.split('µm').map((x) => x.toUpperCase()).join('µm');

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

/**
 * The ground of the square for drawing: heights smoothed a little (they are
 * stored to the metre, which would show as steps on flat ground), how much the
 * relief has to be stretched for its shading to read, and the contour interval.
 */
function reliefOf(a: Area) {
  const n = a.elevN;
  const at = (i: number, j: number) => a.elev[Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i))];
  const smooth = new Float32Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      smooth[j * n + i] = (4 * at(i, j) + 2 * (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) + at(i - 1, j - 1) + at(i + 1, j - 1) + at(i - 1, j + 1) + at(i + 1, j + 1)) / 16;
  const lo = Math.min(...a.elev);
  const hi = Math.max(...a.elev);
  const range = Math.max(1, hi - lo);
  // Typical steepness of the ground, metres up per metre along.
  const d = (a.elevKm * 1000) / (n - 1);
  let sum = 0;
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) sum += ((smooth[j * n + i + 1] - smooth[j * n + i]) / d) ** 2 + ((smooth[(j + 1) * n + i] - smooth[j * n + i]) / d) ** 2;
  const steep = Math.sqrt(sum / ((n - 1) * (n - 1)));
  const stretch = [1, 1.5, 2, 3, 5, 8, 10, 15, 20, 30, 50].reduce((b, v) => (Math.abs(v * steep - 0.3) < Math.abs(b * steep - 0.3) ? v : b), 1);
  const step = [1, 2, 5, 10, 20, 50, 100].find((v) => range / v <= 16) ?? 100;
  return { lo, hi, range, smooth, stretch, step };
}

/** Height at a point of the smoothed grid, in grid units, on a curve through the four points each way (Catmull-Rom). */
function heightAt(g: Float32Array, n: number, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = x - x0;
  const ty = y - y0;
  const at = (i: number, j: number) => g[Math.max(0, Math.min(n - 1, j)) * n + Math.max(0, Math.min(n - 1, i))];
  const cub = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  const row = (j: number) => cub(at(x0 - 1, j), at(x0, j), at(x0 + 1, j), at(x0 + 2, j), tx);
  return cub(row(y0 - 1), row(y0), row(y0 + 1), row(y0 + 2), ty);
}

/** Stills of the two drawn views, shown where the browser cannot draw them live. */
const STILL = { tomography: '/images/scales/tomography.jpg', microscopy: '/images/scales/microscopy.jpg' } as const;

interface Uniforms {
  mode: number;
  a: number;
  seed: number;
  p: [number, number, number, number];
  /** Whether anything in the picture moves. A still picture is drawn once and again only when a control changes. */
  moving: boolean;
}

/** Draw a fragment shader over the canvas. Returns false if this browser cannot (no WebGL, or the shader fails), so a still can be shown instead. */
function useGL(canvas: React.RefObject<HTMLCanvasElement>, on: boolean, frag: string, u: Uniforms): boolean {
  const uniforms = useRef(u);
  uniforms.current = u;
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !on) return;
    const gl = cv.getContext('webgl', { antialias: false });
    if (!gl) {
      setOk(false);
      return;
    }
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram() as WebGLProgram;
    const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }');
    const fs = sh(gl.FRAGMENT_SHADER, frag);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    const free = () => {
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      if (process.env.NODE_ENV !== 'production') console.error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog));
      free();
      setOk(false);
      return;
    }
    setOk(true);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries(['uRes', 'uTime', 'uMode', 'uA', 'uSeed', 'uP'].map((n) => [n, gl.getUniformLocation(prog, n)]));
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Phones with small screens and many pixels: two device pixels per point is the most these pictures gain from.
    const cap = Math.min(window.innerWidth, window.innerHeight) < 500 ? 1.5 : 2;
    let raf = 0;
    let drawn = '';
    const t0 = performance.now();
    const frame = () => {
      const dpr = Math.min(cap, window.devicePixelRatio || 1);
      const w = Math.round(cv.clientWidth * dpr);
      const h = Math.round(cv.clientHeight * dpr);
      const c = uniforms.current;
      const moving = c.moving && !still;
      const key = `${w},${h},${c.mode},${c.a},${c.seed},${c.p.join()}`;
      if (w > 0 && h > 0 && (moving || key !== drawn)) {
        drawn = key;
        if (cv.width !== w || cv.height !== h) {
          cv.width = w;
          cv.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.uniform2f(U.uRes, w, h);
        gl.uniform1f(U.uTime, moving ? (performance.now() - t0) / 1000 : 0);
        gl.uniform1f(U.uMode, c.mode);
        gl.uniform1f(U.uA, c.a);
        gl.uniform1f(U.uSeed, c.seed);
        gl.uniform4f(U.uP, c.p[0], c.p[1], c.p[2], c.p[3]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      // Keep going only while the picture is on screen; scrolled away, it stops and waits.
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
      free();
      gl.deleteBuffer(buf);
    };
  }, [canvas, on, frag]);
  return ok;
}

/** A round length for a scale bar: the largest of 1, 2 or 5 times a power of ten that takes no more than a quarter of the picture. */
function barFor(width: number): number {
  const p = Math.pow(10, Math.floor(Math.log10(width / 4)));
  return [5, 2, 1].map((k) => k * p).find((v) => v <= width / 4) as number;
}

/** A length in metres in the unit that suits it. */
function lengthText(m: number): string {
  const r = (v: number) => +v.toPrecision(2);
  return m >= 1000 ? `${r(m / 1000)} km` : m >= 1 ? `${r(m)} m` : m >= 0.01 ? `${r(m * 100)} cm` : m >= 0.001 ? `${r(m * 1000)} mm` : `${r(m * 1e6)} µm`;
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
  // The CT slice: how high in the panel it is cut, mm from the panel's centre.
  const [slice, setSlice] = useState(CT_START);
  const [labels, setLabels] = useState(true);
  // The microscope: what is under it, how it is lit, where it is focused, and how many days the cell has run.
  const [sample, setSample] = useState<'anode' | 'water'>('anode');
  const [focus, setFocus] = useState(0.5);
  const [stain, setStain] = useState(true);
  const [day, setDay] = useState(30);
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
  // The mud of the CT slice is drawn from the soil mapped at the place: how sandy, how dense, how much organic matter.
  const topSoil = (k: SoilProp) => ground.layers[k].depths[0].mean;
  const soilMapped = topSoil('sand') !== null && topSoil('bdod') !== null;
  const sandPct = topSoil('sand') ?? 40;
  const density = topSoil('bdod') ?? 1.3;
  const organic = clamp((topSoil('soc') ?? 50) / 150);
  const settled = settledShare(soilT, day);
  const sem = sample === 'anode' && !stain;
  const glOk = useGL(
    glc,
    isGL,
    scale === 'microscopy' ? MICRO_FRAG : TOMO_FRAG,
    scale === 'microscopy'
      ? { mode: sample === 'anode' ? (stain ? 1 : 2) : stain ? 4 : 3, a: focus, seed: ko * 0.37, p: [settled, 0, 0, 0], moving: !sem }
      : { mode: 0, a: slice, seed: Object.keys(areas).indexOf(placeKey) * 1.37 + 0.5, p: [sandPct / 100, mudMu(density) / MU_WHITE, organic, 0], moving: false },
  );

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

  const relief = useMemo(() => reliefOf(area), [area]);
  const leanDeg = Math.round((Math.atan(area.lean) * 180) / Math.PI);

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
      // Every pixel where it lies on the ground, north up: rows run east-west, columns lean.
      const c = (area.cellM * S) / (area.km * 1000);
      g.setTransform(c, 0, -area.lean * c, c, S / 2 - c * area.siteCol + area.lean * c * area.siteRow, S / 2 - c * area.siteRow);
      const gap = 0.08;
      for (let j = 0; j < n; j++)
        for (let i = 0; i < area.cols; i++) {
          const k = j * area.cols + i;
          const r = L.rel[k];
          if (r === 0 || r === 1) {
            const [R, G, B] = green(L.ndvi[k] / 100);
            g.fillStyle = `rgb(${R},${G},${B})`;
            g.fillRect(i + gap / 2, j + gap / 2, 1 - gap, 1 - gap);
          } else if (r === 3 || r === 2) {
            // Cloud or snow: the satellite looked and the ground was hidden.
            g.fillStyle = r === 3 ? '#e4e4de' : '#ffffff';
            g.globalAlpha = 0.16 + 0.1 * ((i + j) % 2);
            g.fillRect(i + gap / 2, j + gap / 2, 1 - gap, 1 - gap);
            g.globalAlpha = 1;
          } else {
            g.strokeStyle = '#333';
            g.lineWidth = 1 / c;
            g.strokeRect(i + gap, j + gap, 1 - 2 * gap, 1 - 2 * gap);
          }
        }
      g.setTransform(1, 0, 0, 1, 0, 0);
    } else if (scale === 'terrain') {
      const R = Math.min(640, S);
      const img = new ImageData(R, R);
      const N = area.elevN;
      // The elevation grid covers a slightly wider square than the satellite one.
      const kk = area.km / area.elevKm;
      const W = R + 2;
      const E = new Float32Array(W * W);
      for (let j = 0; j < W; j++)
        for (let i = 0; i < W; i++) E[j * W + i] = heightAt(relief.smooth, N, (0.5 + ((i - 1) / R - 0.5) * kk) * (N - 1), (0.5 + ((j - 1) / R - 0.5) * kk) * (N - 1));
      // Metres of ground per picture element, and the sun: in the north-west, 45 degrees up.
      const mp = (area.km * 1000) / R;
      const sun = [-0.5, 0.5, Math.SQRT1_2];
      const half = area.km * 500;
      const { step } = relief;
      for (let j = 0; j < R; j++)
        for (let i = 0; i < R; i++) {
          const o0 = (j + 1) * W + i + 1;
          const e = E[o0];
          const ex = E[o0 + 1];
          const ey = E[o0 + W];
          // Slope to the east and to the north, stretched, and how squarely that ground faces the sun.
          const sx = ((ex - E[o0 - 1]) / (2 * mp)) * relief.stretch;
          const sn = ((E[o0 - W] - ey) / (2 * mp)) * relief.stretch;
          const shade = Math.max(0, -sx * sun[0] - sn * sun[1] + sun[2]) / Math.sqrt(sx * sx + sn * sn + 1);
          // Level ground is the middle tone; slopes facing the sun go lighter, slopes facing away darker.
          const lum = Math.max(0.22, Math.min(1.9, Math.pow(shade / Math.SQRT1_2, 1.7)));
          // Low ground a little darker than high, but never so dark that a plain is a black hole.
          const t = Math.pow(clamp((e - relief.lo) / relief.range), 0.6);
          let r = (46 + 52 * t) * lum;
          let gg = (48 + 54 * t) * lum;
          let b = (44 + 46 * t) * lum;
          // Open water where the square reaches the sea: flat, dark and blue-grey, with no contour lines on it.
          const water = area.sea === true && e < 0.5;
          if (water) [r, gg, b] = [22, 30, 38];
          if (overlay) {
            const k = pixelAt(area, ((i + 0.5) / R - 0.5) * 2 * half, (0.5 - (j + 0.5) / R) * 2 * half);
            if (k !== null && (L.rel[k] === 0 || L.rel[k] === 1)) {
              const [cr, cg, cb] = green(L.ndvi[k] / 100);
              r = cr * (0.15 + 0.95 * shade);
              gg = cg * (0.15 + 0.95 * shade);
              b = cb * (0.15 + 0.95 * shade);
            }
          }
          const lv = Math.floor(e / step);
          const line = !water && (lv !== Math.floor(ex / step) || lv !== Math.floor(ey / step));
          if (line) {
            const index = Math.max(lv, Math.floor(ex / step), Math.floor(ey / step)) % 5 === 0;
            if (index) [r, gg, b] = [223, 255, 61];
            else [r, gg, b] = [r + 62, gg + 62, b + 56];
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
      const m = { l: 0.11 * S, r: 0.05 * S, t: 0.14 * S, b: 0.14 * S };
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
      // The day the microscope view is drawn for.
      const vDay = startupVoltage(soilT, day);
      g.strokeStyle = '#fff';
      g.lineWidth = 1;
      g.setLineDash([4 * dpr, 4 * dpr]);
      g.beginPath();
      g.moveTo(X(day), Y(0));
      g.lineTo(X(day), Y(vDay));
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(X(day), Y(vDay), 4 * dpr, 0, 6.3);
      g.fill();
      g.textAlign = day > 22 ? 'right' : 'left';
      g.fillText(`DAY ${day}: ${vDay.toFixed(2)} V`, X(day) + (day > 22 ? -9 : 9) * dpr, Y(vDay) - 9 * dpr);
    }

    // The site's own pixel, outlined where it lies, with hairlines in to the site from the north and the west.
    if (gridded) {
      const k = S / (area.km * 1000);
      const P = sitePixel(area).map(([e, nn]) => [S / 2 + e * k, S / 2 - nn * k]);
      const outline = () => {
        g.beginPath();
        P.forEach(([x, y], q) => (q ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.stroke();
      };
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(0,0,0,0.55)';
      g.lineWidth = 4.5 * dpr;
      outline();
      g.strokeStyle = '#fff';
      g.lineWidth = 2 * dpr;
      outline();
      g.beginPath();
      g.moveTo(S / 2, 0);
      g.lineTo(S / 2, Math.min(...P.map((q) => q[1])) - 8 * dpr);
      g.moveTo(0, S / 2);
      g.lineTo(Math.min(...P.map((q) => q[0])) - 8 * dpr, S / 2);
      g.lineWidth = 1;
      g.globalAlpha = 0.45;
      g.stroke();
      g.globalAlpha = 1;
    }
  }, [scale, area, look, overlay, isGL, sound, relief, soilT, place, prop, ground, gridded, day]);

  // What is under the pointer.
  let readout: string[] = [];
  if (hover && gridded && !photo) {
    const half = area.km * 500;
    const east = (hover.u - 0.5) * 2 * half;
    const north = (0.5 - hover.v) * 2 * half;
    const k = pixelAt(area, east, north);
    const L = area.looks[look];
    const km = Math.hypot(east, north) / 1000;
    readout =
      scale === 'satellite'
        ? k === null
          ? ['Outside the pixels fetched']
          : [L.rel[k] === 0 || L.rel[k] === 1 ? `Greenness ${(L.ndvi[k] / 100).toFixed(2)}` : 'No value', RELIABILITY[L.rel[k]] ?? 'No data', `${km.toFixed(1)} km from the site`]
        : [area.sea && elevationAt(area, hover.u, hover.v) < 0.5 ? 'At sea level: open water or shore' : `${Math.round(elevationAt(area, hover.u, hover.v))} m above sea level`, `${km.toFixed(1)} km from the site`];
  }

  const soundText = sound ? soundCaption(sound, noiseYear, place.name, noise[placeKey]?.years[String(noiseYear)]?.allFloor ?? 55) : '';
  const captions: Record<ScaleKey, string> = {
    satellite: colour
      ? `The same 11 km square in true colour from ESA's Sentinel-2, at 10 m: what the greenness pixels are averaging. ${picNote} Contains modified Copernicus Sentinel data.`
      : `Every tile is one ${area.pixelM} m pixel of NASA's MODIS instrument, put where it lies on the ground, north up. NASA keeps these pixels on a grid whose rows run east to west but whose columns lean away from north, more the further a place is from Greenwich: ${leanDeg}° here. Pale tiles are cloud or snow: the satellite looked and the ground was hidden. ${area.sea ? 'The empty tiles are open sea: this product is made for land and carries no reading over water. ' : ''}The outlined pixel is the one this calendar follows.`,
    terrain: `The same ground as relief: ${relief.lo} to ${relief.hi} m above sea level, lit from the north-west. A contour line every ${relief.step} m, every fifth in yellow. ${relief.stretch > 1 ? `Heights are stretched ${relief.stretch} times for the shading, or ground this flat would show nothing. ` : ''}${area.sea ? 'The dark flat area is the Atlantic and the ponds behind the beach, drawn at sea level; the sea bed is not shown. ' : ''}Surface heights, so buildings and treetops count. ${placeKey === 'kyoto' ? 'SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey' : placeKey === 'wainscott' ? '3DEP terrain data courtesy of the U.S. Geological Survey' : 'Produced using Copernicus data and information funded by the European Union, EU-DEM layers'}, via Terrain Tiles.`,
    field: `The same place through a finer instrument: ESA's Sentinel-2, 10 m pixels, in true colour. ${picNote} The white outline is the single ${area.pixelM} m pixel the coarse satellite reports as one number, leaning as NASA's grid does here. That is the cell on the grid; what the instrument really takes in on any one pass is wider and blurrier. Everything inside it is averaged away up there. Contains modified Copernicus Sentinel data.`,
    life: `What people photographed within ${3} km of the site in these five days and shared on iNaturalist. A record means someone was there, looked, and had a phone. It shows presence, never absence, and it follows where people walk.`,
    soil: `The soil under the site according to SoilGrids, a global map at ${ground.cellM} m predicted by machine learning from profiles dug elsewhere. Nobody sampled here. The band is the range the map itself gives: where it is wider than the dot's value, the map barely knows.`,
    tomography: `What an X-ray CT scan would show of a cut through the thickness of one panel, ${CT_FOV} mm square: outer face on the left. Each grey is how strongly that material stops X-rays at 80 keV, from NIST's tables: glass and sand grains bright, mud mid-grey, water dark, gas black, metal white with the streaks it throws. The felt anode is almost all pore, so it reads darker than the mud packed round it; the algae do not show at all. ${soilMapped ? `The mud is drawn as sandy (${Math.round(sandPct)}%) and as dense as the soil mapped at ${place.name}` : `No soil is mapped at ${place.name}, so the mud is a middling one`}. Drawn, not scanned: no panel exists, and one this wide would need a far stronger scanner than a laboratory has.`,
    kinetics: `How fast microbes would colonise the anode at ${soilT.toFixed(1)} °C soil: a logistic curve whose rate doubles every 10 °C. The plateau, the rate and the starting point are all assumed. The faint lines are all 72 microseasons of ${place.name}. The white mark is the day the microscope view is drawn for. A model with assumed parameters; nothing is measured.`,
    microscopy:
      sample === 'anode'
        ? `One fibre of the felt anode, about 9 µm thick, lifted out of the mud after ${day} days. ${stain ? 'A stain makes living bacteria glow green and dead ones red; the carbon stays black. Only the cells at the height in focus are sharp, so moving the focus walks round the fibre.' : 'A scanning electron microscope sees the dried surface in greys: the grooved fibre, rod-shaped bacteria about 2 µm long, the skin of slime they make, and crumbs of mud.'} How much of the fibre is settled, ${Math.round(settled * 100)}%, comes from the start-up model at ${soilT.toFixed(1)} °C. Sizes are those published for graphite felt and for Geobacter. Drawn, not photographed.`
        : `A drop of the water above the mud in a counting chamber, a slide ruled every 50 µm and 0.1 mm deep, which is how algae are counted. ${stain ? 'Chlorophyll glows red by itself; a DNA stain lights each nucleus and the loose bacteria green.' : 'In phase contrast each cell is dark with a bright rim, its cup-shaped chloroplast darker still.'} Drawn at 20 million cells per millilitre, about five to a small square: a usual density for a green Chlorella culture, not one measured here. Drawn, not photographed.`,
  };

  const pointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover({ u: clamp((e.clientX - r.left) / r.width, 0, 0.9999), v: clamp((e.clientY - r.top) / r.height, 0, 0.9999) });
  };
  const chip = (on: boolean) => ({ borderColor: '#fff', background: on ? ACID : 'transparent', color: on ? '#000' : '#fff' });
  // How much ground, panel or slide the picture is across, in metres, and a round length to mark on it.
  const fov = scale === 'tomography' ? CT_FOV / 1000 : scale === 'microscopy' ? (sample === 'anode' ? 50e-6 : 200e-6) : scale === 'field' ? (near ? s2.nearKm : s2.wideKm) * 1000 : photo ? s2.wideKm * 1000 : area.km * 1000;
  const bar = barFor(fov);
  // Where the microscope is focused, in micrometres: above the top of the nearest fibre, or above the floor of the chamber.
  const focusUm = (focus - 0.5) * (sample === 'anode' ? 28 : 40);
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
            <canvas ref={glc} className="absolute inset-0 h-full w-full" style={{ display: isGL && glOk ? 'block' : 'none' }} role="img" aria-label={caption} />
            {isGL && !glOk && (
              // This browser cannot draw the live picture: a still of it, and a line saying so.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={STILL[scale as 'tomography' | 'microscopy']} alt={caption} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            )}
            {scale === 'tomography' && labels && glOk && (
              <div className="pointer-events-none absolute inset-0" aria-hidden>
                {ctLabels(slice).map((l) => {
                  const x = ((l.z - CT_Z0) / CT_FOV) * 100;
                  const y = ((slice + CT_FOV / 2 - l.y) / CT_FOV) * 100;
                  const edge = ((0 - CT_Z0 - 3) / CT_FOV) * 100;
                  return l.text === 'Coil' ? (
                    <span key={l.text + l.y} className="obs-label absolute whitespace-nowrap" style={{ left: `${x}%`, top: `${y}%`, color: ACID, fontSize: 9, lineHeight: 1 }}>
                      {l.text}
                    </span>
                  ) : (
                    <span key={l.text + l.y}>
                      <span className="obs-label absolute -translate-y-1/2 whitespace-nowrap text-right" style={{ right: `${100 - edge}%`, top: `${y}%`, color: ACID, fontSize: 9, lineHeight: 1 }}>
                        {l.text}
                      </span>
                      <span className="absolute h-px" style={{ left: `${edge + 1}%`, width: `${x - edge - 1}%`, top: `${y}%`, background: ACID, opacity: 0.75 }} />
                      <span className="absolute h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${x}%`, top: `${y}%`, background: ACID }} />
                    </span>
                  );
                })}
                {slice + 48 < CT.outer.y1 &&
                  slice + 48 > CT.outer.y0 &&
                  [CT.outer, CT.inner].map((pane) => (
                    <span key={pane.z0} className="obs-label absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${(((pane.z0 + pane.z1) / 2 - CT_Z0) / CT_FOV) * 100}%`, top: '3.5%', color: '#000', background: ACID, padding: '2px 4px', borderRadius: 3, fontSize: 9, lineHeight: 1 }}>
                      Glass
                    </span>
                  ))}
              </div>
            )}
            {sound && <SoundStage placeKey={placeKey} view={sound} year={noiseYear} mode={hearing} backdrop={{ src: PICTURE_ROOT + pic.wide, km: s2.wideKm }} pixelM={area.pixelM} hover={hover} label={caption} onBand={setSoundBand} />}
            {photo && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...sized(PICTURE_ROOT + photo, '(min-width: 1024px) 50vw, 100vw')} alt={caption} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                {(() => {
                  // The coarse satellite's one pixel, drawn to scale and in its true leaning shape on the finer picture.
                  const pts = sitePixel(area).map(([e, nn]) => `${50 + (e / fov) * 100},${50 - (nn / fov) * 100}`).join(' ');
                  return (
                    <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                      <polygon points={pts} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={4.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                      <polygon points={pts} fill="none" stroke="#fff" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                    </svg>
                  );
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
              // A bar of a round length, drawn as that share of the picture's width, so it is right at every screen size.
              <span className="obs-label absolute bottom-3 left-3 right-3 flex items-center justify-end gap-2" style={{ color: '#fff', textShadow: '0 0 6px #000', textTransform: 'none' }}>
                {!isGL && <span className="mr-1">N ↑</span>}
                <span style={{ display: 'inline-block', width: `${(bar / fov) * 100}%`, height: 6, borderLeft: '2px solid #fff', borderRight: '2px solid #fff', borderBottom: '2px solid #fff', boxShadow: '0 1px 0 rgba(0,0,0,0.5)' }} />
                {lengthText(bar)}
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
                <span key={label} className={`obs-label absolute top-0 -translate-x-1/2 whitespace-nowrap ${i % 2 ? 'hidden sm:block' : ''}`} style={{ left: `${along(m, rulerTop) * 100}%`, color: '#6a6a6a', fontSize: 9, paddingTop: 16, textTransform: 'none' }}>
                  <span className="absolute left-1/2 top-[9px] h-2 w-px" style={{ background: '#5a5a5a' }} />
                  {caps(label)}
                </span>
              ))}
              <span
                className="absolute top-[7px] h-[13px] w-[13px] -translate-x-1/2 rounded-full"
                style={{ left: `${along(meta.metres, rulerTop) * 100}%`, background: ACID, boxShadow: '0 0 0 4px rgba(223,255,61,0.18)', transition: reduced ? 'none' : `left ${ZOOM_OUT_MS + ZOOM_IN_MS}ms cubic-bezier(.65,0,.35,1)` }}
              />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="obs-label m-0" style={{ color: '#fff', textTransform: 'none' }} aria-live="polite">
              {caps(`${meta.tier} | ${TIERS[meta.tier]} | ${meta.name}, ${meta.size}`)}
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
              <button className={CHIP} style={chip(!colour)} aria-pressed={!colour} onClick={() => setColour(false)}>
                Greenness, 232 m
              </button>
              <button className={CHIP} style={chip(colour)} aria-pressed={colour} onClick={() => setColour(true)}>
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
                  <button key={pp.day} className={CHIP} style={chip(look === i)} aria-pressed={look === i} onClick={() => setLook(i)}>
                    {new Date(pp.day + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}
                  </button>
                ))}
              </div>
            </div>
          )}

          {scale === 'field' && (
            <div>
              <div className="flex flex-wrap gap-2">
                <button className={CHIP} style={chip(near)} aria-pressed={near} onClick={() => setNear(true)}>
                  1.2 km
                </button>
                <button className={CHIP} style={chip(!near)} aria-pressed={!near} onClick={() => setNear(false)}>
                  11 km
                </button>
              </div>
              <p className="obs-label mb-2 mt-5" style={{ color: '#8a8a8a' }}>
                Date of the pass
              </p>
              <div className="flex flex-wrap gap-2">
                {s2.pictures.map((pp, i) => (
                  <button key={pp.day} className={CHIP} style={chip(look === i)} aria-pressed={look === i} onClick={() => setLook(i)}>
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
                  <button key={k} className={CHIP} style={chip(prop === k)} aria-pressed={prop === k} onClick={() => setProp(k)}>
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
                  <button className={CHIP} style={chip(!overlay)} aria-pressed={!overlay} onClick={() => setOverlay(false)}>
                    Ground only
                  </button>
                )}
                {area.looks.map((l, i) => {
                  const on = scale === 'satellite' ? look === i : overlay && look === i;
                  return (
                    <button
                      key={l.date}
                      className={CHIP}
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
                {area.sea ? `${Math.round(usableLandShare(area, area.looks[look]) * 100)}% of the land in this square seen on ` : `${Math.round(usableShare(area, area.looks[look]) * 100)}% of this square seen on `}{new Date(area.looks[look].date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
              </p>
            </div>
          )}

          {scale === 'tomography' && !glOk && <p className="obs-label" style={{ color: '#8a8a8a', textTransform: 'none' }}>A still picture: this browser cannot draw the slice live, so it cannot be moved here.</p>}
          {scale === 'tomography' && glOk && (
            <div>
              <label className="block">
                <span className="obs-label mb-2 block" style={{ color: '#8a8a8a' }}>
                  Height of the slice
                </span>
                <input type="range" min={CT_RANGE[0]} max={CT_RANGE[1]} step={1} value={slice} onChange={(e) => setSlice(+e.target.value)} className="min-h-[44px] w-full" style={{ accentColor: ACID }} aria-valuetext={`${Math.round(slice - CT.bottom)} millimetres above the bottom of the panel, at ${ctWhere(slice)}`} />
                <span className="obs-label mt-2 block" style={{ color: '#fff', textTransform: 'none' }}>
                  {Math.round(slice - CT.bottom)} MM UP A PANEL OF {CT.top - CT.bottom} MM | {ctWhere(slice).toUpperCase()}
                </span>
              </label>
              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  [
                    ['Anode', (CT.anode.y0 + CT.anode.y1) / 2],
                    ['Mud line', CT_START],
                    ['Cathode', (CT.cathode.y0 + CT.cathode.y1) / 2 + 20],
                  ] as const
                ).map(([name, at]) => (
                  <button key={name} className={CHIP} style={chip(Math.abs(slice - at) < 0.5)} aria-pressed={Math.abs(slice - at) < 0.5} onClick={() => setSlice(at)}>
                    {name}
                  </button>
                ))}
                <button className={CHIP} style={chip(labels)} aria-pressed={labels} onClick={() => setLabels((v) => !v)}>
                  Labels
                </button>
              </div>
            </div>
          )}

          {scale === 'kinetics' && (
            <label className="block">
              <span className="obs-label mb-2 block" style={{ color: '#8a8a8a' }}>
                Soil temperature
              </span>
              <input type="range" min={-5} max={30} step={0.5} value={soilT} onChange={(e) => setTemp(+e.target.value)} className="min-h-[44px] w-full" style={{ accentColor: ACID }} />
              <span className="obs-label mt-2 block" style={{ color: '#fff' }}>
                {soilT.toFixed(1)} °C {temp === null ? `| modelled for microseason ${ko}` : '| set by you'}
              </span>
              <span className="obs-label mt-2 block" style={{ color: '#fff' }}>
                Plateau {modelVoltage(soilT).toFixed(2)} V | {d90 === null ? 'never starts: frozen' : `90% after ${d90.toFixed(0)} days`}
              </span>
              <span className="obs-label mb-2 mt-5 block" style={{ color: '#8a8a8a' }}>
                Day shown under the microscope
              </span>
              <input type="range" min={0} max={30} step={1} value={day} onChange={(e) => setDay(+e.target.value)} className="min-h-[44px] w-full" style={{ accentColor: ACID }} aria-label="Day shown under the microscope" />
              <span className="obs-label mt-2 block" style={{ color: '#fff' }}>
                Day {day} | {startupVoltage(soilT, day).toFixed(2)} V | {Math.round(settled * 100)}% of the anode settled
              </span>
              {temp !== null && (
                <button className={`${CHIP} mt-3`} style={chip(false)} onClick={() => setTemp(null)}>
                  Back to microseason {ko}
                </button>
              )}
            </label>
          )}

          {scale === 'microscopy' && !glOk && <p className="obs-label" style={{ color: '#8a8a8a', textTransform: 'none' }}>A still picture: this browser cannot draw the microscope view live.</p>}
          {scale === 'microscopy' && glOk && (
            <div>
              <p className="obs-label mb-2" style={{ color: '#8a8a8a' }}>
                Under the microscope
              </p>
              <div className="flex flex-wrap gap-2">
                <button className={CHIP} style={chip(sample === 'anode')} aria-pressed={sample === 'anode'} onClick={() => setSample('anode')}>
                  Anode fibre
                </button>
                <button className={CHIP} style={chip(sample === 'water')} aria-pressed={sample === 'water'} onClick={() => setSample('water')}>
                  Water
                </button>
              </div>
              <p className="obs-label mb-2 mt-5" style={{ color: '#8a8a8a' }}>
                Seen by
              </p>
              <div className="flex flex-wrap gap-2">
                <button className={CHIP} style={chip(stain)} aria-pressed={stain} onClick={() => setStain(true)}>
                  Fluorescence
                </button>
                <button className={CHIP} style={chip(!stain)} aria-pressed={!stain} onClick={() => setStain(false)}>
                  {sample === 'anode' ? 'Electron microscope' : 'Phase contrast'}
                </button>
              </div>
              {sem ? (
                <p className="obs-label mt-5" style={{ color: '#8a8a8a', textTransform: 'none' }}>
                  An electron microscope keeps the whole depth sharp, so there is no focus to turn. The sample is dried and dead: nothing moves.
                </p>
              ) : (
                <label className="mt-5 block">
                  <span className="obs-label mb-2 block" style={{ color: '#8a8a8a' }}>
                    Focus
                  </span>
                  <input type="range" min={0} max={1} step={0.005} value={focus} onChange={(e) => setFocus(+e.target.value)} className="min-h-[44px] w-full" style={{ accentColor: ACID }} aria-valuetext={`${Math.abs(focusUm).toFixed(1)} micrometres ${focusUm < 0 ? 'below' : 'above'} ${sample === 'anode' ? 'the top of the nearest fibre' : 'the floor of the chamber'}`} />
                  <span className="obs-label mt-2 block" style={{ color: '#fff', textTransform: 'none' }}>
                    {Math.abs(focusUm).toFixed(1)} µm {focusUm < 0 ? 'BELOW' : 'ABOVE'} {sample === 'anode' ? 'THE TOP OF THE NEAREST FIBRE' : 'THE FLOOR OF THE CHAMBER'}
                  </span>
                </label>
              )}
              {sample === 'anode' && (
                <label className="mt-5 block">
                  <span className="obs-label mb-2 block" style={{ color: '#8a8a8a' }}>
                    Days since the panel was filled
                  </span>
                  <input type="range" min={0} max={30} step={1} value={day} onChange={(e) => setDay(+e.target.value)} className="min-h-[44px] w-full" style={{ accentColor: ACID }} />
                  <span className="obs-label mt-2 block" style={{ color: '#fff', textTransform: 'none' }}>
                    DAY {day} | {Math.round(settled * 100)}% SETTLED AT {soilT.toFixed(1)} °C | FROM THE START-UP MODEL
                  </span>
                </label>
              )}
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
