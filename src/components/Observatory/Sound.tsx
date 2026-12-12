'use client';

/**
 * The three views of sound in the scales viewer: aircraft noise over the whole
 * city, all traffic noise over the satellite's square, and what that noise
 * leaves of a bird's hearing on the field. `SoundStage` is the picture,
 * `SoundPanel` the controls and numbers beside it. All three are the city's
 * computed noise maps, so all three are labelled as a model.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PlaceKey } from '@/lib/observatory';
import type { Witnessed } from '@/lib/place';
import { NOISE_STUDIES, THF_FLIGHTS, THF_LAST_FLIGHT, THF_RECORD_SPAN, THF_SKYLARKS } from '@/data/tempelhofRecord';
import { AIRPORTS, AIR_TRAFFIC_YEAR, FLAME, HEAT, bandLabel, fieldListening, flying, inWindow, listeningShare, mapped, noise, rumbleGain, SKYLARK_SONG, noisePicture, noiseYears, quietestBand, shareOver, type NoisePlace, type SoundKey } from '@/lib/noise';

const ACID = '#dfff3d';
export type HearingMode = 'bands' | 'listening';

interface Bands {
  n: number;
  data: Uint8Array;
}
const cache = new Map<string, Promise<Bands>>();
/** A map picture read back into bands: the grey value is the band times 32. */
function loadBands(src: string): Promise<Bands> {
  let p = cache.get(src);
  if (!p) {
    p = new Promise<Bands>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const g = c.getContext('2d', { willReadFrequently: true });
        if (!g) return reject(new Error('no canvas'));
        g.drawImage(img, 0, 0);
        const px = g.getImageData(0, 0, c.width, c.height).data;
        const data = new Uint8Array(c.width * c.height);
        for (let i = 0; i < data.length; i++) data[i] = Math.round(px[i * 4] / 32);
        resolve({ n: c.width, data });
      };
      img.onerror = () => reject(new Error(`could not load ${src}`));
      img.src = src;
    });
    cache.set(src, p);
    p.catch(() => cache.delete(src));
  }
  return p;
}
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`could not load ${src}`));
    img.src = src;
  });
}

type MapKey = Exclude<SoundKey, 'record'>;
const WINDOW: Record<MapKey, 'city' | 'square' | 'field'> = { air: 'city', traffic: 'square', hearing: 'field' };
const fmtKm = (km: number) => (km >= 10 ? `${Math.round(km)} KM` : km >= 1 ? `${km.toFixed(1)} KM` : `${Math.round(km * 1000)} M`);

/** What each view is, in a sentence or two, for the caption and for screen readers. */
export function soundCaption(view: SoundKey, year: number, placeName: string, floor: number): string {
  const method = year < 2022 ? ' The maps before 2022 were computed by an older method, so a difference from 2022 is partly the method.' : '';
  if (view === 'record')
    return 'Two records of this field that were never made for each other. Bars: aircraft taking off and landing at Tempelhof each year, until the last flight on 30 October 2008. Dots: skylark territories a surveyor mapped on the field. There were 95 in 2005 with the airport working, 252 at the most in 2020, and 145 in 2025, the fewest since 2005. The count cannot say why: after 2008 the field also became a park with fenced nesting ground, and its mowing changed.';
  if (view === 'air')
    return `${placeName} from above, 48 km across, with the ground where aircraft noise averaged over 55 dB lit from ember to pale flame, in the city's map of ${year} (${AIR_TRAFFIC_YEAR[year] ?? 'counted flights'}). The faint web behind it is road and rail noise. Computed from counted flights, not recorded by microphones; ground outside the city line is not mapped.${method}`;
  if (view === 'traffic')
    return `The satellite's 11 km square as the city's noise map of ${year}: road, rail, tram and aircraft together, as a yearly average weighted towards evening and night. The quietest ground the map can tell apart is ${floor} dB or less. Computed on a 10 m grid from counted traffic; no microphone stood here.${method}`;
  return `The field itself, 3 km across, under the same noise map of ${year}. The motorway and the railway ring run along its south-west edge, and their noise thins out across the grass. Switch to listening area to see what that leaves of the distance a song carries. The outline is the park's boundary from the city's register of green spaces.${method}`;
}

export function SoundStage(props: { placeKey: PlaceKey; view: SoundKey; year: number; mode: HearingMode; backdrop: { src: string; km: number } | null; pixelM: number; hover: { u: number; v: number } | null; label: string; /** Told the band of all traffic noise under the pointer, or null when there is none. */ onBand?: (band: number | null) => void }) {
  if (props.view === 'record') return <RecordChart hover={props.hover} label={props.label} />;
  return <MapStage {...props} view={props.view} />;
}

const CHART = { l: 0.13, r: 0.12, t: 0.21, b: 0.13, flightsMax: 45000, larksMax: 270 };
const yearAt = (u: number) => THF_RECORD_SPAN.from - 0.5 + ((u - CHART.l) / (1 - CHART.l - CHART.r)) * (THF_RECORD_SPAN.to - THF_RECORD_SPAN.from + 1);

/** Flights at Tempelhof and skylark territories on the field, on one axis of years. */
function RecordChart({ hover, label }: { hover: { u: number; v: number } | null; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ro = new ResizeObserver(() => setWidth(cv.clientWidth));
    ro.observe(cv);
    return () => ro.disconnect();
  }, []);
  const at = hover ? Math.round(yearAt(hover.u)) : null;
  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const S = Math.round(width * dpr);
    cv.width = S;
    cv.height = S;
    const g = cv.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#050505';
    g.fillRect(0, 0, S, S);
    const small = width < 420;
    const x0 = CHART.l * S;
    const x1 = (1 - CHART.r) * S;
    const y0 = (1 - CHART.b) * S;
    const y1 = CHART.t * S;
    const n = THF_RECORD_SPAN.to - THF_RECORD_SPAN.from + 1;
    const X = (year: number) => x0 + ((year - THF_RECORD_SPAN.from + 0.5) / n) * (x1 - x0);
    const YF = (v: number) => y0 - (v / CHART.flightsMax) * (y0 - y1);
    const YL = (v: number) => y0 - (v / CHART.larksMax) * (y0 - y1);
    g.font = `${Math.round((small ? 9 : 11) * dpr)}px ${getComputedStyle(cv).fontFamily}`;
    g.lineWidth = 1;
    g.strokeStyle = '#2a2a2a';
    for (const v of [0, 15000, 30000, 45000]) {
      g.beginPath();
      g.moveTo(x0, YF(v));
      g.lineTo(x1, YF(v));
      g.stroke();
      g.fillStyle = '#8a8a8a';
      g.textAlign = 'right';
      g.fillText(v ? `${v / 1000}K` : '0', x0 - 6 * dpr, YF(v) + 4 * dpr);
      g.fillStyle = ACID;
      g.textAlign = 'left';
      g.fillText(`${Math.round((v / CHART.flightsMax) * CHART.larksMax)}`, x1 + 6 * dpr, YF(v) + 4 * dpr);
    }
    g.fillStyle = '#8a8a8a';
    g.textAlign = 'center';
    for (const y of small ? [1995, 2005, 2015, 2025] : [1995, 2000, 2005, 2010, 2015, 2020, 2025]) g.fillText(`${y}`, X(y), y0 + 18 * dpr);
    g.textAlign = 'left';
    g.fillText(small ? 'FLIGHTS A YEAR' : 'FLIGHTS A YEAR, BARS', x0, y1 - 14 * dpr);
    g.fillStyle = ACID;
    g.textAlign = 'right';
    g.fillText(small ? 'SKYLARK TERRITORIES' : 'SKYLARK TERRITORIES, DOTS', x1, y1 - 14 * dpr);
    // The year under the pointer.
    if (at !== null && at >= THF_RECORD_SPAN.from && at <= THF_RECORD_SPAN.to) {
      g.fillStyle = 'rgba(255,255,255,0.07)';
      g.fillRect(X(at) - (x1 - x0) / n / 2, y1, (x1 - x0) / n, y0 - y1);
    }
    const bw = ((x1 - x0) / n) * 0.62;
    for (const f of THF_FLIGHTS) {
      const top = YF(f.movements);
      if (f.scan) {
        // Read from a scanned page: drawn hollow.
        g.strokeStyle = '#8a8a8a';
        g.strokeRect(X(f.year) - bw / 2 + 0.5, top + 0.5, bw - 1, y0 - top - 1);
      } else {
        g.fillStyle = '#b5b5b5';
        g.fillRect(X(f.year) - bw / 2, top, bw, y0 - top);
      }
    }
    // The last flight.
    g.strokeStyle = '#fff';
    g.setLineDash([4 * dpr, 4 * dpr]);
    g.beginPath();
    g.moveTo(X(THF_LAST_FLIGHT), y1);
    g.lineTo(X(THF_LAST_FLIGHT), y0);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#fff';
    g.textAlign = 'left';
    g.fillText('LAST FLIGHT', X(THF_LAST_FLIGHT) + 6 * dpr, y1 + 12 * dpr);
    g.fillText('30 OCT 2008', X(THF_LAST_FLIGHT) + 6 * dpr, y1 + 26 * dpr);
    // Skylarks: joined only where one count follows the last by a year.
    g.strokeStyle = ACID;
    g.lineWidth = 1.5 * dpr;
    THF_SKYLARKS.forEach((s, i) => {
      const prev = THF_SKYLARKS[i - 1];
      if (prev && s.year - prev.year === 1) {
        g.beginPath();
        g.moveTo(X(prev.year), YL(prev.territories));
        g.lineTo(X(s.year), YL(s.territories));
        g.stroke();
      }
    });
    g.fillStyle = ACID;
    for (const s of THF_SKYLARKS) {
      g.beginPath();
      g.arc(X(s.year), YL(s.territories), (small ? 3 : 4.5) * dpr, 0, 6.3);
      g.fill();
    }
  }, [width, at]);
  const flights = at !== null ? THF_FLIGHTS.find((f) => f.year === at) : undefined;
  const larks = at !== null ? THF_SKYLARKS.find((s) => s.year === at) : undefined;
  const inside = at !== null && at >= THF_RECORD_SPAN.from && at <= THF_RECORD_SPAN.to;
  return (
    <>
      <canvas ref={canvas} className="obs-label absolute inset-0 h-full w-full" role="img" aria-label={label} />
      {inside && (
        <span className="obs-label pointer-events-none absolute bottom-3 left-3 text-left" style={{ color: '#fff', background: 'rgba(0,0,0,0.72)', padding: '6px 9px', borderRadius: 6 }}>
          <span className="block">{at}</span>
          <span className="block">{flights ? `${flights.movements.toLocaleString('en-GB')} flights${flights.part ? `, ${flights.part}` : ''}${flights.scan ? ', read from a scan' : ''}` : at! > 2008 ? 'No flights: closed' : 'Flights: no trusted figure'}</span>
          <span className="block" style={{ color: ACID }}>{larks ? `${larks.territories} skylark territories` : 'Skylarks not counted'}</span>
        </span>
      )}
    </>
  );
}

function MapStage({ placeKey, view, year, mode, backdrop, pixelM, hover, label, onBand }: { placeKey: PlaceKey; view: MapKey; onBand?: (band: number | null) => void; year: number; mode: HearingMode; /** A true-colour picture of the 11 km square to lay under the field view. */ backdrop: { src: string; km: number } | null; pixelM: number; hover: { u: number; v: number } | null; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const place = noise[placeKey] as NoisePlace;
  const win = place.windows[WINDOW[view]];
  const rec = place.years[String(year)];
  const [maps, setMaps] = useState<{ key: string; main: Bands; behind: Bands | null; photo: HTMLImageElement | null } | null>(null);
  const [failed, setFailed] = useState(false);
  const bsrc = backdrop?.src ?? null;
  const bkm = backdrop?.km ?? 0;
  const key = `${placeKey}-${view}-${year}-${view === 'hearing' ? (bsrc ?? '') : ''}`;

  useEffect(() => {
    let live = true;
    setFailed(false);
    const main = loadBands(noisePicture(placeKey, view === 'air' ? 'city-air' : view === 'traffic' ? 'square-all' : 'field-all', year));
    const behind = view === 'air' ? loadBands(noisePicture(placeKey, 'city-all', year)) : Promise.resolve(null);
    // The photograph is a nicety: the map still draws if it cannot be had.
    const photo = view === 'hearing' && bsrc ? loadImage(bsrc).catch(() => null) : Promise.resolve(null);
    Promise.all([main, behind, photo])
      .then(([m, b, p]) => live && setMaps({ key, main: m, behind: b, photo: p }))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [key, placeKey, view, year, bsrc]);

  const ready = maps && maps.key === key ? maps : null;
  const quiet = quietestBand(rec.fieldShare);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || !ready) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const S = Math.max(2, Math.round(cv.clientWidth * dpr));
    cv.width = S;
    cv.height = S;
    const g = cv.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#050505';
    g.fillRect(0, 0, S, S);
    const { n, data } = ready.main;
    const img = new ImageData(n, n);
    const put = (i: number, r: number, gg: number, b: number, a = 255) => {
      img.data[i * 4] = r;
      img.data[i * 4 + 1] = gg;
      img.data[i * 4 + 2] = b;
      img.data[i * 4 + 3] = a;
    };
    if (view === 'air') {
      const back = ready.behind;
      for (let i = 0; i < data.length; i++) {
        const b = back ? back.data[i] : 1;
        if (data[i] >= 3) put(i, ...FLAME[data[i]]);
        else if (b === 0) put(i, 5, 5, 5);
        else {
          // The city's ground, with its loud roads and railways as a faint web.
          const v = b >= 7 ? 62 : b === 6 ? 46 : b === 5 ? 33 : 19;
          put(i, v, v, v + 1);
        }
      }
    } else if (view === 'traffic') {
      for (let i = 0; i < data.length; i++) put(i, ...HEAT[data[i]]);
    } else if (mode === 'bands') {
      for (let i = 0; i < data.length; i++) put(i, ...HEAT[data[i]], ready.photo ? 205 : 255);
    } else {
      // Listening area: the photograph shows through where a song still carries, and goes dark where it does not.
      for (let i = 0; i < data.length; i++) {
        const left = listeningShare(data[i] - quiet);
        put(i, 0, 0, 0, Math.round(255 * (1 - Math.pow(left, 0.5))));
      }
    }
    if (ready.photo && view === 'hearing' && bkm) {
      // The middle of the 11 km picture, cut to this window.
      const w = ready.photo.naturalWidth;
      const cut = (win.km / bkm) * w;
      g.imageSmoothingEnabled = true;
      g.drawImage(ready.photo, (w - cut) / 2, (w - cut) / 2, cut, cut, 0, 0, S, S);
      if (mode === 'listening') {
        // The satellite's picture is dark; lift it so that what is left of it reads.
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.7;
        g.drawImage(ready.photo, (w - cut) / 2, (w - cut) / 2, cut, cut, 0, 0, S, S);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
      }
    } else if (view === 'hearing' && mode === 'listening') {
      g.fillStyle = '#6f7a52';
      g.fillRect(0, 0, S, S);
    }
    const off = document.createElement('canvas');
    off.width = off.height = n;
    (off.getContext('2d') as CanvasRenderingContext2D).putImageData(img, 0, 0);
    g.imageSmoothingEnabled = view === 'hearing';
    g.drawImage(off, 0, 0, S, S);

    // The field's boundary, and the one pixel the calendar follows.
    if (view !== 'air') {
      g.strokeStyle = '#fff';
      g.lineWidth = 1.5 * dpr;
      g.lineJoin = 'round';
      for (const ring of place.field.rings) {
        g.beginPath();
        ring.forEach(([lon, lat], i) => {
          const { u, v } = inWindow(place, win.km, lat, lon);
          (i ? g.lineTo : g.moveTo).call(g, u * S, v * S);
        });
        g.closePath();
        g.stroke();
      }
      const side = (pixelM / 1000 / win.km) * S;
      g.lineWidth = 2 * dpr;
      g.strokeStyle = ACID;
      g.strokeRect(S / 2 - side / 2, S / 2 - side / 2, side, side);
    }
  }, [ready, view, mode, place, win.km, pixelM, quiet, bkm]);

  // What is under the pointer.
  let readout: string[] = [];
  let under: number | null = null;
  if (hover && ready) {
    const { n, data } = ready.main;
    const i = Math.min(n - 1, Math.floor(hover.u * n));
    const j = Math.min(n - 1, Math.floor(hover.v * n));
    const band = data[j * n + i];
    const km = Math.hypot(hover.u - 0.5, hover.v - 0.5) * win.km;
    const from = km < 0.1 ? 'At the site' : `${km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`} from the site`;
    if (view === 'air') {
      const all = ready.behind ? ready.behind.data[j * n + i] : 1;
      under = all || null;
      readout = all === 0 ? ['Outside the city: not mapped'] : [band >= 3 ? `Aircraft: ${bandLabel(band, rec.airFloor).toLowerCase()}` : 'Aircraft: 55 dB or less', `All traffic: ${bandLabel(all, rec.allFloor).toLowerCase()}`, from];
    } else if (view === 'traffic' || mode === 'bands') {
      under = band || null;
      readout = [bandLabel(band, rec.allFloor), from];
    } else {
      under = band || null;
      const left = listeningShare(band - quiet);
      readout = [bandLabel(band, rec.allFloor), band <= quiet ? 'Quietest band on the field' : `A song carries over ${left >= 0.1 ? Math.round(left * 100) : (left * 100).toFixed(1)}% of the area`, from];
    }
  }

  useEffect(() => {
    onBand?.(under);
  }, [under, onBand]);
  useEffect(() => () => onBand?.(null), [onBand]);

  const ports = view === 'air' ? (AIRPORTS[placeKey] ?? []) : [];

  return (
    <>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" style={{ imageRendering: view === 'hearing' ? 'auto' : 'pixelated' }} role="img" aria-label={label} />
      {!ready && (
        <p className="obs-label absolute inset-x-0 top-1/2 m-0 -translate-y-1/2 px-6 text-center" style={{ color: '#8a8a8a' }}>
          {failed ? 'The noise map could not be loaded. The numbers beside it still hold.' : 'Loading the noise map'}
        </p>
      )}
      {ready &&
        ports.map((a) => {
          const { u, v } = a.key === 'thf' ? { u: 0.5, v: 0.5 } : inWindow(place, win.km, a.lat, a.lon);
          const on = flying(a, year);
          // Labels sit towards the middle of the picture so they never run off its edge.
          const right = u > 0.6;
          return (
            <span key={a.key} className="pointer-events-none absolute" style={{ left: `${u * 100}%`, top: `${v * 100}%` }}>
              <span className="absolute h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: on ? ACID : 'transparent', border: `1.5px solid ${on ? ACID : '#fff'}` }} />
              <span className="obs-label absolute whitespace-nowrap" style={{ top: 8, ...(right ? { right: -4, textAlign: 'right' } : { left: -4 }), color: '#fff', textShadow: '0 0 6px #000, 0 0 2px #000', fontSize: 10, lineHeight: 1.35 }}>
                {a.name}
                <span className="block" style={{ color: on ? ACID : '#b5b5b5' }}>
                  {on ? (mapped(a, year) ? `Flying in ${year}` : 'Flying, not in this map') : a.closed ? `Closed ${a.closed.slice(0, 4)}` : 'Not yet open'}
                </span>
              </span>
            </span>
          );
        })}
      <span className="obs-label absolute bottom-3 right-3 flex items-center gap-2" style={{ color: '#fff', textShadow: '0 0 6px #000', textTransform: 'none' }}>
        <span style={{ display: 'inline-block', width: '20%', minWidth: 48, height: 2, background: '#fff' }} />
        {fmtKm(win.km * 0.2)}
      </span>
      {readout.length > 0 && (
        <span className="obs-label pointer-events-none absolute right-3 top-3 text-right" style={{ color: '#fff', background: 'rgba(0,0,0,0.72)', padding: '6px 9px', borderRadius: 6 }}>
          {readout.map((r) => (
            <span key={r} className="block">
              {r}
            </span>
          ))}
        </span>
      )}
    </>
  );
}

const rgb = (c: [number, number, number]) => `rgb(${c[0]},${c[1]},${c[2]})`;
const pct = (v: number) => (v > 0 && v < 0.005 ? 'under 1%' : `${Math.round(v * 100)}%`);

export function SoundPanel({ placeKey, view, year, setYear, mode, setMode, seen, ko, band: under }: { placeKey: PlaceKey; view: SoundKey; year: number; setYear: (y: number) => void; mode: HearingMode; setMode: (m: HearingMode) => void; seen: Witnessed; ko: number; /** The band of all traffic noise under the pointer on the picture, if any. */ band: number | null }) {
  const place = noise[placeKey] as NoisePlace;
  const years = useMemo(() => noiseYears(placeKey), [placeKey]);
  const rec = place.years[String(year)];
  if (view === 'record') return <RecordPanel />;
  const chip = (on: boolean) => ({ borderColor: '#fff', background: on ? ACID : 'transparent', color: on ? '#000' : '#fff' });
  const most = Math.max(...years.map((y) => place.years[String(y)].airKm2['55']));
  const share = view === 'hearing' ? rec.fieldShare : rec.squareShare;
  const quiet = quietestBand(rec.fieldShare);
  const lowest = rec.allFloor === 55 ? 2 : 1;
  const birds = seen.groups.Aves ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="obs-label mb-2" style={{ color: '#8a8a8a' }}>
          Year of the city&apos;s noise map
        </p>
        <div className="flex flex-wrap gap-2">
          {years.map((y) => (
            <button key={y} type="button" className="obs-label rounded-full border px-3 py-1.5" style={chip(year === y)} aria-pressed={year === y} onClick={() => setYear(y)}>
              {y}
            </button>
          ))}
        </div>
      </div>

      {view === 'air' && (
        <div>
          <p className="m-0 text-[2.6rem] leading-none tracking-[-0.03em] tabular-nums">
            {rec.airKm2['55'].toFixed(rec.airKm2['55'] < 10 ? 1 : 0)} km²
          </p>
          <p className="obs-label mt-2" style={{ color: '#fff' }}>
            Of Berlin over 55 dB from aircraft in {year}
          </p>
          <ul className="mt-4" aria-label="Ground inside Berlin over 55 dB from aircraft, by year of the map">
            {years.map((y) => {
              const v = place.years[String(y)].airKm2['55'];
              return (
                <li key={y} className="obs-label grid grid-cols-[3.2em_1fr_5.6em] items-center gap-2 border-t py-1.5" style={{ borderColor: '#2e2e2e', color: y === year ? '#fff' : '#8a8a8a' }}>
                  <span>{y}</span>
                  <span className="block h-[6px]" style={{ width: `${Math.max(1.5, (v / most) * 100)}%`, background: y === year ? ACID : '#5a5a5a' }} />
                  <span className="whitespace-nowrap text-right tabular-nums" style={{ textTransform: 'none' }}>
                    {v.toFixed(v < 10 ? 1 : 0)} km²
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4" style={{ color: '#8a8a8a' }}>
            {rec.airNearestKm === null ? 'No ground over 55 dB from aircraft inside the city.' : `The nearest such ground is ${rec.airNearestKm} km from this site.`} Tempelhof stopped flying in 2008 and Tegel in 2020. What is left in the 2022 map is the edge of BER&apos;s noise, which lies mostly outside the city line, computed from 2021 when the pandemic had thinned the flying.
          </p>
          <Studies keys={['dominoni2016', 'deframond2022']} title="What was found at Tegel" />
        </div>
      )}

      {view === 'hearing' && mode === 'listening' && (
        <div>
          <Studies keys={['barber2010']} title="Where the rule comes from" />
        </div>
      )}

      {view === 'traffic' && (
        <div>
          <p className="m-0 text-[2.6rem] leading-none tracking-[-0.03em] tabular-nums">{pct(shareOver(rec.squareShare, 55))}</p>
          <p className="obs-label mt-2" style={{ color: '#fff' }}>
            Of this square over 55 dB in {year}
          </p>
        </div>
      )}

      {view === 'hearing' && (
        <div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="obs-label rounded-full border px-3 py-1.5" style={chip(mode === 'bands')} aria-pressed={mode === 'bands'} onClick={() => setMode('bands')}>
              Noise
            </button>
            <button type="button" className="obs-label rounded-full border px-3 py-1.5" style={chip(mode === 'listening')} aria-pressed={mode === 'listening'} onClick={() => setMode('listening')}>
              Listening area
            </button>
          </div>
          <p className="m-0 mt-5 text-[2.6rem] leading-none tracking-[-0.03em] tabular-nums">{pct(fieldListening(rec.fieldShare))}</p>
          <p className="obs-label mt-2" style={{ color: '#fff' }}>
            Of the listening area its quietest ground would give, averaged over the field
          </p>
        </div>
      )}

      {view !== 'air' && (
        <ul aria-label={view === 'hearing' ? 'Share of the field in each band of noise' : 'Share of the square in each band of noise'}>
          {share.map((s, i) => {
            const band = i + 1;
            if (band < lowest || (s === 0 && band !== lowest)) return null;
            return (
              <li key={band} className="obs-label grid grid-cols-[10px_1fr_auto] items-center gap-2 border-t py-1.5" style={{ borderColor: '#2e2e2e', color: '#c9c9c9', textTransform: 'none' }}>
                <span className="block h-[10px] w-[10px]" style={{ background: rgb(HEAT[band]), border: '1px solid #4a4a4a' }} />
                <span>
                  {bandLabel(band, rec.allFloor)}
                  {view === 'hearing' && mode === 'listening' && band > quiet ? ` | song area ${pct(listeningShare(band - quiet))}` : ''}
                </span>
                <span className="tabular-nums">{pct(s)}</span>
              </li>
            );
          })}
        </ul>
      )}

      {view === 'hearing' && (
        <p className="m-0" style={{ color: '#8a8a8a' }}>
          Each 5 dB of extra background leaves a listener about a third of the area it could hear across; 10 dB leaves a tenth. That is the geometry of sound spreading from a point, which overstates the loss for a song that carries far, and not a measurement of any bird here. {birds > 0 ? `In microseason ${ko}, people recorded ${birds} ${birds === 1 ? 'bird' : 'birds'} within ${3} km.` : `Nobody recorded a bird within ${3} km in microseason ${ko}.`}
        </p>
      )}

      <Listen band={under ?? rec.siteBand} pointed={under !== null} floor={rec.allFloor} />

      {year < 2022 && view !== 'air' && (
        <p className="obs-label m-0" style={{ color: '#fff', textTransform: 'none' }}>
          THE {year} MAP USES AN OLDER METHOD AND RESOLVES DOWN TO 50 dB; 2022 STOPS AT 55. DO NOT READ A CHANGE BETWEEN THEM AS A CHANGE ON THE GROUND.
        </p>
      )}
    </div>
  );
}

function Studies({ keys, title }: { keys: string[]; title: string }) {
  return (
    <div className="mt-5">
      <p className="obs-label mb-1" style={{ color: '#8a8a8a' }}>
        {title}
      </p>
      <ul>
        {NOISE_STUDIES.filter((st) => keys.includes(st.key)).map((st) => (
          <li key={st.key} className="border-t py-2.5" style={{ borderColor: '#2e2e2e', color: '#c9c9c9' }}>
            {st.says}{' '}
            <a href={`https://doi.org/${st.doi}`} target="_blank" rel="noreferrer" className="obs-label inline-flex min-h-[44px] items-center underline underline-offset-4 [overflow-wrap:anywhere]" style={{ color: '#fff', textTransform: 'none' }}>
              {st.cite}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RecordPanel() {
  const most = THF_SKYLARKS.reduce((a, s) => (s.territories > a.territories ? s : a));
  const last = THF_SKYLARKS[THF_SKYLARKS.length - 1];
  const rows: [string, string][] = [
    ['2005, airport working', `${THF_SKYLARKS[0].territories}`],
    ['2010, first count as a park', `${THF_SKYLARKS[1].territories}`],
    [`${most.year}, the most`, `${most.territories}`],
    [`${last.year}, the latest`, `${last.territories}`],
  ];
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="m-0 text-[2.6rem] leading-none tracking-[-0.03em] tabular-nums">{last.territories}</p>
        <p className="obs-label mt-2" style={{ color: '#fff' }}>
          Skylark territories counted on the field in {last.year}
        </p>
        <ul className="mt-4" aria-label="Skylark territories counted on the field">
          {rows.map(([k, v]) => (
            <li key={k} className="obs-label flex justify-between gap-3 border-t py-1.5" style={{ borderColor: '#2e2e2e', color: '#c9c9c9' }}>
              <span>{k}</span>
              <span className="tabular-nums">{v}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="m-0" style={{ color: '#8a8a8a' }}>
        The larks nested here while aircraft flew: an airfield is mown grass that nobody walks on. No aircraft noise over 55 dB reaches the field in any of the city&apos;s maps since. What reaches it now is the motorway, and people; from April to the end of July part of the field is closed off for the nests. Hollow bars were read from scanned pages; 2002 has no trusted figure; no larks were counted in 2006 to 2009, 2013, 2023 or 2024.
      </p>
    </div>
  );
}

type Player = { ctx: AudioContext; rumble: GainNode; stop: () => void };

/**
 * Something to hear: the skylark recorded on this field, with a generated
 * traffic rumble under it that rises 5 dB for each band of the map. Nothing
 * plays until the button is pressed.
 */
function Listen({ band, pointed, floor }: { band: number; pointed: boolean; floor: number }) {
  const [state, setState] = useState<'off' | 'loading' | 'on' | 'failed'>('off');
  const player = useRef<Player | null>(null);
  const steps = Math.max(0, band - (floor === 55 ? 2 : 1));

  const stop = () => {
    player.current?.stop();
    player.current = null;
    setState((s) => (s === 'failed' ? s : 'off'));
  };
  // Set false when the panel goes, so a recording that finishes loading afterwards is not left playing.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      player.current?.stop();
    };
  }, []);
  // The rumble follows the ground under the pointer.
  useEffect(() => {
    const p = player.current;
    if (p) p.rumble.gain.setTargetAtTime(rumbleGain(steps), p.ctx.currentTime, 0.12);
  }, [steps, state]);
  // A hidden tab should not keep singing.
  useEffect(() => {
    const hide = () => {
      const p = player.current;
      if (!p) return;
      if (document.hidden) void p.ctx.suspend();
      else void p.ctx.resume();
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  const start = async () => {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return setState('failed');
    setState('loading');
    let ctx: AudioContext | null = null;
    try {
      ctx = new AC();
      // Created inside the press, so that phones allow it to sound.
      void ctx.resume();
      const file = await fetch(SKYLARK_SONG.src);
      if (!file.ok) throw new Error('no recording');
      const bytes = await file.arrayBuffer();
      const song = await new Promise<AudioBuffer>((ok, no) => ctx!.decodeAudioData(bytes, ok, no));
      const out = ctx.createDynamicsCompressor();
      out.threshold.value = -18;
      out.ratio.value = 8;
      const master = ctx.createGain();
      master.gain.value = 0;
      master.gain.setTargetAtTime(0.5, ctx.currentTime, 0.25);
      out.connect(master).connect(ctx.destination);

      // The recording, with the field's own low rumble filtered away so that only the song is left.
      const src = ctx.createBufferSource();
      src.buffer = song;
      src.loop = true;
      const hp1 = ctx.createBiquadFilter();
      hp1.type = 'highpass';
      hp1.frequency.value = 2200;
      const hp2 = ctx.createBiquadFilter();
      hp2.type = 'highpass';
      hp2.frequency.value = 2200;
      const songGain = ctx.createGain();
      songGain.gain.value = 10;
      src.connect(hp1).connect(hp2).connect(songGain).connect(out);

      // Generated: noise shaped like distant traffic, strongest low down.
      const len = ctx.sampleRate * 4;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04;
        d[i] = last * 4.5;
      }
      const hum = ctx.createBufferSource();
      hum.buffer = buf;
      hum.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      const rumble = ctx.createGain();
      rumble.gain.value = rumbleGain(steps);
      hum.connect(lp).connect(rumble).connect(out);

      src.start();
      hum.start();
      player.current?.stop();
      const live = ctx;
      const stopIt = () => {
        try {
          src.stop();
          hum.stop();
        } catch {
          /* already stopped */
        }
        void live.close();
      };
      if (!mounted.current) return stopIt();
      player.current = { ctx: live, rumble, stop: stopIt };
      setState('on');
    } catch {
      // A browser allows only a few sound contexts at once: give this one back.
      void ctx?.close().catch(() => {});
      player.current = null;
      if (mounted.current) setState('failed');
    }
  };

  const on = state === 'on';
  return (
    <div className="border-t pt-4" style={{ borderColor: '#2e2e2e' }}>
      <p className="obs-label mb-2" style={{ color: '#8a8a8a' }}>
        Listen: a skylark over the traffic
      </p>
      <button
        type="button"
        className="obs-label rounded-full border px-4 py-1.5"
        style={{ borderColor: '#fff', background: on ? ACID : 'transparent', color: on ? '#000' : '#fff' }}
        aria-pressed={on}
        disabled={state === 'loading'}
        onClick={() => (on ? stop() : void start())}
      >
        {on ? 'Stop the sound' : state === 'loading' ? 'Loading' : 'Play the skylark'}
      </button>
      {state === 'failed' && (
        <p className="obs-label mt-3" role="status" style={{ color: '#fff', textTransform: 'none' }}>
          The sound could not be played in this browser.
        </p>
      )}
      {on && (
        <p className="obs-label mt-3" role="status" style={{ color: '#fff', textTransform: 'none' }}>
          {pointed ? 'UNDER THE POINTER' : 'AT THE SITE'}: {bandLabel(band, floor).toUpperCase()} | RUMBLE {steps === 0 ? 'AT ITS QUIETEST' : `${steps * 5} dB UP`}
        </p>
      )}
      <p className="mt-3" style={{ color: '#8a8a8a' }}>
        The song is real: a skylark recorded on this field on {SKYLARK_SONG.on} by{' '}
        <a href={SKYLARK_SONG.page} target="_blank" rel="noreferrer" className="underline underline-offset-4" style={{ color: '#c9c9c9' }}>
          {SKYLARK_SONG.by}
        </a>{' '}
        (
        <a href={SKYLARK_SONG.licenceUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4" style={{ color: '#c9c9c9' }}>
          {SKYLARK_SONG.licence}
        </a>
        ), with the wind and traffic in it filtered out. The rumble is generated, not recorded: it gets 5 dB louder for each band of the map as you move over the picture. Traffic is low and the song is high, so your ear may still find the song where the map&apos;s single number says it is buried.
      </p>
    </div>
  );
}
