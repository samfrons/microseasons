"""Every MOD13Q1 composite of each site pixel since February 2000: greenness,
reliability and the day the pixel was actually seen. Resumable: ./cache.

usage: python3 fetch_modis_history.py <place> <out.json> [reverse]
A second run with 'reverse' works from the other end and shares the cache."""
import json, urllib.request, time, sys, os, hashlib
PLACES = {'berlin': (52.473, 13.404), 'leipzig': (51.357, 12.325), 'kyoto': (35.0254, 135.7621)}
def get(url, tries=8):
    os.makedirs('cache', exist_ok=True)
    cf = 'cache/m-' + hashlib.sha1(url.encode()).hexdigest() + '.json'
    if os.path.exists(cf): return json.load(open(cf))
    for i in range(tries):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'Accept': 'application/json', 'User-Agent': 'research-prototype'}), timeout=120)); json.dump(r, open(cf, 'w')); return r
        except Exception as e:
            print('retry', i, str(e)[:80], file=sys.stderr); time.sleep(10 * (i + 1))
    raise SystemExit('failed ' + url)
key = sys.argv[1]; lat, lon = PLACES[key]
dates = [d for d in get(f'https://modis.ornl.gov/rst/api/v1/MOD13Q1/dates?latitude={lat}&longitude={lon}')['dates'] if d['calendar_date'] <= '2026-02-10']
out = {d['calendar_date']: {} for d in dates}
REV = len(sys.argv) > 3
BANDS = [('250m_16_days_NDVI', 'ndvi'), ('250m_16_days_pixel_reliability', 'rel'), ('250m_16_days_composite_day_of_the_year', 'doy')]
for band, name in (BANDS[::-1] if REV else BANDS):
    for i in (list(range(0, len(dates), 10))[::-1] if REV else range(0, len(dates), 10)):
        c = dates[i:i + 10]
        r = get(f"https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset?latitude={lat}&longitude={lon}&startDate={c[0]['modis_date']}&endDate={c[-1]['modis_date']}&kmAboveBelow=0&kmLeftRight=0&band={band}")
        for s in r['subset']: out[s['calendar_date']][name] = s['data'][0]
    print(key, name, 'done', file=sys.stderr)
json.dump([dict(start=d, **v) for d, v in sorted(out.items())], open(sys.argv[2], 'w'), separators=(',', ':'))
