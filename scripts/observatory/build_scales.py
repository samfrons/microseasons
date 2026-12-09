"""Turn scales-raw.json from fetch_scales.py into src/data/observatory/scales.json:
greenness as whole numbers (NDVI times 100, -1 where there is no value), the
reliability flags as they come, and elevation rounded to the metre.

usage: python3 scripts/observatory/build_scales.py <scales-raw.json> <out.json>"""
import json, os, sys
from places import ALL
raw = json.load(open(sys.argv[1]))
out = json.load(open(sys.argv[2])) if os.path.exists(sys.argv[2]) else {}
for key, r in raw.items():
    n = r['looks'][0]['rows']
    assert all(l['rows'] == n and l['cols'] == n for l in r['looks']), 'the looks are not one square'
    cell = r['looks'][0]['cell']
    out[key] = dict(km=round(n * cell / 1000, 1), n=n, pixelM=round(cell),
                    looks=[dict(date=l['date'], ndvi=[-1 if v <= -3000 else round(v / 100) for v in l['ndvi']], rel=l['rel']) for l in r['looks']],
                    elevN=r['elev']['n'], elev=[round(v) for v in r['elev']['values']], elevKm=r['km'])
    print(key, out[key]['km'], n, min(out[key]['elev']), max(out[key]['elev']), file=sys.stderr)
json.dump({k: out[k] for k in ALL if k in out}, open(sys.argv[2], 'w'), separators=(',', ':'))
