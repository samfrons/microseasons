"""ISRIC SoilGrids v2.0 at each site: a 250 m map predicted by machine
learning from soil profiles elsewhere. Nobody dug here. Each value comes
with the 5 % and 95 % quantiles of the prediction, kept alongside it.

usage: python3 fetch_soil.py <out.json>"""
import json, urllib.request, urllib.parse, time, sys
PLACES = {'berlin': (52.473, 13.404), 'leipzig': (51.357, 12.325), 'kyoto': (35.0254, 135.7621)}
PROPS = ['sand', 'silt', 'clay', 'soc', 'phh2o', 'bdod']
DEPTHS = ['0-5cm', '5-15cm', '15-30cm', '30-60cm']
out = {}
for key, (lat, lon) in PLACES.items():
    q = [('lon', lon), ('lat', lat)] + [('property', p) for p in PROPS] + [('depth', d) for d in DEPTHS] + [('value', v) for v in ('mean', 'Q0.05', 'Q0.95')]
    url = 'https://rest.isric.org/soilgrids/v2.0/properties/query?' + urllib.parse.urlencode(q)
    for i in range(5):
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'research-prototype'}), timeout=90)); break
        except Exception as e:
            print(key, e, file=sys.stderr); time.sleep(8 * (i + 1))
    layers = {}
    for l in d['properties']['layers']:
        f = l['unit_measure']['d_factor']
        layers[l['name']] = dict(unit=l['unit_measure']['target_units'], depths=[
            dict(label=dp['label'], mean=None if dp['values']['mean'] is None else round(dp['values']['mean'] / f, 2),
                 lo=None if dp['values']['Q0.05'] is None else round(dp['values']['Q0.05'] / f, 2),
                 hi=None if dp['values']['Q0.95'] is None else round(dp['values']['Q0.95'] / f, 2)) for dp in l['depths']])
    out[key] = dict(cellM=250, layers=layers)
    print(key, {k: v['depths'][0] for k, v in layers.items()}, file=sys.stderr)
    time.sleep(13)
json.dump(dict(fetched=time.strftime('%Y-%m-%d'), places=out), open(sys.argv[1], 'w'), separators=(',', ':'))
