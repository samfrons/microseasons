"""Turn the raw downloads from fetch.py into src/data/observatory/data.json.

Usage: python3 scripts/observatory/build.py <dir with raw-*.json> <microseasons-72.json>
One cycle of the 72 microseasons: 4 Feb 2025 to 3 Feb 2026.
"""
import json, os, sys, datetime as dt
from places import PLACES, merge_places

raw_dir, ko_file = sys.argv[1], sys.argv[2]
kos = json.load(open(ko_file))

def span(k):
    sm, sd = map(int, k['start'].split('-')); em, ed = map(int, k['end'].split('-'))
    sy = 2025 if (sm, sd) >= (2, 4) else 2026
    ey = 2025 if (em, ed) >= (2, 4) else 2026
    return dt.date(sy, sm, sd), dt.date(ey, em, ed)

def mean(xs):
    xs = [x for x in xs if x is not None]
    return round(sum(xs) / len(xs), 2) if xs else None

out = {'places': {}}
for key in PLACES:
    if not os.path.exists(f'{raw_dir}/raw-{key}.json'):
        continue
    raw = json.load(open(f'{raw_dir}/raw-{key}.json'))
    d = raw['era']['daily']
    idx = {t: i for i, t in enumerate(d['time'])}
    spans = []
    for k in kos:
        a, b = span(k)
        days = [idx[(a + dt.timedelta(n)).isoformat()] for n in range((b - a).days + 1)]
        pick = lambda f: [d[f][i] for i in days]
        spans.append({
            'id': k['id'], 'from': a.isoformat(), 'to': b.isoformat(),
            'tMean': mean(pick('temperature_2m_mean')), 'tMin': min(pick('temperature_2m_min')),
            'precip': round(sum(pick('precipitation_sum')), 1), 'snow': round(sum(pick('snowfall_sum')), 1),
            'soilT': mean(pick('soil_temperature_0_to_7cm_mean')), 'soilM': mean(pick('soil_moisture_0_to_7cm_mean')),
            'cloud': round(mean(pick('cloud_cover_mean'))),
        })
    looks = []
    for c in raw['modis']['composites']:
        start = dt.date.fromisoformat(c['start'])
        if c['doy'] is None or c['doy'] < 1 or c['ndvi_raw'] <= -3000:
            looks.append({'window': c['start'], 'day': None, 'ndvi': None, 'reliability': c['reliability']})
            continue
        year = start.year + (1 if c['doy'] < start.timetuple().tm_yday else 0)
        day = dt.date(year, 1, 1) + dt.timedelta(c['doy'] - 1)
        looks.append({'window': c['start'], 'day': day.isoformat(), 'ndvi': round(c['ndvi_raw'] * 0.0001, 3), 'reliability': c['reliability']})
    out['places'][key] = {
        **raw['place'],
        **({'model': raw['model']} if raw.get('model') else {}),
        'modelGrid': {'lat': raw['era']['grid_lat'], 'lon': raw['era']['grid_lon']},
        'pixelM': round(raw['modis']['cellsize_m']),
        'spans': spans, 'looks': looks,
    }
allp = merge_places('src/data/observatory/data.json', out['places'], cycle={'from': '2025-02-04', 'to': '2026-02-03'})
print('written', {k: (len(v['spans']), len(v['looks'])) for k, v in allp.items()})
