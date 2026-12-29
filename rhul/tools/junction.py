"""Phase 4E: the signalled crossroads of Egham Hill, London Road, St Jude's Road and Bakeham Lane.

Topology, one-way carriageways, lane counts, signal and crossing positions: OpenStreetMap (read 29 December 2026).
Kerbs, refuges, hatching, stop lines and lane positions: traced from an aerial photograph (Google Maps, read 29 December 2026, date not shown), 12.2 pixels a metre.
Fitted on the mapped crossings and signals; every mapped line falls on its carriageway to within about half a metre. Traced points: +-0.5 m, +-1.5 m where trees hide the kerb
(the south side of London Road, the west side of Bakeham Lane, the south side of Egham Hill). Pixel coordinates below; M() turns them into scene metres.
"""
WAYS = [114, 434, 115, 436, 272, 209, 210, 270, 433, 442, 441]
M = lambda q: (round((q[0] - 394) / 12.2 - 430, 2), round((q[1] - 439) / 12.2 + 6, 2))
L = lambda s: [M(tuple(float(v) for v in p.split(','))) for p in s.split()]
KERB = L('28,0 100,132 150,222 192,290 222,332 230,378 214,430 168,476 108,514 0,590 0,800 100,735 236,636 300,600 350,600 392,618 412,648 470,732 560,860 612,937 709,1048 800,985 734,937 690,850 660,790 628,722 596,660 562,598 541,560 536,520 544,475 566,435 600,405 640,380 700,343 900,205 1080,75 1185,0 842,0 760,50 600,160 530,208 470,227 410,223 360,204 320,172 290,138 255,75 207,0 5,-230 -109,-158')
PHOTO = L('0,0 1288,0 1288,937 0,937')
ISLANDS = [L(s) for s in ('184,152 205,143 222,150 245,185 275,225 302,275 303,297 285,310 270,302 252,270 225,225 198,185', '505,320 511,337 526,340 565,318 640,272 662,250 663,232 646,222 625,228 575,262 520,299',
                          '451,572 460,563 470,580 490,614 488,630 476,630 462,604', '180,578 190,592 238,561 233,546 222,546')]
HATCH = [L(s) for s in ('668,226 670,192 790,108 900,42 985,0 1040,0 960,52 870,112 760,182', '183,146 201,138 168,82 126,0 86,0 120,70 162,138', '489,640 480,638 520,725 560,782 636,888 652,888 600,800 560,735', '0,692 0,725 95,666 172,594 166,588 90,636')]
# stop lines [left kerb end, right end]; lanes in the direction of travel
STOP = dict(N=L('276,98 224,146'), E=L('682,356 640,300'), S=L('410,668 474,640'), W=L('118,512 176,590'))
ADVANCED = dict(E=5.0, W=5.0)   # advanced stop lines for cyclists, seen on Egham Hill and London Road
IN = dict(E=[L('1060,56 900,168 700,310 606,366 548,406'), L('1034,28 900,116 700,262 582,342 540,372')], W=[L('0,630 117,548 171,508 238,460'), L('20,652 138,580 200,534 262,492')], N=[L('152,-20 200,82 250,148 288,206')], S=[L('588,858 495,730 440,634 420,590')])
OUT = dict(E=L('520,252 590,206 700,132 800,64 895,0'), W=L('290,572 215,618 98,702 0,768'), N=L('252,338 224,282 176,190 140,130 90,32 72,0'), S=L('500,560 530,610 596,732 632,802 672,892'))
MOVES = [('E', 0, 'W', 'A'), ('E', 0, 'S', 'A'), ('E', 1, 'N', 'A'), ('W', 0, 'E', 'B'), ('W', 0, 'N', 'B'), ('W', 1, 'S', 'B'), ('N', 0, 'E', 'C'), ('N', 0, 'S', 'C'), ('N', 0, 'W', 'C'), ('S', 0, 'W', 'D'), ('S', 0, 'N', 'D'), ('S', 0, 'E', 'D')]   # from, lane, to, stage
CENTRE = L('220,516 540,368')   # dashed line between the two opposing right turns
# crossings: the mapped footways, one leg for each carriageway; kerb points are the mapped ones
LEGS = {188: 'E', 268: 'E', 190: 'N', 191: 'W', 187: 'S'}
HEADS = [('E', '690,372'), ('E', '606,302'), ('W', '104,498'), ('W', '222,556'), ('N', '296,96'), ('N', '207,160'), ('S', '396,676'), ('S', '468,612')]   # signal posts: at the left kerb and on the refuge. Posts can be made out at most of these places


# the roads beyond the photograph, away from the crossroads (OpenStreetMap centre lines): traffic comes and goes along them
FAR = dict(N=[(-462, -39), (-477.8, -63.4), (-558, -188), (-568, -201), (-575, -226), (-565, -344)], W=[(-530, 78.5), (-627, 153), (-693, 230)], S=[(-383, 86), (-309, 206), (-295, 217), (-270, 230), (-255, 240), (-243, 257), (-237, 279), (-237, 319), (-258, 431)])
MID = dict(W_in=[(-510, 61.8), (-489.3, 44.8), (-476.7, 35.1)], W_out=[(-473.2, 41), (-490.7, 53.9), (-505, 63.5)], E_in=[(-340.6, -55.2), (-352, -46.6), (-366, -35)], E_out=[(-376, -37.8), (-367.5, -43.9), (-343.6, -59.4)], S_in=[(-395, 67.9), (-402.5, 54.8)], S_out=[(-399.2, 52.7), (-391.7, 65.8)])
# places to walk: the four corners, the legs across (each a list of [from kerb, to kerb]), the ways between corners and the paths that lead away (mapped footways)
WALK = dict(side=dict(NE=[(-415.7, -15.6), (-418, -14.2), (-424.9, -12.4), (-432.7, -13), (-438.7, -18)], NW=[(-448.6, -4.6), (-447.6, -.3), (-446, 2.8), (-446, 5.8), (-447.1, 7.6), (-449.2, 9.9)], SW=[(-441.3, 22.5), (-437.4, 20.5), (-431.3, 21.4), (-428.3, 23.5)], SE=[(-416.6, 15.8), (-416.9, 14.1), (-416.8, 12.5), (-414.7, 8.1), (-411.3, 3.7), (-409.8, 2.4)]),
            leg=dict(E=[[(-409.8, 2.4), (-415.6, -4.9)], [(-410.9, -8.6), (-415.7, -15.6)]], N=[[(-438.7, -18), (-443.7, -14.5)], [(-443.7, -7.9), (-448.6, -4.6)]], W=[[(-449.2, 9.9), (-441.3, 22.5)]], S=[[(-428.3, 23.5), (-416.6, 15.8)]]),
            away=dict(NE=[(-385, -36.2), (-347, -62)], SE=[(-387, -14.4), (-352, -40.5)], NW=[(-470, 24.8), (-482, 33.4)], SW=[(-473.9, 45.7), (-505, 68)]))


def export():
    return dict(centre=list(M((390, 430))), r=62, kerb=KERB, islands=ISLANDS, hatch=HATCH, stop=STOP, advanced=ADVANCED, lanes_in=IN, lanes_out=OUT, moves=MOVES, dashes=CENTRE, far=FAR, mid=MID, walk=WALK, heads=[[a, *M(tuple(float(v) for v in p.split(',')))] for a, p in HEADS])


def shape(buffers):
    """the carriageway: traced kerbs inside the photograph, mapped lines with their usual width outside it"""
    from shapely.geometry import Polygon
    return buffers.difference(Polygon(PHOTO)).union(Polygon(KERB).buffer(0))
