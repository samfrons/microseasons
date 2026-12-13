/**
 * What each of the 72 hanging panels shows: the living culture, the place
 * seen from orbit in that microseason, and the same culture as a microscope
 * would show it.
 *
 * The satellite side is measured: Sentinel-2 passes over the site in that
 * microseason, and the nearest of the four clear-day pictures kept in the
 * prototype. The microscope side is an illustration whose cell density is
 * drawn from the greenness; no microscope has looked at anything.
 */
import { observatory, lookFor, type PlaceKey } from '@/lib/observatory';
import { fine, fineLooks, fineSummary, pictureNear, pictureTiming } from '@/lib/fine';

export const RING_VIEWS = ['both', 'satellite', 'microscope', 'living'] as const;
export type RingView = (typeof RING_VIEWS)[number];

export interface RingPanel {
  n: number;
  from: string;
  to: string;
  /** Sentinel-2 passes in the microseason, and how many saw the ground. */
  passes: number;
  clear: number;
  /** Mean greenness (NDVI) of the clear passes; null when there were none. */
  ndvi: number | null;
  /** Coarser satellite (MODIS, 250 m) in the same span, if it saw the ground. */
  coarseNdvi: number | null;
  /** Which of the kept pictures is nearest, and how many days away it is. */
  picture: number;
  pictureDay: string;
  pictureGapDays: number;
  /** Whether that picture was taken inside the microseason, and its day in words ("taken on 6 March 2025, 26 days after these days"). */
  pictureWithin: boolean;
  pictureText: string;
  /** 0 to 1, for drawing only: how dense the culture and the cells are drawn. */
  green: number;
  /** True when `green` rests on a look inside this microseason. */
  greenMeasured: boolean;
  soilT: number;
}

/** NDVI to a 0..1 drawing density: bare ground near 0.1, full canopy near 0.8. */
export function density(ndvi: number): number {
  return Math.min(1, Math.max(0, (ndvi - 0.1) / 0.7));
}

export function ringPanels(place: PlaceKey): RingPanel[] {
  const p = observatory.places[place];
  return p.spans.slice(0, 72).map((s, i) => {
    const sum = fineSummary(fineLooks(place, s.from, s.to));
    const coarse = lookFor(p.looks, s.from, s.to);
    const mid = new Date((Date.parse(s.from) + Date.parse(s.to)) / 2).toISOString().slice(0, 10);
    const pic = pictureNear(place, mid);
    const when = pictureTiming(pic.picture.day, s.from, s.to);
    const inside = sum.ndvi ?? coarse.inSpan?.ndvi ?? null;
    const fallback = coarse.nearest?.look.ndvi ?? 0.3;
    return {
      n: i + 1,
      from: s.from,
      to: s.to,
      passes: sum.passes,
      clear: sum.clear,
      ndvi: sum.ndvi,
      coarseNdvi: coarse.inSpan?.ndvi ?? null,
      picture: pic.index,
      pictureDay: pic.picture.day,
      pictureGapDays: Math.round(Math.abs(Date.parse(pic.picture.day) - Date.parse(mid)) / 86_400_000),
      pictureWithin: when.within,
      pictureText: when.text,
      green: density(inside ?? fallback),
      greenMeasured: inside !== null,
      soilT: s.soilT,
    };
  });
}

export const pictureFiles = (place: PlaceKey) => fine[place].pictures.map((x) => x.near);
