"""Naija Streets: the airport, rebuilt (2026-12-27), made in a background Blender so the Blender the user has open is never touched:
   blender -b --factory-startup --python tools/blender_airport2.py -- <out folder> [look]

One set in the game's frame around (AIRPORT.TX, AIRPORT.TZ): x east, z toward the city, y up (a Blender point is (x, -z, y)).
   the security gate across the airport road (z 189; its lanes are the toll's: the game's barrier arms stand in them), the office,
   the lookout, the flags and the fence; the car park (six rows a side, three aisles, a cross road, shades); the forecourt under the
   roof; the terminal: check-in, security scanners, shops, food court, gate lounges, bags hall; the jet bridges.
The helpers (faces, boxes, textures) are the airport road's: tools/blender_airroad.py.
Out: set_airport2.glb, set_airport2.json (seats, people, doors, gates, rows of bays, scanners), look_*.png
"""
import bpy, os, sys, json, math, random
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import blender_airroad as AR
from blender_airroad import Acc, box, cyl, tube, material, UP
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.join(AR.HOME, 'Documents', 'naija_rooms', 'life', 'airport2')
TEX = os.path.join(OUT, 'tex'); os.makedirs(TEX, exist_ok=True); AR.TEX = TEX
RND = random.Random(5)
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

# ---------------------------------------------------------------- the layout
HX = 90.0                       # the hall: x -90..90
ZF, ZB = 34.0, -40.0            # front wall (the city side), back wall (the planes)
YF = .05                        # the floor: the game's people walk at 0
DOORS = (-48.0, 0.0, 48.0)      # the front entrances (6 m)
GATES = (-70.0, 0.0, 70.0)      # the planes' noses are at z -52
GD = 10.5                       # the gate door, east of its plane
ZW = 6.0                        # the wall between check-in and the lounges
SEC = 13.0                      # the security hall is the middle: x -13..13
INFO = {'seats': [], 'people': [], 'doors': [], 'gates': [], 'rows': [], 'scan': [], 'zebra': [], 'trees': [], 'lamps': []}


def roof(z):
    """the roof's height along the building: a low lip over the drop-off road, a high hall, down to the planes"""
    t = (z + 46) / 100.0
    return 8.6 + 5.2 * math.sin(math.pi * min(1, max(0, t)) ** 1.15) + .8 * (1 - t)


# ---------------------------------------------------------------- materials
def tex(name, f=4, tint=None, k=1.0, crop=None):
    a = AR.down(AR.src_px(name), f)[..., :3]
    if crop: a = a[:crop, :crop]
    if tint is not None:
        l = a.mean(-1, keepdims=True); import numpy as np
        a = np.array(tint)[None, None, :] * (1 + k * (l - l.mean()) / l.mean())
    return a


def mats():
    M = {}
    im = lambda n, a: AR.save_img(a, n)
    nr = lambda n, src, f=4: AR.save_img(AR.down(AR.src_px(src), f)[..., :3], n, True)
    M['floor'] = material('AP2_Floor', im('ap2_floor', tex('marble_01_diff.jpg', 4, (.80, .72, .60), .6)), rough=.3)
    M['pave'] = material('AP2_Pave', im('ap2_pave', tex('precast_stone_paving_diff.jpg', 4, (.60, .57, .52), .9)), rough=.85)
    M['asph'] = material('AP2_Asph', im('ap2_asph', tex('asphalt_track_diff.jpg', 4, (.27, .275, .285), .8)), rough=.9)
    M['wood'] = material('AP2_Wood', im('ap2_wood', tex('dark_wood_diff.jpg', 8, (.50, .30, .17), .9)), rough=.55)
    M['conc'] = material('AP2_Conc', im('ap2_conc', tex('concrete_wall_007_diff.jpg', 8, (.72, .70, .66), .7)), rough=.8)
    M['stone'] = material('AP2_Stone', im('ap2_stone', tex('plastered_stone_wall_diff.jpg', 8, (.70, .60, .47), .8)), rough=.8)
    M['wall'] = material('AP2_Wall', im('ap2_wall', tex('painted_plaster_wall_diff.jpg', 8, (.90, .84, .73), .6)), rough=.75)
    M['carpet'] = material('AP2_Carpet', im('ap2_carpet', tex('dirty_carpet_diff.jpg', 8, (.12, .30, .24), .9)), rough=.98)
    M['white'] = material('AP2_White', color=(.92, .89, .83), rough=.45)
    M['roof'] = material('AP2_RoofTop', color=(.86, .88, .89), rough=.35, metal=.3)
    M['alu'] = material('AP2_Alu', color=(.74, .76, .78), rough=.35, metal=.7)
    M['dark'] = material('AP2_Dark', color=(.13, .14, .16), rough=.45)
    M['green'] = material('AP2_Green', color=(.03, .42, .25), rough=.4)
    M['gold'] = material('AP2_Gold', color=(.92, .70, .16), rough=.35, metal=.4)
    M['red'] = material('AP2_Red', color=(.75, .14, .10), rough=.5)
    M['blue'] = material('AP2_Blue', color=(.10, .30, .62), rough=.5)
    M['seat'] = material('AP2_Seat', color=(.10, .13, .17), rough=.55)
    M['tan'] = material('AP2_Tan', color=(.62, .40, .22), rough=.6)
    M['leaf'] = material('AP2_Leaf', im('ap2_leaf', tex('leafy_grass_diff.jpg', 4, (.17, .27, .09), 1.0)), rough=.95)
    M['light'] = material('AP2_Light', color=(1, .97, .88), emit=(1, .96, .85))
    M['screen'] = material('AP2_Screen', color=(.02, .04, .09), rough=.25)
    M['paint'] = material('AP2_Paint', color=(.93, .93, .90), rough=.7)
    M['yellow'] = material('AP2_Yellow', color=(.95, .74, .10), rough=.6)
    M['tw'] = material('AP2_TxtWhite', color=(1, 1, 1), rough=.6)
    M['ty'] = material('AP2_TxtYellow', color=(1, .82, .2), emit=(1, .8, .2)); M['ty'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.2
    M['tg'] = material('AP2_TxtGreen', color=(.05, .36, .22), rough=.6)
    g = material('AP2_Glass', color=(.62, .76, .78), rough=.05); g.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .24
    g.surface_render_method = 'BLENDED'; M['glass'] = g
    return M


M = mats()
A = {n: Acc('AP_' + n) for n in ('Shell', 'Site', 'Post', 'Roof', 'Halls', 'DeskAll', 'ShopAll', 'BenchAll', 'PlantAll', 'JetAll', 'BagsAll', 'GlassAll')}
TX = []


def text(s, x, y, z, size, mat, face='S', det=True, align='CENTER'):
    """words on a wall: face S = read from the city side, N = from the planes' side, E, W; det: only near"""
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.align_x = align; c.align_y = 'CENTER'; c.resolution_u = 2; c.fill_mode = 'FRONT'
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (math.pi / 2, 0, {'S': 0, 'N': math.pi, 'E': math.pi / 2, 'W': -math.pi / 2}[face]) if face != 'UP' else (0, 0, 0)
    o.location = (x, -z, y); c.materials.append(M[mat]); TX.append((o, det)); return o


def quad(a, p, mat, up=UP, uv=4.0):
    if mat == 'glass' and sum(up) < 0: return   # the game draws glass from both sides
    a.face(p, [((q[0]) / uv, (q[1]) / uv) for q in p] if abs(up[2]) > .5 else [((q[0] + q[1]) / uv, q[2] / uv) for q in p], M[mat], up)


def flat(a, x0, x1, z0, z1, y, mat, uv=4.0): quad(a, [(x0, z0, y), (x1, z0, y), (x1, z1, y), (x0, z1, y)], mat, UP, uv)


def tiles(a, x0, x1, z0, z1, y, mat, uv=4.0, st=30.0):   # a big floor in pieces
    x = x0
    while x < x1 - .01:
        xb = min(x1, x + st); z = z0
        while z < z1 - .01:
            zb = min(z1, z + st); flat(a, x, xb, z, zb, y, mat, uv); z = zb
        x = xb


B = lambda a, x0, x1, z0, z1, y0, y1, mat, uv=2.0, bottom=False: box(A[a], x0, x1, z0, z1, y0, y1, M[mat], uv, True, bottom)
C = lambda a, x, z, y0, y1, r0, r1, mat, n=10: cyl(A[a], x, z, y0, y1, r0, r1, M[mat], n)


def sign(a, s, x, y, z, w, h, size, bg='green', fg='tw', face='S', back=None):
    d = {'S': (0, 1), 'N': (0, -1), 'E': (1, 0), 'W': (-1, 0)}[face]
    if d[0] == 0: B(a, x - w / 2, x + w / 2, z - .05, z + .05, y - h / 2, y + h / 2, bg, bottom=True)
    else: B(a, x - .05, x + .05, z - w / 2, z + w / 2, y - h / 2, y + h / 2, bg, bottom=True)
    text(s, x + d[0] * .065, y, z + d[1] * .065, size, fg, face)
    if back: text(back, x - d[0] * .065, y, z - d[1] * .065, size, fg, {'S': 'N', 'N': 'S', 'E': 'W', 'W': 'E'}[face])


def plant(x, z, h=1.5):
    C('PlantAll', x, z, YF, .55, .26, .34, 'white', 10)
    for i in range(11):
        t = i * 2.4 + x; r = .45 + .25 * RND.random(); y = h * (.7 + .35 * RND.random()); w = .09
        dx, dz = math.cos(t), math.sin(t); px, pz = -dz * w, dx * w
        q = [(x, z, .5), (x + dx * r * .55 + px, z + dz * r * .55 + pz, y), (x + dx * r, z + dz * r, y * .82), (x + dx * r * .55 - px, z + dz * r * .55 - pz, y)]
        A['PlantAll'].face(q, [(0, 0)] * 4, M['leaf'], (0, 0, 1)); A['PlantAll'].face(q, [(0, 0)] * 4, M['leaf'], (0, 0, -1))


def bench(x, z, n=4, face='N', a='BenchAll', seats=True):
    """a row of n airport seats: shaped seat and back on a steel beam; face = where a sitting person looks"""
    s = -1 if face == 'N' else 1; w = .62; L = n * w; yaw = math.pi if face == 'N' else 0.0
    B(a, x - L / 2, x + L / 2, z - .04, z + .04, .30, .37, 'alu')
    for q in (-L / 2 + .3, L / 2 - .3):
        B(a, x + q - .03, x + q + .03, z - .28, z + .28, YF, .09, 'alu'); B(a, x + q - .03, x + q + .03, z - .03, z + .03, .09, .32, 'alu')
    for i in range(n):
        cx = x - L / 2 + (i + .5) * w
        za, zb = z - s * .22, z + s * .26
        B(a, cx - .27, cx + .27, za, zb, .38, .45, 'seat', bottom=True)
        p = lambda sx, zz, y: (cx + sx * .27, zz, y)     # the back leans
        b0, b1 = z - s * .22, z - s * .34
        for t, dn in ((.0, 1), (.05, -1)):
            A[a].face([p(-1, b0 - s * t, .45), p(1, b0 - s * t, .45), p(1, b1 - s * t, .92), p(-1, b1 - s * t, .92)], [(0, 0)] * 4, M['seat'], (0, s * dn, .1 * dn))
        A[a].face([p(-1, b1, .92), p(1, b1, .92), p(1, b1 - s * .05, .92), p(-1, b1 - s * .05, .92)], [(0, 0)] * 4, M['seat'], UP)
        if seats: INFO['seats'].append([round(cx, 2), round(z + s * .02, 2), .45, yaw])
    for i in range(n + 1):
        cx = x - L / 2 + i * w; B(a, cx - .02, cx + .02, z - .16, z + .2, .60, .64, 'alu', bottom=True); B(a, cx - .015, cx + .015, z - .02, z + .02, .37, .6, 'alu')


# ================================================================ the terminal
def terminal():
    S = A['Shell']; H = A['Halls']; G = A['GlassAll']
    tiles(H, -HX, HX, ZB, ZF, YF, 'floor', 5.0)
    # the front: stone piers, tall glass between them on a low plinth, a transom over the doors, three green portals
    seg = []; x = -HX
    while x < HX - .1: seg.append((x, x + 12)); x += 12
    for x in [-HX + 12 * k for k in range(16)]:
        d = .45 if x < HX and x > -HX else .7
        B('Shell', x - d, x + d, ZF - .5, ZF + .55, 0, roof(ZF) - .1, 'stone', 2.5)
    def glasswall(z, x0, x1, y0, top, out, holes, step=3.0):
        """glass between x0 and x1 from y0 up to the roof with mullions; holes = [(xa, xb, height)]"""
        k = x0
        while k < x1 - .01:
            kb = min(x1, k + step); h = next((q for q in holes if k >= q[0] - .01 and kb <= q[1] + .01), None); yb = h[2] if h else y0
            for f in (out, -out):
                quad(G, [(k, z, yb), (kb, z, yb), (kb, z, top), (k, z, top)], 'glass', (0, f, 0))
            B('Shell', k - .05, k + .05, z - .09, z + .09, yb if h and k > h[0] + .1 else 0, top, 'white')
            if not h: B('Shell', k, kb, z - .16, z + .16, 0, y0, 'dark')
            B('Shell', k, kb, z - .06, z + .06, 3.35, 3.47, 'white', bottom=True); B('Shell', k, kb, z - .06, z + .06, 6.6, 6.7, 'white', bottom=True); k = kb
        B('Shell', x1 - .05, x1 + .05, z - .09, z + .09, 0, top, 'white')
    glasswall(ZF, -HX, HX, .45, roof(ZF) - .05, 1, [(c - 3, c + 3, 3.35) for c in DOORS])
    names = {-48.0: 'ARRIVALS', 0.0: 'DEPARTURES', 48.0: 'DEPARTURES'}
    for c in DOORS:
        for sx in (-1, 1): B('Shell', c + sx * 3.25 - .25, c + sx * 3.25 + .25, ZF - .7, ZF + 1.6, 0, 3.9, 'green')
        B('Shell', c - 3.5, c + 3.5, ZF - .7, ZF + 1.6, 3.35, 4.2, 'green', bottom=True)
        text(names[c], c, 3.78, ZF + 1.62, .52, 'tw', 'S', False); text('EXIT TO CAR PARK', c, 3.78, ZF - .72, .4, 'tw', 'N')
        flat(H, c - 2.9, c + 2.9, ZF - 2.6, ZF + 2.4, YF + .012, 'dark')
        INFO['doors'].append([c, ZF, 6.0, 3.3])
    # the back wall to the planes: glass from the floor, gate portals
    glasswall(ZB, -HX, HX, .3, roof(ZB) - .05, -1, [(g + GD - 1.5, g + GD + 1.5, 2.9) for g in GATES], 1.5 * 2)
    for i, g in enumerate(GATES):
        c = g + GD
        for sx in (-1, 1): B('Shell', c + sx * 1.7 - .2, c + sx * 1.7 + .2, ZB - .3, ZB + .6, 0, 3.5, 'green')
        B('Shell', c - 1.9, c + 1.9, ZB - .3, ZB + .6, 2.95, 3.7, 'green', bottom=True)
        text('GATE A%d' % (i + 1), c, 3.33, ZB + .62, .42, 'tw', 'N' if False else 'S')
        INFO['doors'].append([c, ZB, 3.0, 2.9]); INFO['gates'].append([g, -86, c, ZB])
    # the side walls: stone below, plaster and a band of glass above, following the roof
    for sx in (-1, 1):
        x = sx * HX; z = ZB
        while z < ZF - .01:
            zb = min(ZF, z + 7.4)
            for off, f in ((.2, sx), (-.2, -sx)):
                X = x + sx * off
                quad(S, [(X, z, 0), (X, zb, 0), (X, zb, 3.2), (X, z, 3.2)], 'stone', (f, 0, 0), 2.5)
                quad(S, [(X, z, 3.2), (X, zb, 3.2), (X, zb, 5.2), (X, z, 5.2)], 'wall', (f, 0, 0), 3)
                quad(S, [(X, z, 7.4), (X, zb, 7.4), (X, zb, roof(zb)), (X, z, roof(z))], 'wall', (f, 0, 0), 3)
            for f in (1, -1): quad(G, [(x, z, 5.2), (x, zb, 5.2), (x, zb, 7.4), (x, z, 7.4)], 'glass', (f, 0, 0))
            B('Shell', x - .3, x + .3, z - .25, z + .25, 0, roof(z) - .1, 'conc'); z = zb
    # the roof: white metal on top, warm timber below, one long curve that reaches out over the drop-off road
    R = A['Roof']; z0, z1, n = -46.0, 54.0, 26; X = HX + 7
    for i in range(n):
        a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n; ya, yb = roof(a), roof(b)
        for k in range(8):
            xa, xb = -X + 2 * X * k / 8, -X + 2 * X * (k + 1) / 8
            R.face([(xa, a, ya + .7), (xb, a, ya + .7), (xb, b, yb + .7), (xa, b, yb + .7)], [(0, 0)] * 4, M['roof'], UP, True)
            R.face([(xa, a, ya), (xb, a, ya), (xb, b, yb), (xa, b, yb)], [(a / 3, xa / 3), (a / 3, xb / 3), (b / 3, xb / 3), (b / 3, xa / 3)], M['wood'], (0, 0, -1), True)
        for sx in (-1, 1): R.face([(sx * X, a, ya), (sx * X, b, yb), (sx * X, b, yb + .7), (sx * X, a, ya + .7)], [(0, 0)] * 4, M['white'], (sx, 0, 0))
        if i % 2 == 0:   # ribs and light lines under the roof
            c = b + (z1 - z0) / n; yc = roof(c)
            for x in range(-84, 85, 12):
                for (p, q, u, v) in ((a, b, ya, yb), (b, c, yb, yc)):
                    if q > z1 + .01: continue
                    R.face([(x - .12, p, u - .35), (x + .12, p, u - .35), (x + .12, q, v - .35), (x - .12, q, v - .35)], [(0, 0)] * 4, M['white'], (0, 0, -1), True)
                    for sx in (-1, 1): R.face([(x + sx * .12, p, u - .35), (x + sx * .12, q, v - .35), (x + sx * .12, q, v), (x + sx * .12, p, u)], [(0, 0)] * 4, M['white'], (sx, 0, 0))
        if i % 3 == 1 and ZB < a < ZF:
            for x in range(-78, 79, 12): box(R, x - 3.2, x + 3.2, a - .1, a + .1, min(ya, yb) - .12, min(ya, yb) - .04, M['light'], 2, True, True)
    for z, f in ((z0, -1), (z1, 1)): R.face([(-X, z, roof(z)), (X, z, roof(z)), (X, z, roof(z) + .7), (-X, z, roof(z) + .7)], [(0, 0)] * 4, M['white'], (0, f, 0))
    box(R, -31, 31, 53.7, 54.35, roof(54) - .55, roof(54) + 1.55, M['green'], 2, True, True)
    text('MURTALA MUHAMMED INTERNATIONAL AIRPORT', 0, roof(54) + .5, 54.38, 2.05, 'tw', 'S', False)
    # columns: slim white trees inside and along the kerb
    for x in range(-78, 79, 26):
        for z in (20.0, -14.0):
            C('Shell', x, z, YF, roof(z) - .1, .38, .3, 'white', 14); C('Shell', x, z, YF, .5, .55, .5, 'alu', 14)
            for q in range(4):
                t = q * math.pi / 2 + math.pi / 4; tube(S, [(x, z, roof(z) - 3.4), (x + 3 * math.cos(t), z + 3 * math.sin(t), roof(z + 3 * math.sin(t)) - .1)], .12, M['white'], 6)
    for x in range(-84, 85, 24):
        C('Shell', x, 46.6, 0, roof(46.6) - .1, .4, .3, 'white', 14); C('Shell', x, 46.6, 0, .8, .6, .52, 'green', 14)


def halls():
    # the wall behind check-in: two wings, the security hall open in the middle
    for sx in (-1, 1):
        a, b = sorted((sx * SEC, sx * HX))
        B('Halls', a, b, ZW - .2, ZW + .2, 0, 4.6, 'wall', 3); B('Halls', a, b, ZW - .25, ZW + .25, 4.6, 4.8, 'green')
        B('Halls', sx * SEC - .2, sx * SEC + .2, -7, ZW, 0, 3.4, 'wall', 3)
    B('Halls', -SEC - .3, SEC + .3, ZW - .3, ZW + .3, 3.9, 4.8, 'green', bottom=True)
    text('SECURITY  ·  ALL GATES', 0, 4.35, ZW + .32, .5, 'tw', 'S'); text('CHECK-IN  ·  EXIT', 0, 4.35, ZW - .32, .5, 'tw', 'N')
    # check-in: eight desks a side in two groups, NAIJA AIR behind them
    num = 1
    for x0 in (-42, -24, 20, 38, 56, 74):
        B('DeskAll', x0 - 6.6, x0 + 6.6, ZW + .22, ZW + .5, 0, 3.6, 'green'); B('DeskAll', x0 - 6.6, x0 + 6.6, ZW + .2, ZW + .7, 3.0, 3.1, 'gold')
        text('NAIJA AIR', x0, 2.55, ZW + .53, .62, 'tw', 'S')
        for k in range(4):
            c = x0 - 4.8 + k * 3.2
            B('DeskAll', c - 1.0, c + 1.0, 9.2, 9.95, 0, 1.02, 'wood', 1.5); B('DeskAll', c - 1.08, c + 1.08, 9.1, 10.12, 1.02, 1.08, 'white', bottom=True)
            B('DeskAll', c - .95, c + .95, 9.96, 10.0, .12, .9, 'white'); B('DeskAll', c - .95, c + .95, 10.0, 10.03, .42, .56, 'green')
            B('DeskAll', c - .5, c - .02, 9.35, 9.39, 1.18, 1.5, 'screen'); B('DeskAll', c - .28, c - .22, 9.34, 9.4, 1.08, 1.2, 'dark')
            B('DeskAll', c + 1.12, c + 2.04, 7.0, 10.1, 0, .32, 'alu'); B('DeskAll', c + 1.18, c + 1.98, 7.0, 10.05, .32, .36, 'dark')   # the bag scale and belt
            B('DeskAll', c - .7, c + .7, ZW + .55, ZW + .62, 1.75, 2.2, 'screen'); text('%d  LONDON' % num if k % 2 else '%d  ABUJA' % num, c, 1.98, ZW + .64, .24, 'ty', 'S'); num += 1
            if k in (0, 2): INFO['people'].append([round(c, 2), 8.6, 0.0, 'staff'])
            if k in (1, 3): INFO['people'].append([round(c, 2), 11.0, math.pi, 'pax'])
        for r in range(3):   # the queue ropes
            z = 12.6 + r * 1.5
            for q in range(5): C('DeskAll', x0 - 5 + q * 2.5, z, YF, .98, .03, .03, 'alu', 6); C('DeskAll', x0 - 5 + q * 2.5, z, YF, .08, .16, .14, 'dark', 8)
            B('DeskAll', x0 - 5, x0 + 5, z - .012, z + .012, .86, .92, 'blue', bottom=True)
    # self check-in machines and the big flights board in the middle
    for c in (-9, -6.5, 6.5, 9):
        B('DeskAll', c - .3, c + .3, 21.6, 22.0, 0, 1.25, 'white'); B('DeskAll', c - .28, c + .28, 21.98, 22.03, 1.15, 1.62, 'screen'); B('DeskAll', c - .33, c + .33, 21.7, 21.98, 1.1, 1.68, 'green')
        text('CHECK IN', c, 1.38, 22.05, .11, 'ty', 'S')
    fl = [('07:15', 'ABUJA', 'NA 101', 'A1', 'BOARDING'), ('08:00', 'KANO', 'NA 214', 'A2', 'ON TIME'), ('09:40', 'ACCRA', 'NA 330', 'A3', 'ON TIME'), ('10:25', 'PORT HARCOURT', 'NA 118', 'A1', 'ON TIME'),
          ('11:50', 'LONDON', 'NA 901', 'A2', 'ON TIME'), ('13:05', 'DUBAI', 'NA 777', 'A3', 'DELAYED'), ('14:30', 'ENUGU', 'NA 142', 'A1', 'ON TIME'), ('16:10', 'NAIROBI', 'NA 402', 'A2', 'ON TIME')]
    for z, f, t in ((13.0, 'S', 'DEPARTURES'), (-11.5, 'N', 'DEPARTURES')):
        s = 1 if f == 'S' else -1
        for q in (-5.4, 5.4): B('DeskAll', q - .08, q + .08, z - .08, z + .08, 3.4 if f == 'S' else 3.2, roof(z), 'white')
        B('DeskAll', -6, 6, z - .15, z + .15, 3.2, 6.6, 'screen', bottom=True); B('DeskAll', -6.1, 6.1, z - .18, z + .18, 6.6, 6.72, 'alu')
        text(t, -s * 5.6, 6.18, z + s * .17, .5, 'tw', f, True, 'LEFT')
        for i, r in enumerate(fl):
            for cx, w, m in ((-5.6, r[0], 'ty'), (-4.0, r[1], 'tw'), (.1, r[2], 'tw'), (2.2, r[3], 'ty'), (3.3, r[4], 'tw')): text(w, s * cx, 5.6 - i * .31, z + s * .17, .25, m, f, True, 'LEFT')
    # security: four lanes, each a walk-through arch and an X-ray belt with trays
    for i, c in enumerate((-9.6, -3.2, 3.2, 9.6)):
        ax = c - 1.75
        for q in (-.8, .8): B('DeskAll', ax + q - .1, ax + q + .1, -.35, .35, 0, 2.25, 'alu')
        B('DeskAll', ax - .9, ax + .9, -.35, .35, 2.25, 2.55, 'dark', bottom=True); text('SCAN', ax, 2.4, .37, .17, 'ty', 'S')
        B('DeskAll', c - .1, c + 1.0, -4.2, 4.2, 0, .78, 'alu'); B('DeskAll', c, c + .9, -4.2, 4.2, .78, .82, 'dark')
        B('DeskAll', c - .22, c + 1.12, -1.3, 1.3, .82, 1.75, 'white'); B('DeskAll', c - .24, c + 1.14, -.9, .9, 1.75, 1.95, 'green')
        for z in (3.4, 2.2, -2.4, -3.5): B('DeskAll', c + .15, c + .75, z - .22, z + .22, .82, .92, 'blue')
        B('DeskAll', c + 1.5, c + 2.2, -.4, .4, 1.05, 1.5, 'screen'); B('DeskAll', c + 1.35, c + 2.35, -.5, .5, 0, 1.0, 'wood')
        INFO['scan'].append([round(ax, 2), 0.0]); INFO['people'].append([round(ax + .1, 2), -2.2, 0.0, 'guard'])
        if i % 2: INFO['people'].append([round(ax, 2), 3.0, math.pi, 'pax'])
    B('Halls', -SEC, SEC, -7.1, -6.9, 3.1, 3.9, 'green', bottom=True); text('HAVE A SAFE FLIGHT', 0, 3.5, -7.12, .42, 'tw', 'N')
    # the shops behind the wall, open to the lounges
    shops = [(-84, -68, 'MAMA PUT EXPRESS', 'food'), (-66, -52, 'EKO BOOKS', 'shelf'), (-50, -34, 'DUTY FREE', 'shelf'), (-32, -16, 'NAIJA COFFEE', 'food'),
             (16, 32, 'ANKARA HOUSE', 'cloth'), (34, 50, 'DUTY FREE', 'shelf'), (52, 66, 'PHONE & POS', 'shelf'), (68, 84, 'SUYA SPOT', 'food')]
    cols = ('red', 'blue', 'gold', 'green', 'tan', 'white')
    for (a, b, nm, kind) in shops:
        zb, zf = ZW - .2, -4.5; c = (a + b) / 2
        for x in (a, b): B('ShopAll', x - .12, x + .12, zf, zb, 0, 3.7, 'wall', 3)
        B('ShopAll', a, b, zf - .1, zb, 3.55, 3.75, 'white', bottom=True); B('ShopAll', a, b, zf - .28, zf - .1, 2.85, 3.75, 'dark' if kind != 'food' else 'green', bottom=True)
        text(nm, c, 3.3, zf - .3, .52, 'ty' if kind != 'food' else 'tw', 'N')
        flat(A['ShopAll'], a, b, zf, zb, YF + .012, 'wood' if kind == 'food' else 'carpet', 2.0)
        B('ShopAll', c - 3, c + 3, zb - 1.2, zb - 1.1, 3.4, 3.48, 'light', bottom=True); B('ShopAll', c - 3, c + 3, zf + 1.6, zf + 1.7, 3.4, 3.48, 'light', bottom=True)
        # shelves on the back wall with goods
        x = a + .6
        while x < b - 1.4:
            B('ShopAll', x, x + 1.3, zb - .5, zb - .05, 0, 2.5, 'wood', 1.5)
            for lv in range(4):
                y = .35 + lv * .55
                for g in range(5):
                    gx = x + .08 + g * .24; hh = .2 + .18 * RND.random(); m = RND.choice(cols)
                    B('ShopAll', gx, gx + .17, zb - .62, zb - .5, y, y + hh, m)
            x += 1.45
        if kind == 'food':
            B('ShopAll', a + 1.2, b - 4.2, zf + 2.2, zf + 2.9, 0, 1.08, 'wood', 1.5); B('ShopAll', a + 1.1, b - 4.1, zf + 2.1, zf + 3.0, 1.08, 1.14, 'white')
            B('ShopAll', a + 1.6, b - 6.0, zf + 2.3, zf + 2.75, 1.14, 1.5, 'alu'); INFO['people'].append([round((a + b - 3) / 2, 2), zf + 3.6, math.pi, 'staff'])
            for tx in (a + 2.2, c, b - 2.2):   # tables outside
                z = zf - 3.0; C('BenchAll', tx, z, YF, .72, .05, .05, 'alu', 8); C('BenchAll', tx, z, .72, .76, .5, .5, 'white', 14); C('BenchAll', tx, z, YF, .08, .28, .26, 'dark', 10)
                for sx, yw in ((-1, math.pi / 2), (1, -math.pi / 2)):
                    qx = tx + sx * .85; B('BenchAll', qx - .22, qx + .22, z - .22, z + .22, .41, .46, 'tan', bottom=True); B('BenchAll', qx + sx * .2 - .02, qx + sx * .2 + .02, z - .21, z + .21, .46, .9, 'tan')
                    for u in (-.18, .18):
                        for v in (-.18, .18): B('BenchAll', qx + u - .015, qx + u + .015, z + v - .015, z + v + .015, YF, .41, 'dark')
                    INFO['seats'].append([round(qx, 2), round(z, 2), .46, yw])
        else:
            for gx in (c - 3.6, c + 3.6):   # a display island
                B('ShopAll', gx - 1.1, gx + 1.1, zf + 3.2, zf + 4.2, 0, .85, 'white')
                for g in range(8):
                    hh = .15 + .2 * RND.random(); u = gx - .95 + g * .25; B('ShopAll', u, u + .17, zf + 3.5, zf + 3.85, .85, .85 + hh, RND.choice(cols))
            B('ShopAll', b - 2.6, b - .8, zf + 1.4, zf + 2.0, 0, 1.0, 'wood', 1.5); INFO['people'].append([round(b - 1.7, 2), zf + 2.6, math.pi, 'staff'])
    # the lounges: a green carpet at each gate with rows of seats facing the planes, a desk and a screen by the door
    for i, g in enumerate(GATES):
        x0, x1 = max(-HX + 1, g - 19), min(HX - 1, g + 19); c = g + GD
        flat(A['Halls'], x0, x1, -36.0, -17.5, YF + .012, 'carpet', 2.0)
        for r in range(4):
            z = -20.0 - r * 3.4
            for x in ((g - 14.5, g - 8.6, g - 2.7, g + 4.4) if r < 3 else (g - 14.5, g - 8.6, g - 2.7)):
                if x0 + 1.5 < x < x1 - 1.5:
                    bench(x, z, 8, 'N'); bench(x, z + .62, 8, 'S')
        for x, z in ((x0 + 1, -18.4), (x1 - 1, -18.4), (g + 1.0, -35.0), (x0 + 1, -35.0)): plant(x, z)
        B('DeskAll', c - 4.9, c - 2.7, -36.6, -35.9, 0, 1.05, 'wood', 1.5); B('DeskAll', c - 5.0, c - 2.6, -36.7, -35.75, 1.05, 1.11, 'white')
        B('DeskAll', c - 4.6, c - 4.2, -36.4, -36.36, 1.2, 1.5, 'screen'); INFO['people'].append([round(c - 3.6, 2), -37.3, 0.0, 'staff'])
        B('DeskAll', c - 5.4, c - 2.3, ZB + .3, ZB + .4, 2.1, 3.6, 'screen', bottom=True)
        d = (('ABUJA', '07:15'), ('ACCRA', '09:40'), ('LONDON', '11:50'))[i]
        text('A%d' % (i + 1), c - 4.7, 3.2, ZB + .42, .5, 'ty', 'S'); text(d[0], c - 3.5, 3.2, ZB + .42, .36, 'tw', 'S'); text(d[1] + '  BOARDING', c - 3.85, 2.55, ZB + .42, .3, 'ty', 'S')
        for q in range(4): C('DeskAll', c - 1.4, ZB + 1.8 + q * 1.3, YF, .98, .03, .03, 'alu', 6); C('DeskAll', c + 1.4, ZB + 1.8 + q * 1.3, YF, .98, .03, .03, 'alu', 6)
        for sx in (-1.4, 1.4): B('DeskAll', c + sx - .012, c + sx + .012, ZB + 1.8, ZB + 5.7, .86, .92, 'blue', bottom=True)
        # a hanging sign over the walkway
        x = g + 3
        for q in (-1.6, 1.6): B('DeskAll', x + q - .03, x + q + .03, -15.03, -14.97, 4.6, roof(-15), 'alu')
        sign('DeskAll', 'GATE A%d' % (i + 1), x, 4.2, -15, 4.2, .85, .5, 'gold', 'tg', 'S', 'SHOPS  ·  FOOD')
    # arrivals: two bag belts in the west end, behind a low glass wall
    for z in (14.5, 24.0):
        x0, x1 = -84.0, -64.0
        for (za, zb) in ((z - 1.6, z - .6), (z + .6, z + 1.6)): B('BagsAll', x0, x1, za, zb, 0, .42, 'alu'); B('BagsAll', x0, x1, za + .06, zb - .06, .42, .46, 'dark')
        for (xa, xb) in ((x0, x0 + 1), (x1 - 1, x1)): B('BagsAll', xa, xb, z - .6, z + .6, 0, .42, 'alu'); B('BagsAll', xa, xb, z - .6, z + .6, .42, .46, 'dark')
        B('BagsAll', x0 + 1, x1 - 1, z - .6, z + .6, 0, .9, 'wall')
        for k in range(9):
            x = x0 + 1.5 + k * 2.1; s = -1.1 if k % 2 else 1.1; m = RND.choice(('red', 'blue', 'dark', 'green', 'tan')); B('BagsAll', x, x + .75, z + s - .22, z + s + .22, .46, .46 + .3 + .2 * RND.random(), m)
        sign('BagsAll', 'BAGS  %d' % (1 if z < 20 else 2), (x0 + x1) / 2, 2.9, z, 3.4, .7, .42, 'gold', 'tg', 'S', 'BAGS'); B('BagsAll', (x0 + x1) / 2 - .05, (x0 + x1) / 2 + .05, z - .04, z + .04, .9, 2.6, 'alu')
    for z in range(8, 33, 4):
        if z in (16, 20): continue
        B('Halls', -60.1, -59.9, z, z + 4 if z < 32 else ZF - .6, 0, .3, 'dark')
        for f in (1, -1): quad(A['GlassAll'], [(-60, z, .3), (-60, min(z + 4, 33.4), .3), (-60, min(z + 4, 33.4), 2.4), (-60, z, 2.4)], 'glass', (f, 0, 0))
        B('Halls', -60.06, -59.94, z - .04, z + .04, 0, 2.45, 'alu')
    sign('BagsAll', 'BAGGAGE HALL', -59.9, 3.2, 20, 6.0, .8, .48, 'green', 'tw', 'E')
    # benches and plants in the check-in hall
    for x in (-34, -14, 14, 34, 62): bench(x, 28.6, 5, 'S')
    for x in (-88, -56.5, -40, -8, 8, 40, 56, 88): plant(x, 31.6, 1.8)
    # the inside ceiling lamps over the lounges are in the roof; a map board by the doors
    sign('DeskAll', 'WELCOME TO LAGOS', 0, 6.0, 26, 11, 1.1, .8, 'green', 'tw', 'S', 'E KAABO  ·  NNO  ·  SANNU')
    for q in (-5, 5): B('DeskAll', q - .04, q + .04, 25.96, 26.04, 6.5, roof(26), 'alu')


def bridges():
    """from each gate door: a glass link, the round lobby, the sloping tunnel to the plane's front left door"""
    J = A['JetAll']
    for i, g in enumerate(GATES):
        c = g + GD; zl = ZB - 6.0
        for sx in (-1, 1): B('JetAll', c + sx * 1.6 - .08, c + sx * 1.6 + .08, zl + 1.6, ZB, 2.9, 5.4, 'white')
        B('JetAll', c - 1.8, c + 1.8, zl, ZB, 2.75, 2.95, 'alu', bottom=True); B('JetAll', c - 1.9, c + 1.9, zl, ZB, 5.4, 5.65, 'roof', bottom=True)
        C('JetAll', c, zl, 2.6, 5.8, 2.7, 2.7, 'white', 20); C('JetAll', c, zl, 3.7, 4.8, 2.74, 2.74, 'screen', 20); C('JetAll', c, zl, 0, 2.6, .6, .5, 'conc', 14); C('JetAll', c, zl, 0, .5, 1.3, 1.1, 'yellow', 14)
        # the tunnel: from the lobby to (g + 3.4, -57), three sections
        ax, az, bx, bz = c - 1.2, zl - 2.0, g + 3.5, -57.6; dx, dz = bx - ax, bz - az; L = math.hypot(dx, dz); ux, uz = dx / L, dz / L; nx, nz = -uz, ux
        for k, (t0, t1, w, h) in enumerate(((0, .5, 1.5, 2.7), (.46, .9, 1.35, 2.5), (.86, 1, 1.75, 2.9))):
            p = lambda t, s, y: (ax + dx * t + nx * s, az + dz * t + nz * s, y); lo = 2.9; m = M['white'] if k < 2 else M['dark']
            J.face([p(t0, -w, lo + h), p(t0, w, lo + h), p(t1, w, lo + h), p(t1, -w, lo + h)], [(0, 0)] * 4, M['roof'], UP); J.face([p(t0, -w, lo), p(t0, w, lo), p(t1, w, lo), p(t1, -w, lo)], [(0, 0)] * 4, M['alu'], (0, 0, -1))
            for s in (-1, 1):
                J.face([p(t0, s * w, lo), p(t1, s * w, lo), p(t1, s * w, lo + h), p(t0, s * w, lo + h)], [(0, 0)] * 4, m, (nx * s, nz * s, 0))
                if k < 2: J.face([p(t0 + .03, s * (w + .02), lo + 1.1), p(t1 - .03, s * (w + .02), lo + 1.1), p(t1 - .03, s * (w + .02), lo + 2.0), p(t0 + .03, s * (w + .02), lo + 2.0)], [(0, 0)] * 4, M['screen'], (nx * s, nz * s, 0))
            for t, f in ((t0, -1), (t1, 1)): J.face([p(t, -w, lo), p(t, w, lo), p(t, w, lo + h), p(t, -w, lo + h)], [(0, 0)] * 4, m, (ux * f, uz * f, 0))
        wx, wz = ax + dx * .8, az + dz * .8
        for s in (-1, 1): C('JetAll', wx + nx * s * 1.0, wz + nz * s * 1.0, .9, 2.95, .12, .12, 'alu', 8); C('JetAll', wx + nx * s * 1.0, wz + nz * s * 1.0, 0, .9, .45, .45, 'dark', 12)
        text('A%d' % (i + 1), c, 4.9, zl + 2.73 if False else ZB - .1, .01, 'tw', 'N')
        # what stands round the plane: a baggage train, cones, steps
        for k in range(3):
            x = g - 9; z = -66 - k * 3.4; B('BagsAll', x - .8, x + .8, z - 1.4, z + 1.4, .45, .55, 'alu', bottom=True)
            for (u, v) in ((-.6, -1), (.6, -1), (-.6, 1), (.6, 1)): C('BagsAll', x + u, z + v, 0, .45, .2, .2, 'dark', 8)
            for q in range(4): B('BagsAll', x - .7 + (q % 2) * .7, x - .1 + (q % 2) * .7, z - 1.1 + (q // 2) * 1.1, z - .2 + (q // 2) * 1.1, .55, .9 + .25 * RND.random(), RND.choice(('red', 'blue', 'dark', 'tan')))
        B('BagsAll', g - 9.9, g - 8.1, -63.2, -60.6, .35, 1.1, 'yellow', bottom=True); B('BagsAll', g - 9.7, g - 8.3, -61.9, -60.8, 1.1, 1.9, 'dark')
        for (x, z) in ((g - 7, -51), (g + 7, -52), (g - 14, -78), (g + 14, -78)): B('BagsAll', x - .22, x + .22, z - .22, z + .22, .02, .06, 'dark'); C('BagsAll', x, z, .06, .75, .17, .03, 'red', 10)


# ================================================================ outside: forecourt, car park, the gate
def forecourt():
    S = A['Site']
    tiles(S, -100, 100, ZF, 47.7, .04, 'pave', 3.0); B('Site', -100, 100, 47.7, 48.0, 0, .14, 'conc')
    for x in (-34, -16, 16, 34, 66): bench(x, 37.0, 4, 'S', 'Site', False)
    for x in range(-96, 97, 4):
        if min(abs(x - d) for d in DOORS) > 3.5 or True: C('Site', x, 47.0, 0, .9, .11, .11, 'dark', 10); C('Site', x, 47.0, .7, .8, .118, .118, 'yellow', 10)
    for x in (-72, -28, 28, 72):   # long planters with hedges
        B('Site', x - 5, x + 5, 40.2, 41.8, 0, .6, 'stone', 2); B('Site', x - 4.8, x + 4.8, 40.4, 41.6, .6, 1.25, 'leaf')
    for x in (-8.5, 8.5, 41, 55):   # trolleys
        for k in range(5):
            z = 36.2 + k * .42; B('Site', x - .3, x + .3, z, z + .36, .2, .25, 'alu', bottom=True); B('Site', x - .3, x + .3, z - .02, z + .02, .25, 1.0, 'alu')
    # zebra crossings over the drop-off road, to each door
    for c in DOORS:
        for k in range(15): flat(S, c - 2.6, c + 2.6, 48.5 + k * 1.05, 49.05 + k * 1.05, .055, 'paint')
        INFO['zebra'].append([c, 56.0])
    # the kerb lanes: drop-off, taxi rank, danfo; words on the road
    for x0, x1, w in ((-44, -4, 'TAXI'), (4, 44, 'DROP OFF'), (-100, -52, 'BUS'), (52, 100, 'TAXI')):
        flat(S, x0, x1, 51.4, 51.55, .055, 'yellow'); t = text(w, (x0 + x1) / 2, .058, 49.9, 1.7, 'paint', 'UP', False)
    for x, w in ((-24, 'TAXI RANK'), (24, 'DROP OFF ONLY'), (-76, 'BUS STOP'), (76, 'TAXI RANK')):
        for q in (-1.2, 1.2): B('Site', x + q - .04, x + q + .04, 45.96, 46.04, 0, 3.0, 'alu')
        sign('Site', w, x, 2.7, 46, 3.2, .7, .4, 'blue', 'tw', 'S')
    B('Site', 149.8, 150.2, 48, 64, 0, .5, 'stone')   # (the west end runs on through the golden gate of the Billionaires Club)


def carpark():
    S = A['Site']; BW = 2.7
    # rows (z0, z1, nose to: +1 the city, -1 the terminal); aisles between them, a cross road at the far end
    rows = [(66.9, 72.2, -1), (79.2, 84.4, 1), (84.4, 89.6, -1), (96.6, 101.8, 1), (101.8, 107.0, -1), (114.0, 119.2, 1)]
    zone = 'ABCDEF'
    for sd in (-1, 1):
        X = lambda a: sd * a
        def fl(a, b, z0, z1, y, m, uv=4.0): flat(S, min(X(a), X(b)), max(X(a), X(b)), z0, z1, y, m, uv)
        x0, x1 = sorted((X(12.0), X(91.5))); tiles(S, x0, x1, 66.4, 119.7, .03, 'asph', 3.75)
        for (za, zb) in ((66.1, 66.4), (119.7, 120.0)): B('Site', x0, x1, za, zb, 0, .16, 'conc')
        B('Site', *sorted((X(91.5), X(91.8))), 66.1, 120, 0, .16, 'conc')
        for (za, zb) in ((66.4, 72.2), (79.2, 89.6), (96.6, 119.7)): B('Site', *sorted((X(12.0), X(12.3))), za, zb, 0, .16, 'conc')
        n = 24; b0 = 17.0
        for r, (za, zb, nose) in enumerate(rows):
            for k in range(n + 1): fl(b0 + k * BW - .06, b0 + k * BW + .06, za, zb, .042, 'paint')
            zn = zb if nose > 0 else za; fl(b0, b0 + n * BW, zn - .06, zn + .06, .042, 'paint')
            for k in range(n):   # wheel stops
                a = b0 + (k + .5) * BW; z = zn - nose * .75; B('Site', *sorted((X(a - .8), X(a + .8))), z - .08, z + .08, .03, .14, 'yellow' if k % 2 else 'conc')
            INFO['rows'].append([sd * (b0 + BW / 2), round((za + zb) / 2, 2), sd * BW, n, nose])
            # planted ends
            for a in (14.9, b0 + n * BW + 1.6):
                B('Site', *sorted((X(a - 1.3), X(a + 1.3))), za + .1, zb - .1, 0, .2, 'conc'); B('Site', *sorted((X(a - 1.1), X(a + 1.1))), za + .3, zb - .3, .2, .55, 'leaf'); INFO['trees'].append([sd * a, round((za + zb) / 2, 2)])
            z = za + .5 if nose > 0 else zb - .5; px = X(14.9); B('Site', px - .06, px + .06, z - .06, z + .06, 0, 3.1, 'alu')
            sign('Site', zone[r] + ('1' if sd < 0 else '2'), px, 2.85, z, 1.1, 1.1, .7, 'blue', 'tw', 'S', zone[r] + ('1' if sd < 0 else '2'))
        # shades over the back-to-back rows: white sails on steel
        for zc in (84.4, 101.8):
            for q in range(4):
                xa, xb = b0 + q * 6 * BW + .3, b0 + (q + 1) * 6 * BW - .3
                for a in (xa + 1.2, xb - 1.2): B('Site', X(a) - .09, X(a) + .09, zc - .09, zc + .09, 0, 3.4, 'alu')
                for s in (-1, 1):
                    p = [(X(xa), zc, 3.5), (X(xb), zc, 3.5), (X(xb), zc + s * 4.9, 2.95), (X(xa), zc + s * 4.9, 2.95)]
                    S.face(p, [(0, 0)] * 4, M['white'], UP); S.face([(a, b, c - .05) for a, b, c in p], [(0, 0)] * 4, M['white'], (0, 0, -1))
                    for a in (xa + 1.2, xb - 1.2): tube(S, [(X(a), zc, 2.6), (X(a), zc + s * 4.6, 2.95)], .05, M['alu'], 6)
        # arrows on the aisles, lamps
        for zc, d in ((75.7, 1), (93.1, 1), (110.5, -1)):
            for a in (24, 46, 68):
                w = sd * d; fl(a - 1.2, a + .6, zc - .1, zc + .1, .043, 'paint'); ex = X(a + (.6 if d > 0 else -1.2)); S.face([(ex, zc - .45, .043), (ex + w * 1.1, zc, .043), (ex, zc + .45, .043)], [(0, 0)] * 3, M['paint'], UP)
        for a in (30.5, 57.5, 84.4):
            for z in (66.3, 119.8): C('Site', X(a), z, 0, 7.5, .11, .07, 'alu', 8); B('Site', X(a) - .7, X(a) + .7, z - .15, z + .15, 7.4, 7.55, 'dark'); B('Site', X(a) - .6, X(a) + .6, z - .12, z + .12, 7.36, 7.4, 'light', bottom=True); INFO['lamps'].append([X(a), z])
        # a hedge round the outside and the board at the way in
        B('Site', *sorted((X(93.2), X(94.4))), 66, 121.4, 0, 1.1, 'leaf'); B('Site', *sorted((X(12.4), X(94.4))), 121, 122.2, 0, 1.1, 'leaf')
        px = X(17.0)
        for q in (-1.6, 1.6): B('Site', px + q - .06, px + q + .06, 123.2, 123.3, 0, 3.7, 'alu')
        sign('Site', 'CAR PARK %s' % ('1' if sd < 0 else '2'), px, 3.2, 123.25, 4.0, 1.0, .56, 'blue', 'tw', 'S')


def gatehouse():
    """the security gate: the toll's lanes (inbound x .6..4 and 5.2..8.6, out -8.6..-5 and -3.8..-.6), its islands and arms"""
    T = 189.0; P = A['Post']
    for (a, b) in ((-9.8, -8.6), (-5, -3.8), (-.6, .6), (4, 5.2), (8.6, 9.8)):
        B('Post', a, b, T - 6.5, T + 9, 0, .22, 'conc')
        for s, z in ((1, T + 9), (-1, T - 6.5)): B('Post', a + .1, b - .1, z - .5, z + .1, .22, .95, 'yellow'); B('Post', a + .08, b - .08, z - .52, z + .12, .5, .65, 'dark')
    # two stone pylons and a great green beam with the airport's name, a curved white roof behind it
    for sx in (-1, 1):
        a, b = sorted((sx * 11.4, sx * 14.2)); B('Post', a, b, T + 1.5, T + 4.3, 0, 9.4, 'stone', 2.5); B('Post', a - .15, b + .15, T + 1.35, T + 4.45, 9.4, 9.8, 'green'); B('Post', a + .9, b - .9, T + 4.3, T + 4.36, 1.0, 8.4, 'light')
    B('Post', -11.5, 11.5, T + 2.2, T + 3.6, 6.2, 8.5, 'green', bottom=True); B('Post', -11.5, 11.5, T + 2.1, T + 3.7, 6.05, 6.2, 'gold', bottom=True)
    text('MURTALA MUHAMMED', 0, 7.8, T + 3.62, 1.05, 'tw', 'S', False); text('INTERNATIONAL AIRPORT', 0, 6.8, T + 3.62, .78, 'ty', 'S', False); text('SAFE JOURNEY  ·  O DABO', 0, 7.35, T + 2.18, .95, 'tw', 'N', False)
    n = 12
    for i in range(n):
        xa, xb = -12.6 + 25.2 * i / n, -12.6 + 25.2 * (i + 1) / n; f = lambda x: 5.0 + 1.0 * math.cos(x / 12.6 * math.pi / 2)
        P.face([(xa, T - 6, f(xa) + .3), (xb, T - 6, f(xb) + .3), (xb, T + 2.2, f(xb) + .3), (xa, T + 2.2, f(xa) + .3)], [(0, 0)] * 4, M['roof'], UP, True)
        P.face([(xa, T - 6, f(xa)), (xb, T - 6, f(xb)), (xb, T + 2.2, f(xb)), (xa, T + 2.2, f(xa))], [(xa / 3, 0), (xb / 3, 0), (xb / 3, 2.7), (xa / 3, 2.7)], M['wood'], (0, 0, -1), True)
        P.face([(xa, T - 6, f(xa)), (xb, T - 6, f(xb)), (xb, T - 6, f(xb) + .3), (xa, T - 6, f(xa) + .3)], [(0, 0)] * 4, M['white'], (0, -1, 0))
    for x in (-9.2, -4.4, 0, 4.6, 9.2):
        for z in (T - 5, T + 1.2 if abs(x) > 8 else T - 5): C('Post', x, z, .2, 5.4, .16, .14, 'white', 10)
    # lane boards and the lights over the lanes
    for x, w, m in ((2.3, 'PAY  N1,500', 'ty'), (6.9, 'PAY  N1,500', 'ty'), (-6.8, 'EXIT', 'tw'), (-2.2, 'EXIT', 'tw')):
        B('Post', x - 1.3, x + 1.3, T + 3.72, T + 3.82, 5.2, 5.95, 'screen', bottom=True); text(w, x, 5.58, T + 3.84, .4, m, 'S', False); B('Post', x - .9, x + .9, T - 3, T - 2.6, 5.0, 5.08, 'light', bottom=True)
    # the pay booths: glass all round, a counter, somebody inside
    for c in (0, 4.6):
        z0, z1 = T - 1.4, T + 1.6
        B('Post', c - .42, c + .42, z0, z1, .22, 1.15, 'green'); B('Post', c - .5, c + .5, z0 - .05, z1 + .05, 2.5, 2.7, 'white', bottom=True)
        for (x, z) in ((c - .38, z0 + .05), (c + .38, z0 + .05), (c - .38, z1 - .05), (c + .38, z1 - .05)): B('Post', x - .05, x + .05, z - .05, z + .05, 1.15, 2.5, 'white')
        for f in (1, -1):
            quad(A['GlassAll'], [(c - .38, z1 - .05, 1.15), (c + .38, z1 - .05, 1.15), (c + .38, z1 - .05, 2.5), (c - .38, z1 - .05, 2.5)], 'glass', (0, f, 0))
            for x in (c - .38, c + .38): quad(A['GlassAll'], [(x, z0, 1.15), (x, z1, 1.15), (x, z1, 2.5), (x, z0, 2.5)], 'glass', (f, 0, 0))
        B('Post', c + .42, c + .6, T + .2, T + 1.0, 1.05, 1.12, 'alu', bottom=True)
    for (a, b) in ((.6, 4.0), (5.2, 8.6)):   # the arm's post, the stop line, humps, the under-car mirror strip
        B('Post', a - .37, a - .03, T - 1.47, T - 1.13, .2, 1.05, 'yellow'); flat(P, a, b, T - .9, T - .6, .05, 'paint')
        for z in (T + 16, T + 19):
            for k in range(7): x = a + k * (b - a) / 7; B('Post', x, x + (b - a) / 7, z - .25, z + .25, .03, .09, 'yellow' if k % 2 else 'dark')
    # the walk-in for people on foot: a covered path beside the lanes with a scanner arch
    tiles(P, 9.8, 12.4, T - 18, T + 24, .05, 'pave', 3.0)
    for q in (10.2, 11.2): B('Post', q - .08, q + .08, T - 1.2, T - .6, 0, 2.2, 'alu')
    B('Post', 10.1, 11.3, T - 1.2, T - .6, 2.2, 2.5, 'dark', bottom=True); text('WALK IN  ·  FREE', 10.7, 2.35, T - .58, .13, 'ty', 'S')
    # the security office: a real building with a glass front, a waiting bench, the sign
    x0, x1, z0, z1 = 16.0, 27.0, T - 5, T + 3
    B('Post', x0 - .6, x1 + .6, z0 - .6, z1 + 1.8, 0, .06, 'pave');
    B('Post', x0, x1, z0, z0 + .2, 0, 3.4, 'wall', 3); B('Post', x1 - .2, x1, z0, z1, 0, 3.4, 'wall', 3); B('Post', x0, x0 + .2, z0, z1, 0, 3.4, 'wall', 3)
    for (a, b) in ((x0, x0 + .6), (18.4, 20.4), (22.0, 22.6), (26.2, x1)): B('Post', a, b, z1 - .2, z1, 0, 3.4, 'wall', 3)
    B('Post', x0, x1, z1 - .2, z1, 2.5, 3.4, 'wall', 3, True); B('Post', 22.6, 26.2, z1 - .2, z1, 0, .9, 'wall', 3); B('Post', 16.6, 18.4, z1 - .2, z1, 0, .9, 'wall', 3); B('Post', 20.45, 21.95, z1 - .15, z1 - .08, .02, 2.5, 'blue')
    for (a, b) in ((16.6, 18.4), (22.6, 26.2)):
        for f in (1, -1): quad(A['GlassAll'], [(a, z1 - .1, .9), (b, z1 - .1, .9), (b, z1 - .1, 2.5), (a, z1 - .1, 2.5)], 'glass', (0, f, 0))
    B('Post', x0 - .7, x1 + .7, z0 - .6, z1 + 1.7, 3.4, 3.7, 'white', bottom=True); B('Post', x0 - .72, x1 + .72, z1 + 1.7, z1 + 1.78, 3.2, 3.95, 'blue', bottom=True); text('AIRPORT SECURITY', 21.5, 3.58, z1 + 1.8, .55, 'tw', 'S', False)
    for q in (x0 - .3, x1 + .3): C('Post', q, z1 + 1.4, 0, 3.4, .09, .09, 'alu', 8)
    flat(P, x0 + .2, x1 - .2, z0 + .2, z1 - .2, .065, 'floor'); B('Post', 23, 25.6, T - 1.4, T - .6, .06, .8, 'wood', 1.5); B('Post', 23.6, 24.4, T - 1.2, T - 1.15, .9, 1.35, 'screen')
    bench(24.4, z1 + .9, 4, 'S', 'Post', False)
    # the search bay on the way out side: cones, a table, a sandbag post; the lookout tower
    for sx in (-1,):
        cx = -17.5
        for r in range(4):
            for k in range(12 - r):
                t = math.pi * .1 + (k + r * .5) * .24; x, z = cx + 2.4 * math.cos(t), T + 3 + 2.4 * math.sin(t); B('Post', x - .3, x + .3, z - .2, z + .2, r * .24, r * .24 + .23, 'tan')
        for (u, v) in ((-1.3, -1.3), (1.3, -1.3), (-1.3, 1.3), (1.3, 1.3)): B('Post', cx + u - .11, cx + u + .11, T - 5 + v - .11, T - 5 + v + .11, 0, 8.6, 'alu')
        for y in (2.0, 4.0):
            for v in (-1.3, 1.3): tube(P, [(cx - 1.3, T - 5 + v, y - 1.8), (cx + 1.3, T - 5 + v, y)], .04, M['alu'], 5); tube(P, [(cx + v, T - 6.3, y), (cx + v, T - 3.7, y - 1.8)], .04, M['alu'], 5)
        B('Post', cx - 1.7, cx + 1.7, T - 6.7, T - 3.3, 5.4, 5.6, 'wood', 1.5, True); B('Post', cx - 1.7, cx + 1.7, T - 6.7, T - 3.3, 8.4, 8.6, 'green', 2, True)
        for (a, b, c, d) in ((-1.7, 1.7, -6.7, -6.6), (-1.7, 1.7, -3.4, -3.3), (-1.7, -1.6, -6.7, -3.3), (1.6, 1.7, -6.7, -3.3)): B('Post', cx + a, cx + b, T + c, T + d, 5.6, 6.6, 'blue')
        for k in range(18): B('Post', cx + 1.75, cx + 1.8, T - 5.35, T - 4.65, .3 * k + .1, .3 * k + .15, 'alu')
    # three flags on the way in
    for i, x in enumerate((13.6, 14.8, 16.0)):
        z = T + 11; C('Post', x, z, 0, 9.5, .06, .04, 'alu', 8); w = .55
        for k, m in enumerate(('green', 'white', 'green')):
            for f in (1, -1): quad(P, [(x + .05 + k * w, z, 8.1), (x + .05 + (k + 1) * w, z, 8.1 - .05 * k), (x + .05 + (k + 1) * w, z, 9.3 - .05 * k), (x + .05 + k * w, z, 9.3)], m, (0, f, 0))
    # the fence: posts, a mesh of bars, wire on top; both sides of the gate, clear of the railway
    def fence(xa, za, xb, zb):
        L = math.hypot(xb - xa, zb - za); m = int(L / 3);
        for k in range(m + 1): x, z = xa + (xb - xa) * k / m, za + (zb - za) * k / m; B('Post', x - .05, x + .05, z - .05, z + .05, 0, 2.7, 'conc')
        ex, ez = (.03, 0) if abs(xb - xa) < .1 else (0, .03)
        for y in (.25, .7, 1.15, 1.6, 2.05, 2.5): B('Post', min(xa, xb) - ex, max(xa, xb) + ex, min(za, zb) - ez, max(za, zb) + ez, y - .02, y + .02, 'alu', bottom=True)
        for k in range(int(L / .75)): t = (k + .5) / int(L / .75); x, z = xa + (xb - xa) * t, za + (zb - za) * t; B('Post', x - .012, x + .012, z - .012, z + .012, .1, 2.5, 'alu')
    fence(-20, T - 7, -140, T - 7); fence(27.2, T - 5, 43.4, T - 5); fence(43.4, T - 5, 43.4, T - 37); fence(-14.2, T + 2.9, -20, T + 2.9); fence(-20, T + 2.9, -20, T - 7)
    # hedges and flowers along the approach on both sides
    for (za, zb) in ((T - 9, 130), (380, 232)):
        for sx in (-1, 1):
            z = max(za, zb) - 2
            while z - 8 > min(za, zb):
                a, b = sorted((sx * 13.2, sx * 14.4)); B('Site', a, b, z - 7, z, 0, .7, 'leaf'); B('Site', a + .25, b - .25, z - 6.6, z - .4, .7, .8, 'red' if int(z / 9) % 2 else 'yellow'); z -= 9
    # the welcome board far up the road, and two hanging direction boards
    for z, w, s2 in ((345, 'WELCOME TO LAGOS AIRPORT', 'SLOW DOWN  ·  SECURITY CHECK AHEAD'), (150, 'TERMINAL  ·  DROP OFF', 'CAR PARK: NEXT LEFT OR RIGHT')):
        for sx in (-12.8, 12.8): C('Site', sx, z, 0, 7.6, .2, .16, 'alu', 10)
        B('Site', -12.8, 12.8, z - .12, z + .12, 7.3, 7.55, 'alu', bottom=True); B('Site', .8, 12.2, z - .1, z + .1, 5.5, 7.3, 'green' if z > 300 else 'blue', bottom=True)
        text(w, 6.5, 6.75, z + .12, .62, 'tw', 'S', False); text(s2, 6.5, 5.98, z + .12, .42, 'ty', 'S', False)
        B('Site', -12.2, -.8, z - .1, z + .1, 5.5, 7.3, 'green', bottom=True); text('MUSHIN  ·  IKEJA', -6.5, 6.4, z - .12, .8, 'tw', 'N', False)
    INFO['guards'] = [[0, T + 10.4, 0], [10.7, T - 3.0, 0], [-17.5, T + 2.2, 0], [21.2, T + 5.6, 0], [-6.8, T - 8.0, math.pi]]
    INFO['booth'] = [[0, T, math.pi / 2], [4.6, T, math.pi / 2]]


terminal(); halls(); bridges(); forecourt(); carpark(); gatehouse()
obs = [a.build() for a in A.values() if a.faces]
# the words become flat meshes, joined into two objects: far (road signs, the big names) and near (AP_Fids...)
for det in (True, False):
    g = [o for o, d in TX if d == det]
    if not g: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in g: o.select_set(True)
    bpy.context.view_layer.objects.active = g[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = 'AP_FidsTxt' if det else 'AP_Words'; obs.append(o)
tri = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs}; print('TRIS', sum(tri.values()), tri)
bpy.ops.object.select_all(action='DESELECT')
for o in obs: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'set_airport2.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_animations=False, export_image_format='WEBP',
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=16)
json.dump(INFO, open(os.path.join(OUT, 'set_airport2.json'), 'w'), separators=(',', ':'))
print('OUT', os.path.getsize(os.path.join(OUT, 'set_airport2.glb')) // 1024, 'KB', 'seats', len(INFO['seats']), 'people', len(INFO['people']))
