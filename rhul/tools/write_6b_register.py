"""Writes PHASE6B_BUILDING_REGISTER.md from data/campus.json and data/entrances.json: one line for every significant building, with the five classes of the Phase 6B brief."""
import json, os
from collections import OrderedDict
H = os.path.dirname(os.path.abspath(__file__)); D = json.load(open(os.path.join(H, '../data/campus.json'))); E = json.load(open(os.path.join(H, '../data/entrances.json')))
doors = {}
for d in E['doors']: doors.setdefault(d.get('building'), []).append(d)
ASKED = ["Founder's Building", 'International Building', 'Davison Building', "Students' Union", 'Gowar Hall', 'Sports Centre', 'Bedford Building', 'George Eliot', "Queen's Building", 'John Bowyer Building', 'Omnidrome', 'Chestnuts', 'Tolansky', 'Bourne', 'Wilson', 'Reid Hall', 'Runnymede', 'Penrose Court', 'Highfield Close']
G = OrderedDict()
for b in D['buildings']:
    n = b.get('name')
    if n: G.setdefault(n, []).append(b)
OFF = {'George Eliot, Block G': 'its outline lies 2.5 m from the surveyed roof; trees hide the edge', 'Penrose Court': 'one wing lies about 3 m from the surveyed roof', 'Omnidrome Research & Innovation Centre': 'the outline, which is from the campus map'}
pos = lambda b: 3 if b['id'] == 'omnidrome' else 4 if b.get('name') == 'George Eliot, Block G' else 1 if b['align'].get('matched_to') or b['id'] == 'B25' else 4
hgt = lambda b: 1 if b['evidence']['height'].startswith('surveyed') else 3 if b['evidence']['height'].startswith('published') else 5
fac = lambda b: {'photographs': 2, 'aerial': 3, 'estimated': 4}[b['evidence']['facade']]
def span(v): v = sorted(set(v)); return str(v[0]) if len(v) == 1 else '%d to %d' % (v[0], v[-1])
def door(bs):
    c = [d.get('confidence') for b in bs for d in doors.get(b['id'], [])]
    return '-' if not c else ', '.join('%d %s' % (c.count(k), t) for k, t in (('high', 'photographed'), ('medium', 'partly'), ('low', 'inferred')) if c.count(k))
rows, tally = [], {}
for n, bs in G.items():
    P, Q, F = [pos(b) for b in bs], [hgt(b) for b in bs], [fac(b) for b in bs]; w = max(P + Q + F); best = max(F)
    conf = 'High' if max(P + Q) == 1 and best == 2 else 'Low' if w >= 4 and min(F) >= 4 or max(P) >= 4 else 'Medium'; tally[w] = tally.get(w, 0) + 1
    st = sorted({b.get('storeys') for b in bs if b.get('storeys')}); un = OrderedDict.fromkeys(b['evidence'].get('uncertain') for b in bs if b['evidence'].get('uncertain'))
    if n in OFF: un = OrderedDict.fromkeys([OFF[n]] + list(un))
    ref = OrderedDict.fromkeys(b['evidence'].get('reference') for b in bs if b['evidence'].get('reference'))
    rows.append((not any(a in n for a in ASKED), n, '| %s%s | %s | %s | %s | %s | **%d** | %s | %s | %s | %s |' % (n, ' (%d blocks)' % len(bs) if len(bs) > 1 else '', span(P), span(Q), '%s' % (span(st) if st else '-'), span(F), w, conf, door(bs), '; '.join(list(ref)[:2]) or '-', '; '.join(list(un)[:3]) or '-')))
rows.sort(key=lambda r: (r[0], r[1])); head = ['| Building | Position, outline | Height, roof | Storeys | Front | Class | Confidence | Doors | Source for the front | Not confirmed |', '|---|---|---|---|---|---|---|---|---|---|']
L = ['# Phase 6B: building register', '', 'Written by `tools/write_6b_register.py` from the data that the campus is built from. It covers the %d named buildings or groups; `EVIDENCE_REGISTER.md` also has the unnamed ones.' % len(G), '',
 '## The classes', '', '1. Verified against the laser survey or the map', '2. Supported by photographs', '3. Supported by a published description or an aerial picture', '4. Approximate', '5. Inferred or unresolved', '',
 'Position, height and front are classed apart, because a building can be measured to a few centimetres and still have a guessed front. The class in bold is the **weakest** of the three. Storeys are worked out from the surveyed height and the photographs. Nothing was measured inside the university, and no building has been checked on the spot.', '',
 '| Weakest class | Buildings |', '|---|---|'] + ['| %d | %d |' % (k, tally[k]) for k in sorted(tally)] + ['', '## Buildings named in the brief', ''] + head + [r[2] for r in rows if not r[0]] + ['',
 '**Senate House** is named in the brief, but no source used here (campus maps of August 2025 and June 2026, car park map, OpenStreetMap) shows a building of that name on the Egham campus. It is not in the model and was not invented. If a building is known by that name on campus, its place is needed.', '', '## All other named buildings', ''] + head + [r[2] for r in rows if r[0]] + ['']
open(os.path.join(H, '../PHASE6B_BUILDING_REGISTER.md'), 'w').write('\n'.join(L)); print(tally, len(G))
