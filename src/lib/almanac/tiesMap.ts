/**
 * The map behind "what ties this place to others": the world drawn around the
 * place, so that every direction from it is true. Where all the ties lie at
 * about the same distance, distance is true as well (an azimuthal equidistant
 * projection). Where some are ten times further than others, the near ones
 * would all sit on top of the place, so distance is drawn on a curve that
 * gives the near ground more room; the rings on the map then show the scale.
 * Drawn on the server, so the page receives one finished outline and needs
 * no map library.
 */
import { geoPath, geoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology } from 'topojson-specification';
import world from 'world-atlas/land-110m.json';

const EARTH_KM = 6371;
const land = feature(world as unknown as Topology, (world as unknown as Topology).objects.land);

/** The nearest tie is drawn at least this far from the centre, as a share of the map's radius. */
const NEAREST_AT = 0.26;

/** 1 where distance can be drawn true; below 1 (never under 0.5) where the near ties need room. */
export function powerFor(nearestKm: number, reachKm: number): number {
  const share = nearestKm / reachKm;
  if (!(share > 0) || share >= NEAREST_AT) return 1;
  return Math.round(Math.max(0.5, Math.log(NEAREST_AT) / Math.log(share)) * 100) / 100;
}

export function mapAround(place: { latitude: number; longitude: number }, reachKm: number, nearestKm: number, size = 640) {
  const reach = reachKm / EARTH_KM;
  const power = powerFor(nearestKm, reachKm);
  // A point at angle c from the centre (in radians) is drawn c^power from it, in its true direction.
  const raw = (lambda: number, phi: number): [number, number] => {
    const c = Math.acos(Math.max(-1, Math.min(1, Math.cos(lambda) * Math.cos(phi))));
    if (c < 1e-9) return [0, 0];
    const k = c ** power / Math.sin(c);
    return [k * Math.cos(phi) * Math.sin(lambda), k * Math.sin(phi)];
  };
  const projection = geoProjection(raw)
    .rotate([-place.longitude, -place.latitude])
    .clipAngle(Math.min(179, (reach * 180) / Math.PI))
    .translate([size / 2, size / 2])
    .scale(size / 2 / reach ** power)
    .precision(0.5);
  return {
    land: geoPath(projection).digits(0)(land) ?? '',
    size,
    reachKm,
    power,
    /** A point's place on the map, as fractions of its width and height. */
    at(p: { latitude: number; longitude: number }): { x: number; y: number } {
      const [x, y] = projection([p.longitude, p.latitude]) ?? [size / 2, size / 2];
      return { x: Math.round((x / size) * 1000) / 1000, y: Math.round((y / size) * 1000) / 1000 };
    },
  };
}
