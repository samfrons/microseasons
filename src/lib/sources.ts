/**
 * Where every number and picture on the observatory page comes from, and what
 * kind of knowledge it is. Each thing a visitor can annotate (a "datum")
 * points at one source, so a note is always attached to a citable origin and
 * to a stated kind: measured, modelled, illustrated, or interpreted.
 *
 * Citations, DOIs and licences were checked against the providers on the
 * `accessed` date; `rawUrl` rebuilds the request a visitor can open themselves.
 */

/** The kinds of knowledge the page keeps apart. */
export const GROUPS = {
  measured: { label: 'Measured', note: 'Recorded by an instrument. Can still be wrong, coarse or missing.' },
  witnessed: { label: 'Witnessed', note: 'Seen and recorded by a person. Shows presence, never absence.' },
  model: { label: 'Model', note: 'Computed, not observed. As good as its assumptions and its grid.' },
  illustration: { label: 'Illustration', note: 'Drawn to show what an instrument would see. No data behind it yet.' },
  interpretation: { label: 'Interpretation', note: 'A reading of the data by a person or a tradition.' },
  local: { label: 'Local knowledge', note: 'What someone who lives there knows.' },
  speculation: { label: 'Speculation', note: 'A proposal for what to watch or try. Untested.' },
} as const;
export type Group = keyof typeof GROUPS;

export interface Source {
  id: string;
  title: string;
  provider: string;
  /** One formatted line, as the provider asks to be cited. */
  citation: string;
  doi: string | null;
  url: string;
  licence: string;
  licenceUrl: string | null;
  /** Wording the provider requires, if any. */
  attribution: string | null;
  resolution: string | null;
  group: Group;
  accessed: string;
  caveats: string[];
}

export interface SitePoint {
  lat: number;
  lon: number;
}

/** What a visitor can attach a note to. `perKo` data belong to one microseason of one place. */
export interface Datum {
  id: string;
  label: string;
  source: string;
  group: Group;
  perKo: boolean;
}

export const DATA: Datum[] = [
  { id: 'satellite.pixel', label: 'Satellite greenness of the site pixel', source: 'mod13q1', group: 'measured', perKo: true },
  { id: 'satellite.fine', label: 'Finer satellite greenness of the site', source: 'sentinel2', group: 'measured', perKo: true },
  { id: 'witnessed.species', label: 'What people recorded nearby', source: 'inaturalist', group: 'witnessed', perKo: true },
  { id: 'soil.map', label: 'Mapped soil at the site', source: 'soilgrids', group: 'model', perKo: false },
  { id: 'model.weather', label: 'Modelled air, rain, snow and cloud', source: 'open-meteo', group: 'model', perKo: true },
  { id: 'model.soil', label: 'Modelled soil temperature and moisture', source: 'open-meteo', group: 'model', perKo: true },
  { id: 'model.voltage', label: 'Mud-cell voltage', source: 'cell-model', group: 'model', perKo: true },
  { id: 'calendar.name', label: 'The borrowed season name', source: 'shichijuniko', group: 'interpretation', perKo: true },
  { id: 'history.station', label: 'The station record of these days', source: 'ghcnd', group: 'measured', perKo: true },
  { id: 'history.shift', label: 'How far the season has moved', source: 'ghcnd', group: 'interpretation', perKo: true },
  { id: 'history.future', label: 'Projected temperature', source: 'cmip6-highresmip', group: 'speculation', perKo: true },
  { id: 'scale.satellite', label: 'Satellite image of the square', source: 'mod13q1', group: 'measured', perKo: false },
  { id: 'scale.terrain', label: 'Terrain of the square', source: 'terrain-tiles', group: 'measured', perKo: false },
  { id: 'scale.field', label: 'Picture of the field', source: 'sentinel2', group: 'measured', perKo: false },
  { id: 'scale.life', label: 'Organisms photographed nearby', source: 'inaturalist', group: 'witnessed', perKo: false },
  { id: 'scale.soil', label: 'Soil profile from the map', source: 'soilgrids', group: 'model', perKo: false },
  { id: 'scale.tomography', label: 'CT slice of a cell', source: 'drawn', group: 'illustration', perKo: false },
  { id: 'scale.kinetics', label: 'Start-up curve', source: 'cell-model', group: 'model', perKo: false },
  { id: 'scale.microscopy', label: 'Microscope view', source: 'drawn', group: 'illustration', perKo: false },
  { id: 'scale.air', label: 'Aircraft noise over the city', source: 'berlin-noise', group: 'model', perKo: false },
  { id: 'scale.traffic', label: 'Traffic noise over the square', source: 'berlin-noise', group: 'model', perKo: false },
  { id: 'scale.hearing', label: 'How far a song carries on the field', source: 'berlin-noise', group: 'model', perKo: false },
  { id: 'scale.record', label: 'Flights and skylark counts at Tempelhof', source: 'thf-skylarks', group: 'witnessed', perKo: false },
];

/** How a visitor can respond to a datum. */
export const STANCES = {
  confirm: 'Matches what I saw',
  dispute: 'Does not match',
  uncertain: 'Not sure it can be trusted',
  blindspot: 'It misses something',
  context: 'Add context',
} as const;
export type Stance = keyof typeof STANCES;

export interface DatumNote {
  target: string;
  stance: Stance;
  text: string;
}

/** A note needs a known target, a known stance and something said. */
/** Where a visitor's notes are kept in their own browser. The homepage and the Observatory share it. */
export const NOTES_STORE = 'ms-observatory-v1';

export function validNote(n: DatumNote): boolean {
  return DATA.some((d) => d.id === n.target) && n.stance in STANCES && n.text.trim().length > 0 && n.text.length <= 280;
}

export const datum = (id: string) => DATA.find((d) => d.id === id);
export const sourceOf = (datumId: string, sources: Source[]) => sources.find((s) => s.id === datum(datumId)?.source);

/** The request a visitor can open to get the same raw data for a site, or null where there is none. */
export function rawUrl(sourceId: string, site: SitePoint): string | null {
  const { lat, lon } = site;
  switch (sourceId) {
    case 'mod13q1':
    case 'ornl-subset':
      return `https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset?latitude=${lat}&longitude=${lon}&band=250m_16_days_NDVI&startDate=A2025161&endDate=A2025161&kmAboveBelow=0&kmLeftRight=0`;
    case 'open-meteo':
      return `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=2025-02-04&end_date=2026-02-03&daily=temperature_2m_mean,temperature_2m_min,precipitation_sum,snowfall_sum,soil_temperature_0_to_7cm_mean,soil_moisture_0_to_7cm_mean,cloud_cover_mean&timezone=UTC`;
    case 'terrain-tiles': {
      const n = 2 ** 12;
      const x = Math.floor(((lon + 180) / 360) * n);
      const y = Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
      return `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/${x}/${y}.png`;
    }
    case 'ghcnd': {
      // The station used for each place; the nearest one to the site asked for.
      const st = [
        { id: 'GME00111445', lat: 52.4683, lon: 13.4039 },
        { id: 'GME00125218', lat: 51.3164, lon: 12.4475 },
        { id: 'JA000047759', lat: 35.017, lon: 135.733 },
        { id: 'GME00130318', lat: 51.4803, lon: 7.2706 },
      ].sort((a, b) => Math.hypot(a.lat - lat, a.lon - lon) - Math.hypot(b.lat - lat, b.lon - lon))[0];
      return `https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access/${st.id}.csv`;
    }
    case 'landsat':
      return `https://planetarycomputer.microsoft.com/api/stac/v1/search?collections=landsat-c2-l2&bbox=${lon - 0.002},${lat - 0.001},${lon + 0.002},${lat + 0.001}&datetime=1985-05-01/1985-09-30&limit=50`;
    case 'nasa-power':
      return `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=TSOIL1&community=AG&longitude=${lon}&latitude=${lat}&start=19810101&end=19901231&format=JSON`;
    case 'cmip6-highresmip':
      return `https://climate-api.open-meteo.com/v1/climate?latitude=${lat}&longitude=${lon}&start_date=2040-01-01&end_date=2040-12-31&daily=temperature_2m_mean&models=CMCC_CM2_VHR4,FGOALS_f3_H,HiRAM_SIT_HR,MRI_AGCM3_2_S,EC_Earth3P_HR,MPI_ESM1_2_XR,NICAM16_8S`;
    case 'sentinel2':
      return `https://planetarycomputer.microsoft.com/api/stac/v1/search?collections=sentinel-2-l2a&bbox=${lon - 0.002},${lat - 0.001},${lon + 0.002},${lat + 0.001}&datetime=2025-02-04/2026-02-03&limit=250`;
    case 'soilgrids':
      return `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lon}&lat=${lat}&property=sand&property=silt&property=clay&property=soc&property=phh2o&property=bdod&depth=0-5cm&depth=5-15cm&depth=15-30cm&depth=30-60cm&value=mean&value=Q0.05&value=Q0.95`;
    case 'inaturalist':
      return `https://www.inaturalist.org/observations?lat=${lat}&lng=${lon}&radius=3&d1=2025-02-04&d2=2026-02-03&verifiable=true`;
    case 'berlin-noise': {
      // The 2022 map of all traffic noise, 3 km around the site, as the city's service draws it. Berlin only.
      if (Math.abs(lat - 52.5) > 0.2 || Math.abs(lon - 13.4) > 0.4) return null;
      const dLat = 1.5 / 111.32;
      const dLon = 1.5 / (111.32 * Math.cos((lat * Math.PI) / 180));
      return `https://gdi.berlin.de/services/wms/ua_stratlaerm_2022?service=WMS&version=1.1.1&request=GetMap&layers=bf_gesamtlaerm_den2022&styles=&srs=CRS:84&bbox=${(lon - dLon).toFixed(5)},${(lat - dLat).toFixed(5)},${(lon + dLon).toFixed(5)},${(lat + dLat).toFixed(5)}&width=600&height=600&format=image/png`;
    }
    default:
      return null;
  }
}
