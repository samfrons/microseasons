"""Join the station, soil, projection, MODIS, picture and record downloads
into one file for the page: src/data/observatory/history.json.

usage: python3 build_history.py <data.json> <history-raw.json> <decades-raw.json> <modis dir> <out.json>"""
import json, sys, datetime as dt
data = json.load(open(sys.argv[1])); hist = json.load(open(sys.argv[2]))['places']; dec = json.load(open(sys.argv[3]))['places']
MD = [(s['from'][5:], s['to'][5:]) for s in data['places']['berlin']['spans']]
def span(Y, k):
    a, b = MD[k]
    return dt.date(Y + (a < '02-04'), int(a[:2]), int(a[3:])), dt.date(Y + (b < '02-04'), int(b[:2]), int(b[3:]))
r1 = lambda g: [[None if v is None else round(v, 1) for v in row] for row in g]
out = {}
for key, h in hist.items():
    # MODIS: the day each composite's pixel was really seen, and whether it could be used.
    looks = []
    for c in json.load(open(f'{sys.argv[4]}/modis-{key}.json')):
        if c.get('doy', -1) is None or c.get('doy', -1) < 1 or c.get('ndvi') is None: continue
        s = dt.date.fromisoformat(c['start']); y = s.year + (c['doy'] < s.timetuple().tm_yday - 30)
        looks.append((dt.date(y, 1, 1) + dt.timedelta(c['doy'] - 1), c['ndvi'], c.get('rel')))
    green = []
    for Y in range(2000, h['to'] + 1):
        row = []
        for k in range(72):
            a, b = span(Y, k); inside = [l for l in looks if a <= l[0] <= b]
            ok = [l for l in inside if l[2] in (0, 1)]
            row.append(round(ok[0][1] / 100) if ok else (-1 if inside else None))
        green.append(row)
    rec = dec[key]['records']; records = []
    for Y in range(2008, h['to'] + 1):
        row = []
        for k in range(72):
            a, b = span(Y, k); row.append(sum(rec.get((a + dt.timedelta(n)).isoformat(), 0) for n in range((b - a).days + 1)))
        records.append(row)
    f = h['future']; cut = 2000 - f['from_']
    out[key] = dict(station=h['station'], to=h['to'], temp=r1(h['temp']), rain=r1(h['rain']), snow=r1(h['snow']),
                    soil=dict(temp=r1(h['soil']['temp'])), future=dict(to=(f['from_'] + len(f['mid']) - 1) if f['mid'] else 1999, models=f['models'], lo=r1(f['lo'][cut:]), mid=r1(f['mid'][cut:]), hi=r1(f['hi'][cut:])),
                    green=dict(v=green), records=dict(n=records), pictures=dec[key]['pictures'])
    out[key]['from'] = h['from_']; out[key]['soil']['from'] = 1981; out[key]['future']['from'] = 2000; out[key]['green']['from'] = 2000; out[key]['records']['from'] = 2008
    print(key, h['from_'], 'green seen', sum(1 for r in green for v in r if v is not None and v >= 0), 'hidden', sum(1 for r in green for v in r if v == -1), 'records', sum(map(sum, records)), file=sys.stderr)
json.dump(dict(built=dt.date.today().isoformat(), places=out), open(sys.argv[5], 'w'), separators=(',', ':'))
