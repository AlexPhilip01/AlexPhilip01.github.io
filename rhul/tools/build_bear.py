#!/usr/bin/env python3
"""Colossus, the carved wooden polar bear beside the woodland path (Phase 5B). Writes data/bear.json: a mesh taken from a solid described by rounded cones.
Proportions were read off the maker's photograph (Greenspace Designs) and scaled to the published height of eight feet; no scan or drawing exists. +z = the way it faces."""
import json, os
import numpy as np
from skimage import measure
import fast_simplification as fs
H = 2.44
g = [np.arange(-.62, .62, .022), np.arange(-.06, 2.56, .022), np.arange(-.52, .66, .022)]
X, Y, Z = np.meshgrid(*g, indexing='ij'); P = np.stack([X, Y, Z], -1)
def cone(a, b, r0, r1, sq=(1, 1, 1)):
    a, b, s = np.array(a, float), np.array(b, float), np.array(sq, float); p = (P - a) / s; d = (b - a) / s; t = np.clip((p @ d) / max(d @ d, 1e-9), 0, 1)
    return (np.linalg.norm(p - t[..., None] * d, axis=-1) - (r0 + (r1 - r0) * t)) * s.min()
def u(a, b, k=.06): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def cut(a, b, k=.02): h = np.clip(.5 - .5 * (a + b) / k, 0, 1); return a * (1 - h) - b * h + k * h * (1 - h)
S = None
def add(d, k=.06):
    global S; S = d if S is None else u(S, d, k)
add(cone((0, .86, -.03), (0, 1.30, -.04), .285, .30, (1.02, 1, .95)), .1)              # belly and trunk
add(cone((0, 1.32, -.04), (0, 1.60, -.02), .29, .255, (1.06, 1, .92)), .1)            # chest
add(cone((0, 1.58, -.02), (0, 2.06, .0), .235, .185), .1)                             # long neck
for s, z in ((-1, .06), (1, -.02)):                                                   # legs, a stride apart
    add(cone((s * .245, .10, z), (s * .165, .84, -.03), .175, .205), .07); add(cone((s * .25, .07, z - .02), (s * .27, .06, z + .13), .15, .13, (1.05, .8, 1)), .06)
add(cone((0, 2.20, .02), (0, 2.21, .08), .185, .175, (1.02, .98, 1.1)), .08)            # head
add(cone((0, 2.17, .15), (.0, 2.135, .37), .118, .082, (1.1, .95, 1)), .06); add(cone((0, 2.165, .425), (0, 2.16, .43), .04, .038, (1.3, .8, 1)), .02)  # muzzle, nose
for s in (-1, 1): add(cone((s * .165, 2.335, -.02), (s * .172, 2.35, -.02), .05, .046, (1, 1, .6)), .03)   # ears
# arms: the one on the viewer's left reaches across the belly, the other hangs lower
add(cone((-.25, 1.60, -.01), (-.385, 1.335, .07), .135, .118), .05); add(cone((-.385, 1.335, .07), (-.13, 1.135, .33), .112, .086), .04); add(cone((-.13, 1.13, .33), (-.095, 1.06, .35), .09, .07), .03)
add(cone((.25, 1.60, -.01), (.385, 1.30, .05), .135, .118), .05); add(cone((.385, 1.30, .05), (.285, 1.03, .29), .112, .084), .04); add(cone((.285, 1.02, .29), (.27, .93, .30), .088, .07), .03)
add(cone((0, .84, -.31), (0, .78, -.35), .07, .05), .05)                              # stub tail
for s in (-1, 1): S = cut(S, cone((s * .062, 2.255, .232), (s * .105, 2.248, .205), .012, .012), .012)     # closed eyes
S = cut(S, cone((-.075, 2.085, .33), (.0, 2.075, .44), .009, .009), .012); S = cut(S, cone((.075, 2.085, .33), (.0, 2.075, .44), .009, .009), .012)   # mouth
S = cut(S, cone((.0, .98, .32), (.02, 1.36, .30), .008, .006), .015)                    # drying crack down the belly, seen in the photograph
S = S + .0045 * np.sin(23 * Y + 5 * X) * np.sin(17 * X + 9 * Z) + .003 * np.sin(41 * Z + 13 * Y)   # tool marks
S = np.maximum(S, -(Y + .02))                                                          # flat underneath
v, f, _, _ = measure.marching_cubes(S, 0, spacing=(.022,) * 3); v += [g[0][0], g[1][0], g[2][0]]; v, f = fs.simplify(v.astype(np.float32), f.astype(np.uint32), 1 - 7600 / len(f))
v[:, 1] -= v[:, 1].min(); v *= H / v[:, 1].max(); a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0: f = f[:, ::-1]
json.dump(dict(note='carved wooden polar bear: millimetres, y up, facing +z; see tools/build_bear.py', v=np.round(v * 1000).astype(int).ravel().tolist(), f=f.astype(int).ravel().tolist()), open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'bear.json'), 'w'), separators=(',', ':'))
print(len(v), 'points', len(f), 'triangles', v.min(0), v.max(0))
