"""The places the observatory looks at. Every fetcher and builder reads this
one table, so adding a place is one entry here and one run of each script.

  lat, lon      the site point: the centre of the satellite pixel and of every square
  station       NOAA GHCN-Daily station used for the long record, and how far it is
  kind          'city' or 'mine'; a mine also carries the day it closed

Set OBS_PLACES=marl (comma separated) to run a fetcher for some places only.
Fetchers that write a file of all places merge into it, leaving the rest alone.
"""
import json, os

ALL = {
    'berlin': dict(name='Berlin', site='Tempelhofer Feld', lat=52.473, lon=13.404, kind='city',
                   station='GME00111445', stationName='Berlin-Tempelhof', stationKm=0.5),
    'leipzig': dict(name='Leipzig', site='Auwald floodplain forest', lat=51.357, lon=12.325, kind='city',
                    station='GME00125218', stationName='Leipzig-Holzhausen', stationKm=9.6),
    'kyoto': dict(name='Kyoto', site='Kamo riverbank', lat=35.0254, lon=135.7621, kind='city',
                  station='JA000047759', stationName='Kyoto', stationKm=2.8),
    # The pit yard of shafts 3 and 7 of the Auguste Victoria colliery, now the gate.ruhr site.
    # Point: centre of the OpenStreetMap area 'gate.ruhr - Ehemalige Schachtanlage Auguste Victoria'.
    # Closed 18 December 2015. No long station record is closer than Bochum.
    'marl': dict(name='Marl', site='Auguste Victoria colliery, shafts 3/7', lat=51.6896, lon=7.1109, kind='mine', closed='2015-12-18',
                 station='GME00130318', stationName='Bochum', stationKm=25.8),
    # A hamlet on the south fork of Long Island, New York. Point: the farm fields just north of
    # Wainscott Pond, 900 m from the ocean beach. Half of every square around it is the Atlantic.
    'wainscott': dict(name='Wainscott', site='Farm fields north of Wainscott Pond', lat=40.9371, lon=-72.2488, kind='city',
                      station='USC00300889', stationName='Bridgehampton', stationKm=4.4),
}
_only = [k for k in os.environ.get('OBS_PLACES', '').split(',') if k]
PLACES = {k: v for k, v in ALL.items() if not _only or k in _only}
LATLON = {k: (v['lat'], v['lon']) for k, v in PLACES.items()}
#: What goes into data.json for a place: its public description, not the station.
PUBLIC = ('name', 'site', 'lat', 'lon', 'kind', 'closed', 'note')


def merge_places(path, places, **top):
    """Write {**top, 'places': {...}}, keeping places already in the file that this run did not rebuild."""
    old = {}
    if os.path.exists(path):
        old = json.load(open(path)).get('places', {})
    merged = {**old, **places}
    ordered = {k: merged[k] for k in ALL if k in merged}
    json.dump(dict(**top, places=ordered), open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    return ordered
