"""What people recorded near each site in each microseason, from iNaturalist.
For every place and span: species counts by group, the most-recorded species,
and up to four openly licensed photographs (CC0 or CC BY) with the credit
their licence requires. Counts show presence only: where nobody looked,
nothing is recorded. Resumable: responses are cached in ./cache.

usage: python3 fetch_inat.py <data.json> <out.json>"""
import json, urllib.request, urllib.parse, time, sys, os, hashlib
from places import PLACES, merge_places
RADIUS_KM = 3
def get(url, tries=6):
    os.makedirs('cache', exist_ok=True)
    cf = 'cache/inat-' + hashlib.sha1(url.encode()).hexdigest() + '.json'
    if os.path.exists(cf):
        return json.load(open(cf))
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'Accept': 'application/json', 'User-Agent': 'research-prototype'})
            r = json.load(urllib.request.urlopen(req, timeout=60)); json.dump(r, open(cf, 'w')); time.sleep(1.05); return r
        except Exception as e:
            print('retry', i, str(e)[:80], file=sys.stderr); time.sleep(15 * (i + 1))
    raise SystemExit('failed ' + url[:100])
data = json.load(open(sys.argv[1]))
out = {}
for key, p in data['places'].items():
    if key not in PLACES:
        continue
    spans = []
    for s in p['spans']:
        q = dict(lat=p['lat'], lng=p['lon'], radius=RADIUS_KM, d1=s['from'], d2=s['to'], verifiable='true', locale='en')
        sc = get('https://api.inaturalist.org/v1/observations/species_counts?' + urllib.parse.urlencode({**q, 'per_page': 500}))
        ob = get('https://api.inaturalist.org/v1/observations?' + urllib.parse.urlencode({**q, 'per_page': 0}))
        ph = get('https://api.inaturalist.org/v1/observations?' + urllib.parse.urlencode({**q, 'photo_license': 'cc0,cc-by', 'quality_grade': 'research', 'per_page': 12, 'order_by': 'votes'}))
        groups = {}
        for r in sc['results']:
            g = r['taxon'].get('iconic_taxon_name') or 'Other'
            groups[g] = groups.get(g, 0) + 1
        top = [dict(name=r['taxon']['name'], common=r['taxon'].get('preferred_common_name'), group=r['taxon'].get('iconic_taxon_name') or 'Other', count=r['count'], id=r['taxon']['id']) for r in sc['results'][:5]]
        photos, seen = [], set()
        for o in ph['results']:
            t = o.get('taxon') or {}
            if not o.get('photos') or t.get('id') in seen:
                continue
            f = o['photos'][0]
            if f.get('license_code') not in ('cc0', 'cc-by'):
                continue
            seen.add(t.get('id'))
            photos.append(dict(url=f['url'].replace('/square.', '/medium.'), credit=f['attribution'], licence=f['license_code'], page=o['uri'],
                               name=t.get('name'), common=t.get('preferred_common_name'), group=t.get('iconic_taxon_name') or 'Other', on=o.get('observed_on')))
            if len(photos) == 4:
                break
        spans.append(dict(id=s['id'], species=sc['total_results'], observations=ob['total_results'], groups=groups, top=top, photos=photos))
        print(key, s['id'], sc['total_results'], ob['total_results'], len(photos), file=sys.stderr)
    out[key] = dict(radiusKm=RADIUS_KM, spans=spans)
merge_places(sys.argv[2], out, fetched=time.strftime('%Y-%m-%d'))
