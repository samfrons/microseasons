"""Turn scales-raw.json from fetch_scales.py into one file per place in
src/data/observatory/scales/ (berlin.json, kyoto.json, ...), so that the site
sends a reader only the place being looked at (see src/lib/scales.ts):
greenness as whole numbers (NDVI times 100, -1 where there is no value), the
reliability flags as they come, elevation rounded to the metre, and where the
block of satellite pixels lies on the ground: how far its columns lean from
north, and where in the block the site is.

A new place also needs a line in FILES in src/lib/scales.ts.

usage: python3 scripts/observatory/build_scales.py <scales-raw.json> <out folder>"""
import json, math, os, sys
from places import ALL
R = 6371007.181  # radius of the sphere NASA's sinusoidal grid is drawn on, m
raw = json.load(open(sys.argv[1]))
assert not sys.argv[2].endswith('.json'), 'give the folder src/data/observatory/scales, not a file'
os.makedirs(sys.argv[2], exist_ok=True)
out = {}
for key, r in raw.items():
    l0 = r['looks'][0]
    n, cols, cell = l0['rows'], l0['cols'], l0['cell']
    assert all(l['rows'] == n and l['cols'] == cols and l['xll'] == l0['xll'] and l['yll'] == l0['yll'] for l in r['looks']), 'the looks are not one block'
    lat, lon = math.radians(r['lat']), math.radians(r['lon'])
    # The site in grid units: columns from the west edge of the block, rows from its north edge.
    site_col = (R * lon * math.cos(lat) - l0['xll']) / cell
    site_row = n - (R * lat - l0['yll']) / cell
    assert int(site_row) == n // 2 and int(site_col) == cols // 2, 'the site is not in the middle pixel'
    # The square shown is 11.4 km, north up; the block of pixels is a little larger and has to cover all of it.
    km = 11.4
    for e, nn in ((-1, 1), (1, 1), (1, -1), (-1, -1)):
        east, north = e * km * 500, nn * km * 500
        c, rw = site_col + (east - lon * math.sin(lat) * north) / cell, site_row - north / cell
        assert 0 <= c < cols and 0 <= rw < n, 'the block does not cover the square'
    out[key] = dict(km=km, n=n, cols=cols, pixelM=round(cell), cellM=round(cell, 3),
                    lean=round(lon * math.sin(lat), 4), siteCol=round(site_col, 3), siteRow=round(site_row, 3),
                    looks=[dict(date=l['date'], ndvi=[-1 if v <= -3000 else round(v / 100) for v in l['ndvi']], rel=l['rel']) for l in r['looks']],
                    elevN=r['elev']['n'], elev=[round(v) for v in r['elev']['values']], elevKm=r['km'])
    print(key, out[key]['km'], n, cols, out[key]['lean'], out[key]['siteCol'], out[key]['siteRow'], min(out[key]['elev']), max(out[key]['elev']), file=sys.stderr)
# One file per place; a place that was not fetched this time keeps the file it has.
for key in ALL:
    if key in out:
        json.dump(out[key], open(os.path.join(sys.argv[2], key + '.json'), 'w'), separators=(',', ':'))
