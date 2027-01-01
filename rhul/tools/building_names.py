"""Phase 4D: the name of every building in the model, and what each name rests on. Used by build_data.py; written out by write_name_register.py.

June 2026     https://www.royalholloway.ac.uk/media/meball5n/june-open-day-2026-map.pdf (labels read as text)
August 2025   https://www.royalholloway.ac.uk/media/o3kd5zcu/campus-map-august-2025.pdf (labels read as text)
Car parks     https://www.royalholloway.ac.uk/media/bqnesw1s/9591-estates-car-park-map.pdf (labels read in place; undated, shows the Omnidrome)
Halls         https://www.royalholloway.ac.uk/student-life/accommodation/ (names of the halls of residence)
OSM           OpenStreetMap building names, read 29 December 2026
"""
J, A, P, H, O = 'June 2026 campus map', 'August 2025 campus map', 'car park map', 'university accommodation pages', 'OpenStreetMap (29 December 2026)'
V, S, U = 'Verified', 'Secondary source only', 'Unverified'
# id: (name shown, official name as printed, sources, status, note)
T = {}
def t(ids, name, official, src, status=V, note=''):
    for i in ids.split(): T[i] = dict(name=name, official=official, src=src, status=status, note=note)

t('B25', "Founder's Building", "Founder's Building", [J, A, P, O])
for i, n in dict(international='International Building', moore='Moore Building', arts='Arts Building', horton='Horton Building', bourne='Bourne Building', bedford='Bedford Building', shilling='Shilling Building', windsor='Windsor Building', mccrea='McCrea Building', queens="Queen's Building").items(): t(i, n, n, [J, A, P, O])
t('john-bowyer', 'John Bowyer Building', 'John Bowyer Building', [J, A, P]); t('williams', 'Williams Building', 'Williams Building', [J, A, P, O], note='The maps also print "Williams Annexe" beside it. Which part of the range that is has not been settled, so it has no label')
t('davison', 'Davison Building', 'Davison Building', [J, A, P], note='In full, the Emily Wilding Davison Building; the information card uses the full name')
t('boilerhouse', 'Boilerhouse', 'Boilerhouse', [J, A, P]); t('boilerhouse-3', 'Boilerhouse', 'Boilerhouse', [J, A, P], note='Range on the west side of the same complex; no name of its own is printed')
t('boilerhouse-2', 'Boilerhouse Cafe', 'Boilerhouse Cafe', [J, A, P, O], note='Was "Boilerhouse pavilion", a description. The car park map puts the cafe symbol on this block')
t('moore-annexe', 'Moore Annexe', 'Moore Annexe', [J, A, P]); t('computer-centre', 'Computer Centre', 'Computer Centre', [J, A, P, O]); t('lamarr', 'Lamarr Lab', 'Lamarr Lab', [J, A, P])
t('tolansky', 'Tolansky Lab', 'Tolansky Lab', [J, A, P, O]); t('wilson', 'Wilson Lab', 'Wilson Lab', [J, A, P, O]); t('munro-fox-lab', 'Munro Fox Lab', 'Munro Fox Lab', [J, A, P]); t('munro-fox', 'Munro Fox', 'Munro Fox', [P], note='Printed on the car park map and in the university room list')
t('bourne-annexe', 'Bourne Annexe', 'Bourne Annexe', [J, A, P, O]); t('wolfson', 'Wolfson Building', 'Wolfson', [J, A, P], note='The maps print "Wolfson"; the school office list on the campus map says "Wolfson Building"')
t('arts-annexe', 'Arts Annexe', '', [O], S, 'Not printed on any of the three current maps')
t('derbyshire', 'Derbyshire Building and Electron Microscopy Unit', 'Derbyshire Building; Electron Microscopy Unit', [J, A, P, O], note='Two buildings joined by a glazed link, one object in the model. Each now has its own label and search entry')
t('theatre', 'Katharine Worth Building and Caryl Churchill Theatre', 'Katharine Worth Building; Caryl Churchill Theatre', [J, A, P], note='Two buildings joined by a foyer, one object in the model. Each now has its own label and search entry. Sutherland House was the earlier name of the first')
t('george-eliot-main', 'George Eliot Centre and George Eliot, Block E', 'George Eliot Centre', [J, A, P, O, 'university room list'], note='One object in the model; the centre and Block E now have their own labels. "George Eliot Centre" is from the university room list')
t('n01', 'Physics Department Workshop', '', [O], S, 'Drawn on the university maps without a name'); t('service-3', 'Geochronology', '', [O], S)
t('community-garden', 'Sutherland Lodge', '', [O], S, 'Was "Community Garden building". The university maps print "Community Garden" for the ground around it, not for the building')
t('futures', 'Futures Studio', 'Futures Studio', [J, A, P], note='The August 2025 and car park maps print "The Futures Studio"; the June 2026 map drops "The". OpenStreetMap has the earlier name, Handa Noh Theatre')
t('omnidrome', 'Omnidrome Research & Innovation Centre', 'Omnidrome Research & Innovation Centre', [J, A, P]); t('chestnuts', 'Chestnuts', 'Chestnuts', [J, A, P])
t('union', "Students' Union", "Students' Union", [J, A, P]); t('packhorse', 'The Packhorse', 'The Packhorse', [J, A, P, O]); t('hub', 'The Hub', 'The Hub', [J, A, P, O]); t('hub-south', 'Medicine', 'Medicine', [A, P, O], note='Was "Medicine building". Not printed on the June 2026 map')
t('sports', 'Sports Centre', 'Sports Centre', [J, A, P]); t('gym', 'Gym', 'Gym', [J, A, O], note='The car park map prints "Fitness Suite" here'); t('sports-3', 'Changing Rooms', '', [O], S)
t('estates', 'Estates', 'Estates', [J, A, P]); t('greenhouses', 'Greenhouses', 'Greenhouses', [J, A, P]); t('B57', 'Library Depository', 'Library Depository', [J, A, P])
t('B28', 'Jane Holloway Hall', 'Jane Holloway Hall', [J, A, P, O], note='Was "Victorian swimming pool (1893)", its original use')
t('B14', "Wetton's Annexe", "Wetton's Annexe", [J, A, P, O], note='The Prayer Room is printed beside it'); t('B14-2', "Wetton's Terrace", "Wetton's Terrace", [J, A, P, O]); t('B15', 'Gardeners Lodge', 'Gardeners Lodge', [J, A, P]); t('B33', 'Nursery', 'Nursery', [J, A, P])
t('B35', 'Woodlands', 'Woodlands', [P, O]); t('B35-2', 'Woodlands Cottage', 'Woodlands Cottage', [J, A, P, O]); t('B37 B39 B39-2', 'Highfield Close', 'Highfield Close', [J, A, P])
t('B43', 'Highfield Cottage', 'Highfield Cottage', [J, A, P], note='The car park map prints the name on this block. OpenStreetMap puts it on a smaller one 25 m away')
t('B41 B41-2 B41-3 B41-4 B41-5 B41-6', 'Penrose Court', 'Penrose Court', [J, A, P, O]); t('B40 B42', 'Penrose Court', 'Penrose Court', [J, P], note='Was unnamed. The name is printed beside these blocks, which stand round one of the Car Park 13 squares'); t('B46', 'Penrose Court', 'Penrose Court', [J], S, 'Was unnamed. The name is printed near it, and it matches AccessAble\'s photograph of Penrose Court')
t('B47 B56 B41-7', 'Highfield Court', 'Highfield Court', [J, A, P, H])
t('B64', 'Gowar Hall', 'Gowar', [J, A, P, H, O], note='The maps print "Gowar"'); t('B66', 'Wedderburn Hall', 'Wedderburn', [A, J, P, H, O], note='Shared one label, "Gowar & Wedderburn", before. The maps print "Wedderburn"')
for i, n in dict(butler='Butler', tuke='Tuke', williamson='Williamson').items(): t(i, n + ' Hall', n, [J if n != 'Williamson' else A, P, H, O], note='The maps print "%s"; the accommodation pages say "%s Hall(s)"' % (n, n))
for i, n in (('reid-1', 1), ('reid-3', 2), ('reid-2', 3)): t(i, 'Reid Hall, block %d' % n, 'Reid', [J, A, P, H, O], note='The maps print "Reid" on each block; the number is from OpenStreetMap' + ('' if i[-1] == str(n) else ' and differs from the model ID'))
for i, b in (('1', 'Y'), ('2', 'W'), ('3', 'V'), ('8', 'X')): t('runnymede-' + i, 'Runnymede 2, Block ' + b, 'Runnymede 2', [H, P, O], note='The maps print "Runnymede"; the block letter is from OpenStreetMap')
t('runnymede-4 runnymede-5 runnymede-6 runnymede-7', 'Runnymede 1', 'Runnymede 1', [H, P], note='The maps print "Runnymede"; the block letters are not known')
import building_parts as _BP
for i, u in _BP.UNIT.items(): t(i, 'George Eliot, Block ' + u, 'George Eliot', [J, A, P, H, O], note='The maps print "George Eliot"; the block letter is from OpenStreetMap')
NOTE = {'B26': "Small item in Founder's South Quad, traced from the campus map", 'B27': "Small item in Founder's South Quad, traced from the campus map", 'B36': 'Small block beside Highfield Close', 'B38': 'Small block beside Highfield Close', 'B59': 'Small block beside the Library Depository', 'hub-east': 'Block beside Medicine; drawn as academic on the car park map, without a name',
        'service-2': 'Service building with a single-slope roof beside the campus road; use not known', 'service-4': 'Long store beside it; use not known', 'sports-1': 'Small block between the Changing Rooms and the overflow car park', 'sports-2': 'Block north of the Changing Rooms', 'sports-2-2': 'Block north of the Changing Rooms', 'estates-2': 'Beside Estates; no name of its own is printed'}
GROUP = lambda n: n.split(', Block')[0].split(', block')[0]     # one map label for a hall made of several blocks
SPLIT = {'theatre': [('Katharine Worth Building', -1), ('Caryl Churchill Theatre', 0)], 'derbyshire': [('Electron Microscopy Unit', 0), ('Derbyshire Building', 1)], 'george-eliot-main': [('George Eliot Centre', 1), ('George Eliot, Block E', 2)]}   # name, part


def apply(buildings):
    for b in buildings:
        e = T.get(b['id'])
        if not e: b['name'] = None; b['name_status'] = U; b.pop('group', None); continue
        b['name'], b['name_status'] = e['name'], e['status']; b['conf'] = 'verified' if b['id'] in ('B25', 'B28') else 'map'
        if GROUP(e['name']) != e['name']: b['group'] = GROUP(e['name'])
        b.setdefault('evidence', {})['name'] = e['src'][0] if e['status'] == V else e['src'][-1]
        if b['id'] in SPLIT:
            b['identities'] = []
            for n, k in SPLIT[b['id']]:
                ps = [b['parts'][k]] if k >= 0 else [p for p in b['parts'] if p.get('style') == 'sutherland']; q = [v for p in ps for v in p['o']]; b['identities'].append(dict(name=n, at=[round(sum(v[0] for v in q) / len(q), 1), round(sum(v[1] for v in q) / len(q), 1)]))
