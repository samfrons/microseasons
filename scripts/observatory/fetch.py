import json, urllib.request, time, datetime as dt, sys
PLACES = {
 'berlin': dict(name='Berlin', site='Tempelhofer Feld', lat=52.473, lon=13.404),
 'leipzig': dict(name='Leipzig', site='Auwald floodplain forest', lat=51.357, lon=12.325),
 'kyoto': dict(name='Kyoto', site='Kamo riverbank', lat=35.0254, lon=135.7621),
}
START, END = '2025-02-04', '2026-02-03'
# No models= parameter is sent, so Open-Meteo picks its default ('best match').
# For this period that is most likely ECMWF IFS 9 km, not ERA5. Pin it before re-running.
def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'Accept': 'application/json', 'User-Agent': 'research-prototype'})
            return json.load(urllib.request.urlopen(req, timeout=60))
        except Exception as e:
            print('retry', i, e, file=sys.stderr); time.sleep(2 * (i + 1))
    raise SystemExit('failed ' + url)
def modis(lat, lon, band):
    dates = get(f'https://modis.ornl.gov/rst/api/v1/MOD13Q1/dates?latitude={lat}&longitude={lon}')['dates']
    want = [d for d in dates if '2025-01-10' <= d['calendar_date'] <= '2026-02-10']
    out = {}
    for i in range(0, len(want), 10):
        chunk = want[i:i + 10]
        r = get(f"https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset?latitude={lat}&longitude={lon}&startDate={chunk[0]['modis_date']}&endDate={chunk[-1]['modis_date']}&kmAboveBelow=0&kmLeftRight=0&band={band}")
        for s in r['subset']:
            out[s['calendar_date']] = s['data'][0]
        cell = r['cellsize']
    return out, cell
for key, p in PLACES.items():
    era = get(f"https://archive-api.open-meteo.com/v1/archive?latitude={p['lat']}&longitude={p['lon']}&start_date={START}&end_date={END}&daily=temperature_2m_mean,temperature_2m_min,precipitation_sum,snowfall_sum,soil_temperature_0_to_7cm_mean,soil_moisture_0_to_7cm_mean,cloud_cover_mean&timezone=UTC")
    ndvi, cell = modis(p['lat'], p['lon'], '250m_16_days_NDVI')
    rel, _ = modis(p['lat'], p['lon'], '250m_16_days_pixel_reliability')
    doy, _ = modis(p['lat'], p['lon'], '250m_16_days_composite_day_of_the_year')
    json.dump(dict(place=p, era=dict(grid_lat=era['latitude'], grid_lon=era['longitude'], daily=era['daily'], units=era['daily_units']),
                   modis=dict(cellsize_m=cell, composites=[dict(start=d, ndvi_raw=ndvi[d], reliability=rel.get(d), doy=doy.get(d)) for d in sorted(ndvi)])),
              open(f'raw-{key}.json', 'w'))
    print(key, len(era['daily']['time']), len(ndvi))
