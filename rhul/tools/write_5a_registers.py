"""Writes PHASE5A_BUILDING_ENTRANCES.md and PHASE5A_BUILDING_SIGNAGE.md from data/entrances.json (Founder's doorways come from js/founders.js and are listed by hand)."""
import json, os
H = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = json.load(open(H + '/data/entrances.json')); C = {b['id']: b for b in json.load(open(H + '/data/campus.json'))['buildings']}
sg = {}; [sg.setdefault(s['building'], []).append(s) for s in D['signs']]
FULL = {'davison': 'Emily Wilding Davison Building'}
name = lambda b: FULL.get(b) or C[b].get('name') or 'Building ' + b
LV = {'high': 'High', 'medium': 'Medium', 'low': 'Low', 'not drawn': 'Not drawn'}
def access(d):
    q = d.get('look') or {}; o = []
    if q.get('steps'): o.append(f"{q['steps']} step" + 's' * (q['steps'] > 1))
    if q.get('ramp') in ('left', 'right'): o.append('ramp on the ' + q['ramp'])
    if q.get('rail') or q.get('guard'): o.append('rails')
    if q.get('auto'): o.append('automatic')
    return ', '.join(o) or '-'
def kind(d):
    q = d['look']; o = f"{q['leaves']} lea{'f' if q['leaves'] == 1 else 'ves'}, {q['w']:.2f} m"
    if q.get('canopy'): o += ', ' + {'flat': 'flat canopy', 'glass': 'glass canopy', 'fascia': 'fascia canopy', 'portal': 'portal', 'slate': 'slate canopy on posts', 'hood': 'bracketed hood', 'pergola': 'timber pergola', 'columns': 'canopy on columns', 'portico': 'portico', 'porch': 'gabled porch'}[q['canopy']['t']]
    return o
def path(d):
    p = d.get('path') or {}
    if d['building'] == 'international': return 'none mapped (nearest 22.6 m away)'
    return f"{p['m']} m" if p.get('clear') or p.get('m', 99) < .7 else 'paved forecourt'
n = lambda c: sum(d['confidence'] == c for d in D['doors'])
L = ['# Phase 5A: building entrance register', '', 'Written by `tools/write_5a_registers.py` from `data/entrances.json`. Positions are scene metres (x = Easting - 499900, z = 170500 - Northing); "faces" is the compass bearing the door looks towards.', '',
 f"{len(D['doors'])} entries: **{n('high')} high** (the entrance was photographed for its AccessAble guide and its place agrees with a mapped entrance or the photograph), **{n('medium')} medium** (place or appearance confirmed, not both), **{n('low')} low** (a photographed type of door, placed on the most likely wall), {n('not drawn')} not drawn. Founder's Building adds twelve doorways and gates, listed last.", '',
 'What is approximate everywhere: door widths are to the nearest few centimetres only where the guide gives a clear width; heights, frame sizes, handles, lamp fittings, canopy depths and the exact run of ramps are typical sizes, not measurements. Doors were moved along the wall by up to 3 m where a mapped point fell on a corner. The photographs themselves are not in the repository.', '',
 '| Building | Entrance | x, z | Faces | Door | Steps, ramp, rails | To the path | Confidence | Evidence |', '|---|---|---|---|---|---|---|---|---|']
import math
for d in sorted(D['doors'], key=lambda d: name(d['building'])):
    if 'x' not in d: L.append(f"| {name(d['building'])} | {d['role']} | - | - | - | - | - | {LV[d['confidence']]} | {d['evidence']} |"); continue
    L.append(f"| {name(d['building'])} | {d['role']} | {d['x']:.1f}, {d['z']:.1f} | {round(math.degrees(math.atan2(d['nx'], -d['nz'])) % 360)}° | {kind(d)} | {access(d)} | {path(d)} | {LV[d['confidence']]} | {d['evidence']} |")
L += ['', "## Founder's Building", '', '| Entrance | Number | Confidence | Evidence |', '|---|---|---|---|', "| Founder's West, middle of the south-west front: arched dark green panelled door in a blocked stone surround, ramp with metal rails in front, three steps at the side | 1 | High; the line of the ramp is approximate | AccessAble guide with photographs |", '| Main doorway of the opposite long front, steps | 1 | Medium | Doorway from photographs of the front; door type taken from Founder\'s West |', '| Doorways in the four half wings, steps | 4 | Medium | As above |', '| Doorways from the quadrangles | 4 | Medium | As above |', '| Doorways at the head of the court stairs | 4 | Medium | Stairs photographed in the North Quadrangle; the doors, and the South Quadrangle, follow the same design |', '| North and south gate arches: black iron gates, one leaf shut and one open, with a passage behind | 2 | Medium | AccessAble and Commons photographs; pattern and passage detail simplified |', '',
 '## Buildings without a drawn entrance', '', 'No entrance evidence was found for these, so none was invented: ' + ', '.join(sorted({name(b) for b in C if b not in ('B25', 'lodge', 'boilerhouse-3') and not any(d['building'] == b and 'x' in d for d in D['doors'])})) + '.', '']
open(H + '/PHASE5A_BUILDING_ENTRANCES.md', 'w').write('\n'.join(L))
S = D['signs']; c = lambda k: sum(s['status'] == k for s in S)
L = ['# Phase 5A: building signage register', '', 'Written by `tools/write_5a_registers.py` from `data/entrances.json`, which is the one signage configuration: official name, building ID, position, orientation, type, evidence, confidence and status. The building database is `data/campus.json`; `tools/tests/doors.js` checks that sign, panel, search and prompt agree.', '',
 f"{len(S)} signs on {len({s['building'] for s in S})} buildings; every named building has one. **{c('Photographed')}** follow a photograph of a real sign, **{c('Photographed, place approximate')}** follow a photograph but their exact place is approximate, **{c('Position inferred')}** use the standard campus board (dark slate, white letters, orange edge, as photographed beside other doors) **in a place that is a judgement**. The university crest and the Students' Union logo are not copied.", '',
 'All names come from the June 2026 campus map or the official access guides (see BUILDING_NAME_REGISTER.md). ' + 'Buildings that no source names carry no sign: ' + ', '.join(b for b in C if not C[b].get('name') and not C[b].get('identities')) + '.', '',
 '| Name on the sign | ID | Building centre | Main entrance | Sign x, z | Height | Faces | Type | Confidence | Status | Evidence |', '|---|---|---|---|---|---|---|---|---|---|---|']
for s in sorted(S, key=lambda s: s['name']):
    d = next((d for d in D['doors'] if d['building'] == s['building'] and 'x' in d), None); b = C[s['building']]; T = {'board': 'Wall board', 'vertical': 'Vertical lettering', 'letters': 'Raised lettering'}[s['style']]
    pos = f"{s['x']:.1f}, {s['z']:.1f}" if 'x' in s else 'under the window right of the north arch'; f = f"{round(math.degrees(math.atan2(s['nx'], -s['nz'])) % 360)}°" if 'nx' in s else 'north-west'
    L.append(f"| {s['name']}{' (reads: ' + s['wording'].replace('|', ' / ') + ')' if s.get('wording') and s['wording'] != s['name'] else ''} | {s['building']} | {b['c'][0]:.0f}, {b['c'][1]:.0f} | {('%.1f, %.1f' % (d['x'], d['z'])) if d else 'none recorded'} | {pos} | {('%.1f m' % s['y']) if s.get('y') else 'by the façade'} | {f} | {T} | {LV[s['confidence']]} | {s['status']} | {s['evidence']} |")
L += ['', 'Signs that stand partly over glass because no clear wall was within reach of the door: ' + ', '.join(s['name'] for s in S if s.get('over_window')) + '.', '']
open(H + '/PHASE5A_BUILDING_SIGNAGE.md', 'w').write('\n'.join(L)); print(len(D['doors']), len(S), c('Photographed'))
