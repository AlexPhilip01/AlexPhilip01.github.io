"""Phase 5: mapped building entrances, pedestrian crossings and named car parks (tools/source/osm2026d.txt.gz, OpenStreetMap, read 29 December 2026).

entrances  [x, z, kind, wheelchair]   kind: main, yes, staircase, secondary... Emergency, service and private doors are left out.
crossings  [x, z, kind]               signals, marked, uncontrolled or unmarked, as mapped
car_parks  [x, z, name]               the middle of each car park that carries a name
wheelchair is only what the map says (yes, no or ''); it is not an access survey.
"""
import road_network as RN

OUT = ('emergency', 'service', 'home')
entrances, crossings, car_parks = [], [], []
for p in RN.POINTS:
    t = p['t']
    if p['k'] == 'entrance' and t.get('entrance') not in OUT and t.get('access') != 'private' and t.get('entrance'):
        entrances.append([p['x'], p['z'], t['entrance'], t.get('wheelchair', '')])
    if p['k'] == 'crossing':
        crossings.append([p['x'], p['z'], {'traffic_signals': 'signals'}.get(t.get('crossing'), t.get('crossing', ''))])
for w in RN.WAYS:
    if w['c'] == 'A' and w['k'] == 'parking' and w['t'].get('name', '').startswith(('Car Park', 'Cark Park')):
        a = x = z = 0.0; q = w['p']
        for (x0, z0), (x1, z1) in zip(q, q[1:] + q[:1]): c = x0 * z1 - x1 * z0; a += c; x += (x0 + x1) * c; z += (z0 + z1) * c
        car_parks.append([round(x / a / 3, 1), round(z / a / 3, 1), w['t']['name'].replace('Cark', 'Car')])
