"""Area grids for the 'scales' viewer: MODIS NDVI around each site for four
dates of the cycle, and elevation on a regular grid from the open Terrain
Tiles archive.

MODIS pixels lie on NASA's sinusoidal grid, whose rows run east-west but whose
columns lean away from north by atan(longitude in radians x sin(latitude)):
about 10 degrees in Berlin, 54 in Kyoto. To cover a north-up square on the
ground the block of pixels has to be wider than it is tall, so the width asked
for grows with the lean. The corner of the block is kept so the viewer can put
every pixel where it lies on the ground.
Writes scales-raw.json to the working directory."""
from PIL import Image
import json, urllib.request, time, sys, math, os, hashlib
from places import LATLON as PLACES
WANT = ['2025-03-06', '2025-06-10', '2025-09-14', '2025-12-03']
KM = 6
N = 128  # elevation grid, N x N over the same 12 km square, about 94 m apart
def get(url, tries=7):
    os.makedirs('cache', exist_ok=True)
    cf = 'cache/' + hashlib.sha1(url.encode()).hexdigest() + '.json'
    if os.path.exists(cf):
        return json.load(open(cf))
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'Accept': 'application/json', 'User-Agent': 'research-prototype'})
            r = json.load(urllib.request.urlopen(req, timeout=90)); json.dump(r, open(cf, 'w')); return r
        except Exception as e:
            print('retry', i, e, file=sys.stderr); time.sleep(20 * (i + 1))
    raise SystemExit('failed ' + url[:90])
out = {}
for key, (lat, lon) in PLACES.items():
    dates = get(f'https://modis.ornl.gov/rst/api/v1/MOD13Q1/dates?latitude={lat}&longitude={lon}')['dates']
    looks = []
    lean = math.radians(lon) * math.sin(math.radians(lat))
    # One kilometre more each way than the square shown, because the site is not at the centre of its pixel.
    wide = math.ceil((KM + 1) * (1 + abs(lean))) + 1
    for w in WANT:
        d = min(dates, key=lambda x: abs((time.mktime(time.strptime(x['calendar_date'], '%Y-%m-%d')) - time.mktime(time.strptime(w, '%Y-%m-%d')))))
        g = {}
        for band in ('250m_16_days_NDVI', '250m_16_days_pixel_reliability'):
            r = get(f"https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset?latitude={lat}&longitude={lon}&startDate={d['modis_date']}&endDate={d['modis_date']}&kmAboveBelow={KM + 1}&kmLeftRight={wide}&band={band}")
            g[band] = r['subset'][0]['data']; rows, cols, cell, xll, yll = r['nrows'], r['ncols'], r['cellsize'], float(r['xllcorner']), float(r['yllcorner'])
        looks.append(dict(date=d['calendar_date'], rows=rows, cols=cols, cell=cell, xll=xll, yll=yll, ndvi=g['250m_16_days_NDVI'], rel=g['250m_16_days_pixel_reliability']))
        print(key, d['calendar_date'], rows, cols, file=sys.stderr)
    dlat = KM / 111.32; dlon = KM / (111.32 * math.cos(math.radians(lat)))
    # Elevation from the open Terrain Tiles archive (terrarium encoding), zoom 12.
    Z = 12
    def tile(la, lo):
        n = 2 ** Z
        return (lo + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n
    tiles = {}
    def height(la, lo):
        x, y = tile(la, lo)
        k = (int(x), int(y))
        if k not in tiles:
            cf = f'cache/terr-{Z}-{k[0]}-{k[1]}.png'
            if not os.path.exists(cf):
                os.makedirs('cache', exist_ok=True)
                req = urllib.request.Request(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{k[0]}/{k[1]}.png', headers={'User-Agent': 'research-prototype'})
                open(cf, 'wb').write(urllib.request.urlopen(req, timeout=60).read())
            tiles[k] = Image.open(cf).convert('RGB').load()
        r, g, b = tiles[k][min(255, int((x - k[0]) * 256)), min(255, int((y - k[1]) * 256))]
        return round(r * 256 + g + b / 256 - 32768, 1)
    elev = [height(lat + dlat - 2 * dlat * r / (N - 1), lon - dlon + 2 * dlon * c / (N - 1)) for r in range(N) for c in range(N)]
    out[key] = dict(km=KM * 2, lat=lat, lon=lon, looks=looks, elev=dict(n=N, values=elev))
    print(key, 'elev', min(elev), max(elev), file=sys.stderr)
json.dump(out, open('scales-raw.json', 'w'))
