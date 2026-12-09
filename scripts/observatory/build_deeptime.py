"""Long records for the instrument page: Kyoto cherry flowering, Central Europe
temperature from documents, and blackthorn flowering near Berlin and Leipzig.

  python3 scripts/observatory/build_deeptime.py <cache dir>

Files are downloaded into the cache directory once and read from there.

Sources
  Aono & Kazui 2008; Aono & Saito 2010. Kyoto full-flowering dates of cherry.
    NOAA/WDS Paleoclimatology, kyoto2010flower.txt
  Dobrovolny et al. 2010. Monthly temperature of Central Europe since 1500.
    NOAA/WDS Paleoclimatology, dobrovolny2010temperature-<mon>-noaa.txt
  Deutscher Wetterdienst, Climate Data Center. Phenology, annual reporters,
    wild plants, historical: blackthorn (Schlehe), phase 5, beginning of flowering.
"""
import json, math, os, statistics, sys, urllib.request

CACHE = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'data', 'observatory', 'deeptime.json')
NOAA = 'https://www.ncei.noaa.gov/pub/data/paleo/historical/'
DWD = 'https://opendata.dwd.de/climate_environment/CDC/'
MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
FILES = {
    'kyoto2010flower.txt': NOAA + 'phenology/japan/kyoto2010flower.txt',
    'schlehe.txt': DWD + 'observations_germany/phenology/annual_reporters/wild/historical/PH_Jahresmelder_Wildwachsende_Pflanze_Schlehe_1925_2024_hist.txt',
    'ph_stations.txt': DWD + 'help/PH_Beschreibung_Phaenologie_Stationen_Jahresmelder.txt',
    **{f'dobrovolny2010temperature-{m}-noaa.txt': NOAA + f'europe/dobrovolny2010temperature-{m}-noaa.txt' for m in MONTHS},
}
SITES = {'berlin': (52.52, 13.40), 'leipzig': (51.34, 12.37)}
RADIUS_KM = 40


def path(name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        req = urllib.request.Request(FILES[name], headers={'User-Agent': 'research-prototype'})
        with urllib.request.urlopen(req, timeout=180) as r, open(p, 'wb') as f:
            f.write(r.read())
    return p


def rows(name, enc='utf-8'):
    with open(path(name), encoding=enc) as f:
        return [l.rstrip('\n') for l in f if not l.startswith('#')]


# Kyoto: year, day of year of full flowering, kind of source.
cherry = []
for l in rows('kyoto2010flower.txt')[1:]:
    c = l.split('\t')
    if len(c) > 1 and c[1].strip():
        cherry.append([int(c[0]), int(c[1]), int(c[3]) if c[3].strip() else None])

# Central Europe: anomaly from 1901-2000 by month. Before 1760 it is the
# documentary reconstruction and carries a standard error; after, instruments.
ceu = {'from': 1500, 'to': 0, 'anom': [], 'se': []}
by_month = []
for m in MONTHS:
    d = {}
    for l in rows(f'dobrovolny2010temperature-{m}-noaa.txt')[1:]:
        c = l.split('\t')
        num = lambda x: None if x in ('NA', '') else float(x)
        d[int(c[0])] = (num(c[1]), num(c[4]) if num(c[2]) is None else None)
    by_month.append(d)
ceu['to'] = max(by_month[0])
for y in range(ceu['from'], ceu['to'] + 1):
    ceu['anom'].append([None if by_month[m][y][0] is None else round(by_month[m][y][0], 2) for m in range(12)])
    ceu['se'].append([None if by_month[m][y][1] is None else round(by_month[m][y][1], 2) for m in range(12)])


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (*a, *b))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))


stations = {}
for l in rows('ph_stations.txt', 'latin-1')[1:]:
    c = [x.strip() for x in l.split(';')]
    try:
        stations[int(c[0])] = (float(c[2]), float(c[3]))
    except (ValueError, IndexError):
        pass

obs = {k: {} for k in SITES}
for l in rows('schlehe.txt', 'latin-1')[1:]:
    c = [x.strip() for x in l.split(';')]
    if len(c) < 8 or c[4] != '5' or not c[7]:
        continue
    sid, year, doy = int(c[0]), int(c[1]), int(c[7])
    if sid not in stations or not 30 <= doy <= 180:
        continue
    for k, site in SITES.items():
        if km(site, stations[sid]) <= RADIUS_KM:
            obs[k].setdefault(year, []).append(doy)

thorn = {}
for k, d in obs.items():
    y0, y1 = min(d), max(d)
    thorn[k] = {
        'from': y0,
        'to': y1,
        'radiusKm': RADIUS_KM,
        'doy': [round(statistics.median(d[y]), 1) if y in d else None for y in range(y0, y1 + 1)],
        'n': [len(d.get(y, [])) for y in range(y0, y1 + 1)],
    }

with open(OUT, 'w') as f:
    json.dump({'cherry': cherry, 'ceu': ceu, 'blackthorn': thorn}, f, separators=(',', ':'))
print('cherry', len(cherry), cherry[0], cherry[-1])
print('ceu', ceu['from'], ceu['to'])
for k, t in thorn.items():
    ok = [n for n in t['n'] if n]
    print(k, t['from'], t['to'], 'years with data', len(ok), 'median stations', statistics.median(ok))
