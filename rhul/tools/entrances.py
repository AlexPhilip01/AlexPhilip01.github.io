"""Phase 5A: the entrance and sign configuration, one record per named building -> data/entrances.json

Where a door stands comes from OpenStreetMap wherever the map records one (tools/places.py). What it looks like comes from the photographs and
survey notes of the AccessAble guides, read 29 and 30 December 2026. Nothing here was copied: colours and sizes were noted by eye and from the
printed widths. Doors whose side of the building had to be chosen say so ("inferred"), and buildings without evidence get no door at all.

confidence  high    position mapped, and the entrance seen in a photograph
            medium  position mapped but not seen, or seen but placed by eye on the wall that the photograph shows
            low     the kind of entrance is photographed; which wall or bay it is in is a judgement
"""
import json, math, os
import places

HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', 'data')
C = json.load(open(os.path.join(DATA, 'campus.json'))); B = {b['id']: b for b in C['buildings']}
AA = 'AccessAble guide: '
OSM = 'OpenStreetMap, 29 December 2026'
GREY, DARK, SILVER, BLACK = '#5b6067', '#2f3338', '#a5acb1', '#17191b'

# id, where, role, look, evidence, confidence. where: [x, z] = mapped door; {'part', 'side': [dx, dz], 't'} = the wall of that part facing (dx, dz), t along it
# look: leaves, w (m, clear opening), c (leaf), f (frame), glass, side (glazed side panels), top (light above), canopy {t, c, w, d}, steps, ramp ('left', 'right', 'front'), rail (colour)
D = []
def door(bid, where, role, conf, ev, sign=None, **look): D.append((bid, where, role, look, ev, conf, sign))
door('davison', (-67.85, -79.45), 'Main entrance', 'high', AA + 'Emily Wilding Davison Building (photographs; level; two revolving doors, and beside them this automatic door, 110 cm, opened from a keypad post)', leaves=1, w=1.1, c='#8f8272', f='#8f8272', side=0, top=1, inset=3.4, auto=1)
door('davison', (-26.4, -115.4), 'Rear entrance', 'high', AA + 'Emily Wilding Davison Building (photographs; automatic double doors, 200 cm, four steps with a central handrail, and a ramp on the right under the overhang)', leaves=2, w=2.0, c='#5f6d68', f='#8f8272', side=1, top=1, auto=1, inset=0, steps=4, ramp='right', steprail='centre', rail='#5f6d68', sill=55.0, landing=2.3, flight=3.6, run=7.6, rampw=1.9, plain=1)
door('windsor', (-82.7, -102.4), 'Main entrance', 'high', AA + 'Windsor Building (photographs; two steps with a ramp beside them)', leaves=2, w=1.7, c=DARK, f=DARK, side=1, top=1)
door('windsor', (-79.4, -103.3), 'Main entrance, second doors', 'high', AA + 'Windsor Building (photographs)', leaves=2, w=1.7, c=DARK, f=DARK, side=1, top=1)
door('shilling', (199.4, -129.4), 'Main entrance', 'high', AA + 'Shilling Building (photographs; level, automatic, 185 cm)', leaves=2, w=1.85, c='#3b404c', f='#3b404c', side=2, top=1, auto=1, panel='#d8351f')
door('bedford', (71.8, -153.9), 'Main entrance', 'high', AA + 'Bedford Building (photographs; automatic, 219 cm, slate canopy on blue posts)', leaves=2, w=2.19, c=DARK, f=DARK, side=2, auto=1, canopy=dict(t='slate', c='#565b62', w=6.2, d=1.9, post='#2c4f9e'))
door('bedford', (67.4, -123.9), 'Second entrance', 'medium', 'Not photographed: plain glazed door assumed', leaves=2, w=1.5, c=DARK, f=DARK)
door('bourne', (90.3, -182.7), 'Main entrance', 'high', AA + 'Bourne Building (photographs; silver doors with low rails under the raised floor)', leaves=4, w=3.6, c=SILVER, f=SILVER, side=2, top=1, guard=SILVER)
door('bourne', None, 'South entrance', 'not drawn', 'Mapped as a main entrance at (137.1, -152.3), where the Bourne Annexe stands against the wall in this model; the two sources do not agree')
door('bourne', (160.8, -166.3), 'East entrance', 'medium', 'Not photographed: plain glazed door assumed', leaves=2, w=1.5, c=SILVER, f=SILVER)
door('mccrea', (-17.1, -174.4), 'Right wing entrance', 'medium', 'AccessAble guide, McCrea Building: left and right wing entrances are step-free. Not photographed', leaves=2, w=1.6, c=DARK, f=DARK, side=1, top=1)
door('mccrea', (-10.5, -169.9), 'Left wing entrance', 'medium', 'AccessAble guide, McCrea Building: left and right wing entrances are step-free. Not photographed', leaves=2, w=1.6, c=DARK, f=DARK, side=1, top=1)
door('moore', (-36.6, -198.2), 'Main entrance', 'high', AA + 'Moore Building (photographs; automatic door, glass canopy, ramp on the left, steps)', leaves=2, w=1.6, c='#6f757b', f='#6f757b', side=1, top=1, auto=1, canopy=dict(t='glass', c='#8f979c', w=4.2, d=1.6), steps=2, ramp='left', rail='#70777c')
door('moore-annexe', dict(link=1, t=.5), 'Main entrance', 'low', AA + 'Moore Annexe (photographs; white glazed porch between red-brick ranges, flat lead canopy, ramp on the left)', leaves=2, w=1.7, c='#e9e9e4', f='#e9e9e4', side=2, top=1, porch=1.1, canopy=dict(t='flat', c='#6d747c', w=4.0, d=1.5), guard='#8d9498')
door('computer-centre', dict(part='entrance tower', side=(0.95, -0.3), t=.5), 'Main entrance', 'medium', AA + 'Computer Centre (photographs; blue door beside the tower, ramp on the right with galvanised rails)', leaves=1, w=1.0, c='#2a86c8', f='#e8e8e4', vision=1, canopy=dict(t='flat', c='#c9ccca', w=1.9, d=.9), rail='#a9b0b4', ramp='right', steps=3)
door('tolansky', (76.6, -238.5), 'Front main entrance', 'medium', AA + 'Tolansky Laboratory (photographs; orange-brown timber doors, 156 cm, ramp with red rails). One of four mapped doors; which one is a judgement', leaves=2, w=1.56, c='#9a4f25', f='#8a451f', side=2, top=1, ramp='front', rail='#b5342b', wood=1)
door('tolansky', (48.9, -234.2), 'Rear entrance', 'medium', AA + 'Tolansky Laboratory (rear entrances have pale metal doors)', leaves=1, w=.9, c='#d6dfe2', f='#d6dfe2')
door('tolansky', (82.9, -234.6), 'Side entrance', 'medium', AA + 'Tolansky Laboratory (rear entrances have pale metal doors)', leaves=1, w=.9, c='#d6dfe2', f='#d6dfe2')
door('wilson', (78.8, -250.4), 'Front right entrance', 'high', AA + 'Wilson Laboratory (photographs; level, automatic, 105 cm)', leaves=2, w=1.5, c='#7d848b', f='#7d848b', side=1, top=1, auto=1, canopy=dict(t='flat', c='#7f3a2c', w=3.0, d=1.2))
door('wolfson', (181.4, -178.1), 'Main entrance', 'high', AA + 'Wolfson Laboratory (photographs; level, automatic, 205 cm, dark canopy, blue panel with the name)', leaves=2, w=2.05, c='#6a6d74', f='#6a6d74', side=1, top=1, auto=1, canopy=dict(t='flat', c='#2b2f31', w=6.4, d=1.6), panel='#1d4a8f', guard='#a9b0b4')
door('wolfson', (165.9, -175.4), 'Staircase door', 'medium', 'Not photographed: plain metal door assumed', leaves=1, w=.95, c='#6a6d74', f='#6a6d74', vision=1)
door('queens', (199.7, -207.4), 'Main entrance', 'high', AA + "Queen's Building (photographs; level, automatic, 210 cm)", leaves=2, w=2.1, c='#77707f', f='#77707f', side=2, top=1, auto=1, canopy=dict(t='glass', c='#5c2b33', w=6.0, d=1.8), guard='#a9b0b4')
door('queens', (231.8, -183.5), 'Rear entrance', 'medium', 'Mapped as step-free; not photographed', leaves=2, w=1.5, c='#77707f', f='#77707f')
door('international', (31.7, -304.8), 'Main entrance', 'high', AA + 'International Building (photographs; projecting silver porch, level)', leaves=2, w=1.8, c=SILVER, f=SILVER, side=1, top=0, porch=1.3, canopy=dict(t='flat', c='#b7bcc0', w=3.0, d=1.5))
door('john-bowyer', (207.3, -134.9), 'Main entrance', 'high', AA + 'John Bowyer Building (photographs; slight ramp, manual doors)', leaves=2, w=1.5, c='#5b6b78', f='#5b6b78', mid=1)
door('munro-fox-lab', dict(ring=1, t=.35), 'Main entrance', 'low', AA + 'Munro Fox Laboratory (photographs; cream doors reached by a long timber ramp and steps under the Bourne Building)', leaves=2, w=1.5, c='#c9bfa4', f='#c9bfa4', top=0, steps=6, steprail='left', ramp='left', rail='#8d9498')
door('boilerhouse', (-5.8, -273.5), 'Main entrance', 'medium', 'Not photographed: glazed doors assumed in the metal-clad link', leaves=2, w=1.8, c=DARK, f=DARK, side=1, top=1)
door('boilerhouse-2', (-5.4, -281.8), 'Café entrance', 'medium', 'Not photographed: glazed doors assumed', leaves=2, w=1.6, c='#26231f', f='#26231f', top=1)
door('williams', (-94.9, -192.1), 'Left entrance', 'high', AA + 'Williams Building (photographs; blue door, ramp with blue rails)', leaves=1, w=.95, c='#2c7fc4', f='#e8e8e4', vision=1, rail='#2f8fd0', ramp='front')
door('williams', (-81.3, -204.3), 'Main entrance', 'high', AA + 'Williams Building (photographs; blue door in a deep recess, brick steps, ramp on the left, blue rails)', leaves=1, w=1.1, c='#2c7fc4', f='#e8e8e4', vision=1, steps=4, ramp='left', rail='#2f8fd0', brickstep=1)
door('theatre', dict(part='glazed foyer', side=(0, 1), t=.5), 'Caryl Churchill Theatre entrance', 'medium', AA + 'Katharine Worth Building (photographs; wide glazed foyer under a dark canopy that carries the name)', leaves=2, w=1.9, c='#3a3d42', f='#3a3d42', side=2, top=0, auto=1, canopy=dict(t='fascia', c='#3f4247', w=6.0, d=1.4), guard='#a9b0b4')
door('theatre', dict(part='Sutherland House', side=(-1, 0), t=.5), 'Katharine Worth Building entrance', 'low', AA + 'Katharine Worth Building (photographs; white portico on the left side, steps and a ramp on the left)', leaves=2, w=1.26, c='#1f2a2a', f='#eceae4', vision=1, steps=2, ramp='left', rail='#8d9498', canopy=dict(t='portico', c='#eceae4', w=2.9, d=1.5))
door('sports', dict(part='low wing', side=(0, 1), t=.35), 'Main entrance', 'low', AA + 'Sports Centre (photographs; half-glazed grey doors under a timber and glass pergola, slight ramp with blue rails)', leaves=2, w=1.7, c='#4a5259', f='#4a5259', half=1, canopy=dict(t='pergola', c='#7a5c42', w=3.0, d=4.2), rail='#2b4fa8', ramp='front')
GEA = AA + 'George Eliot Building; George Eliot Houses A to C, E and F, G to M, N to V'
door('george-eliot-main', (-184.3, -238.3), 'Main entrance and reception', 'high', AA + 'George Eliot Building (photographs: black automatic double doors in the inner corner of the brick building, under a sign reading "George Eliot Reception", with a tall window above; the only public entrance). The corner was matched on an aerial photograph', leaves=2, w=1.46, c=BLACK, f=BLACK, side=1, top=1, auto=1, title='George Eliot Reception')
door('george-eliot-main', (-186.1, -241.2), 'Side door beside the main entrance', 'high', AA + 'George Eliot Building (photograph: pale single door in the projecting wall on the right)', leaves=1, w=.95, c='#d9dcdb', f='#c9cdcc', vision=1)
door('george-eliot-main', (-169.45, -222.82), 'Rear doors to the garden', 'high', AA + 'George Eliot Houses E and F (photograph of the garden side: dark grey double doors with a round lamp beside them, next to Block E). That people leave by them is likely but not stated', leaves=2, w=1.7, c='#3b3f43', f='#34383c', solid=1, roundlamp=1, title='Exit')
door('george-eliot-main', dict(part='Block E', side=(.72, -.69), t=.32), 'Block E, doors E1 and E2', 'high', AA + 'George Eliot Houses E and F (photograph: oak doors in a shared porch between teal panels)', leaves=1, w=1.0, c='#9c6a38', f='#5a3c22', wood=1, vision=1, panel='#2a98a6', tag='E1')
for _u, _b, _c, _s in (('F', 'george-eliot-15', '#d8232f', (-.72, .69)), ('B', 'harvest-2', '#d8232f', None), ('C', 'harvest-3', '#2a98a6', None), ('G', 'george-eliot-12', '#2d8fe0', None), ('J', 'george-eliot-7', '#21a05a', None), ('K', 'george-eliot-2', '#2d8fe0', None), ('L', 'george-eliot-6', '#d4489a', None), ('M', 'george-eliot-9', '#8a3fa0', None),
                       ('N', 'george-eliot-13', '#21a05a', None), ('P', 'george-eliot-14', '#f2c200', None), ('T', 'george-eliot-8', '#2d8fe0', None), ('U', 'george-eliot-4', '#2a9fc4', None), ('V', 'george-eliot-1', '#d4489a', None), ('A', 'harvest-1', None, None), ('H', 'george-eliot-10', None, None), ('Q', 'george-eliot-11', None, None), ('R', 'george-eliot-3', None, None), ('S', 'george-eliot-5', None, None)):
    door(_b, dict(t=.3) if _s is None else dict(edge=_s, t=.2), 'Block %s, front doors' % _u, ('high' if _u == 'F' else 'medium') if _c else 'low', GEA + (' (photographs: oak doors in a porch beside a coloured panel with the house number)' if _c else ' (type of door as on the photographed blocks; colour of this block not known, so left grey)') + ('' if _u == 'F' else '. On the side facing the nearest path'), leaves=1, w=1.0, c='#9c6a38', f='#5a3c22', wood=1, vision=1, panel=_c or '#8b9094', tag=_u + '1')
door('service-2', dict(part='single-slope building', side=(-0.7, 0.7), t=.5), 'Service door', 'low', 'Not photographed: a plain steel door is assumed on the side towards the road', leaves=2, w=1.5, c='#54606a', f='#454f57', solid=1)
door('service-4', dict(part='long store', side=(-0.72, -0.69), t=.5), 'Store doors', 'low', 'Not photographed: plain steel doors are assumed in the end towards the yard', leaves=2, w=2.2, c='#6b7277', f='#50575c', solid=1)
door('hub', (217.0, -15.7), 'Main entrance', 'high', AA + 'The Hub (photographs; automatic, 165 cm, steps and a long ramp)', leaves=2, w=1.65, c='#4c5158', f='#4c5158', side=2, top=0, auto=1, guard='#22262a')
door('hub', (189.8, -23.4), 'North entrance', 'medium', 'Not photographed: plain glazed door assumed; one step from OpenStreetMap way 697', leaves=2, w=1.5, c='#4c5158', f='#4c5158', steps=1)
door('hub', (216.1, 12.8), 'South entrance', 'medium', 'Not photographed: plain glazed door assumed', leaves=2, w=1.5, c='#4c5158', f='#4c5158')
door('hub-south', (160.3, 16.9), 'Main entrance', 'high', AA + 'Medicine (photographs; dark portal with the name in white letters, wall lamps, level)', leaves=2, w=1.5, c='#1b1d20', f='#1b1d20', side=1, top=1, auto=1, canopy=dict(t='portal', c='#3d3e44', w=5.0, d=.9), wall_lamps=1)
door('B28', (-48.4, 130.3), 'Main entrance', 'high', AA + 'Jane Holloway Hall (photographs; white boarded door with two small panes under a white bracketed hood)', leaves=1, w=.95, c='#eeeee8', f='#eeeee8', panes=1, canopy=dict(t='hood', c='#f2f1ec', w=1.9, d=.9), guard='#1c1f22')
door('union', (87.1, -294.2), 'Main entrance', 'high', AA + "Students' Union (photographs; black doors with side panels, set back between round black columns, slight ramp)", leaves=2, w=1.7, c=BLACK, f=BLACK, side=2, top=1, auto=1, canopy=dict(t='columns', c='#8f3f31', w=6.4, d=1.2))
door('union', (101.5, -281.7), 'Second entrance', 'medium', 'Not photographed: plain glazed door assumed', leaves=2, w=1.5, c=BLACK, f=BLACK)
door('packhorse', (43.2, -354.4), 'Front entrance', 'medium', AA + 'The Packhorse (photographs; black panelled door with small panes, slight ramp)', leaves=1, w=.9, c=BLACK, f='#e9e8e3', panes=1, wood=1)
for (x, z), n, cf in (((234.1, 171.7), 'Staircase entrance', 'high'), ((205.9, 156.1), 'Staircase entrance', 'high'), ((179.2, 154.8), 'Staircase entrance', 'medium'), ((248.1, 182.4), 'End entrance', 'medium')):
    door('B64', (x, z), n, cf, AA + 'Gowar (photographs; grey glazed door with a side window, purple panel, lamp)', leaves=1, w=.92, c='#7d848a', f='#7d848a', side=1, top=1, mid=1, panel='#4a162b')
for x, z in ((202.3, 195.6), (270.4, 196.2), (172.5, 186.6), (239.1, 193.5)):
    door('B66', (x, z), 'Staircase entrance', 'high' if (x, z) == (239.1, 193.5) else 'medium', AA + 'Wedderburn (photographs; grey glazed door with a side window, red panel)', leaves=1, w=.92, c='#7d848a', f='#7d848a', side=1, top=1, mid=1, panel='#6a141c')
for x, z in ((218.8, -90.4), (237.4, -95.7), (253.1, -95.1)):
    door('reid-2', (x, z), 'Block entrance', 'high', AA + 'Reid (photographs; black glazed door under a thin black canopy)', leaves=1, w=1.02, c=BLACK, f=BLACK, canopy=dict(t='flat', c='#1b1d1f', w=3.4, d=1.3), steps=1)
for b in ('reid-1', 'reid-3'):
    door(b, dict(ring=1, t=.5), 'Block entrance', 'low', AA + 'Reid (photographs; black glazed door under a thin black canopy). Only one of the block entrances is shown', leaves=1, w=1.02, c=BLACK, f=BLACK, canopy=dict(t='flat', c='#1b1d1f', w=3.4, d=1.3), steps=1)
for b, L in (('butler', ((266.4, -49.1), (283.9, -47.7), (228.3, -45.9))), ('tuke', ((248.7, -30.2), (281.8, -25.7))), ('williamson', ((190.7, -78.5),))):
    for x, z in L: door(b, (x, z), 'Block entrance', 'high', AA + b.capitalize() + ' (photographs; dark grey glazed door with a full-height handle, in a pale rendered bay)', leaves=1, w=.92, c='#474b57', f='#474b57', mid=1, top=1, surround='#d9dad6')
for b, L in (('runnymede-4', ((311.3, 19.8), (318.6, -1.9))), ('runnymede-5', ((337.0, -5.9), (329.6, 15.6))), ('runnymede-6', ((278.9, 55.3), (295.9, 39.9))), ('runnymede-7', ((316.3, 46.0), (300.7, 59.6)))):
    for x, z in L: door(b, (x, z), 'Flat entrance', 'high', AA + 'Runnymede 1 (photographs; red door with white bars and a red side panel, canopy, step)', leaves=1, w=.85, c='#c4161c', f='#c4161c', redpanel=1, steps=1, canopy=dict(t='flat', c='#a5161b', w=2.4, d=.8))
for b in ('runnymede-1', 'runnymede-2', 'runnymede-3', 'runnymede-8'):
    door(b, dict(ring=1, t=.52 if b == 'runnymede-1' else .42), 'Main entrance', 'low', AA + 'Runnymede 2 (photographs; red door in a white-framed glazed stair bay near the middle of the front, round lamp, ramps either side)', leaves=1, w=.95, c='#c4161c', f='#eef0ee', side=2, top=1, stair=1, canopy=dict(t='glass', c='#eef0ee', w=2.6, d=1.2), rail='#a9b0b4', ramp='left')
for b in ('B47', 'B56', 'B41-7'):
    door(b, dict(ring=1, t=.5), 'Block entrance', 'low', AA + 'Highfield Court (photographs; door under a brown canopy below a glazed stair)', leaves=1, w=.95, c='#1f2426', f='#3b2b26', side=1, canopy=dict(t='flat', c='#3b2b26', w=3.6, d=1.4))
for b in ('B40', 'B41', 'B42', 'B46', 'B41-2', 'B41-3', 'B41-4', 'B41-5', 'B41-6'):
    door(b, dict(ring=1, t=.5), 'House entrance', 'low', AA + 'Penrose Court (photographs; green door set back between dark boards). Each block has several; one is shown', leaves=1, w=.9, c='#1c6b5f', f='#2b2228', solid=1, boards='#2f252c')
door('B14-2', dict(part="Wetton's Terrace", side=(-.5, .86), t=.12), 'Accessible entrance', 'low', AA + "Wetton's Terrace (photographs; grey half-glazed door in a white timber porch, ramp)", leaves=1, w=.95, c='#565b60', f='#ecebe6', half=1, canopy=dict(t='porch', c='#ecebe6', w=2.6, d=1.8), ramp='front', rail='#2f6f73')
door('B35', dict(part='Woodlands', side=(-.55, .84), t=.6), 'Main entrance', 'low', AA + 'Woodlands (photographs; black double door, six stone steps between brick walls, ramp on the left)', leaves=2, w=1.2, c='#15171a', f='#15171a', solid=1, steps=6, ramp='left', rail='#a9b0b4', brickstep=1)
door('chestnuts', None, 'Front entrance', 'high', 'Modelled in Phase 3C from a photograph: white arched doorway')
door('horton', (27.0, -193.6), 'Main entrance', 'medium', 'AccessAble guide, Horton Building: steps, and a ramp that avoids them. Not photographed: glazed doors assumed', leaves=2, w=1.7, c=GREY, f=GREY, side=2, top=1, steps=2, ramp='left', rail='#a9b0b4')
door('arts', (-4.0, -123.2), 'Entrance', 'medium', 'Not photographed: glazed doors in the dark frames of the building assumed', leaves=2, w=1.6, c='#23282d', f='#23282d', side=1, top=1)
door('arts', (-22.0, -136.9), 'Second entrance', 'medium', 'Not photographed: glazed door assumed', leaves=1, w=1.0, c='#23282d', f='#23282d')
door('arts-annexe', (-38.7, -144.1), 'Entrance', 'medium', 'Mapped as step-free; not photographed', leaves=1, w=1.0, c=GREY, f=GREY)
door('arts-annexe', (-29.7, -159.8), 'Second entrance', 'medium', 'Mapped as step-free; not photographed', leaves=1, w=1.0, c=GREY, f=GREY)
door('estates', (225.2, -402.5), 'Entrance', 'medium', 'Not photographed: plain door assumed', leaves=1, w=1.0, c='#4a5259', f='#4a5259', vision=1)
door('B25', None, 'Main entrance arch', 'high', 'NHLE 1028946 and photographs: arch through the north-west gatehouse to the North Quad; black iron gates (AccessAble, Chapel guide)')
door('B25', None, 'Doorways in the wings and middle pavilions', 'medium', "Photographs of the fronts; dark green arched door (AccessAble, Picture Gallery guide, Founder's West entrance)")

# ---- signs. style: board = dark slate board with an orange edge beside the door, the kind photographed all over the campus; the rest were photographed on that building
W, DK = '#f4f4f0', '#3a3f45'
SIGN = {
 'moore': ('board', 'high', AA + 'Moore Building (photograph: board on the brick pier left of the doors)', -1), 'moore-annexe': ('board', 'medium', AA + 'Moore Annexe (photograph: board on the brickwork right of the porch)', 1),
 'john-bowyer': ('board', 'high', AA + 'John Bowyer Building (photograph: board right of the doors)', 1), 'munro-fox-lab': ('board', 'medium', AA + 'Munro Fox Laboratory (photograph: board on the panelled wall)', -1),
 'wilson': ('board', 'high', AA + 'Wilson Laboratory (photograph: boards by the doors)', 1), 'B28': ('board', 'high', AA + 'Jane Holloway Hall (photograph: board at the right-hand corner)', 3.2),
 'B35': ('board', 'high', AA + 'Woodlands (photograph: board on the brickwork, first-floor height)', -3.0), 'B14-2': ('board', 'medium', AA + "Wetton's Terrace (photograph: board in the porch)", -1),
 'sports': ('board', 'medium', AA + 'Sports Centre (photograph: board right of the doors)', 1), 'reid-2': ('board', 'high', AA + 'Reid (photograph: small board by the door)', 1),
 'wolfson': ('vertical', 'high', AA + 'Wolfson Laboratory (photograph: white letters up a blue panel right of the doors, reading "Wolfson")', 1, 'Wolfson'),
 'hub-south': ('letters', 'high', AA + 'Medicine (photograph: white capitals above the doors)', 0, 'MEDICINE', W, .62, 'portal'),
 'butler': ('letters', 'high', AA + 'Butler (photograph: dark letters high on the pale end wall, reading "Butler")', 0, 'Butler', DK, .95, 'gable'),
 'williamson': ('letters', 'high', AA + 'Williamson (photograph: dark letters high on the pale end wall, reading "Williamson")', 0, 'Williamson', DK, .95, 'gable'),
 'tuke': ('letters', 'high', AA + 'Tuke (photograph: dark letters high on the pale end wall, reading "Tuke")', 0, 'Tuke', DK, .95, 'gable'),
 'runnymede-1': ('letters', 'medium', AA + 'Runnymede 2 (photograph of Block W: dark block letter and name on the front)', 0, 'Y|Runnymede 2', DK, .9, 'front'), 'runnymede-2': ('letters', 'high', AA + 'Runnymede 2 (photograph of Block W: dark block letter and name on the front)', 0, 'W|Runnymede 2', DK, .9, 'front'),
 'runnymede-3': ('letters', 'medium', AA + 'Runnymede 2 (photograph of Block W: dark block letter and name on the front)', 0, 'V|Runnymede 2', DK, .9, 'front'), 'runnymede-8': ('letters', 'medium', AA + 'Runnymede 2 (photograph of Block W: dark block letter and name on the front)', 0, 'X|Runnymede 2', DK, .9, 'front'),
 'union': ('letters', 'medium', AA + "Students' Union (photograph: white lettering high on the brick front). The real lettering is the Union's logo, which is not copied; the name is set plainly instead", 0, "Students' Union", W, .5, 'front'),
 'international': ('board', 'high', AA + 'International Building (photograph: blue notice with the name on the door glass)', 'door'),
}
# the photographs of these show no name on the wall, or the survey says the entrance is not clearly signed
UNSIGNED = {'davison': 'AccessAble: the main entrance is not clearly signed', 'B25': 'No name sign is seen on the building'}

# ---------------------------------------------------------------- geometry
def polys(b): return [p['o'] for p in b.get('parts') or [] if p.get('o')] or [b['o']]
def inside(x, z, o):
    c = False
    for i in range(len(o)):
        (x0, z0), (x1, z1) = o[i], o[i - 1]
        if (z0 > z) != (z1 > z) and x < (x1 - x0) * (z - z0) / (z1 - z0) + x0: c = not c
    return c
ALL = [(b['id'], p) for b in C['buildings'] for p in ([b['o']] if b['id'] == 'B25' else polys(b))]
def built(x, z): return any(inside(x, z, p) for _, p in ALL if abs(p[0][0] - x) < 140 and abs(p[0][1] - z) < 140)
def edges(b):
    for p in polys(b):
        for i in range(len(p)):
            a, q = p[i], p[(i + 1) % len(p)]; L = math.dist(a, q)
            if L < .4: continue
            u = ((q[0] - a[0]) / L, (q[1] - a[1]) / L); n = (u[1], -u[0]); mx, mz = (a[0] + q[0]) / 2, (a[1] + q[1]) / 2
            if inside(mx + n[0] * .3, mz + n[1] * .3, p): n = (-n[0], -n[1])
            yield dict(a=a, q=q, L=L, u=u, n=n, m=(mx, mz), p=p)
NET = [(pt, g) for g in ('paths', 'roads') for e in C[g]['edges'] for i in range(1, len(e[4])) for pt in [(e[4][i - 1], e[4][i])]]
def seg(x, z, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L = dx * dx + dz * dz or 1; t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); q = (a[0] + dx * t, a[1] + dz * t); return math.dist((x, z), q), q
def way(x, z): return min((seg(x, z, *s) + (g,) for s, g in NET), key=lambda r: r[0])
def clear(e, t, r=3.0): x, z = e['a'][0] + e['u'][0] * t * e['L'], e['a'][1] + e['u'][1] * t * e['L']; return all(not built(x + e['n'][0] * d, z + e['n'][1] * d) for d in (.6, 1.4, r))
def place(b, where):
    if isinstance(where, tuple): # a mapped door: the nearest wall that has open ground in front of it
        x, z = where; best = None
        for e in edges(b):
            d, q = seg(x, z, e['a'], e['q'])
            if built(q[0] + e['n'][0] * .7, q[1] + e['n'][1] * .7): continue
            if best is None or d < best[0]: best = (d, q, e)
        d, q, e = best; return q, e, round(d, 1)
    if 'part' in where:
        p = next(q['o'] for q in b['parts'] if q['name'] == where['part']); c = [e for e in edges(b) if e['p'] is p and e['L'] > 1.6 and clear(e, where['t'], 1.5)] or [e for e in edges(b) if e['p'] is p]
        e = max(c, key=lambda e: e['n'][0] * where['side'][0] + e['n'][1] * where['side'][1] + min(e['L'], 6) * .03)
    elif 'link' in where: # the short glazed link between two ranges that is nearest to a path
        c = [e for q in b['parts'] if 'link' in q['name'] for e in edges(b) if e['p'] is q['o'] and e['L'] > 3 and clear(e, .5, 1.5)]; e = min(c, key=lambda e: way(e['m'][0] + e['n'][0] * 2, e['m'][1] + e['n'][1] * 2)[0])
    elif 'edge' in where:
        c = [e for e in edges(b) if e['L'] > 5 and clear(e, where['t'], 1.5)]; e = max(c, key=lambda e: e['n'][0] * where['edge'][0] + e['n'][1] * where['edge'][1])
    else: # the long side that faces the nearest path or road
        c = [e for e in edges(b) if e['L'] > 5 and clear(e, where['t'])] or [e for e in edges(b) if e['L'] > 3]
        e = min(c, key=lambda e: way(e['m'][0] + e['n'][0] * 2, e['m'][1] + e['n'][1] * 2)[0] - e['L'] * .35)
    t = where['t'] * e['L']; return (e['a'][0] + e['u'][0] * t, e['a'][1] + e['u'][1] * t), e, None
R2 = lambda v: round(v, 2)
doors, reg = [], {}
for bid, where, role, look, ev, conf, _ in D:
    b = B[bid]; rec = dict(building=bid, role=role, confidence=conf, evidence=ev)
    if where is not None:
        q, e, off = place(b, where); n = e['n']; half = look['w'] / 2 + .8 * bool(look.get('side')) + .35
        if e['L'] > 2 * half: # not across a corner
            t = min(max(math.dist(q, e['a']), half), e['L'] - half); q = (e['a'][0] + e['u'][0] * t, e['a'][1] + e['u'][1] * t)
        rec.update(x=R2(q[0]), z=R2(q[1]), nx=round(n[0], 4), nz=round(n[1], 4), look=look, mapped=isinstance(where, tuple), floor=0, edge=[R2(math.dist(q, e['a'])), R2(math.dist(q, e['q']))])
        if off is not None: rec['moved'] = off
        ox, oz = q[0] + n[0] * 1.6, q[1] + n[1] * 1.6; d, w, g = way(ox, oz); steps = max(1, int(d)); ok = all(not built(ox + (w[0] - ox) * k / steps, oz + (w[1] - oz) * k / steps) for k in range(steps + 1))
        rec['path'] = dict(m=round(d, 1), kind=g[:-1], to=[R2(w[0]), R2(w[1])], clear=ok)
    doors.append(rec)
signs = []
SAME = {'boilerhouse-3'}  # a second outline of a building that already carries its name
names = {}
for b in C['buildings']:
    for d in b.get('identities') or []: names.setdefault(b['id'], []).append(d['name'])
    if not b.get('identities') and b.get('name'): names[b['id']] = [b['name']]
names['davison'] = ['Emily Wilding Davison Building']  # the full official name, as on its information card
for bid, nn in ((i, v) for i, v in names.items() if i not in SAME):
    b = B[bid]; mine = [d for d in doors if d['building'] == bid and 'x' in d]
    for k, name in enumerate(nn):
        S = SIGN.get(bid) if k == 0 or bid not in ('theatre',) else None
        d = mine[min(k, len(mine) - 1)] if mine else None
        if bid == 'theatre': d = mine[1] if name.startswith('Kath') else mine[0]; S = ('letters', 'high', AA + 'Katharine Worth Building (photograph: white letters on the front of the canopy, reading "The Caryl Churchill Theatre")', 0, 'The Caryl Churchill Theatre', W, .34, 'canopy') if name.startswith('Caryl') else None
        r = dict(building=bid, name=name, style=S[0] if S else 'board', confidence=S[1] if S else 'low', evidence=S[2] if S else UNSIGNED.get(bid, 'No photograph of a name sign was found') + '. A standard campus board is used, and its place is a judgement', status='Photographed' if S and S[1] == 'high' else 'Photographed, place approximate' if S else 'Position inferred')
        if S and len(S) > 4: r['wording'] = S[4]
        if S and S[0] == 'letters': r.update(color=S[5], h=S[6], at=S[7])
        if d and r['style'] in ('board', 'vertical'):
            wide = d['look']['w'] / 2 + (.75 if d['look'].get('side') else 0) + (.7 if d['look'].get('panel') else 0) + (d['look'].get('canopy') or {}).get('w', 0) * 0; side = S[3] if S else 1
            if side == 'door': r.update(x=d['x'], z=d['z'], nx=d['nx'], nz=d['nz'], on='door')
            else: # beside the door, on the side seen in the photograph if the wall is long enough there
                R = (d['nz'], -d['nx']); e0 = next(e for e in edges(b) if abs(math.dist((d['x'], d['z']), e['a']) + math.dist((d['x'], d['z']), e['q']) - e['L']) < .05 and abs(e['n'][0] - d['nx']) < .02)
                right, left = (d['edge'][1], d['edge'][0]) if e0['u'][0] * R[0] + e0['u'][1] * R[1] > 0 else (d['edge'][0], d['edge'][1]); sg = 1 if side > 0 else -1; o = abs(side) if abs(side) > 1 else wide + .95
                if (right if sg > 0 else left) < o + .6 and (left if sg > 0 else right) > wide + 1.5: sg = -sg; o = wide + .95; r['moved_side'] = True
                room = right if sg > 0 else left; bend = room < o + .6 # a curved or short wall: the board stands a little off it
                r.update(x=R2(d['x'] + R[0] * o * sg), z=R2(d['z'] + R[1] * o * sg), nx=d['nx'], nz=d['nz'], door=doors.index(d))
                if bend: # follow the wall round
                    q = min((seg(r['x'], r['z'], e['a'], e['q']) + (e,) for e in edges(b) if not built(e['m'][0] + e['n'][0] * .8, e['m'][1] + e['n'][1] * .8) and e['L'] > .9), key=lambda v: v[0]); r.update(x=R2(q[1][0]), z=R2(q[1][1]), nx=round(q[2]['n'][0], 4), nz=round(q[2]['n'][1], 4))
        elif not d: # no door is known: the board goes on the long wall nearest to a path or road
            q, e, _ = place(b, dict(ring=1, t=.5)) if bid != 'B25' else ((0, 0), None, None)
            if e: r.update(x=R2(q[0]), z=R2(q[1]), nx=round(e['n'][0], 4), nz=round(e['n'][1], 4), edge=[R2(e['L'] / 2)] * 2)
        if r['style'] == 'letters':
            at = r['at']
            if at in ('canopy', 'portal'): r.update(x=d['x'], z=d['z'], nx=d['nx'], nz=d['nz'], door=doors.index(d))
            else: # high on the end wall nearest to a road, or on the long front beside the door
                c = [e for e in edges(b) if (7 < e['L'] < 22 if at == 'gable' else e['L'] > 9) and clear(e, .5, 6)]
                e = min(c, key=lambda e: min(seg(*[e['m'][i] + e['n'][i] * 2 for i in (0, 1)], *s)[0] for s, g in NET if g == 'roads')) if at == 'gable' or not d else max(c, key=lambda e: (e['n'][0] * d['nx'] + e['n'][1] * d['nz'] > .9) * e['L'])
                t = e['L'] * (.5 if at == 'gable' else .72 if bid == 'union' else .2); q = (e['a'][0] + e['u'][0] * t, e['a'][1] + e['u'][1] * t); r.update(x=R2(q[0]), z=R2(q[1]), nx=round(e['n'][0], 4), nz=round(e['n'][1], 4), room=R2(e['L']))
        if bid == 'davison': continue   # Phase 5C: five photographs of the front show no name over or beside the doors; the building's name is on the dark totems at the steps and at the rear ramp
        signs.append(r)
# measured against the drawn walls (tools/fit_walls.js): wall depth at each door, and board places clear of windows
FIT = os.path.join(HERE, 'source', 'wall_fit.json'); FIT = json.load(open(FIT)) if os.path.exists(FIT) else dict(doors={}, signs={})
for d in doors:
    if 'x' in d: d['wall'] = FIT['doors'].get(f"{d['building']}|{d['role']}|{math.floor(d['x'] + .5)}", 0); d['wall'] = -3.36 if d['building'] == 'davison' and 'Main' in d['role'] else 0.0 if d['building'] == 'davison' else d['wall']; d['look'].pop('inset', None)   # Phase 5C: the front stands 3.4 m back under the bar
for r in signs:
    f = FIT['signs'].get(r['building'] + '|' + r['name'])
    if f and r['style'] == 'board' and r.get('on') != 'door': r.update(x=f['x'], z=f['z'], y=f['y'], wall=f['off'], over_window=f['bad'] > 0)
json.dump(dict(note='Entrances and name signs. Written by tools/entrances.py; see PHASE5A_BUILDING_ENTRANCES.md and PHASE5A_BUILDING_SIGNAGE.md', doors=doors, signs=signs), open(os.path.join(DATA, 'entrances.json'), 'w'), indent=0, ensure_ascii=False)
import sys
if '-v' in sys.argv:
    print(len(doors), 'doors', len(signs), 'signs', len({s['building'] for s in signs}), 'buildings')
    for d in doors:
        if 'x' in d: print(d['building'], d['role'][:22], d['confidence'], (d['x'], d['z']), 'n', (d['nx'], d['nz']), 'edge', d['edge'], 'moved', d.get('moved'), 'path', d['path'])
