"""Naija Streets: the NAIJA AIR cabin, rebuilt (2026-12-27), a walk-in room made in a background Blender:
   blender -b --factory-startup --python tools/blender_cabin2.py -- <out folder>
Frame (the game's): x forward (the front wall at 0, the tail at -27), y up, z to the plane's right; a Blender point is (x, -z, y).
Wider aisles than a real A350 (90 cm), so a player can walk. Out: int_cabin.glb with MARK_ empties (spawn, exit, crew, seat_N)."""
import bpy, os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import blender_airroad as AR
from blender_airroad import Acc, box, cyl, material, UP
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.join(AR.HOME, 'Documents', 'naija_rooms', 'life', 'cabin2')
TEX = os.path.join(OUT, 'tex'); os.makedirs(TEX, exist_ok=True); AR.TEX = TEX; RND = random.Random(9)
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
import numpy as np


def tex(name, f, tint, k, n):
    a = AR.down(AR.src_px(name), f)[..., :3]; l = a.mean(-1, keepdims=True)
    return AR.save_img(np.clip(np.array(tint)[None, None, :] * (1 + k * (l - l.mean()) / l.mean()), 0, 1), n)


M = {'carpet': material('CB2_Carpet', tex('dirty_carpet_diff.jpg', 8, (.07, .20, .15), .9, 'cb2_carpet'), rough=.98),
     'wood': material('CB2_Wood', tex('dark_wood_diff.jpg', 8, (.36, .21, .12), .9, 'cb2_wood'), rough=.4),
     'leather': material('CB2_Leather', tex('brown_leather_diff.jpg', 8, (.70, .55, .38), .6, 'cb2_leather') if os.path.exists(os.path.join(AR.TEXSRC, 'brown_leather_diff.jpg')) else None, color=(.70, .58, .42), rough=.5)}
for n, c, r in (('wall', (.90, .88, .84), .6), ('shell', (.84, .81, .75), .45), ('fab', (.05, .24, .17), .9), ('fab2', (.10, .33, .24), .9), ('cover', (.92, .90, .85), .8), ('dark', (.09, .10, .12), .4),
                ('alu', (.66, .68, .70), .35), ('gold', (.80, .60, .22), .35), ('blanket', (.10, .34, .25), .95), ('green', (.02, .36, .22), .5), ('red', (.6, .1, .08), .5), ('txt', (.95, .95, .92), .6)):
    M[n] = material('CB2_' + n.title(), color=c, rough=r, metal=.5 if n in ('alu', 'gold') else 0)
M['lamp'] = material('CB2_Lamp', color=(1, .95, .85), emit=(1, .93, .80)); M['mood'] = material('CB2_Mood', color=(.2, .6, .4), emit=(.10, .55, .32))
for k, v in (('mood', .9), ('lamp', 1.6)): M[k].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = v


def screen_img():   # the seat screens: the flight map
    h, w = 128, 192; a = np.zeros((h, w, 3)); a[:] = (.02, .08, .16); yy, xx = np.mgrid[0:h, 0:w]
    a[((xx - 60) ** 2 / 2400 + (yy - 58) ** 2 / 1500) < 1] = (.10, .34, .20); a[((xx - 150) ** 2 / 700 + (yy - 80) ** 2 / 900) < 1] = (.10, .34, .20)
    for i in range(300): t = i / 299; x = int(40 + 120 * t); y = int(50 + 60 * t * (1 - t) * 2 + 20 * t); a[max(0, y - 1):y + 1, x:x + 2] = (.95, .75, .2)
    a[108:118, 12:120] = (.8, .85, .9); a[8:18, 12:70] = (.05, .6, .36); return a


M['screen'] = material('CB2_Screen', AR.save_img(screen_img(), 'cb2_screen'), rough=.2, emit=(.0, .0, .0))
A = {n: Acc('CB_' + n) for n in ('Shell', 'Bins', 'First', 'Eco', 'Galley', 'Floor')}
B = lambda a, x0, x1, z0, z1, y0, y1, m, uv=1.0: box(A[a], min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1), y0, y1, M[m], uv, True, True)
C = lambda a, x, z, y0, y1, r0, r1, m, n=12: cyl(A[a], x, z, y0, y1, r0, r1, M[m], n)


def F(a, p, m, up, uv=None, smooth=False): A[a].face(p, uv or [(0, 0)] * len(p), M[m], (up[0], up[2] if False else up[1], up[2]), smooth)


# direction for a face normal hint is given in (x, z, y), the same order as the points
XB = -27.0; W = 3.15; WY = (.88, 1.36)      # the tail wall, half width, the windows' height
SIDE = [(3.05, 0.0), (3.17, .5), (3.18, .88)]; TOP = [(3.10, 1.36), (2.96, 1.74)]
marks = []


def mark(n, x, z, y=0.0, **pr):
    e = bpy.data.objects.new('MARK_' + n, None); bpy.context.scene.collection.objects.link(e); e.location = (x, -z, y)
    for k, v in pr.items(): e[k] = v
    marks.append(e)


def skin(x0, x1, window, zone):
    for s in (-1, 1):
        for (a, b) in ((SIDE[0], SIDE[1]), (SIDE[1], SIDE[2]), (TOP[0], TOP[1])):
            F('Shell', [(x0, s * a[0], a[1]), (x1, s * a[0], a[1]), (x1, s * b[0], b[1]), (x0, s * b[0], b[1])], 'wall', (0, -s, 0), None, True)
        za, zb = SIDE[2][0], TOP[0][0]; zz = lambda y: za + (zb - za) * (y - WY[0]) / (WY[1] - WY[0]); P = lambda x, y, d=0: (x, s * (zz(y) + d), y)
        if not window:
            F('Shell', [P(x0, WY[0]), P(x1, WY[0]), P(x1, WY[1]), P(x0, WY[1])], 'wall', (0, -s, 0)); continue
        c = (x0 + x1) / 2; n = 12; ring = []; rim = []; out = []
        for k in range(n):
            t = 2 * math.pi * (k + .5) / n; q = lambda v, p=.6: math.copysign(abs(v) ** p, v)
            ring.append((c + .135 * q(math.cos(t)), 1.12 + .195 * q(math.sin(t)))); rim.append((c + .175 * q(math.cos(t)), 1.12 + .235 * q(math.sin(t))))
            u, v = math.cos(t), math.sin(t); m = max(abs(u), abs(v)); out.append((c + (x1 - x0) / 2 * u / m, 1.12 + .24 * v / m))
        for k in range(n):
            j = (k + 1) % n
            F('Shell', [P(*out[k]), P(*out[j]), P(*rim[j]), P(*rim[k])], 'wall', (0, -s, 0)); F('Shell', [P(*rim[k], -.012), P(*rim[j], -.012), P(*ring[j], .05), P(*ring[k], .05)], 'cover', (0, -s, 0)); F('Shell', [P(*ring[k], .05), P(*ring[j], .05), P(*ring[j], .12), P(*ring[k], .12)], 'alu', (c - ring[k][0], 0, 1.12 - ring[k][1]))
        for xx in (out[1], ): pass
        for (u, v) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):   # the corners of the panel
            t = math.atan2(v, u); ks = [k for k in range(n) if (out[k][0] - c) * u > 0 and (out[k][1] - 1.12) * v > 0]
            ks = sorted(ks, key=lambda k: math.hypot(out[k][0] - (c + u * (x1 - x0) / 2), out[k][1] - (1.12 + v * .24)))[:2]
            F('Shell', [P(*out[ks[0]]), P(c + u * (x1 - x0) / 2, 1.12 + v * .24), P(*out[ks[1]])], 'wall', (0, -s, 0))
        if RND.random() < .2: F('Shell', [P(c - .15, 1.12, .03), P(c + .15, 1.12, .03), P(c + .15, 1.33, .03), P(c - .15, 1.33, .03)], 'cover', (0, -s, 0))   # a blind half down


def ceiling(x0, x1, bins, centre):
    n = 8
    for i in range(n):
        za, zb = -1.75 + 3.5 * i / n, -1.75 + 3.5 * (i + 1) / n; y = lambda z: 2.62 - .16 * (z / 1.75) ** 2
        F('Shell', [(x0, za, y(za)), (x1, za, y(za)), (x1, zb, y(zb)), (x0, zb, y(zb))], 'wall', (0, 0, -1), None, True)
    for s in (-1, 1):
        if bins:   # a rounded bin with its door line and handle
            pr = [(2.98, 1.74), (2.30, 1.80), (2.12, 1.88), (2.06, 2.04), (2.12, 2.26), (2.24, 2.36)]
            for (a, b) in zip(pr, pr[1:]): F('Bins', [(x0 + .008, s * a[0], a[1]), (x1 - .008, s * a[0], a[1]), (x1 - .008, s * b[0], b[1]), (x0 + .008, s * b[0], b[1])], 'shell', (0, -s, -.4 if b[1] < 1.9 else (.1 if b[1] > 2.1 else 0)), None, True)
            for (a, b) in zip(pr, pr[1:]): F('Bins', [(x0, s * (a[0] + .02), a[1] + .01), (x1, s * (a[0] + .02), a[1] + .01), (x1, s * (b[0] + .02), b[1] + .01), (x0, s * (b[0] + .02), b[1] + .01)], 'dark', (0, -s, 0))   # dark behind the door lines
            B('Bins', (x0 + x1) / 2 - .09, (x0 + x1) / 2 + .09, s * 2.10, s * 2.075, 1.94, 1.97, 'alu')
            for q in (-.12, .12): C('Bins', (x0 + x1) / 2 + q, s * 2.6, 1.755, 1.765, .03, .03, 'lamp', 8)
        else: F('Shell', [(x0, s * 2.96, 1.74), (x1, s * 2.96, 1.74), (x1, s * 2.24, 2.36), (x0, s * 2.24, 2.36)], 'wall', (0, -s, -.5), None, True)
        F('Bins', [(x0, s * 2.24, 2.36), (x1, s * 2.24, 2.36), (x1, s * 1.98, 2.39), (x0, s * 1.98, 2.39)], 'mood', (0, 0, 1)); F('Bins', [(x0, s * 2.24, 2.36), (x1, s * 2.24, 2.36), (x1, s * 2.0, 2.50), (x0, s * 2.0, 2.50)], 'mood', (0, -s, -.5)); F('Bins', [(x0, s * 2.0, 2.50), (x1, s * 2.0, 2.50), (x1, s * 1.75, 2.46), (x0, s * 1.75, 2.46)], 'wall', (0, 0, -1))
        F('Bins', [(x0 + .1, s * 1.36, 2.515), (x1 - .1, s * 1.36, 2.515), (x1 - .1, s * 1.24, 2.525), (x0 + .1, s * 1.24, 2.525)], 'lamp', (0, 0, -1))
    if centre:
        pr = [(.55, 2.02), (.68, 2.08), (.72, 2.22), (.64, 2.40), (.55, 2.60)]
        F('Bins', [(x0, -.55, 2.02), (x1, -.55, 2.02), (x1, .55, 2.02), (x0, .55, 2.02)], 'shell', (0, 0, -1))
        for s in (-1, 1):
            for (a, b) in zip(pr, pr[1:]): F('Bins', [(x0 + .008, s * a[0], a[1]), (x1 - .008, s * a[0], a[1]), (x1 - .008, s * b[0], b[1]), (x0 + .008, s * b[0], b[1])], 'shell', (0, s, -.4 if b[1] < 2.1 else .1), None, True)
            B('Bins', (x0 + x1) / 2 - .09, (x0 + x1) / 2 + .09, s * .70, s * .735, 2.13, 2.16, 'alu')


# ---------------------------------------------------------------- seats
N = [0]


def eco(x, z):
    """one economy seat facing forward: cushion, a shaped leaning back, wings, screen and pocket behind; its middle at (x, z)"""
    w = .215; m = 'fab'
    B('Eco', x - .06, x + .40, z - w, z + w, .36, .47, m); F('Eco', [(x + .40, z - w, .36), (x + .40, z + w, .36), (x + .44, z + w, .43), (x + .44, z - w, .43)], m, (1, 0, 0)); F('Eco', [(x + .44, z - w, .43), (x + .44, z + w, .43), (x + .40, z + w, .475), (x + .40, z - w, .475)], m, (.5, 0, 1))
    pf = [(x - .03, .45), (x - .06, .62), (x - .075, .82), (x - .11, 1.0), (x - .13, 1.18)]; bk = [(x - .13, .40), (x - .17, .7), (x - .2, 1.0), (x - .21, 1.18)]
    for i, (a, b) in enumerate(zip(pf, pf[1:])): F('Eco', [(a[0], z - w, a[1]), (a[0], z + w, a[1]), (b[0], z + w, b[1]), (b[0], z - w, b[1])], m if i < 2 else ('fab2'), (1, 0, .1), None, True)
    F('Eco', [(x - .098, z - .15, 1.0), (x - .098, z + .15, 1.0), (x - .118, z + .15, 1.175), (x - .118, z - .15, 1.175)], 'cover', (1, 0, .1))
    for (a, b) in zip(bk, bk[1:]): F('Eco', [(a[0], z - w, a[1]), (a[0], z + w, a[1]), (b[0], z + w, b[1]), (b[0], z - w, b[1])], 'shell', (-1, 0, 0), None, True)
    F('Eco', [(x - .13, z - w, 1.18), (x - .13, z + w, 1.18), (x - .21, z + w, 1.18), (x - .21, z - w, 1.18)], 'fab2', (0, 0, 1))
    for s in (-1, 1):
        F('Eco', [(x - .03, z + s * w, .45), (x - .13, z + s * w, 1.18), (x - .21, z + s * w, 1.18), (x - .13, z + s * w, .40)], 'shell', (0, s, 0))
        F('Eco', [(x - .11, z + s * w, 1.0), (x - .05, z + s * w, 1.02), (x - .07, z + s * w, 1.16), (x - .13, z + s * w, 1.18)], 'fab2', (0, -s, 0)); F('Eco', [(x - .11, z + s * w, 1.0), (x - .05, z + s * w, 1.02), (x - .07, z + s * w, 1.16), (x - .13, z + s * w, 1.18)], 'fab2', (0, s, 0))
    X = x - .212
    F('Eco', [(X, z - .125, .86), (X, z + .125, .86), (X - .012, z + .125, 1.05), (X - .012, z - .125, 1.05)], 'screen', (-1, 0, 0), [(0, 0), (1, 0), (1, 1), (0, 1)])
    B('Eco', x - .205, x - .185, z - .17, z + .17, .60, .80, 'alu'); B('Eco', x - .19, x - .16, z - .16, z + .16, .42, .56, 'dark')
    mark('seat_%d' % N[0], x + .13, z, face='+x', cls='eco'); N[0] += 1


def triple(x, z):
    for k in (-1, 0, 1): eco(x, z + k * .46)
    for k in range(4):
        q = z - .69 + k * .46; B('Eco', x - .08, x + .33, q - .02, q + .02, .60, .645, 'dark'); B('Eco', x - .08, x - .02, q - .015, q + .015, .4, .62, 'shell')
    B('Eco', x - .05, x + .36, z - .66, z + .66, .31, .36, 'alu')
    for q in (z - .46, z + .46):
        for u in (x - .02, x + .3): B('Eco', u - .02, u + .02, q - .02, q + .02, 0, .32, 'alu')


def suite(x1, z0, z1, aisle):
    """a private suite from x1-2.15 to x1; aisle: +1/-1 = the side with the door gap"""
    x0 = x1 - 2.15; zc = (z0 + z1) / 2; H = 1.2
    for s, z in ((-1, z0), (1, z1)):
        for (a, b) in (((x0, x0 + .75), (x1 - .35, x1)) if s == aisle else ((x0, x1),)): B('First', a, b, z - .035, z + .035, 0, H, 'shell'); B('First', a, b, z - .045, z + .045, H, H + .04, 'wood')
    if True: B('First', x0, x0 + .07, z0, z1, 0, H, 'shell'); B('First', x0 - .01, x0 + .08, z0, z1, H, H + .04, 'wood')
    B('First', x1 - .07, x1, z0, z1, 0, H, 'shell'); B('First', x1 - .08, x1 + .01, z0, z1, H, H + .04, 'wood')
    X = x1 - .075; F('First', [(X, zc - .36, .68), (X, zc + .36, .68), (X, zc + .36, 1.12), (X, zc - .36, 1.12)], 'screen', (-1, 0, 0), [(1, 0), (0, 0), (0, 1), (1, 1)]); B('First', x1 - .072, x1 - .068, zc - .39, zc + .39, .65, 1.15, 'dark')
    con = -aisle; za = (z0 + .04) if con < 0 else (z1 - .30); zs = zc + aisle * .10 * 1.2     # the console on the closed side
    B('First', x0 + .1, x1 - .62, za, za + .26, 0, .66, 'shell'); B('First', x0 + .09, x1 - .6, za - .005, za + .265, .66, .70, 'wood')
    C('First', x0 + .32, za + .13, .70, .88, .012, .012, 'gold', 6); C('First', x0 + .32, za + .13, .86, .98, .07, .045, 'lamp', 12); C('First', x0 + .95, za + .13, .70, .80, .028, .034, 'cover', 10)
    B('First', x1 - .55, x1 - .1, zc - .26, zc + .26, 0, .40, 'shell'); B('First', x1 - .55, x1 - .1, zc - .26, zc + .26, .40, .46, 'leather')
    sx = x0 + .16; w = .29
    B('First', sx, sx + .74, zs - w, zs + w, 0, .36, 'dark'); B('First', sx + .02, sx + .78, zs - w, zs + w, .36, .49, 'leather'); B('First', sx + .1, sx + .74, zs - .2, zs + .2, .49, .505, 'leather')
    pf = [(sx + .20, .48), (sx + .15, .75), (sx + .09, 1.0), (sx + .05, 1.26)]
    for i, (a, b) in enumerate(zip(pf, pf[1:])): F('First', [(a[0], zs - w, a[1]), (a[0], zs + w, a[1]), (b[0], zs + w, b[1]), (b[0], zs - w, b[1])], 'leather' if i < 2 else 'cover', (1, 0, .2), None, True)
    F('First', [(sx + .05, zs - w, 1.26), (sx + .05, zs + w, 1.26), (sx - .06, zs + w, 1.24), (sx - .06, zs - w, 1.24)], 'leather', (0, 0, 1))
    for s in (-1, 1): B('First', sx + .02, sx + .62, zs + s * w, zs + s * (w + .07), .36, .66, 'leather'); F('First', [(sx + .20, zs + s * w, .48), (sx + .05, zs + s * w, 1.26), (sx - .06, zs + s * w, 1.24), (sx - .04, zs + s * w, .48)], 'leather', (0, s, 0))
    B('First', x1 - .54, x1 - .12, zc - .24, zc + .24, .46, .52, 'blanket')
    mark('seat_%d' % N[0], sx + .42, zs, face='+x', cls='first'); N[0] += 1


# ---------------------------------------------------------------- the plan, front to back
def zone(x0, x1, step, win, bins, centre, z):
    n = max(1, round((x0 - x1) / step))
    for i in range(n): a, b = x0 + (x1 - x0) * (i + 1) / n, x0 + (x1 - x0) * i / n; skin(a, b, win, z); ceiling(a, b, bins, centre)


zone(0, -2.7, .9, False, False, False, 'door'); zone(-2.7, -10.2, .5, True, False, False, 'first'); zone(-10.2, -23.6, .8375, True, True, True, 'eco'); zone(-23.6, XB, .85, False, False, False, 'tail')
x = 0.0
while x > XB + .01: xb = max(XB, x - 1.5); [F('Floor', [(xb, a, .0), (x, a, .0), (x, b, .0), (xb, b, .0)], 'wood' if x > -2.6 or x < -23.4 else 'carpet', (0, 0, 1), [(xb, a), (x, a), (x, b), (xb, b)]) for a, b in ((-3.1, -1.5), (-1.5, 0), (0, 1.5), (1.5, 3.1))]; x = xb
for x in [-2.8 - .8 * k for k in range(26)]:   # path lights along the aisles
    for z in ((-1.55, 1.55) if x > -10.2 else (-1.19, 1.19)): B('Floor', x, x + .1, z - .012, z + .012, .0, .008, 'mood')


def wallx(x, f, holes=(), m='wall', top=2.62):
    """a cross wall at x facing both ways, with aisle openings"""
    z = -3.18
    for (a, b, h) in list(holes) + [(3.18, 3.18, 0)]:
        k = z
        while k < a - .01: kb = min(a, k + .8); B('Galley', x - .04, x + .04, k, kb, 0, top, m); k = kb
        if b > a: B('Galley', x - .04, x + .04, a, b, h, top, m)
        z = b


# the front: the cockpit wall and door, the galley on the right, the boarding door on the left (z < 0), its red jet bridge glow
wallx(-.04, -1); B('Galley', -.10, -.07, -.42, .42, 0, 2.0, 'shell'); B('Galley', -.115, -.1, .28, .33, .95, 1.1, 'alu')
B('Galley', -1.0, -.1, 1.3, 3.0, 0, 1.0, 'alu'); B('Galley', -1.03, -.1, 1.27, 3.0, 1.0, 1.05, 'dark'); B('Galley', -.7, -.1, 1.3, 3.0, 1.5, 2.3, 'alu')
for k in range(4): B('Galley', -1.02, -1.0, 1.36 + k * .4, 1.70 + k * .4, .1, .92, 'shell'); B('Galley', -.72, -.7, 1.36 + k * .4, 1.70 + k * .4, 1.55, 2.25, 'shell')
for k in range(3): C('Galley', -.45, 1.6 + k * .35, 1.05, 1.32, .07, .06, 'alu', 12)
B('Galley', -1.95, -.95, -3.12, -3.04, 0, 2.05, 'dark'); B('Galley', -2.05, -1.95, -3.15, -2.98, 0, 2.15, 'green'); B('Galley', -.95, -.85, -3.15, -2.98, 0, 2.15, 'green'); B('Galley', -2.05, -.85, -3.15, -2.98, 2.05, 2.2, 'green')
B('Galley', -1.9, -1.0, -3.04, -3.0, 0.02, 2.02, 'cover'); B('Galley', -1.6, -1.3, -3.0, -2.98, 1.2, 1.6, 'dark'); B('Galley', -1.8, -1.1, -3.0, -2.96, .9, .97, 'alu')
# first class behind a timber screen with NAIJA AIR on it
wallx(-2.7, 0, [(-2.1, -1.1, 2.15), (1.1, 2.1, 2.15)], 'wood')
for r in range(3):
    x1 = -2.9 - r * 2.4
    suite(x1, -3.08, -2.05, 1); suite(x1, 2.05, 3.08, -1); suite(x1, -1.05, -.02, -1); suite(x1, .02, 1.05, 1)
wallx(-10.2, 0, [(-2.1, -1.1, 2.15), (1.1, 2.1, 2.15)], 'shell')
for s in (-1, 1):   # the curtains, drawn open
    for k in range(7): C('Galley', -10.32, s * (1.12 + k * .035), .05, 2.15, .03, .03, 'green', 8); C('Galley', -10.32, s * (2.08 - k * .035), .05, 2.15, .03, .03, 'green', 8)
for r in range(14):
    x = -11.6 - r * .86
    for z in (-2.38, 0, 2.38): triple(x, z)
# the tail: two toilets, the back galley
wallx(-23.7, 0, [(-2.1, -1.1, 2.15), (1.1, 2.1, 2.15)], 'wall')
for s in (-1, 1):
    for k in range(3): B('Galley', -23.74 - (k + 1) * .5, -23.74 - k * .5, s * 1.02, s * 1.08, 0, 2.55, 'wall')
    B('Galley', -24.75, -24.15, s * 1.08, s * 1.11, .02, 2.0, 'cover'); B('Galley', -24.7, -24.6, s * 1.11, s * 1.13, 1.0, 1.05, 'red')
B('Galley', -25.24, -25.2, -1.08, 1.08, 0, 2.55, 'wall')
wallx(XB + .04, 1); B('Galley', XB + .08, XB + .75, -2.9, 2.9, 0, 1.0, 'alu'); B('Galley', XB + .08, XB + .78, -2.92, 2.92, 1.0, 1.05, 'dark'); B('Galley', XB + .08, XB + .5, -2.9, 2.9, 1.5, 2.3, 'alu')
for k in range(12): B('Galley', XB + .75, XB + .77, -2.84 + k * .48, -2.42 + k * .48, .1, .92, 'shell'); B('Galley', XB + .5, XB + .52, -2.84 + k * .48, -2.42 + k * .48, 1.55, 2.25, 'shell')
obs = [a.build() for a in A.values() if a.faces]


def text(s, x, y, z, size, rot, mat='txt'):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 2; c.fill_mode = 'FRONT'
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, rot); o.location = (x, -z, y); c.materials.append(M[mat]); return o


FWD, AFT = math.pi / 2, -math.pi / 2     # read by somebody standing in front of (x greater) / behind it
tx = [text('NAIJA AIR', -2.655, 1.62, 0, .34, FWD, 'gold'), text('FIRST CLASS', -2.655, 1.28, 0, .13, FWD), text('NAIJA AIR', -2.745, 1.7, 0, .26, AFT, 'gold'), text('ECONOMY', -10.155, 1.7, 0, .2, FWD, 'green'), text('WELCOME ON BOARD', -10.245, 1.72, 0, .16, AFT, 'green'),
      text('TOILETS', -23.655, 1.7, 0, .2, FWD, 'green'), text('EXIT', -1.45, 2.32, -2.93, .13, 0 + math.pi, 'green'), text('CREW ONLY', -.112, 1.6, 0, .09, AFT, 'red')]
for z in (-1.6, 1.6): tx += [text('FIRST', -2.655, 2.3, z, .12, FWD, 'gold'), text('ECONOMY 1 - 14', -10.155, 2.3, z, .1, FWD, 'green')]
bpy.ops.object.select_all(action='DESELECT')
for o in tx: o.select_set(True)
bpy.context.view_layer.objects.active = tx[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = 'CB_Text'; obs.append(o)
mark('spawn', -1.45, -1.6, face='-x'); mark('exit', -1.45, -2.45, face='+x'); mark('crew', -1.5, .75, face='-x'); mark('crew2', -25.9, 1.4, face='+x')
print('TRIS', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs), 'seats', N[0])
bpy.ops.object.select_all(action='DESELECT')
for o in obs + marks: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'int_cabin.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_extras=True, export_animations=False, export_image_format='WEBP',
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=16)
print('OUT', os.path.getsize(os.path.join(OUT, 'int_cabin.glb')) // 1024, 'KB')
