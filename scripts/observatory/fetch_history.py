"""Each microseason of each place, year by year.
1. Weather stations (NOAA GHCN-Daily): daily max and min temperature, rain,
   snow depth, as far back as the station goes. Measured.
2. Soil temperature of the top layer (NASA POWER, MERRA-2 reanalysis), 1981 on. Model.
3. Seven climate models to 2050 (Open-Meteo Climate API, CMIP6 HighResMIP),
   each shifted so its 1991-2020 mean for a microseason equals the station's,
   then smoothed over 11 years: climate, not the weather of any one year.
A cycle year Y runs from 4 February Y to 3 February Y+1; the 72 spans keep
the month and day they have in the 2025 cycle. Resumable: ./cache.

usage: python3 fetch_history.py <data.json> <out.json>"""
import json, urllib.request, time, sys, os, hashlib, csv, io, datetime as dt, statistics as st
PLACES = {
    'berlin': dict(lat=52.473, lon=13.404, station='GME00111445', stationName='Berlin-Tempelhof', stationKm=0.5),
    'leipzig': dict(lat=51.357, lon=12.325, station='GME00125218', stationName='Leipzig-Holzhausen', stationKm=9.6),
    'kyoto': dict(lat=35.0254, lon=135.7621, station='JA000047759', stationName='Kyoto', stationKm=2.8),
}
MODELS = ['CMCC_CM2_VHR4', 'FGOALS_f3_H', 'HiRAM_SIT_HR', 'MRI_AGCM3_2_S', 'EC_Earth3P_HR', 'MPI_ESM1_2_XR', 'NICAM16_8S']
LAST = 2025
class Unreachable(Exception): pass
def get(url, raw=False, tries=6):
    os.makedirs('cache', exist_ok=True)
    cf = 'cache/h-' + hashlib.sha1(url.encode()).hexdigest()
    if os.path.exists(cf):
        b = open(cf, 'rb').read()
    else:
        for i in range(tries):
            try:
                b = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'research-prototype'}), timeout=300).read(); open(cf, 'wb').write(b); break
            except Exception as e:
                print('retry', i, str(e)[:90], file=sys.stderr); time.sleep(45 * (i + 1))
        else:
            raise Unreachable(url[:120])
    return b if raw else json.loads(b)
spans0 = json.load(open(sys.argv[1]))['places']['berlin']['spans']
MD = [(s['from'][5:], s['to'][5:]) for s in spans0]
def span_days(Y, k):
    a, b = MD[k]
    d0 = dt.date(Y + (a < '02-04'), int(a[:2]), int(a[3:])); d1 = dt.date(Y + (b < '02-04'), int(b[:2]), int(b[3:]))
    return [d0 + dt.timedelta(n) for n in range((d1 - d0).days + 1)]
def per_ko(daily, y0, y1, how='mean', need=0.6):
    """daily: {date: value}. Returns [[value or None] * 72] per cycle year."""
    out = []
    for Y in range(y0, y1 + 1):
        row = []
        for k in range(72):
            days = span_days(Y, k); v = [daily[d] for d in days if daily.get(d) is not None]
            row.append(None if len(v) < need * len(days) else round(sum(v) if how == 'sum' else sum(v) / len(v), 2))
        out.append(row)
    return out
res = {}
for key, p in PLACES.items():
    # 1. station
    rows = csv.DictReader(io.StringIO(get(f"https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access/{p['station']}.csv", raw=True).decode()))
    t, pr, sd = {}, {}, {}
    for r in rows:
        d = dt.date.fromisoformat(r['DATE'])
        f = lambda c: float(r[c]) / 10 if r.get(c, '').strip() not in ('', '-9999') else None
        hi, lo = f('TMAX'), f('TMIN')
        if hi is not None and lo is not None: t[d] = (hi + lo) / 2
        if f('PRCP') is not None: pr[d] = f('PRCP')
        if r.get('SNWD', '').strip(): sd[d] = float(r['SNWD']) / 10  # mm -> cm
    y0 = min(d.year for d in t) + 1
    temp = per_ko(t, y0, LAST); rain = per_ko(pr, y0, LAST, 'sum', 0.99); snow = per_ko(sd, y0, LAST)
    # 2. soil temperature
    soil = {}
    for a in range(1981, LAST + 2, 10):
        j = get(f"https://power.larc.nasa.gov/api/temporal/daily/point?parameters=TSOIL1&community=AG&longitude={p['lon']}&latitude={p['lat']}&start={a}0101&end={min(a + 9, LAST + 1)}1231&format=JSON")
        for d, v in j['properties']['parameter']['TSOIL1'].items():
            if v > -900: soil[dt.date(int(d[:4]), int(d[4:6]), int(d[6:]))] = v
    soilT = per_ko(soil, 1981, LAST)
    # 3. projections; a place is written without them if the service will not answer.
    try:
        proj = {m: {} for m in MODELS}
        for a in range(1950, 2051, 20):
            j = get(tries=2, url=f"https://climate-api.open-meteo.com/v1/climate?latitude={p['lat']}&longitude={p['lon']}&start_date={a}-01-01&end_date={min(a + 19, 2050)}-12-31&daily=temperature_2m_mean&models={','.join(MODELS)}")
            for m in MODELS:
                for d, v in zip(j['daily']['time'], j['daily'].get(f'temperature_2m_mean_{m}') or []):
                    if v is not None: proj[m][dt.date.fromisoformat(d)] = v
            time.sleep(3)
        grid = dict(lat=j['latitude'], lon=j['longitude'])
        ref = lambda series, base: [st.mean([series[y - base][k] for y in range(1991, 2021) if series[y - base][k] is not None]) for k in range(72)]
        sref = ref(temp, y0)
        smooth = []
        for m in MODELS:
            pk = per_ko(proj[m], 1950, 2049); mref = ref(pk, 1950)
            # 11-year running mean, bias-shifted to the station's 1991-2020 mean.
            rows_m = []
            for Y in range(1960, 2045):
                rows_m.append([st.mean([pk[y - 1950][k] for y in range(Y - 5, Y + 6) if pk[y - 1950][k] is not None]) - mref[k] + sref[k] for k in range(72)])
            smooth.append(rows_m)
        future = dict(from_=1960, lo=[], mid=[], hi=[])
        for i in range(len(smooth[0])):
            vals = [sorted(s[i][k] for s in smooth) for k in range(72)]
            future['lo'].append([round(v[0], 2) for v in vals]); future['mid'].append([round(st.median(v), 2) for v in vals]); future['hi'].append([round(v[-1], 2) for v in vals])
    except Unreachable as e:
        print(key, 'no projections:', e, file=sys.stderr); grid = None; future = dict(from_=1960, lo=[], mid=[], hi=[])
    res[key] = dict(station=dict(id=p['station'], name=p['stationName'], km=p['stationKm']), from_=y0, to=LAST, temp=temp, rain=rain, snow=snow,
                    soil=dict(from_=1981, temp=soilT), future=dict(models=len(MODELS) if future['mid'] else 0, grid=grid, **future))
    print(key, y0, 'ko1', temp[0][0], temp[-1][0], 'summer', temp[0][30], temp[-1][30], 'future mid 2044 ko31', future['mid'][-1][30] if future['mid'] else None, file=sys.stderr)
json.dump(dict(fetched=time.strftime('%Y-%m-%d'), places=res), open(sys.argv[2], 'w'), separators=(',', ':'))
