"""Audit the example independently, using source coordinates and the haversine formula.
Run with the original GeoNames cities15000.zip. No app modules or processed data.
"""
from math import radians, sin, cos, asin, sqrt
from sys import argv
from zipfile import ZipFile

stops = [('Seoul','KR'), ('Tokyo','JP'), ('Singapore','SG'), ('Dubai','AE'),
         ('Cairo','EG'), ('Paris','FR'), ('London','GB')]
coords = {}
with ZipFile(argv[1]) as z:
    for row in z.open('cities15000.txt'):
        r = row.decode().split('\t')
        key = (r[1], r[8])
        if key in stops and (key not in coords or int(r[14]) > coords[key][0]):
            coords[key] = int(r[14]), radians(float(r[4])), radians(float(r[5]))
total = 0
for a,b in zip(stops,stops[1:]):
    _,lat1,lon1 = coords[a]
    _,lat2,lon2 = coords[b]
    h = sin((lat2-lat1)/2)**2 + cos(lat1)*cos(lat2)*sin((lon2-lon1)/2)**2
    distance = 2*6371.0088*asin(sqrt(h))
    print(a[0], b[0], f'{distance:.6f}', round(distance))
    total += distance
print(len(set(stops)), 'cities',len(stops)-1,'legs',len(set(c for _,c in stops)),'countries', f'{total:.6f}',round(total),'km')
