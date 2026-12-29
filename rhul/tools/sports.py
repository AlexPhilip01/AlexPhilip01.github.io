"""Tennis courts and the American football field (evidence: PHASE4E_SPORTS.md).

Traced on 29 December 2026 from Google's aerial photograph, placed by its own centre and scale and checked against the mapped buildings.
No image is stored. Positions are Easting - 499900 and 170500 - Northing, in metres; `u` is the direction of the long axis.
"""
import math


def axis(deg):
    return [round(math.cos(math.radians(deg)), 5), round(math.sin(math.radians(deg)), 5)]


# centres from the four outer corners of each doubles court. Measured 23.5 to 23.9 m long and 9.9 to 10.7 m wide, so built at the standard 23.77 by 10.97 m
COURTS = [dict(c=c, u=axis(45.3), netball=n) for c, n in (
    ([-335.01, 36.46], 0), ([-324.07, 25.66], 1), ([-313.48, 15.12], 0), ([-302.72, 4.46], 1))]

# The two crossbars are 109.5 m apart: 120 yards is 109.73 m, so the field is full size. Centre and direction from the crossbars; the posts stand 1.9 m behind them
_w, _e = (18.41, 163.37), (127.72, 170.25)
FIELD = dict(c=[round((_w[0] + _e[0]) / 2, 2), round((_w[1] + _e[1]) / 2, 2)], u=axis(math.degrees(math.atan2(_e[1] - _w[1], _e[0] - _w[0]))),
             back=1.9, name='Eastfield', basis='image-derived: crossbars +-0.5 m; width and markings standard')
