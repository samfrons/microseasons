import file from '@/data/observatory/sources.json';
import { DATA, GROUPS, STANCES, rawUrl, validNote, sourceOf, type Source } from '@/lib/sources';
import { SCALES } from '@/lib/scales';
import { SOUND_VIEWS } from '@/lib/noise';

const SOURCES = file.sources as Source[];

describe('source registry', () => {
  it('cites every source in full', () => {
    expect(SOURCES.length).toBeGreaterThanOrEqual(5);
    expect(file.accessed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const s of SOURCES) {
      expect(s.citation.length).toBeGreaterThan(20);
      expect(s.url).toMatch(/^https:\/\//);
      expect(s.licence.length).toBeGreaterThan(2);
      expect(Object.keys(GROUPS)).toContain(s.group);
      if (s.doi) expect(s.doi).toMatch(/^10\.\d{4,9}\/\S+$/);
      if (s.licenceUrl) expect(s.licenceUrl).toMatch(/^https:\/\//);
    }
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
  });
  it('ties every annotatable datum to a source of the same kind of knowledge', () => {
    for (const d of DATA) {
      const s = sourceOf(d.id, SOURCES);
      expect(s).toBeDefined();
      if (d.group === 'measured' || d.group === 'illustration' || d.group === 'witnessed') expect(s?.group).toBe(d.group);
    }
  });
  it('makes every scale of the viewer annotatable', () => {
    for (const sc of [...SCALES, ...SOUND_VIEWS]) {
      const d = DATA.find((x) => x.id === `scale.${sc.key}`);
      expect(d).toBeDefined();
      expect(GROUPS[d!.group].label).toBe(sc.kind);
    }
  });
  it('rebuilds the raw request for a site wherever the data is public', () => {
    const berlin = { lat: 52.473, lon: 13.404 };
    for (const id of ['mod13q1', 'open-meteo', 'terrain-tiles', 'sentinel2', 'soilgrids', 'inaturalist', 'ghcnd', 'landsat', 'nasa-power', 'cmip6-highresmip']) {
      expect(SOURCES.some((s) => s.id === id)).toBe(true);
      expect(rawUrl(id, berlin)).toMatch(/^https:\/\//);
    }
    expect(rawUrl('terrain-tiles', berlin)).toBe('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2200/1344.png');
    expect(rawUrl('drawn', berlin)).toBeNull();
    expect(rawUrl('berlin-noise', berlin)).toMatch(/^https:\/\/gdi\.berlin\.de\/.*bbox=13\.38\d+,52\.45\d+,13\.42\d+,52\.48\d+/);
    expect(rawUrl('berlin-noise', { lat: 35.0254, lon: 135.7621 })).toBeNull();
  });
});

describe('validNote', () => {
  it('accepts a stance and a remark on a known datum', () => {
    expect(validNote({ target: 'satellite.pixel', stance: 'dispute', text: 'The field was mown that week.' })).toBe(true);
  });
  it('refuses an unknown datum, an empty remark or an over-long one', () => {
    expect(validNote({ target: 'nope', stance: 'confirm', text: 'x' })).toBe(false);
    expect(validNote({ target: 'model.soil', stance: 'confirm', text: '  ' })).toBe(false);
    expect(validNote({ target: 'model.soil', stance: 'confirm', text: 'x'.repeat(281) })).toBe(false);
    expect(Object.keys(STANCES)).toHaveLength(5);
  });
});
