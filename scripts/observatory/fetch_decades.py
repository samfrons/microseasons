"""1. The 11 km square around each site in true colour every five years since
   the mid-1980s, from Landsat (30 m) through the Planetary Computer: the
   least cloudy summer-half pass within a year of each target.
2. How many iNaturalist records exist per day near each site, every year:
   mostly a history of how many people were looking. Resumable: ./cache.

usage: python3 fetch_decades.py <out.json> <image dir>"""
import json, urllib.request, urllib.parse, time, sys, os, hashlib, math, io
from PIL import Image
PLACES = {'berlin': (52.473, 13.404), 'leipzig': (51.357, 12.325), 'kyoto': (35.0254, 135.7621)}
TARGETS = [1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025]
PC = 'https://planetarycomputer.microsoft.com/api'
def fetch(url, body=None, raw=False, tries=5, pause=0):
    os.makedirs('cache', exist_ok=True)
    cf = 'cache/d-' + hashlib.sha1((url + json.dumps(body or '')).encode()).hexdigest()
    if os.path.exists(cf):
        b = open(cf, 'rb').read(); return b if raw else json.loads(b)
    for i in range(tries):
        try:
            h = {'User-Agent': 'research-prototype', 'Accept': '*/*' if raw else 'application/json'}
            req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={**h, 'Content-Type': 'application/json'} if body else h)
            b = urllib.request.urlopen(req, timeout=120).read(); open(cf, 'wb').write(b); time.sleep(pause); return b if raw else json.loads(b)
        except Exception as e:
            print('retry', i, str(e)[:80], file=sys.stderr); time.sleep(6 * (i + 1))
    return None
os.makedirs(sys.argv[2], exist_ok=True)
res = {}
for key, (lat, lon) in PLACES.items():
    d = 5675 / 111320; dl = d / math.cos(math.radians(lat)); bbox = f'{lon - dl:.6f},{lat - d:.6f},{lon + dl:.6f},{lat + d:.6f}'
    pics = []
    for Y in TARGETS:
        cands = []
        for y in (Y, Y - 1, Y + 1):
            if y > 2025: continue
            r = fetch(f'{PC}/stac/v1/search', dict(collections=['landsat-c2-l2'], intersects=dict(type='Point', coordinates=[lon, lat]), datetime=f'{y}-05-01/{y}-09-30', limit=100,
                      query={'eo:cloud_cover': {'lt': 30}}, fields=dict(include=['id', 'properties.datetime', 'properties.eo:cloud_cover', 'properties.platform'], exclude=['links', 'geometry', 'assets'])))
            for f in (r or {}).get('features', []):
                if f['properties']['platform'] != 'landsat-7': cands.append((y != Y, f['properties']['eo:cloud_cover'], f))
            if any(c[1] < 5 and not c[0] for c in cands): break
        done = False
        for _, cloud, f in sorted(cands, key=lambda c: (c[1] >= 5, c[0], c[1]))[:4]:
            png = fetch(f"{PC}/data/v1/item/bbox/{bbox}/600x600.png?collection=landsat-c2-l2&item={f['id']}&assets=red&assets=green&assets=blue&rescale=7500,13500&color_formula=gamma+RGB+1.3", raw=True)
            if not png: continue
            im = Image.open(io.BytesIO(png)); a = im.convert('RGBA')
            # Skip passes whose swath edge cuts the square.
            if sum(1 for p in a.resize((40, 40)).getdata() if p[3] < 128) > 4: continue
            name = f'{key}-{Y}.jpg'; a.convert('RGB').save(f'{sys.argv[2]}/{name}', quality=84)
            pics.append(dict(target=Y, day=f['properties']['datetime'][:10], platform=f['properties']['platform'], sceneCloud=round(cloud), file=name)); done = True; break
        print(key, Y, pics[-1] if done else 'NONE', file=sys.stderr)
    daily = {}
    for y in range(2008, 2026):
        r = fetch('https://api.inaturalist.org/v1/observations/histogram?' + urllib.parse.urlencode(dict(lat=lat, lng=lon, radius=3, verifiable='true', interval='day', date_field='observed', d1=f'{y}-02-04', d2=f'{y + 1}-02-03')), pause=1.1)
        daily.update(r['results']['day'])
    res[key] = dict(pictures=pics, wideKm=11.35, records=daily)
json.dump(dict(fetched=time.strftime('%Y-%m-%d'), places=res), open(sys.argv[1], 'w'), separators=(',', ':'))
