import data from '@/data/observatory/data.json';
import { fine, fineLooks, fineSummary, fineSeen, pictureNear, soil, soilSpread, SOIL_PROPS, witnessed, witnessedIn, photoNear, type PlaceKey, type SoilProp } from '@/lib/place';
import fs from 'fs';
import path from 'path';

const places = (data as unknown as { places: Record<PlaceKey, { spans: { from: string; to: string }[] }> }).places;
const KEYS: PlaceKey[] = ['berlin', 'leipzig', 'kyoto'];

describe('finer satellite', () => {
  it('summarises an empty and a mixed set of passes', () => {
    expect(fineSummary([])).toEqual({ passes: 0, clear: 0, ndvi: null });
    const s = fineSummary([
      { day: 'a', sceneCloud: 0, clear: 1, ndvi: 0.4 },
      { day: 'b', sceneCloud: 90, clear: 0, ndvi: null },
      { day: 'c', sceneCloud: 5, clear: 0.9, ndvi: 0.6 },
    ]);
    expect(s.passes).toBe(3);
    expect(s.clear).toBe(2);
    expect(s.ndvi).toBeCloseTo(0.5);
  });
  it('only gives greenness where most of the box was clear, and keeps it in range', () => {
    for (const k of KEYS)
      for (const l of fine[k].looks) {
        if (l.ndvi !== null) {
          expect(l.clear as number).toBeGreaterThanOrEqual(0.7);
          expect(l.ndvi).toBeGreaterThan(-0.2);
          expect(l.ndvi).toBeLessThan(1);
        }
      }
  });
  it('sees more of the year than not, but never all of it', () => {
    for (const k of KEYS) {
      const n = fineSeen(k, places[k].spans);
      expect(n).toBeGreaterThan(20);
      expect(n).toBeLessThan(72);
    }
  });
  it('filters passes by date, inclusive', () => {
    const first = fine.berlin.looks[0].day;
    expect(fineLooks('berlin', first, first).length).toBeGreaterThanOrEqual(1);
    expect(fineLooks('berlin', '1999-01-01', '1999-01-05')).toEqual([]);
  });
  it('has every picture on disk and picks the closest one', () => {
    for (const k of KEYS) for (const p of fine[k].pictures) for (const f of [p.wide, p.near]) expect(fs.existsSync(path.join(process.cwd(), 'public/images/observatory/s2', f))).toBe(true);
    expect(pictureNear('berlin', '2025-06-20').index).toBe(1);
    expect(pictureNear('berlin', '2026-01-20').index).toBe(3);
  });
});

describe('soil map', () => {
  it('gives every property a prediction inside its own range at every depth', () => {
    for (const k of KEYS)
      for (const p of Object.keys(SOIL_PROPS) as SoilProp[]) {
        expect(soil[k].layers[p].depths).toHaveLength(4);
        for (const d of soil[k].layers[p].depths) {
          expect(d.lo as number).toBeLessThanOrEqual(d.mean as number);
          expect(d.hi as number).toBeGreaterThanOrEqual(d.mean as number);
          expect(d.hi as number).toBeLessThanOrEqual(SOIL_PROPS[p].max);
        }
      }
  });
  it('measures how unsure the map is', () => {
    expect(soilSpread({ label: '', mean: 50, lo: 25, hi: 75 })).toBe(1);
    expect(soilSpread({ label: '', mean: null, lo: null, hi: null })).toBeNull();
  });
});

describe('what people recorded', () => {
  it('covers all 72 microseasons of each place', () => {
    for (const k of KEYS) {
      expect(witnessed[k].spans).toHaveLength(72);
      expect(witnessedIn(k, 30).id).toBe(30);
    }
  });
  it('credits and licenses every photograph', () => {
    for (const k of KEYS)
      for (const s of witnessed[k].spans)
        for (const p of s.photos) {
          expect(p.credit.length).toBeGreaterThan(0);
          expect(['cc0', 'cc-by']).toContain(p.licence);
          expect(p.url).toMatch(/^https:\/\//);
          expect(p.page).toMatch(/^https:\/\/www\.inaturalist\.org\/observations\/\d+$/);
        }
  });
  it('finds a photograph near any microseason, wrapping round the year', () => {
    for (const k of KEYS) for (const ko of [1, 36, 72]) expect(photoNear(k, ko)).not.toBeNull();
  });
});
