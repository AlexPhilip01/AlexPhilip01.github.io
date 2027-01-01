"""Phase 5B: what each direction board says.

The positions of the finger posts and map boards are mapped (OpenStreetMap, information=guidepost and =map). What is written on the real ones was not
found, so nothing here copies a real sign. Each arm is worked out: the destinations are the university's own names (June 2026 campus map), each arm
points along the first 14 m of the shortest walking route in the path graph of walkways.py, and the minutes are that route at 80 m a minute.
Run last, after walkways.py. Writes furniture.guideposts and furniture.maps in environment.json, and tools/direction_boards.json for the register."""
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
exec(open(os.path.join(HERE, 'walkways.py')).read().split("if __name__ == '__main__':")[0].replace('__file__', repr(os.path.join(HERE, 'walkways.py'))))

WANT = [("Founder's Building", ["Founder's Building, south gate", "Founder's Building, north gate"]), ('Library, Davison Building', ['Davison Building, Main entrance']), ("Students' Union", ["Students' Union, Main entrance"]),
        ('The Hub', ['The Hub, Main entrance']), ('Windsor Building', ['Windsor Building, Main entrance']), ('International Building', ['International Building, Main entrance']), ('Medicine', ['Medicine, Main entrance']),
        ('George Eliot Reception', ['George Eliot Centre and George Eliot, Block E, Main entrance and reception']), ('Sports Centre', ['Sports Centre, Main entrance']), ('Moore Building', ['Moore Building, Main entrance']),
        ('Boilerhouse', ['Boilerhouse, Main entrance']), ('Bedford Building', ['Bedford Building, Main entrance']), ('Shilling Building', ['Shilling Building, Main entrance']), ('Bourne Building', ['Bourne Building, Main entrance']),
        ('Tolansky Lab', ['Tolansky Lab, Front main entrance']), ("Queen's Building", ["Queen's Building, Main entrance"]), ('Horton Building', ['Horton Building, Main entrance']), ('Computer Centre', ['Computer Centre, Main entrance']),
        ('Runnymede 2', ['Runnymede 2, Block Y, Main entrance', 'Runnymede 2, Block V, Main entrance']), ('Egham Hill bus stops', ['Bus stop, Royal Holloway College at (-214, -138)', 'Bus stop, Royal Holloway College at (-305, -95)']), ('Tennis courts', ['Tennis courts'])]
ALWAYS = ("Founder's Building", 'Library, Davison Building', 'The Hub')
by = {d['name']: d for d in dests}
missing = [q for _, l in WANT for q in l if q not in by]; assert not missing, missing

def along(line, m):
    for a, b in zip(line, line[1:]):
        L = math.dist(a, b)
        if m <= L: t = m / (L or 1); return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        m -= L
    return tuple(line[-1])

def arms(x, z):
    p = Point(x, z); i = min((int(k) for k in et.query(p.buffer(12))), key=lambda k: EL[k].distance(p)); e = edges[i]; g = EL[i]; t = g.project(p); s = g.interpolate(t)
    ends = [(('n', e['a']), t), (('n', e['b']), g.length - t)]; R = [(n, l, *routes(n)) for n, l in ends]; out = []
    for text, names in WANT:
        c = [(l + D[by[q]['k']], n, l, P_, q) for q in names for n, l, D, P_ in R if by[q]['k'] in D]
        if not c: continue
        m, n, l, P_, q = min(c, key=lambda c: c[0]); line = [(s.x, s.y)]; v = [g.project(Point(c)) for c in g.coords]
        pts = [tuple(c) for c, w in zip(g.coords, v) if (w < t if n[1] == e['a'] else w > t)]; line += pts[::-1] if n[1] == e['a'] else pts
        r = trace(P_, n, by[q]['k'])
        for a, b, L, k, w in r[:12]:
            pa, pb = (nodes[a[1]] if a[0] == 'n' else None), (nodes[b[1]] if b[0] == 'n' else None)
            c = next((q_ for q_ in edges if pa and pb and {q_['a'], q_['b']} == {a[1], b[1]} and abs(q_['L'] - L) < .2), None)
            if c: line += c['p'] if c['a'] == a[1] else c['p'][::-1]
            elif pb: line.append(pb)
            else: line.append(tuple(by[q]['at'])); break
        a = along(line, 14); out.append(dict(t=text, m=round(m), min=max(1, round(m / 80)), to=q, dir=round((math.degrees(math.atan2(a[0] - s.x, -(a[1] - s.y))) + 360) % 360, 1), steps=any(k == 'steps' for *_, k, w in r)))
    out = [a for a in out if a['m'] > 25]; near = sorted(out, key=lambda a: a['m']); keep = [a for a in near if a['t'] in ALWAYS]; keep += [a for a in near if a not in keep][:8 - len(keep)]
    grp = {}
    for a in sorted(keep, key=lambda a: a['m']): grp.setdefault(next((k for k in grp if abs((a['dir'] - k + 180) % 360 - 180) < 25), a['dir']), []).append(a)
    return [a for g in grp.values() for a in g]   # the arms of one direction stand together, the nearest place at the top

G_ = E['furniture']['guideposts']; posts = []
for q in G_: posts.append(dict(at=q[:2], arms=arms(q[0], q[1])))
E['furniture']['guideposts'] = [[*p['at'], [[a['t'], a['min'], a['dir']] for a in p['arms']]] for p in posts]
for b in E['furniture']['maps']: # each board faces the path it stands beside
    p = Point(b[0], b[1]); g = min((EL[int(k)] for k in et.query(p.buffer(15))), key=lambda g: g.distance(p)); q = g.interpolate(g.project(p)); b[2:] = [round(math.atan2(q.x - b[0], q.y - b[1]), 3)]
json.dump(E, open(D + '/environment.json', 'w'), separators=(',', ':'), ensure_ascii=False)
json.dump(dict(posts=posts, maps=E['furniture']['maps']), open(os.path.join(HERE, 'direction_boards.json'), 'w'), indent=1, ensure_ascii=False)
for p in posts: print(p['at'], [(a['t'], a['m'], a['dir'], 'steps' if a['steps'] else '') for a in p['arms']])
