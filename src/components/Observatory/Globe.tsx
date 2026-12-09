'use client';

/**
 * A pixelated wireframe globe: graticule only, no coastlines, drawn small and
 * scaled up without smoothing. The places sit on it as squares; drag to
 * turn it, click a place to choose it. It eases round to face the chosen
 * place. Under reduced motion it only moves when the place changes or on drag.
 */
import { useEffect, useRef } from 'react';
import { observatory, placeKeys, type PlaceKey } from '@/lib/observatory';

const ACID = [223, 255, 61];
const TILT = (18 * Math.PI) / 180;
const rad = (d: number) => (d * Math.PI) / 180;
/** The box a place name is given on the globe, in CSS pixels: names closer than this are stacked. */
const LABEL_H = 28;
const LABEL_W = 96;

function project(lat: number, lon: number, yaw: number) {
  const la = rad(lat);
  const lo = rad(lon) + yaw;
  const x = Math.cos(la) * Math.sin(lo);
  const y0 = Math.sin(la);
  const z0 = Math.cos(la) * Math.cos(lo);
  return { x, y: y0 * Math.cos(TILT) - z0 * Math.sin(TILT), z: y0 * Math.sin(TILT) + z0 * Math.cos(TILT) };
}

export function Globe({ place, onPlace }: { place: PlaceKey; onPlace: (p: PlaceKey) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<Record<string, HTMLButtonElement | null>>({});
  const state = useRef({ yaw: -rad(observatory.places.berlin.lon), target: -rad(observatory.places.berlin.lon), drag: false, lastX: 0, idle: 0 });
  const placeRef = useRef(place);

  useEffect(() => {
    placeRef.current = place;
    const s = state.current;
    const want = -rad(observatory.places[place].lon);
    // Turn the short way round.
    s.target = s.yaw + Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw));
    s.idle = 0;
  }, [place]);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let size = 0;
    const SCALE = 4;

    const resize = () => {
      size = Math.max(40, Math.floor(Math.min(el.clientWidth, el.clientHeight) / SCALE));
      cv.width = size;
      cv.height = size;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const dot = (x: number, y: number, a: number, w = 1) => {
      ctx.fillStyle = `rgba(${ACID[0]},${ACID[1]},${ACID[2]},${a})`;
      ctx.fillRect(Math.round(x), Math.round(y), w, w);
    };

    const draw = () => {
      const s = state.current;
      if (!s.drag) {
        const d = s.target - s.yaw;
        if (Math.abs(d) > 0.002) s.yaw += d * 0.06;
        else if (!still && s.idle++ > 240) {
          s.yaw += 0.0012;
          s.target = s.yaw;
        }
      }
      ctx.clearRect(0, 0, size, size);
      const c = size / 2;
      const R = size * 0.44;
      for (let lat = -75; lat <= 75; lat += 15) {
        for (let lon = 0; lon < 360; lon += 2.5) {
          const p = project(lat, lon, s.yaw);
          dot(c + p.x * R, c - p.y * R, p.z > 0 ? 0.9 : 0.14);
        }
      }
      for (let lon = 0; lon < 360; lon += 15) {
        for (let lat = -90; lat <= 90; lat += 2.5) {
          const p = project(lat, lon, s.yaw);
          dot(c + p.x * R, c - p.y * R, p.z > 0 ? 0.9 : 0.14);
        }
      }
      const shown: { key: PlaceKey; x: number; y: number }[] = [];
      for (const key of placeKeys) {
        const pl = observatory.places[key];
        const p = project(pl.lat, pl.lon, s.yaw);
        const on = key === placeRef.current;
        const x = c + p.x * R;
        const y = c - p.y * R;
        if (p.z > 0) {
          ctx.fillStyle = '#fff';
          const w = on ? 5 : 3;
          ctx.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w);
        }
        const b = labels.current[key];
        if (!b) continue;
        b.style.opacity = p.z > 0.05 ? '1' : '0';
        b.style.pointerEvents = p.z > 0.05 ? 'auto' : 'none';
        if (p.z > 0.05) shown.push({ key, x: x * SCALE + 10, y: y * SCALE - LABEL_H / 2 });
        else b.style.transform = `translate(${x * SCALE + 10}px, ${y * SCALE - LABEL_H / 2}px)`;
      }
      // Places a few hundred kilometres apart land on the same few pixels.
      // Stack their names downwards, north first, so none hides another.
      shown.sort((a, b) => a.y - b.y);
      for (let i = 0; i < shown.length; i++) {
        const cur = shown[i];
        for (let j = 0; j < i; j++) {
          const prev = shown[j];
          if (Math.abs(cur.x - prev.x) < LABEL_W && cur.y < prev.y + LABEL_H) cur.y = prev.y + LABEL_H;
        }
        const b = labels.current[cur.key];
        if (b) b.style.transform = `translate(${cur.x}px, ${cur.y}px)`;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    const down = (e: PointerEvent) => {
      state.current.drag = true;
      state.current.lastX = e.clientX;
    };
    const move = (e: PointerEvent) => {
      const s = state.current;
      if (!s.drag) return;
      s.yaw += (e.clientX - s.lastX) * 0.006;
      s.target = s.yaw;
      s.lastX = e.clientX;
      s.idle = 0;
    };
    const up = () => (state.current.drag = false);
    cv.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  return (
    <div ref={wrap} className="relative aspect-square w-full select-none">
      <canvas
        ref={canvas}
        className="absolute inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
        style={{ imageRendering: 'pixelated' }}
        role="img"
        aria-label={`A wireframe globe with ${placeKeys.length} marked places: ${placeKeys.map((k) => observatory.places[k].name).join(', ')}.`}
      />
      {placeKeys.map((key) => (
        <button
          key={key}
          ref={(n) => {
            labels.current[key] = n;
          }}
          onClick={() => onPlace(key)}
          aria-pressed={key === place}
          className="obs-label absolute left-0 top-0 flex items-center whitespace-nowrap transition-opacity duration-300"
          style={{ height: LABEL_H, minWidth: 44 }}
        >
          <span className="px-1.5 py-0.5" style={{ background: key === place ? 'var(--obs-acid)' : 'rgba(0,0,0,.6)', color: key === place ? '#000' : '#fff' }}>
            {observatory.places[key].name}
          </span>
        </button>
      ))}
    </div>
  );
}
