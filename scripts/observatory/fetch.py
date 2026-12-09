import json, os, urllib.request, time, datetime as dt, sys
from places import PLACES, PUBLIC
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
def power(lat, lon):
    """The same seven daily series from NASA POWER (MERRA-2, cloud from CERES SYN1deg), reshaped to
    look like the Open-Meteo answer. A stand-in for when Open-Meteo will not answer: the cell is about
    50 km wide instead of 9, the soil layer is 0 to 10 cm instead of 0 to 7, snowfall is converted from
    water equivalent at Open-Meteo's own 7 cm per 10 mm, and soil water is surface wetness (a share of
    saturation) times a nominal pore space of 0.45, which is an assumption and not a property of the site."""
    j = get(f"https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,T2M_MIN,PRECTOTCORR,PRECSNOLAND,TSOIL1,GWETTOP,CLOUD_AMT&community=AG&longitude={lon}&latitude={lat}&start={START.replace('-', '')}&end={END.replace('-', '')}&format=JSON")
    P = j['properties']['parameter']; days = sorted(P['T2M'])
    col = lambda name, f=lambda v: v: [None if P[name][d] <= -900 else round(f(P[name][d]), 3) for d in days]
    daily = dict(time=[f'{d[:4]}-{d[4:6]}-{d[6:]}' for d in days], temperature_2m_mean=col('T2M'), temperature_2m_min=col('T2M_MIN'),
                 precipitation_sum=col('PRECTOTCORR'), snowfall_sum=col('PRECSNOLAND', lambda v: v * 0.7),
                 soil_temperature_0_to_7cm_mean=col('TSOIL1'), soil_moisture_0_to_7cm_mean=col('GWETTOP', lambda v: v * 0.45), cloud_cover_mean=col('CLOUD_AMT'))
    # MERRA-2 cell centres: every 0.5 degrees of latitude and 0.625 of longitude.
    return dict(latitude=round(lat * 2) / 2, longitude=round((lon + 180) / 0.625) * 0.625 - 180, daily=daily, daily_units={})
MODEL_POWER = dict(source='nasa-power', label='NASA POWER', gridKm=50,
                   note='A coarser stand-in for the usual weather model, whose daily request limit was spent on the day this place was built. Soil is 0 to 10 cm, and soil water is surface wetness scaled by an assumed pore space of 0.45.')
for key, p in PLACES.items():
    # OBS_WEATHER=power takes the cycle year from NASA POWER instead (see power() above).
    use_power = os.environ.get('OBS_WEATHER') == 'power'
    era = power(p['lat'], p['lon']) if use_power else get(f"https://archive-api.open-meteo.com/v1/archive?latitude={p['lat']}&longitude={p['lon']}&start_date={START}&end_date={END}&daily=temperature_2m_mean,temperature_2m_min,precipitation_sum,snowfall_sum,soil_temperature_0_to_7cm_mean,soil_moisture_0_to_7cm_mean,cloud_cover_mean&timezone=UTC")
    ndvi, cell = modis(p['lat'], p['lon'], '250m_16_days_NDVI')
    rel, _ = modis(p['lat'], p['lon'], '250m_16_days_pixel_reliability')
    doy, _ = modis(p['lat'], p['lon'], '250m_16_days_composite_day_of_the_year')
    json.dump(dict(place={k: p[k] for k in PUBLIC if k in p}, model=MODEL_POWER if use_power else None, era=dict(grid_lat=era['latitude'], grid_lon=era['longitude'], daily=era['daily'], units=era['daily_units']),
                   modis=dict(cellsize_m=cell, composites=[dict(start=d, ndvi_raw=ndvi[d], reliability=rel.get(d), doy=doy.get(d)) for d in sorted(ndvi)])),
              open(f'raw-{key}.json', 'w'))
    print(key, len(era['daily']['time']), len(ndvi))
