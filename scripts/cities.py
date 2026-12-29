"""Convert the GeoNames cities15000 ZIP to a compact offline index, largest first."""
import json
import sys
import zipfile

with zipfile.ZipFile(sys.argv[1]) as source:
    rows = [line.decode().split('\t') for line in source.open('cities15000.txt')]
rows.sort(key=lambda r: -int(r[14]))
cities = [[r[1], r[8], r[10], float(r[4]), float(r[5]), int(r[0]), r[2] if r[2] != r[1] else '']
          for r in rows if r[7] not in ('PPLX', 'PPLH', 'PPLQ')]
with open('public/assets/cities.json', 'w', encoding='utf8') as dest:
    json.dump(cities, dest, ensure_ascii=False, separators=(',', ':'))
print(len(cities))
