"""Build the offline index from the GeoNames cities15000 and cities500 dumps."""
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
cities = [[r[1], r[8], r[10], float(r[4]), float(r[5]), int(r[0]),
           r[2] if r[2] != r[1] else '', *variants(r)]
          for r in sorted(rows.values(), key=lambda r: -int(r[14]))]
with open('public/assets/cities.json', 'w', encoding='utf8') as dest:
    # One place per line keeps data updates reviewable.
    dest.write('[\n' + ',\n'.join(json.dumps(c, ensure_ascii=False, separators=(',', ':'))
                                 for c in cities) + '\n]\n')
print(len(cities), 'places and', sum(len(c) - 7 for c in cities), 'alternate names')
