"""Sentinel-2 L2A for each site, through Microsoft's Planetary Computer.
1. Every acquisition over the site in the cycle: the share of the site box
   (the footprint of the 232 m MODIS pixel) that the scene classification
   calls clear, and, where at least 70 % is clear, its mean NDVI.
   Reflectance from processing baseline 04.00 on carries a +1000 offset,
   removed here: NDVI = (B08 - B04) / (B08 + B04 - 2000).
2. True-colour pictures at four dates: the 11.4 km square and a 1.2 km square.
Resumable: responses are cached in ./cache.

usage: python3 fetch_s2.py <out.json> <image dir>"""
import json, urllib.request, urllib.parse, time, sys, os, hashlib, math, io
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from places import LATLON as PLACES, merge_places
START, END = '2025-02-04', '2026-02-03'
WANT = ['2025-03-06', '2025-06-10', '2025-09-14', '2025-12-03']
CLEAR = {4, 5, 6, 7, 11}  # vegetation, bare, water, unclassified, snow
H = {'Accept': 'application/json', 'User-Agent': 'research-prototype'}
PC = 'https://planetarycomputer.microsoft.com/api'
def fetch(url, body=None, raw=False, tries=5):
    os.makedirs('cache', exist_ok=True)
    cf = 'cache/s2-' + hashlib.sha1((url + json.dumps(body or '')).encode()).hexdigest() + ('.bin' if raw else '.json')
    if os.path.exists(cf):
        return open(cf, 'rb').read() if raw else json.load(open(cf))
    for i in range(tries):
        try:
            req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={**H, 'Content-Type': 'application/json'} if body else H)
            b = urllib.request.urlopen(req, timeout=120).read()
            open(cf, 'wb').write(b)
            return b if raw else json.loads(b)
        except Exception as e:
            code = getattr(e, 'code', None)
            if code in (404, 500) and i >= 1:
                return None
            time.sleep(4 * (i + 1))
    return None
def box(lat, lon, half_m):
    d = half_m / 111320; dl = d / math.cos(math.radians(lat))
    return lon - dl, lat - d, lon + dl, lat + d
def poly(b):
    x0, y0, x1, y1 = b
    return {'type': 'Feature', 'properties': {}, 'geometry': {'type': 'Polygon', 'coordinates': [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]}}
def look(item, geo):
    q = lambda extra: f'{PC}/data/v1/item/statistics?' + urllib.parse.urlencode([('collection', 'sentinel-2-l2a'), ('item', item['id'])] + extra)
    s = fetch(q([('assets', 'SCL'), ('categorical', 'true')]), geo)
    out = dict(day=item['properties']['datetime'][:10], sceneCloud=round(item['properties'].get('eo:cloud_cover', -1)), clear=None, ndvi=None)
    if not s:
        return out
    st = s['properties']['statistics']['SCL_b1']
    vals, counts = st['histogram'][1], st['histogram'][0]
    total = sum(counts)
    if not total:
        return out
    out['clear'] = round(sum(c for v, c in zip(vals, counts) if int(v) in CLEAR) / total, 2)
    if out['clear'] >= 0.7:
        n = fetch(q([('expression', '(B08-B04)/(B08+B04-2000)'), ('asset_as_band', 'true')]), geo)
        if n:
            out['ndvi'] = round(list(n['properties']['statistics'].values())[0]['mean'], 3)
    return out
res = {}
os.makedirs(sys.argv[2], exist_ok=True)
for key, (lat, lon) in PLACES.items():
    items, body = [], {'collections': ['sentinel-2-l2a'], 'intersects': {'type': 'Point', 'coordinates': [lon, lat]}, 'datetime': f'{START}/{END}', 'limit': 250,
                       'fields': {'include': ['id', 'properties.datetime', 'properties.eo:cloud_cover'], 'exclude': ['assets', 'links', 'geometry']}}
    url = f'{PC}/stac/v1/search'
    while True:
        r = fetch(url, body)
        items += r['features']
        nxt = [l for l in r.get('links', []) if l['rel'] == 'next']
        if not nxt:
            break
        body = nxt[0].get('body', body)
    # One acquisition can arrive as two overlapping tiles: keep one per minute.
    tiles = sorted(items, key=lambda i: i['properties']['datetime'])
    uniq = {}
    for it in sorted(items, key=lambda i: i['id']):
        uniq.setdefault(it['properties']['datetime'][:16], it)
    items = sorted(uniq.values(), key=lambda i: i['properties']['datetime'])
    geo = poly(box(lat, lon, 116))
    with ThreadPoolExecutor(6) as ex:
        looks = list(ex.map(lambda it: look(it, geo), items))
    print(key, len(items), 'acquisitions', sum(1 for l in looks if l['ndvi'] is not None), 'clear', file=sys.stderr)
    pics = []
    for i, w in enumerate(WANT):
        t = time.mktime(time.strptime(w, '%Y-%m-%d'))
        date_gap = lambda it: abs(time.mktime(time.strptime(it['properties']['datetime'][:10], '%Y-%m-%d')) - t)
        cloud = lambda it: it['properties'].get('eo:cloud_cover', 100)
        best = None
        # A site near the edge of the satellite's swath gets passes that cover only part of
        # the square: take the first candidate whose pictures are whole.
        # First choice: a pass within 25 days whose whole scene is nearly cloud free. Second: one within
        # 45 days on a day the site box itself was clear, whatever the rest of the scene held. Last: the least cloudy.
        site_clear = {}
        for l in looks:
            site_clear[l['day']] = max(site_clear.get(l['day'], 0), l['clear'] or 0)
        def order(it):
            if cloud(it) <= 15 and date_gap(it) < 25 * 86400: return (0, date_gap(it))
            if site_clear.get(it['properties']['datetime'][:10], 0) >= 0.7: return (1, date_gap(it))
            return (2, cloud(it))
        near = [it for it in tiles if date_gap(it) < 45 * 86400]
        for cand in sorted(near, key=order)[:14]:
            ims = {}
            for name, half, px in (('wide', 5675, 720), ('near', 600, 480)):
                b = ','.join(f'{v:.6f}' for v in box(lat, lon, half))
                png = fetch(f'{PC}/data/v1/item/bbox/{b}/{px}x{px}.png?collection=sentinel-2-l2a&item={cand["id"]}&assets=visual', raw=True)
                if png:
                    ims[name] = Image.open(io.BytesIO(png)).convert('RGB')
            if len(ims) == 2 and all(sum(1 for q in im.resize((40, 40)).getdata() if q == (0, 0, 0)) <= 16 for im in ims.values()):
                best = cand
                break
        if best is None:
            print(key, w, 'no whole picture', file=sys.stderr); continue
        for name, im in ims.items():
            im.save(f'{sys.argv[2]}/{key}-{i}-{name}.jpg', quality=84)
        pics.append(dict(day=best['properties']['datetime'][:10], sceneCloud=round(best['properties'].get('eo:cloud_cover', -1)), wide=f'{key}-{i}-wide.jpg', near=f'{key}-{i}-near.jpg'))
        print(key, w, '->', pics[-1], file=sys.stderr)
    res[key] = dict(boxM=232, wideKm=11.35, nearKm=1.2, looks=looks, pictures=pics)
merge_places(sys.argv[1], res, fetched=time.strftime('%Y-%m-%d'))
