/**
 * What a panel's small screen shows: one of the eight views the site keeps of
 * a place, from the square seen from orbit down to the inside of one cell.
 * Each is drawn from the same records the Observatory's "From orbit to a
 * single cell" section uses, for one place and one microseason, and each says
 * on its face whether it is measured, witnessed, modelled or drawn.
 *
 * Drawn on a 256 by 160 sheet and scaled to whatever it is given.
 */
import { microseasons } from '@/data/microseasons';
import { observatory, type PlaceKey } from '@/lib/observatory';
import { fineLooks, fineSummary, soil, witnessedIn } from '@/lib/place';
import { SCALES, areas, daysToPlateau, inSquare, startupVoltage, usableShare, type ScaleKey } from '@/lib/scales';
import { succession } from '@/lib/succession';

export const SCREEN_KINDS: ScaleKey[] = SCALES.map((s) => s.key);
/** Which view panel i (from 0) shows at a given step: neighbours differ, and each panel goes through all eight. */
export const kindAt = (i: number, step: number): ScaleKey => SCREEN_KINDS[(i + step) % SCREEN_KINDS.length];

const W = 256;
const H = 160;
const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
const SANS = '"Hanken Grotesk", "Helvetica Neue", Arial, sans-serif';
const INK = '#0b0b0b';
const GREY = '#5c5c5c';
const ACID = '#dfff3d';
const dm = (iso: string) => `${+iso.slice(8, 10)}.${+iso.slice(5, 7)}.`;

/** Greenness as a colour: bare ground brown, through straw, to full leaf. */
function green(v: number): string {
  const t = Math.max(0, Math.min(1, (v - 0.05) / 0.8));
  const stops = [
    [150, 116, 86],
    [214, 198, 120],
    [122, 176, 76],
    [22, 96, 44],
  ];
  const f = t * (stops.length - 1);
  const a = stops[Math.floor(f)];
  const b = stops[Math.min(stops.length - 1, Math.floor(f) + 1)];
  const k = f - Math.floor(f);
  return `rgb(${a.map((c, j) => Math.round(c + (b[j] - c) * k)).join(',')})`;
}

/** A repeatable scatter, so an illustration is the same every time it is drawn. */
function seeded(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

const fieldYear = new Map<PlaceKey, (number | null)[]>();
function fieldCurve(place: PlaceKey): (number | null)[] {
  let c = fieldYear.get(place);
  if (!c) {
    c = observatory.places[place].spans.map((s) => fineSummary(fineLooks(place, s.from, s.to)).ndvi);
    fieldYear.set(place, c);
  }
  return c;
}

type G = CanvasRenderingContext2D;
const note = (g: G, lines: string[], x = 138, y = 46) => {
  g.textAlign = 'left';
  lines.forEach((l, k) => {
    g.font = k === 0 ? `500 17px ${SANS}` : `400 9.5px ${MONO}`;
    g.fillStyle = k === 0 ? INK : GREY;
    g.fillText(l, x, y + (k === 0 ? 0 : 6 + k * 13), W - x - 8);
  });
};

const ART: Record<ScaleKey, (g: G, place: PlaceKey, i: number) => string> = {
  satellite(g, place, i) {
    const a = areas[place];
    const span = observatory.places[place].spans[i];
    const mid = (Date.parse(span.from) + Date.parse(span.to)) / 2;
    const look = a.looks.reduce((b, l) => (Math.abs(Date.parse(l.date) - mid) < Math.abs(Date.parse(b.date) - mid) ? l : b), a.looks[0]);
    // Each pixel where it lies on the ground, north up: the satellite's columns lean, so the tiles do.
    const s = (112 * a.cellM) / (a.km * 1000);
    const inside = new Set(inSquare(a));
    let sum = 0;
    let n = 0;
    g.save();
    g.beginPath();
    g.rect(10, 28, 112, 112);
    g.clip();
    g.transform(s, 0, -a.lean * s, s, 66 - s * a.siteCol + a.lean * s * a.siteRow, 84 - s * a.siteRow);
    look.ndvi.forEach((v, k) => {
      const ok = look.rel[k] === 0 || look.rel[k] === 1;
      g.fillStyle = ok && v >= 0 ? green(v / 100) : '#d9d9d9';
      g.fillRect(k % a.cols, Math.floor(k / a.cols), 1.04, 1.04);
      if (ok && v >= 0 && inside.has(k)) {
        sum += v / 100;
        n++;
      }
    });
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.strokeRect(10 + 56 - 4, 28 + 56 - 4, 8, 8);
    note(g, [n ? `NDVI ${(sum / n).toFixed(2)}` : 'No clear look', `${a.km} KM SQUARE`, `${Math.round(usableShare(a, look) * 100)} % USABLE`, `LOOK OF ${dm(look.date)}`]);
    return 'MEASURED FROM ORBIT';
  },
  terrain(g, place) {
    const a = areas[place];
    const lo = Math.min(...a.elev);
    const hi = Math.max(...a.elev);
    const s = 112 / a.elevN;
    const bands = 7;
    a.elev.forEach((e, k) => {
      const b = Math.min(bands - 1, Math.floor(((e - lo) / (hi - lo || 1)) * bands));
      const c = Math.round(238 - b * 26);
      g.fillStyle = `rgb(${c},${c - 4},${c - 12})`;
      g.fillRect(10 + (k % a.elevN) * s, 28 + Math.floor(k / a.elevN) * s, s + 0.3, s + 0.3);
    });
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.strokeRect(10 + 56 - 4, 28 + 56 - 4, 8, 8);
    note(g, [`${Math.round(lo)} to ${Math.round(hi)} m`, 'HEIGHT OF THE GROUND', `${a.elevKm} KM ACROSS`, 'DARKER IS HIGHER']);
    return 'MEASURED TERRAIN';
  },
  field(g, place, i) {
    const c = fieldCurve(place);
    const x = (k: number) => 12 + (k / 71) * 232;
    const y = (v: number) => 126 - Math.max(0, Math.min(1, v)) * 70;
    g.strokeStyle = '#e4e4e4';
    g.lineWidth = 1;
    [0, 0.5, 1].forEach((v) => {
      g.beginPath();
      g.moveTo(12, y(v));
      g.lineTo(244, y(v));
      g.stroke();
    });
    c.forEach((v, k) => {
      if (v === null) return;
      g.fillStyle = green(v);
      g.fillRect(x(k) - 1.4, y(v), 2.8, 126 - y(v));
    });
    g.fillStyle = INK;
    g.fillRect(x(i) - 0.75, 50, 1.5, 78);
    const v = c[i];
    g.font = `500 15px ${SANS}`;
    g.textAlign = i > 44 ? 'right' : 'left';
    g.fillText(v !== null ? `NDVI ${v.toFixed(2)}` : 'No clear pass', x(i) + (i > 44 ? -5 : 5), 46);
    g.textAlign = 'left';
    return 'THE FIELD, 1.2 KM | MEASURED';
  },
  life(g, place, i) {
    const w = witnessedIn(place, i + 1);
    g.fillStyle = INK;
    g.font = `500 44px ${SANS}`;
    g.fillText(String(w.species), 10, 76);
    g.font = `400 9.5px ${MONO}`;
    g.fillStyle = GREY;
    g.fillText('SPECIES SEEN', 10, 92);
    g.fillText(`${w.observations} RECORDS`, 10, 105);
    const groups = Object.entries(w.groups)
      .sort((p, q) => q[1] - p[1])
      .slice(0, 5);
    const max = Math.max(1, ...groups.map((e) => e[1]));
    groups.forEach(([name, count], k) => {
      const yy = 40 + k * 19;
      g.fillStyle = GREY;
      g.fillText(name.toUpperCase().slice(0, 9), 104, yy + 8);
      g.fillStyle = INK;
      g.fillRect(166, yy, (count / max) * 62, 9);
      g.fillText(String(count), 232, yy + 8);
    });
    if (!groups.length) note(g, ['Nobody recorded', 'ANYTHING IN THESE DAYS'], 104, 60);
    return 'WHO WAS SEEN | WITNESSED';
  },
  soil(g, place) {
    const L = soil[place].layers;
    const edges = [0, 5, 15, 30, 60];
    const y = (cm: number) => 30 + (cm / 60) * 100;
    const parts: [keyof typeof L, string][] = [
      ['sand', '#d9c79a'],
      ['silt', '#a58d6a'],
      ['clay', '#6b4f3c'],
    ];
    L.sand.depths.forEach((_, d) => {
      const vals = parts.map(([p]) => L[p].depths[d]?.mean ?? 0);
      const sum = vals.reduce((p, q) => p + q, 0) || 1;
      let x = 44;
      vals.forEach((v, k) => {
        const w = (v / sum) * 120;
        g.fillStyle = parts[k][1];
        g.fillRect(x, y(edges[d]), w, y(edges[d + 1]) - y(edges[d]) - 1);
        x += w;
      });
      g.fillStyle = GREY;
      g.font = `400 9px ${MONO}`;
      g.textAlign = 'right';
      g.fillText(`${edges[d + 1]} CM`, 40, y(edges[d + 1]) - 2);
      g.textAlign = 'left';
    });
    parts.forEach(([p, c], k) => {
      g.fillStyle = c;
      g.fillRect(176, 36 + k * 18, 9, 9);
      g.fillStyle = INK;
      g.font = `400 9.5px ${MONO}`;
      g.fillText(`${String(p).toUpperCase()} ${Math.round(L[p].depths[0]?.mean ?? 0)} %`, 190, 44 + k * 18);
    });
    const ph = L.phh2o.depths[0]?.mean;
    if (ph != null) g.fillText(`PH ${ph.toFixed(1)}`, 176, 100);
    return 'SOIL TO 60 CM | MAPPED MODEL';
  },
  tomography(g, _place, i) {
    // A cut through the thickness of the panel where mud meets water: two panes of glass, mud with the felt anode in it, water above.
    const r = seeded(i + 11);
    const x0 = 22;
    const y0 = 30;
    const w = 100;
    const h = 108;
    const mm = w / 70;
    const z = (v: number) => x0 + v * mm;
    const mudTop = y0 + 34;
    g.fillStyle = '#101010';
    g.fillRect(x0, y0, w, h);
    // Water: dark. Mud: mid-grey with bright grains.
    g.fillStyle = '#4a4a4a';
    g.fillRect(z(14), y0, 42 * mm, mudTop - y0);
    g.fillStyle = '#8f8f8f';
    g.fillRect(z(14), mudTop, 42 * mm, y0 + h - mudTop);
    for (let k = 0; k < 90; k++) {
      const big = r() > 0.85;
      g.fillStyle = r() > 0.25 ? '#dcdcdc' : '#1c1c1c';
      const sz = big ? 2.4 + r() * 2 : 0.8 + r() * 1.2;
      g.fillRect(z(14) + r() * (42 * mm - sz), mudTop + 2 + r() * (y0 + h - mudTop - sz - 2), sz, sz * (0.6 + r() * 0.5));
    }
    // The felt anode: nearly all pore, so darker than the mud; the wire through it shines.
    g.fillStyle = '#505050';
    g.fillRect(z(32), mudTop + 26, 6 * mm, y0 + h - mudTop - 26);
    g.fillStyle = '#ffffff';
    for (let k = 0; k < 3; k++) g.fillRect(z(35) - 1.2 + (k % 2 ? 2 : -2), mudTop + 36 + k * 17, 2.6, 2.6);
    // Glass: as bright as the grains.
    g.fillStyle = '#d6d6d6';
    g.fillRect(z(8), y0, 6 * mm, h);
    g.fillRect(z(56), y0, 6 * mm, h);
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.strokeRect(x0, y0, w, h);
    note(g, ['One panel, sliced', 'GLASS EACH SIDE', 'WATER OVER MUD', 'DARK BAND: FELT ANODE'], 140);
    return 'CT SLICE | DRAWN, NOT SCANNED';
  },
  kinetics(g, place, i) {
    const t = observatory.places[place].spans[i].soilT;
    const top = Math.max(0.05, startupVoltage(Math.max(t, 25), 30) * 1.15);
    const x = (d: number) => 14 + (d / 30) * 150;
    const y = (v: number) => 128 - (v / top) * 82;
    g.strokeStyle = '#e4e4e4';
    g.lineWidth = 1;
    g.strokeRect(14, 46, 150, 82);
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.beginPath();
    for (let d = 0; d <= 30; d += 0.5) (d ? g.lineTo : g.moveTo).call(g, x(d), y(startupVoltage(t, d)));
    g.stroke();
    g.font = `400 9px ${MONO}`;
    g.fillStyle = GREY;
    g.fillText('DAY 0', 14, 140);
    g.textAlign = 'right';
    g.fillText('30', 164, 140);
    g.textAlign = 'left';
    const days = daysToPlateau(t);
    note(g, [`${startupVoltage(t, 30).toFixed(2)} V`, 'AFTER 30 DAYS', `SOIL ${t.toFixed(1)} °C`, days === null ? 'TOO COLD TO START' : `STEADY IN ${Math.round(days)} DAYS`], 174);
    return 'CELL START-UP | MODEL';
  },
  microscopy(g, _place, i) {
    const o = succession[i].organism;
    const r = seeded(i + 101);
    const cx = 72;
    const cy = 84;
    const R = 54;
    g.save();
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = '#f3f6ee';
    g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    for (let k = 0; k < 46; k++) {
      const px = cx - R + r() * 2 * R;
      const py = cy - R + r() * 2 * R;
      const s = 3 + r() * 5;
      g.fillStyle = r() > 0.4 ? o.bright : o.deep;
      g.globalAlpha = 0.85;
      g.beginPath();
      g.ellipse(px, py, s, s * (0.6 + r() * 0.4), r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    g.globalAlpha = 1;
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = INK;
    g.fillRect(96, 128, 22, 1.5);
    note(g, [o.name, 'PROPOSED CULTURE', '50 µm ACROSS', 'NOTHING GROWN YET'], 140);
    return 'MICROSCOPE | DRAWN';
  },
};

/** Draw one screen into the rectangle given: a headed strip, the view, and a line saying how far it can be trusted. */
export function drawScreen(g: G, x: number, y: number, w: number, h: number, kind: ScaleKey, place: PlaceKey, i: number): void {
  const scale = SCALES.find((s) => s.key === kind)!;
  g.save();
  g.translate(x, y);
  g.scale(w / W, h / H);
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, W, H);
  g.fillStyle = ACID;
  g.fillRect(0, 0, W, 22);
  g.fillStyle = INK;
  g.textAlign = 'left';
  g.font = `500 11px ${MONO}`;
  g.fillText(`${i + 1} | ${microseasons[i].nameEn.toUpperCase()}`, 8, 15, 170);
  g.textAlign = 'right';
  g.fillText(scale.tier.toUpperCase(), W - 8, 15);
  g.textAlign = 'left';
  let foot = '';
  try {
    foot = ART[kind](g, place, i);
  } catch {
    foot = 'NO RECORD';
  }
  g.globalAlpha = 1;
  g.textAlign = 'left';
  g.fillStyle = '#e4e4e4';
  g.fillRect(8, 143, W - 16, 1);
  g.fillStyle = GREY;
  g.font = `400 9.5px ${MONO}`;
  g.fillText(foot, 8, 155, W - 16);
  g.restore();
}
