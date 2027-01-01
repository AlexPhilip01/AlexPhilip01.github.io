"""Contour lines of the real campus ground for the loading screen, from data/terrain_near.bin (Environment Agency laser survey, OGL v3.0).
python3 rhul/tools/build_contours.py -> rhul/assets/contours.svg (grey) and contours-orange.svg"""
import json, os
import numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
R = os.path.join(os.path.dirname(__file__), '..'); m = json.load(open(R + '/data/terrain.json'))['near']
h = np.fromfile(R + '/data/terrain_near.bin', '<u2').reshape(m['h'], m['w']) / 100
for _ in range(26): h[1:-1, 1:-1] = (h[1:-1, 1:-1] * 4 + h[:-2, 1:-1] + h[2:, 1:-1] + h[1:-1, :-2] + h[1:-1, 2:]) / 8
def thin(p, e):
    if len(p) < 3: return p
    a, b = p[0], p[-1]; d = b - a; n = np.hypot(*d); q = np.abs(d[0] * (p[:, 1] - a[1]) - d[1] * (p[:, 0] - a[0])) / n if n > 1e-6 else np.hypot(*(p - a).T); i = int(q.argmax())
    return np.vstack([thin(p[:i + 1], e)[:-1], thin(p[i:], e)]) if q[i] > e else np.array([a, b])
out = []
for i, lev in enumerate(np.arange(18, 68, 3)):
    d = ''
    for seg in plt.contour(h, [lev]).allsegs[0]:
        if len(seg) < 40: continue
        q = [(x * 3, y * 3) for x, y in thin(seg, 0.32)]; mid = lambda a, b: '%d %d' % ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        d += 'M%d %dL%s' % (*q[0], mid(q[0], q[1])) + ''.join('Q%d %d %s' % (*q[i], mid(q[i], q[i + 1])) for i in range(1, len(q) - 1)) + 'L%d %d' % q[-1]  # rounded at the corners
    out.append('<path d="%s"%s/>' % (d, ' stroke-width="2.4"' if i % 4 == 0 else ''))
for name, col, o in (('contours', '#8d99a2', '.30'), ('contours-orange', '#ed6d2c', '.75')):
    s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 1140" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="%s" stroke-opacity="%s" stroke-width="1.2">%s</g></svg>' % (col, o, ''.join(out))
    open(R + '/assets/%s.svg' % name, 'w').write(s); print(name, len(s))
