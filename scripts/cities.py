"""Build the offline index from GeoNames city dumps and selected country records."""
from collections import defaultdict
from pathlib import Path
import csv
import json
import sys
import unicodedata
import zipfile

# Smaller destinations and gateway towns missing from the main population cut.
extra = {
    5892532, 6180144, 2657928, 2660253, 2660498, 2844056, 3027301, 256344,
    7290162, 7378343, 1263967, 1270448, 1270743, 7284334, 3170051, 3172769,
    3197538, 3135020, 3142127, 2181625, 2184707, 4033077, 3203925, 5383431,
    6204696, 252920,
}


def fold(name):
    return ''.join(c for c in unicodedata.normalize('NFKD', name.lower())
                   if not unicodedata.combining(c) and c not in ".'")


def variants(row):
    # GeoNames also supplies short codes, long descriptions and punctuation
    # that would conflict with the line format. Keep distinct name variants.
    known = {fold(row[1]), fold(row[2])}
    for name in row[3].split(','):
        if not 3 <= len(name) <= 42 or (len(name) == 3 and name.isupper()):
            continue
        if not all(c.isalpha() or c in " -.'" for c in name):
            continue
        key = fold(name)
        if key not in known:
            yield name
            known.add(key)


preferred = defaultdict(list)
countries = {}
with Path(__file__).with_name('destinations.tsv').open(encoding='utf8') as source:
    for place in csv.DictReader(source, delimiter='\t'):
        ident = place['geonameid']
        preferred[ident].append(place['name'])
        countries[ident] = place['country']
        extra.add(int(ident))


def records(path, size):
    with zipfile.ZipFile(path) as source:
        for line in source.open('cities%d.txt' % size):
            r = line.decode().split('\t')
            if size == 500 and int(r[0]) not in extra:
                continue
            if r[7] not in ('PPLX', 'PPLH', 'PPLQ'):
                yield r


rows = {r[0]: r for r in records(sys.argv[1], 15000)}
for row in records(sys.argv[2], 500):
    rows.setdefault(row[0], row)
# Some islands, villages and landmarks have no entry in the city dumps.
# Read just the requested records from GeoNames' two-letter country files.
missing = countries.keys() - rows.keys()
directory = Path(sys.argv[3])
archives = sorted({countries[i] + '.zip' for i in missing})
unavailable = [name for name in archives if not (directory / name).is_file()]
if unavailable:
    sys.exit('Missing GeoNames archives: ' + ', '.join(unavailable))
for archive in archives:
    cc = archive[:2]
    with zipfile.ZipFile(directory / (cc + '.zip')) as source:
        for line in source.open(cc + '.txt'):
            ident = line.split(b'\t', 1)[0].decode()
            if ident in missing:
                rows[ident] = line.decode().split('\t')
for ident, cc in countries.items():
    if ident not in rows or rows[ident][8] != cc:
        raise ValueError(f'Check GeoNames record {ident} in {cc}')

# The dump assigns these records to neighbouring states or territories.
# Keep the source coordinates. District references are in CREDITS.md.
admin_corrections = {'1255793': '12', '6941979': '39', '7289197': '39', '6954178': '39'}

# Only direct namesakes with comparable populations are candidates for
# local matching. Never demote a curated place, national capital or large city.
ordered = sorted(rows.values(), key=lambda r: -int(r[14]))
by_name = defaultdict(list)
for r in ordered:
    for term in {fold(r[1]), fold(r[2])}:
        if term:
            by_name[term].append(r)
peers = defaultdict(set)
for group in by_name.values():
    for i, r in enumerate(group[:-1]):
        population = int(r[14])
        if r[0] in preferred or r[7] == 'PPLC' or not 0 < population < 250000:
            continue
        for other in group[i + 1:]:
            if int(other[14]) * 2 >= population:
                peers[r[0]].add(int(other[0]))

cities = []
for r in ordered:
    city = [r[1], r[8], admin_corrections.get(r[0], r[10]), float(r[4]), float(r[5]), int(r[0]),
            r[2] if r[2] != r[1] else '', *variants(r)]
    if r[0] in preferred:
        city.append({'prefer': preferred[r[0]]})
    elif r[0] in peers:
        city.append({'peers': sorted(peers[r[0]])})
    cities.append(city)
with open('public/assets/cities.json', 'w', encoding='utf8') as dest:
    # One place per line keeps data updates reviewable.
    dest.write('[\n' + ',\n'.join(json.dumps(c, ensure_ascii=False, separators=(',', ':'))
                                 for c in cities) + '\n]\n')
print(len(cities), 'places and', sum(len(c) - 7 for c in cities) - len(preferred) - len(peers), 'alternate names')
