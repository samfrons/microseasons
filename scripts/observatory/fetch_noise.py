"""Noise maps for the 'scales' viewer: Berlin's strategic noise maps of 2007,
2012, 2017 and 2022 (Umweltatlas Berlin), read from the city's public map
service as pictures and turned back into the 5 dB bands they show.

Three windows, all centred on the site (Tempelhofer Feld):
  city    48 km   aircraft noise, and all traffic noise behind it
  square  11.4 km all traffic noise (road, rail, tram, aircraft), the satellite's square
  field   3 km    all traffic noise over the field itself

The maps are computed by the city from counted traffic; nothing here is a
microphone. Each picture is stored as a grey image whose value is the band
(value = band x 32), so the page can read the band under the pointer.

Bands: 0 outside the mapped area, 1 up to 50, 2 50-55, 3 55-60, 4 60-65,
5 65-70, 6 70-75, 7 over 75 dB(A) L_DEN. Where a map's quietest band is
'55 or less' it is stored as 2 and `floor` says 55.

Run from scripts/observatory:  python3 fetch_noise.py
Writes public/images/observatory/noise/*.png and src/data/observatory/noise.json."""
from PIL import Image
import hashlib, io, json, math, os, sys, time, urllib.parse, urllib.request
from places import LATLON as PLACES

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT_IMG = os.path.join(ROOT, 'public', 'images', 'observatory', 'noise')
OUT_JSON = os.path.join(ROOT, 'src', 'data', 'observatory', 'noise.json')
WMS = 'https://gdi.berlin.de/services/wms/ua_stratlaerm_{y}'
WINDOWS = {'city': dict(km=48, px=600), 'square': dict(km=11.4, px=570), 'field': dict(km=3, px=480)}

# What each colour of each map means, read from the service's own legends on 2026-12-11.
AIR_OLD = {(255, 99, 54): 3, (199, 23, 18): 4, (138, 18, 20): 5, (145, 15, 102): 6, (41, 115, 184): 7, (255, 255, 255): 2}
AIR_2012 = {(235, 84, 19): 3, (179, 21, 4): 4, (138, 19, 7): 5, (122, 9, 86): 6, (41, 115, 184): 7, (255, 255, 255): 2}
ALL_2007 = {(66, 197, 0): 1, (124, 255, 136): 2, (255, 204, 0): 3, (255, 170, 1): 4, (255, 0, 0): 5, (200, 0, 255): 6, (23, 105, 232): 7}
ALL_OLD = {(70, 210, 0): 1, (210, 255, 115): 2, (255, 255, 0): 3, (255, 170, 1): 4, (255, 0, 0): 5, (200, 0, 255): 6, (0, 81, 212): 7}
ALL_2017 = {**{k: v for k, v in ALL_OLD.items() if v != 7}, (0, 90, 230): 7}
NEW = {(255, 255, 255): 2, (226, 242, 191): 3, (243, 198, 131): 4, (205, 70, 62): 5, (117, 8, 92): 6, (67, 10, 74): 7}
YEARS = {
    2007: dict(air=('bd_flug_gesamt_lden2007', AIR_OLD, 55), all=('bg_gesamtlaerm_lden2007', ALL_2007, 50)),
    2012: dict(air=('bd_flug_gesamt_lden2012', AIR_2012, 55), all=('bg_gesamtlaerm_lden2012', ALL_OLD, 50)),
    2017: dict(air=('bd_flug_gesamt_lden', AIR_OLD, 55), all=('bf_gesamtlaerm_lden', ALL_2017, 50)),
    2022: dict(air=('bd_flug_gesamt_den2022', NEW, 55), all=('bf_gesamtlaerm_den2022', NEW, 55)),
}

def get(url, tries=5):
    os.makedirs('cache', exist_ok=True)
    cf = 'cache/noise-' + hashlib.sha1(url.encode()).hexdigest()
    if os.path.exists(cf):
        return open(cf, 'rb').read()
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'research-prototype'})
            d = urllib.request.urlopen(req, timeout=120).read(); open(cf, 'wb').write(d); return d
        except Exception as e:
            print('retry', i, e, file=sys.stderr); time.sleep(10 * (i + 1))
    raise SystemExit('failed ' + url[:120])

def box(lat, lon, km):
    dlat = km / 2 / 111.32; dlon = km / 2 / (111.32 * math.cos(math.radians(lat)))
    return lon - dlon, lat - dlat, lon + dlon, lat + dlat

def bands(year, layer, table, lat, lon, km, px):
    """One window of one map as a list of bands, row by row from the north-west."""
    w, s, e, n = box(lat, lon, km)
    url = f"{WMS.format(y=year)}?service=WMS&version=1.1.1&request=GetMap&layers={layer}&styles=&srs=CRS:84&bbox={w},{s},{e},{n}&width={px}&height={px}&format=image/png&transparent=true"
    im = Image.open(io.BytesIO(get(url))).convert('RGBA')
    out = []; odd = 0
    for r, g, b, a in list(im.getdata()):
        if a == 0:
            out.append(0); continue
        k = table.get((r, g, b))
        if k is None:
            # A blended edge pixel: take the nearest legend colour.
            k = table[min(table, key=lambda c: (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2)]; odd += 1
        out.append(k)
    if odd > 0.02 * len(out):
        raise SystemExit(f'{year} {layer}: {odd} pixels match no legend colour; the map has changed')
    return out

def save(name, values, px):
    im = Image.new('L', (px, px)); im.putdata([v * 32 for v in values])
    os.makedirs(OUT_IMG, exist_ok=True)
    im.save(os.path.join(OUT_IMG, name), optimize=True)

def share(values, inside=None):
    """Share of the mapped pixels in each band, bands 1 to 7."""
    vs = [v for i, v in enumerate(values) if v and (inside is None or inside[i])]
    return [round(sum(1 for v in vs if v == k) / max(1, len(vs)), 4) for k in range(1, 8)]

def outline(lat, lon):
    """The field's boundary from the city's register of green spaces, as rings of [lon, lat]."""
    b = f'{lat - 0.005},{lon - 0.009},{lat + 0.005},{lon + 0.008},urn:ogc:def:crs:EPSG::4326'
    url = 'https://gdi.berlin.de/services/wfs/gruenanlagen?service=WFS&version=2.0.0&request=GetFeature&typeNames=gruenanlagen:gruenanlagen&outputFormat=application/json&srsName=EPSG:4326&bbox=' + b
    fs = [f for f in json.loads(get(url))['features'] if 'Flughafen' in (f['properties'].get('namezusatz') or '')]
    if len(fs) != 1:
        raise SystemExit('field outline not found')
    g = fs[0]['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    return dict(name=fs[0]['properties']['namenr'], areaM2=fs[0]['properties']['katasterfl'], rings=[[[round(x, 5), round(y, 5)] for x, y in poly[0]] for poly in polys])

def mask(rings, lat, lon, km, px):
    """Which pixels of a window lie inside the outline (even-odd rule)."""
    w, s, e, n = box(lat, lon, km)
    m = []
    for j in range(px):
        y = n - (j + 0.5) / px * (n - s)
        for i in range(px):
            x = w + (i + 0.5) / px * (e - w); inside = False
            for ring in rings:
                for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
                    if (y1 > y) != (y2 > y) and x < x1 + (y - y1) / (y2 - y1) * (x2 - x1):
                        inside = not inside
            m.append(inside)
    return m

lat, lon = PLACES['berlin']
field = outline(lat, lon)
fmask = mask(field['rings'], lat, lon, WINDOWS['field']['km'], WINDOWS['field']['px'])
years = {}
for y, spec in YEARS.items():
    rec = dict(airFloor=spec['air'][2], allFloor=spec['all'][2])
    c = WINDOWS['city']
    air = bands(y, *spec['air'][:2], lat, lon, c['km'], c['px']); save(f'berlin-city-air-{y}.png', air, c['px'])
    back = bands(y, *spec['all'][:2], lat, lon, c['km'], c['px']); save(f'berlin-city-all-{y}.png', back, c['px'])
    cell = (c['km'] / c['px']) ** 2
    # Ground inside Berlin where aircraft noise is over 55, 60 and 65 dB, in km2.
    rec['airKm2'] = {str(db): round(sum(1 for a, b in zip(air, back) if a >= k and b) * cell, 1) for db, k in ((55, 3), (60, 4), (65, 5))}
    # How far the nearest ground over 55 dB from aircraft is from the site, km.
    mid = c['px'] / 2
    d = [math.hypot(i % c['px'] + 0.5 - mid, i // c['px'] + 0.5 - mid) for i, a in enumerate(air) if a >= 3]
    rec['airNearestKm'] = round(min(d) * c['km'] / c['px'], 1) if d else None
    q = WINDOWS['square']
    sq = bands(y, *spec['all'][:2], lat, lon, q['km'], q['px']); save(f'berlin-square-all-{y}.png', sq, q['px'])
    rec['squareShare'] = share(sq)
    f = WINDOWS['field']
    fl = bands(y, *spec['all'][:2], lat, lon, f['km'], f['px']); save(f'berlin-field-all-{y}.png', fl, f['px'])
    rec['fieldShare'] = share(fl, fmask)
    rec['siteBand'] = fl[(f['px'] // 2) * f['px'] + f['px'] // 2]
    years[str(y)] = rec
    print(y, rec, file=sys.stderr)

json.dump(dict(
    fetched=time.strftime('%Y-%m-%d'),
    places=dict(berlin=dict(
        lat=lat, lon=lon,
        windows={k: dict(km=v['km'], px=v['px']) for k, v in WINDOWS.items()},
        field=field,
        years=years,
    )),
), open(OUT_JSON, 'w'), separators=(',', ':'))
print('wrote', OUT_JSON, file=sys.stderr)
