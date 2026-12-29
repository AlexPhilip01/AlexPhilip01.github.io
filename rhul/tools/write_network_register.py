#!/usr/bin/env python3
"""Phase 4D: writes rhul/PHASE4D_NETWORK.md, one row for every road, wall, fence and gate."""
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import road_network as RN
D = os.path.join(HERE, '../data'); C = json.load(open(os.path.join(D, 'campus.json'))); E = json.load(open(os.path.join(D, 'environment.json'))); T = json.load(open(os.path.join(D, 'terrain.json')))['near']
Y = np.frombuffer(open(os.path.join(D, 'terrain_near.bin'), 'rb').read(), '<u2').reshape(T['h'], T['w']) / 100
hgt = lambda q: Y[round((q[1] - T['z0']) / T['step']), round((q[0] - T['x0']) / T['step'])]
P = lambda q: '(%.0f, %.0f)' % tuple(q[:2]); reg = {r['way']: r for r in C['road_register']}; RN.widths_used.update({i: (r['width'], r['basis']) for i, r in reg.items()})
RN.set_outline(C['outline']); RN.set_buildings([b['o'] for b in C['buildings'] if b['id'] != 'B25'])
ends = {}
for i in reg:
    for q in (RN.WAYS[i]['p'][0], RN.WAYS[i]['p'][-1]): ends[q] = ends.get(q, 0) + 1
allp = [q for i in reg for q in RN.WAYS[i]['p']]; join = lambda q: allp.count(q) > 1
o = ['# Phase 4D road, wall and gate register', '', 'One row for each mapped road, barrier and gate in the model. Made by `tools/write_network_register.py`.', '',
     '* Coordinates are scene metres: x = Easting − 499900, z = 170500 − Northing. Elevations are metres above Ordnance Datum, from the 2023 laser survey.',
     '* "Way" is the line number in `tools/source/osm2026d.txt.gz` (OpenStreetMap, 29 December 2026, © OpenStreetMap contributors, ODbL).',
     '* **Every line below is a real mapped feature, so its existence and position are verified. Road widths are estimates**, except the two marked "outline", where the tarmac itself is mapped.', '', '## Roads', '',
     '| Way | Road | From | To | Length | Width | Elevation | Direction | Access | Joined at | Line eased | Mapped |', '|---|---|---|---|---|---|---|---|---|---|---|---|']
for i in sorted(reg, key=lambda i: (RN.WAYS[i]['k'] == 'service', i)):
    w = RN.WAYS[i]; t = w['t']; p = RN.line(i); r = reg[i]
    o.append('| %d | %s | %s | %s | %.0f m | %s m%s | %.1f to %.1f | %s | %s | %s | %s | %s |' % (i, t.get('name') or {'parking_aisle': 'Car park aisle', 'driveway': 'Driveway'}.get(t.get('service'), 'Service road' if w['k'] == 'service' else w['k'].capitalize()), P(p[0]), P(p[-1]), RN.seglen(p), ('%.1f' % r['width']).rstrip('0').rstrip('.'), ', outline' if 'outline' in r['basis'] else '', hgt(p[0]), hgt(p[-1]),
        'one way' if t.get('oneway') == 'yes' and i != 526 else 'both', 'restricted' if i in RN.RESTRICTED else 'closed (Piggery Gate)' if i == 716 else {'private': 'private road, destinations only', 'permissive': 'campus', 'customers': 'customers'}.get(t.get('access'), 'public'), {2: 'both ends', 1: 'one end', 0: 'along its length'}[join(w['p'][0]) + join(w['p'][-1])], '%.1f m' % r['eased_m'] if 'eased_m' in r else '–', w['d']))
o += ['', '## Walls, fences and hedges', '', 'Position and length: verified (mapped). Wall heights come from the laser survey where it shows the wall, otherwise 1.5 m (0.9 m for short garden walls). Fence heights are typical, not measured.', '',
      '| Way | Kind | From | To | Mapped | Built | Height | Material | Material confidence | Openings | Nearest road | Mapped on |', '|---|---|---|---|---|---|---|---|---|---|---|---|']
hw = {w['id']: w['h'] for w in E['walls']}; NAME = {29: 'egham-hill-west', 495: 'egham-hill-centre', 133: 'egham-hill-east', 171: 'bakeham-prune-hill', 408: 'north-side-south', 409: 'north-side-west', 410: 'harvest-road', 432: 'packhorse', 860: 'piggery-west', 861: 'piggery-north', 905: 'estates', 766: 'hub-a', 767: 'hub-b'}
from shapely.geometry import LineString
roads = [(i, LineString(RN.line(i))) for i in reg]; n = 0
for b in RN.barriers():
    if not RN.on_campus(b['p']): continue
    n += 1; g = LineString(b['p']); d, i = min((q.distance(g) - reg[i]['width'] / 2, i) for i, q in roads); m = b['t'].get('material') or ('brick' if b['t'].get('wall') == 'brick' else ''); k = b['k']
    conf = 'verified (mapped)' if m else ''
    if b['i'] == 171: m, conf = 'brick', 'Bakeham Lane part verified by photographs; Prune Hill part estimated'
    elif k == 'wall' and not m: m, conf = 'brick', 'estimated'
    elif k in ('fence', 'guard_rail') and not m: m, conf = 'metal railing', 'photographs' if b['i'] == 650 else 'estimated'
    elif k == 'retaining_wall' and not m: m, conf = 'brick', 'estimated'
    h = hw.get(NAME.get(b['i'], 'wall-%d' % b['i'])) if k == 'wall' else 2.0 if b['i'] == 650 else {'fence': 1.25, 'guard_rail': 1.25, 'retaining_wall': .5}.get(k) or next((q['h'] for q in E['hedges'] if math.dist(q['p'][0], b['parts'][0][0]) < 1), 1.4)
    o.append('| %d | %s | %s | %s | %.0f m | %.0f m | %s m | %s | %s | %s | %s | %s |' % (b['i'], k.replace('_', ' '), P(b['p'][0]), P(b['p'][-1]), RN.seglen(b['p']), sum(RN.seglen(q) for q in b['parts']), h, m or '–', conf or '–', '; '.join('%s %.1f m %s' % (P(q), q[2], q[4] or 'way through') for q in b['open']) or '–', '%.1f m from way %d' % (max(d, 0), i) if d < 15 else '–', b['d']))
o += ['', '## Gates', '', 'Driven at from both sides with collisions on. Openings follow the mapped way; no source gives a gate width.', '', '| Gate | Location | Clear width | Mapped as | Cars | On foot | Appearance |', '|---|---|---|---|---|---|---|']
o += ['| %s |' % ' | '.join(r) for r in [
    ('Main gate', '(−248, −106)', '5.5 m', 'gate, one way in', 'In: passes. Out: stopped, with a message', 'open', 'photographs'),
    ('Bakeham Lane exit', '(−375, 84)', 'gap of 8 m between two walls', 'one way out, no gate mapped', 'Out: passes. In: stopped, with a message', 'open', 'photograph, 2009'),
    ('Sports Centre, Prune Hill', '(326, 262)', '6.6 m', 'gate, no other detail', 'Passes both ways', 'open', 'plain posts; design not known'),
    ('Gardeners Lodge', '(−158, −175)', 'road width', 'gate, "no access"; the owner says open', 'Passes both ways', 'open', 'photographs'),
    ('Piggery Gate', '(201, −427)', '–', 'rising bollards', 'Stopped both ways', 'open', 'bollards up'),
    ('Estates', '(219, −416)', '–', 'gate, locked', 'Stopped both ways', 'closed', 'railing gate; design not known'),
    ('Pitches drive, Prune Hill wall', '(97, 226)', '–', 'gate, locked, no access', 'Stopped both ways', 'closed', 'railing gate; design not known'),
    ('Behind Gowar', '(268, 187)', '–', 'swing gate, no motor vehicles', 'Stopped both ways', 'open at the side', 'swing gate'),
    ('Davison lift gate', '(−34, −133)', 'road width', 'lift gate, locked, by permit', 'Passes, with a notice', 'open', 'arm down, lifts for a car'),
    ("Queen's lift gate", '(196, −101)', 'road width', 'lift gate, not locked, by permit', 'Passes, with a notice', 'open', 'arm up'),
    ('George Eliot, west', '(−162, −268)', 'road width', 'lift gate, locked', 'Passes, with a notice', 'open', 'arm down, lifts for a car'),
    ('George Eliot, north', '(−24, −348)', 'road width', 'lift gate, locked', 'Passes, with a notice', 'open', 'arm down, lifts for a car'),
    ('Bakeham Lane footpath', '(−334, 160)', '2.3 m', 'gate', 'No road', 'open', 'plain posts'),
    ('Spring Rise Gate', '(401, −10)', '2.3 m', 'gate, open to walkers', 'No road', 'open', 'plain posts'),
    ('Harvest Road halls', '(−131, −224)', '2.3 m', 'gate, private', 'No road', 'residents', 'plain posts'),
    ('Sports Centre, north cabins', '(393, 62)', '2.3 m', 'gate, locked', 'No road', 'closed', 'railing gate; design not known'),
    ('Sports pitches', '(369, 206)', '2.3 m', 'gate', 'No road', 'open', 'plain posts')]]
open(os.path.join(HERE, '../PHASE4D_NETWORK.md'), 'w').write('\n'.join(o) + '\n'); print(len(reg), 'roads', n, 'barriers', 17, 'gates')
