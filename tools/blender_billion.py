"""Naija Streets: THE BILLIONAIRES CLUB at the airport, made in a background Blender:
   blender -b --factory-startup --python tools/blender_billion.py -- <out folder>
Outside, set_billion.glb: x east, z toward the city, its middle at (airport x - 205, airport z); the front door looks to +z. A black marble
house under a gold crown with a diamond (BL_Diamond, the game turns it), a plaza with a fountain, a golden gate at the end of the drop-off
road, a jet on a turning plinth (the game puts the jet), the private apron behind with seven stands, a board on the airport road.
Inside, int_billion.glb: a walk-in room x -21..21, z -14..14 (front door at +z, the jets' side at -z)."""
import bpy, os, sys, math, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import blender_lux as X
from blender_lux import M, B, C, F, R, acc, mark, material, glow, text, tube, AR
OUT = X.out('billion', 'billion'); LOOK = os.environ.get('LOOK', '1') == '1'; UP = (0, 0, 1); T = math.pi * 2


def mats(pre):
    M.clear(); mk = lambda n, c, r=.5, me=0.0, **kw: M.__setitem__(n, material(pre + n[0].upper() + n[1:], color=c, rough=r, metal=me, **kw))
    M['black'] = material(pre + 'Black', X.marble('bl_black', (.035, .035, .042), (.62, .46, .20), 11), rough=.10); M['stone'] = material(pre + 'Stone', X.marble('bl_white', (.93, .91, .87), (.70, .55, .30), 21), rough=.10)
    M['wood'] = material(pre + 'Wood', X.tex('dark_wood_diff.jpg', 8, (.36, .20, .11), .9, 'bl_wood'), rough=.18); M['leather'] = material(pre + 'Leather', X.tex('brown_leather_diff.jpg', 8, (.94, .89, .80), .35, 'bl_leather'), rough=.42)
    M['pave'] = material(pre + 'Pave', X.tex('concrete_wall_007_diff.jpg', 8, (.20, .20, .215), .7, 'bl_pave'), rough=.45); M['apron'] = material(pre + 'Apron', X.tex('concrete_wall_007_diff.jpg', 8, (.50, .50, .49), .6, 'bl_apron'), rough=.9); M['asph'] = material(pre + 'Asph', X.tex('asphalt_track_diff.jpg', 8, (.22, .22, .23), 1.0, 'bl_asph'), rough=.92)
    for n, c, r, me in (('gold', (.90, .68, .26), .2, 1), ('trim', (.90, .68, .26), .2, 1), ('goldp', (.86, .64, .22), .35, .7), ('carpet', (.56, .02, .035), .95, 0), ('carpetlux', (.55, .40, .18), .9, 0), ('rug', (.12, .10, .13), .95, 0), ('white', (.94, .93, .90), .5, 0), ('dark', (.05, .05, .06), .35, .2), ('leaf', (.10, .30, .10), .8, 0), ('flower', (.75, .06, .12), .7, 0),
                        ('pillow', (.98, .96, .92), .8, 0), ('linen', (.98, .97, .95), .85, 0), ('cushion', (.62, .46, .20), .7, 0), ('velvet', (.36, .04, .10), .75, 0), ('crystal', (.93, .96, 1), .05, .1), ('drink', (.95, .82, .42), .1, 0), ('wine', (.4, .02, .05), .1, 0), ('bottle', (.04, .16, .08), .1, 0), ('amber', (.55, .25, .05), .1, 0), ('red', (.62, .04, .08), .5, 0), ('mirror', (.85, .88, .92), .04, 1), ('water', (.16, .62, .72), .04, .1), ('piano', (.01, .01, .012), .05, .1), ('key', (.95, .95, .93), .3, 0), ('txt', (.95, .95, .92), .6, 0), ('ceil', (.10, .09, .10), .6, 0)): mk(n, c, r, me)
    for n, c, k in (('lamp', (1, .86, .62), 1.6), ('glowin', (1, .74, .40), 1.0), ('mood', (1, .74, .40), 1.3), ('spark', (1, .95, .85), 2.2), ('diamond', (.80, .92, 1), .55), ('ruby', (1, .08, .14), .9), ('emer', (.05, .9, .4), .7), ('neon', (1, .72, .25), 2.0), ('aqua', (.10, .55, .85), .8), ('day', (.8, .9, 1), 1.0)): mk(n, c, r=.1 if n == 'diamond' else .5, emit=c); glow(M[n], k)
    mk('glass', (.55, .68, .72), .05, .1); m = M['glass']; m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .28
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass


def flat(a, x0, x1, z0, z1, y, m, uv=4.0, st=20.0):
    x = x0
    while x < x1 - .01:
        xb = min(x1, x + st); z = z0
        while z < z1 - .01: zb = min(z1, z + st); F(a, [(x, z, y), (xb, z, y), (xb, zb, y), (x, zb, y)], m, UP, [(x / uv, z / uv), (xb / uv, z / uv), (xb / uv, zb / uv), (x / uv, zb / uv)]); z = zb
        x = xb


def disc(a, x, z, y, r0, r1, m, n=48, uv=4.0):
    for i in range(n):
        t0, t1 = T * i / n, T * (i + 1) / n; p = [(x + r1 * math.cos(t0), z + r1 * math.sin(t0), y), (x + r1 * math.cos(t1), z + r1 * math.sin(t1), y)] + ([(x + r0 * math.cos(t1), z + r0 * math.sin(t1), y), (x + r0 * math.cos(t0), z + r0 * math.sin(t0), y)] if r0 > 0 else [(x, z, y)]); F(a, p, m, UP, [(q[0] / uv, q[1] / uv) for q in p])


def ring(a, x, z, prof, m, n=48, smooth=True, inside=False):   # a round wall: prof [(r, y)]
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        for i in range(n): t0, t1 = T * i / n, T * (i + 1) / n; tm = (t0 + t1) / 2; g = -1 if inside else 1; p = lambda r, t, y: (x + r * math.cos(t), z + r * math.sin(t), y); k = (r0 - r1) / (abs(y1 - y0) + .01); F(a, [p(r0, t0, y0), p(r0, t1, y0), p(r1, t1, y1), p(r1, t0, y1)], m, (math.cos(tm) * g, math.sin(tm) * g, max(-3, min(3, k)) * g), [(i * .5, y0 / 2), (i * .5 + .5, y0 / 2), (i * .5 + .5, y1 / 2), (i * .5, y1 / 2)], smooth)


def bush(x, z, w, d, h=.7, fl=True):
    R('BL_Green', x, z, 0, w, d, h, 'leaf', .16)
    if fl:
        for i in range(int(w * d * 5)): R('BL_FineAll', x + (X.RND.random() - .5) * (w - .2), z + (X.RND.random() - .5) * (d - .2), h - .05, .16, .16, .12, 'flower' if i % 3 else 'white', .05, seg=1)


def lampost(x, z, h=4.2):
    C('BL_Lamps', x, z, 0, .3, .2, .14, 'gold', 12); C('BL_Lamps', x, z, .3, h, .06, .045, 'dark', 10); C('BL_Lamps', x, z, h, h + .1, .16, .2, 'gold', 12); C('BL_Lamps', x, z, h + .1, h + .55, .15, .2, 'lamp', 12); C('BL_Lamps', x, z, h + .55, h + .8, .24, .02, 'gold', 12)


def fence(x0, z0, x1, z1):   # black bars with gold tips on a marble foot
    L = math.hypot(x1 - x0, z1 - z0); n = max(1, round(L / 4)); al = abs(x1 - x0) > abs(z1 - z0)
    B('BL_Fence', min(x0, x1) - .18, max(x0, x1) + .18, min(z0, z1) - .18, max(z0, z1) + .18, 0, .5, 'black', 2)
    for i in range(n + 1): x, z = x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n; B('BL_Fence', x - .16, x + .16, z - .16, z + .16, .5, 2.5, 'black', 2); R('BL_Fence', x, z, 2.5, .34, .34, .34, 'gold', .14)
    for y in (.75, 2.15): B('BL_Fence', min(x0, x1) - .02, max(x0, x1) + .02, min(z0, z1) - .02, max(z0, z1) + .02, y, y + .05, 'dark')
    for i in range(int(L / .42)):
        t = (i + .5) / int(L / .42); x, z = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t; B('BL_Fence', x - .014, x + .014, z - .014, z + .014, .5, 2.3, 'dark', bottom=False); C('BL_FineAll', x, z, 2.3, 2.46, .03, .002, 'gold', 5)


def outside():
    X.clear(); INFO = {}
    # ---- the ground: dark stone plaza with gold lines, the drive in from the drop-off road, the private apron
    flat('BL_Ground', -60, 56, 16, 72, .045, 'pave'); flat('BL_Ground', -132, 90, -186, -16, .040, 'apron', 6)
    flat('BL_Road', -46, 55.2, 48.4, 63.6, .055, 'asph', 4); disc('BL_Road', 0, 44, .058, 8.2, 16.5, 'asph', 56)
    for x in [-56 + 8 * i for i in range(15)]:
        for (a, b) in ((16.4, 27.2), (64, 71.6)): B('BL_Lines', x - .06, x + .06, a, b, .045, .056, 'goldp', bottom=False)
    for z in (20.0, 24.5, 67.8): B('BL_Lines', -59, 55, z - .06, z + .06, .045, .057, 'goldp', bottom=False)
    for r in (16.5, 17.1): disc('BL_Lines', 0, 44, .062, r, r + .14, 'goldp', 64)
    for z in (48.2, 63.8):   # the kerbs, open where the round is
        for (a, b) in ((-46, -17.6), (17.6, 55)): B('BL_Lines', a, b, z - .12, z + .12, 0, .16, 'white', bottom=False)
    # ---- the fountain in the round: three gold bowls, water, a golden globe
    disc('BL_Foun', 0, 44, .10, 0, 7.9, 'black'); ring('BL_Foun', 0, 44, [(7.9, 0), (7.9, .62), (7.4, .66), (7.3, .2)], 'black'); ring('BL_Foun', 0, 44, [(8.0, .56), (8.0, .68), (7.3, .68)], 'gold'); disc('BL_Water', 0, 44, .48, 0, 7.35, 'water')
    ring('BL_Foun', 0, 44, [(1.2, .3), (.7, .8), (.55, 2.0), (3.2, 2.7), (3.4, 2.95), (3.2, 2.95), (.5, 2.5)], 'gold', 40); disc('BL_Water', 0, 44, 2.85, 0, 3.1, 'water', 32); ring('BL_Foun', 0, 44, [(.45, 2.5), (.35, 4.0), (1.7, 4.5), (1.8, 4.7), (1.65, 4.7), (.3, 4.4)], 'gold', 32); disc('BL_Water', 0, 44, 4.62, 0, 1.6, 'water', 24)
    ring('BL_Foun', 0, 44, [(.25, 4.4), (.2, 5.2)] + [(1.0 * math.sin(a), 6.1 - 1.0 * math.cos(a)) for a in [math.pi * k / 10 for k in range(1, 11)]], 'gold', 28)
    for i in range(16): t = T * i / 16; C('BL_Foun', 6.6 * math.cos(t), 44 + 6.6 * math.sin(t), .2, .52, .12, .12, 'lamp', 8)
    INFO['fountain'] = [0, 44]
    # ---- the house: black marble, tall gold fins, lit glass; two wings and the round hall under the crown
    for s in (-1, 1):
        x0, x1 = sorted((s * 12, s * 38)); B('BL_House', x0, x1, -14, 14.6, 0, .35, 'black', 3); B('BL_House', x0, x1, -14, 14, .35, 1.1, 'black', 3); B('BL_House', x0, x1, -14, 14, 7.6, 10.4, 'black', 3); B('BL_House', x0 - .3, x1 + .3, -14.3, 14.7, 10.4, 10.75, 'gold', 3); B('BL_House', x0 - .2, x1 + .2, -14.2, 14.6, 7.35, 7.6, 'gold', 3)
        B('BL_House', x0 + .5, x1 - .5, -13.5, 13.4, 1.1, 7.35, 'glowin', bottom=False); xo = s * 38; B('BL_House', xo - .5, xo + .5, -14, 14, 0, 10.4, 'black', 3)
        for zf, d in ((14.0, 1), (-14.0, -1)):   # the glass front: panes, gold fins, warm rooms behind
            F('BL_Glass', [(x0, zf + d * .05, 1.1), (x1, zf + d * .05, 1.1), (x1, zf + d * .05, 7.35), (x0, zf + d * .05, 7.35)], 'glass', (0, d, 0))
            for i in range(14): x = x0 + (x1 - x0) * i / 13; B('BL_House', x - .09, x + .09, zf, zf + d * .55, .35, 7.4, 'gold', bottom=False); (i < 13) and B('BL_House', x + .3, x + .3 + 1.4, zf - d * .3, zf - d * .25, 1.1, 5.2 + (i % 3) * .7, 'velvet' if i % 4 == 0 else 'dark', bottom=False)
        for i in range(27): x = x0 + (x1 - x0) * (i + .5) / 27; R('BL_FineAll', x, 14.62, 10.42, .2, .2, .28, 'lamp', .08, seg=1)
        text('BILLIONAIRES' if s < 0 else 'ONLY', s * 25, 9.0, 14.12, 2.0 if s < 0 else 2.3, 'neon', 'S', .10); text('BILLIONAIRES' if s > 0 else 'ONLY', s * 25, 9.0, -14.12, 2.0 if s > 0 else 2.3, 'neon', 'N', .10)
    ring('BL_House', 0, 0, [(13.2, 0), (13.2, .8), (12.9, .8), (12.9, 8.4), (13.6, 8.6), (13.6, 9.6), (12.6, 9.8), (11.2, 9.9)], 'black', 64); ring('BL_House', 0, 0, [(13.72, 8.7), (13.8, 8.8), (13.8, 9.1), (13.72, 9.2)], 'gold', 64); ring('BL_House', 0, 0, [(13.3, .8), (13.3, 1.0), (12.9, 1.0)], 'gold', 64)
    ring('BL_House', 0, 0, [(10.6, 9.8), (10.6, 15.5)], 'glowin', 48); ring('BL_Glass', 0, 0, [(10.8, 9.8), (10.8, 15.6)], 'glass', 48); ring('BL_House', 0, 0, [(11.1, 15.5), (11.2, 16.1), (10.2, 16.6), (8.4, 18.6), (5.6, 20.3), (2.4, 21.2), (.9, 21.4), (.7, 22.6), (0, 22.7)], 'black', 48)
    for i in range(16): t = T * i / 16; tube(acc('BL_House'), [((r + .07) * math.cos(t), (r + .07) * math.sin(t), y + .05) for r, y in ((10.9, 16.3), (8.4, 18.65), (5.6, 20.35), (2.4, 21.25))], .1, M['gold'], 6)
    # the crown: tall and short points with jewels, a band with rubies and emeralds
    ring('BL_Crown', 0, 0, [(13.3, 9.6), (13.6, 10.0), (13.45, 12.4), (13.75, 12.7), (13.45, 13.0), (13.0, 13.0), (12.9, 9.8)], 'gold', 64)
    for i in range(24):
        t = T * (i + .5) / 24; big = i % 2 == 0; H = 26.5 if big else 20.5; w0 = 1.72; q = lambda r, a, y: (r * math.cos(t + a), r * math.sin(t + a), y); prof = [(13.35, 12.8, w0), (12.9, 15.0, w0 * .62), (12.9, 17.4, w0 * .42), (13.7, 12.8 + (H - 12.8) * .75, w0 * .24), (14.9, H, .05)]
        for (r0, y0, a), (r1, y1, b) in zip(prof, prof[1:]):
            for g, off in ((1, .16), (-1, -.16)): F('BL_Crown', [q(r0 + off, -a / r0, y0), q(r0 + off, a / r0, y0), q(r1 + off, b / r1, y1), q(r1 + off, -b / r1, y1)], 'gold', (math.cos(t) * g, math.sin(t) * g, 0), None, True)
            for g in (-1, 1): F('BL_Crown', [q(r0 - .16, g * a / r0, y0), q(r0 + .16, g * a / r0, y0), q(r1 + .16, g * b / r1, y1), q(r1 - .16, g * b / r1, y1)], 'gold', (-math.sin(t) * g, math.cos(t) * g, 0))
        c = q(14.95, 0, H - .1); R('BL_Crown', c[0], c[1], c[2], .95, .95, .95, 'lamp' if big else 'gold', .42); c = q(13.62, 0, 10.8); R('BL_Crown', c[0], c[1], c[2], .95 if big else .7, .95 if big else .7, 1.0 if big else .7, 'ruby' if big else 'emer', .3)
    # the diamond above it all
    n = 16; rr, y = 3.1, 29.5; tb, g0, cul = [], [], (0, 0, y - 3.6)
    for i in range(n): t = T * i / n; tb.append((rr * .58 * math.cos(t), rr * .58 * math.sin(t), y + 1.25)); g0.append((rr * math.cos(t + T / n / 2), rr * math.sin(t + T / n / 2), y))
    F('BL_Diamond', tb, 'diamond', UP)
    for i in range(n): j = (i + 1) % n; a, b, c, d = tb[i], tb[j], g0[i], g0[(i - 1) % n]; m = lambda p: tuple(sum(v[k] for v in p) / len(p) for k in range(3)); [F('BL_Diamond', p, 'diamond', (m(p)[0], m(p)[1], .8 if p is not None and len(p) and p[-1] is not cul else -.4)) for p in ([a, b, c], [a, c, d], [c, d, cul])]
    # ---- the front door: a gold frame, a canopy on columns, the red carpet with ropes to the round
    for s in (-1, 1):
        for z in (15.0, 24.8): C('BL_Porch', s * 5.2, z, 0, .5, .62, .55, 'gold', 20); C('BL_Porch', s * 5.2, z, .5, 5.2, .42, .38, 'black', 20); C('BL_Porch', s * 5.2, z, 5.2, 5.7, .4, .62, 'gold', 20)
    B('BL_Porch', -6.4, 6.4, 12.2, 26.2, 5.7, 6.3, 'black', 3); B('BL_Porch', -6.55, 6.55, 12.0, 26.35, 6.3, 6.5, 'gold'); B('BL_Porch', -6.5, 6.5, 26.2, 26.3, 5.75, 6.25, 'gold'); text('THE BILLIONAIRES CLUB', 0, 7.35, 26.0, 1.12, 'neon', 'S', .10); B('BL_Porch', -5.9, 5.9, 12.6, 25.8, 5.66, 5.7, 'glowin')
    B('BL_Porch', -3.2, 3.2, 12.6, 13.6, 0, 4.9, 'gold'); B('BL_Porch', -2.7, 2.7, 13.5, 13.7, .1, 4.4, 'glowin'); [B('BL_Porch', s * .06, s * 2.6, 13.7, 13.78, .1, 4.3, 'glass') for s in (-1, 1)]; [B('BL_Porch', s * .25, s * .32, 13.78, 13.9, 1.0, 3.0, 'gold') for s in (-1, 1)]; [B('BL_Porch', s * .0 - .04, s * .0 + .04, 13.7, 13.82, .1, 4.4, 'gold') for s in (1,)]
    B('BL_Carpet', -1.7, 1.7, 13.7, 27.4, .05, .075, 'carpet', bottom=False); [B('BL_Carpet', s * 1.7, s * 1.82, 13.7, 27.4, .05, .08, 'goldp', bottom=False) for s in (-1, 1)]
    for s in (-1, 1):
        P = [(s * 2.3, z) for z in (16.2, 18.4, 20.6, 22.8, 25.0)]
        for x, z in P: C('BL_Porch', x, z, .05, .09, .2, .18, 'gold', 14); C('BL_Porch', x, z, .09, .98, .03, .03, 'gold', 8); R('BL_Porch', x, z, .96, .12, .12, .12, 'gold', .05)
        for (x, a), (_, b) in zip(P, P[1:]): tube(acc('BL_Porch'), [(x, a + (b - a) * k / 6, .90 - .20 * math.sin(math.pi * k / 6)) for k in range(7)], .032, M['velvet'], 6)
        # a gold lion? no: a golden talking drum on a plinth each side, and round trees
        B('BL_Porch', s * 8.2 - .9, s * 8.2 + .9, 24.1, 25.9, 0, 1.3, 'black', 2); B('BL_Porch', s * 8.2 - 1.0, s * 8.2 + 1.0, 24.0, 26.0, 1.3, 1.42, 'gold'); ring('BL_Porch', s * 8.2, 25, [(.95, 1.42), (1.0, 1.55), (.95, 1.75), (.42, 2.7), (.42, 3.0), (.95, 3.95), (1.0, 4.15), (.95, 4.28), (0, 4.3)], 'gold', 28)
        for i in range(14): t = T * i / 14; tube(acc('BL_Porch'), [(s * 8.2 + r * math.cos(t), 25 + r * math.sin(t), y) for r, y in ((1.0, 1.75), (.5, 2.85), (1.0, 3.95))], .025, M['velvet'], 5)
        for x in (14, 20, 26, 32): bush(s * x + s * 1.2, 17.0, 4.6, 1.5)
        for x in (12, 24, 36, 48): lampost(s * x + (0 if s > 0 else -2), 27.4); lampost(s * x, 66.0)
    # ---- the fence and the golden gate on the drop-off road
    fence(56, 65.6, 56, 72); fence(56, 46.4, 56, 14.6); fence(56, 14.6, 38.6, 14.6); fence(-38.6, 14.6, -60, 14.6); fence(-60, 14.6, -60, 72); fence(-60, 72, 56, 72)
    for z in (46.0, 66.0): B('BL_Gate', 54.8, 57.2, z - 1.2, z + 1.2, 0, 8.2, 'black', 3); B('BL_Gate', 54.6, 57.4, z - 1.4, z + 1.4, 8.2, 8.6, 'gold'); B('BL_Gate', 54.7, 57.3, z - 1.3, z + 1.3, 0, .6, 'gold'); R('BL_Gate', 56, z, 8.6, 1.7, 1.7, 1.7, 'lamp', .84, seg=5); [B('BL_Gate', 57.2, 57.28, z + q - .1, z + q + .1, 1.0, 7.8, 'gold') for q in (-.7, 0, .7)]
    B('BL_Gate', 55.3, 56.7, 47.2, 64.8, 6.7, 8.0, 'black', 3); B('BL_Gate', 55.2, 56.8, 47.2, 64.8, 6.5, 6.7, 'gold'); B('BL_Gate', 55.2, 56.8, 47.2, 64.8, 8.0, 8.15, 'gold'); text('BILLIONAIRES ONLY', 56.76, 7.33, 56, 1.12, 'neon', 'E', .08); text('GOODBYE, BIG MONEY', 55.24, 7.33, 56, .9, 'neon', 'W', .06)
    # ---- the plinth for the turning jet, where the car park sees it
    ring('BL_Plinth', 26, 38.5, [(9.6, 0), (9.6, .4), (8.8, .5), (8.6, 1.0), (7.6, 1.05), (7.4, 2.2), (7.6, 2.3), (0, 2.3)], 'black', 56); ring('BL_Plinth', 26, 38.5, [(8.66, .9), (8.7, 1.0), (8.6, 1.08), (7.6, 1.08)], 'gold', 56); ring('BL_Plinth', 26, 38.5, [(7.42, 1.2), (7.42, 1.5)], 'neon', 56); INFO['plinth'] = [26, 38.5, 2.32]
    text('EKO SWIFT  ·  4 BILLION', 26, 1.8, 46.05, .52, 'neon', 'S', .03)
    # ---- the stands on the private apron: gold guide lines, numbers, blue lights; the door to it
    small = [(-78, -46), (-40, -46), (-2, -46), (36, -46)]; big = [(-96, -128), (-28, -128), (40, -128)]; INFO['small'], INFO['big'] = small, big
    for i, (x, z) in enumerate(small + big):
        q = 15 if i < 4 else 29; B('BL_Lines', x - .18, x + .18, z - q, z + q, .04, .052, 'goldp', bottom=False); B('BL_Lines', x - 3, x + 3, z + q - .15, z + q + .15, .04, .053, 'goldp', bottom=False); w = q + (2.6 if i < 4 else 2.2)
        for g in (-1, 1): B('BL_Lines', x + g * w - .1, x + g * w + .1, z - q, z + q, .04, .051, 'white', bottom=False); [C('BL_Lamps', x + g * w, z - q + k * q / 2, .04, .16, .1, .08, 'aqua', 8) for k in range(5)]
    B('BL_Carpet', -1.3, 1.3, -26, -13.6, .05, .07, 'carpet', bottom=False); B('BL_Porch', -2.6, 2.6, -13.9, -12.6, 0, 4.2, 'gold'); B('BL_Porch', -2.1, 2.1, -14.0, -13.9, .1, 3.7, 'glowin'); text('PRIVATE JETS', 0, 5.2, -13.5, .9, 'neon', 'N', .08)
    # ---- palms' places, people, the board on the airport road (its two faces: toward the city's drivers, and back)
    INFO['palms'] = [[x, 69.8] for x in range(-54, 53, 12)] + [[s * x, 29.6] for s in (-1, 1) for x in (14, 46)] + [[-44, 38], [-44, 24], [48, 24]]; INFO['door'] = [0, 14.6]; INFO['back'] = [0, -15.0]; INFO['gate'] = [56, 56]; INFO['guards'] = [[58.6, 48.2, math.pi / 2], [58.6, 63.8, math.pi / 2], [-2.9, 14.9, 0], [2.9, 14.9, 0]]; INFO['people'] = [[-6, 31.5, 2.2], [-4.8, 30.6, -1.0], [12, 26, .4]]; INFO['cars'] = [[-24, 34, math.pi / 2], [-24, 39, math.pi / 2], [-34, 34, math.pi / 2], [-34, 39, math.pi / 2]]
    bx, bz = 189.0, 262.0   # on the lawn by the airport road, 16 m left of its middle
    for q in (-4.6, 4.6): C('BL_Board', bx + q, bz, 0, 3.4, .22, .2, 'dark', 12)
    B('BL_Board', bx - 6.6, bx + 6.6, bz - .25, bz + .25, 3.4, 9.2, 'gold'); [B('BL_Board', bx - 6.35, bx + 6.35, bz + g * .25, bz + g * .3, 3.65, 8.95, 'black', 3) for g in (-1, 1)]; text('ARE YOU A', bx, 8.1, bz + .33, .95, 'txt', 'S', .02); text('BILLIONAIRE?', bx, 6.75, bz + .33, 1.75, 'neon', 'S', .05); text('If yes: turn left at the terminal.', bx, 5.25, bz + .33, .74, 'txt', 'S', .02); text('If no: hustle harder.', bx, 4.35, bz + .33, .74, 'txt', 'S', .02)
    text('NEXT TIME, COME', bx, 7.6, bz - .33, 1.1, 'txt', 'N', .02); text('RICH.', bx, 5.6, bz - .33, 2.4, 'neon', 'N', .05)
    X.finish(OUT, 'set_billion', words='BL_Words'); json.dump(INFO, open(os.path.join(OUT, 'set_billion.json'), 'w'), separators=(',', ':'))
    if LOOK: X.shot(os.path.join(OUT, 'look_out_a.png'), (75, 95, 14), (0, 10, 12), 26); X.shot(os.path.join(OUT, 'look_out_b.png'), (0, 33, 2), (0, 12, 7), 22); X.shot(os.path.join(OUT, 'look_out_c.png'), (76, 58, 2.2), (40, 56, 6), 26)


def inside():
    X.clear(); K = 'Room'; W, D, H = 21.0, 14.0, 6.4; N = [0]
    n = 12   # polished black floor with white stone round, gold rings
    flat(K, -W, W, -D, D, 0, 'black', 3, 3.5); disc('Fine', 0, 0, .006, 0, 5.6, 'stone', 56, 3); [disc('Fine', 0, 0, .009, r, r + .12, 'gold', 64) for r in (5.5, 3.7)]
    for x in (-13.5, -6.6, 6.6, 13.5): B('Fine', x - .03, x + .03, -D, D, 0, .008, 'gold', bottom=False)
    for z in (-7, 7): B('Fine', -W, W, z - .03, z + .03, 0, .008, 'gold', bottom=False)
    # ---- walls: the front (city) and sides in marble and timber, the jets' side all glass
    for x in [-W + 3.5 * i for i in range(12)]:
        if abs(x + 1.75) > 1.9: B(K, x, x + 3.5, D, D + .3, 0, H, 'wood', 2); B('Fine', x + .5, x + 3.0, D - .06, D, .5, H - .7, 'black', 2); B('Fine', x + .42, x + 3.08, D - .04, D, .42, H - .62, 'gold')
        else: B(K, x, x + 3.5, D, D + .3, 3.9, H, 'wood', 2)
    [B(K, s * 1.85, s * 3.5, D, D + .3, 0, 3.9, 'wood', 2) for s in (-1, 1)]
    B(K, -1.9, -1.6, D - .12, D + .3, 0, 3.9, 'gold'); B(K, 1.6, 1.9, D - .12, D + .3, 0, 3.9, 'gold'); B(K, -1.9, 1.9, D - .12, D + .3, 3.75, 4.0, 'gold'); B(K, -1.6, 1.6, D + .1, D + .2, 0, 3.75, 'glowin'); [B(K, s * .03, s * 1.55, D + .02, D + .06, .1, 3.7, 'dark') for s in (-1, 1)]; [B('Fine', s * .15, s * .2, D - .06, D + .02, .9, 2.4, 'gold') for s in (-1, 1)]
    for s in (-1, 1):
        for z in [-D + 3.5 * i for i in range(8)]: B(K, s * W, s * (W + .3), z, z + 3.5, 0, H, 'black', 3); B('Fine', s * W, s * (W - .05), z + 1.70, z + 1.80, 0, H, 'gold')
    for x in [-W + 3.5 * i for i in range(13)]: B(K, x - .1, x + .1, -D - .3, -D, 0, H, 'gold')
    B(K, -W, W, -D - .3, -D, 0, .25, 'black'); B(K, -W, W, -D - .3, -D, H - .5, H, 'black'); B(K, -W, W, -D - .2, -D - .1, 3.2, 3.3, 'gold')
    for x in [-W + 3.5 * i for i in range(12)]: F('Glass', [(x, -D - .15, .25), (x + 3.5, -D - .15, .25), (x + 3.5, -D - .15, H - .5), (x, -D - .15, H - .5)], 'glass', (0, 1, 0))
    B(K, -1.75, 1.75, -D - .05, -D, .25, 2.9, 'glass'); text('TO THE JETS', 0, 3.05, -D + .06, .26, 'gold', 'S', .01); [B(K, s * 1.75, s * 1.85, -D - .1, -D + .05, 0, 3.25, 'gold') for s in (-1, 1)]
    # ---- the ceiling: dark, with a great gold ring and a star field, light round the edge
    flat(K, -W, W, -D, D, H, 'ceil', 4, 7); acc(K); F(K, [(-W, -D, H - .001), (W, -D, H - .001), (W, D, H - .001), (-W, D, H - .001)], 'ceil', (0, 0, -1))
    for (x0, x1, z0, z1) in ((-W, W, D - .5, D - .25), (-W, W, -D + .25, -D + .5), (-W + .25, -W + .5, -D, D), (W - .5, W - .25, -D, D)): B('Fine', x0, x1, z0, z1, H - .06, H - .02, 'mood')
    for r in (5.9, 5.2): X.tube(acc('Fine'), [(r * math.cos(T * i / 48), r * math.sin(T * i / 48), H - .12) for i in range(49)], .07, M['gold'], 8)
    ring('Fine', 0, 0, [(5.55, H - .08), (5.55, H - .03)], 'lamp', 48)
    for i in range(420): x, z = (X.RND.random() * 2 - 1) * (W - 1), (X.RND.random() * 2 - 1) * (D - 1); r = .012 + .014 * X.RND.random(); F('Fine', [(x - r, z - r, H - .01), (x + r, z - r, H - .01), (x + r, z + r, H - .01), (x - r, z + r, H - .01)], 'spark', (0, 0, -1))
    X.chandelier('Fine', -14.2, -4.6, H - .9, 1.0, 3); X.chandelier('Fine', 14.2, 3.0, H - .9, 1.0, 3)
    # ---- the middle: a gold stage where the jet models turn (the game puts them), three buttons of light
    ring('Stage', 0, 0, [(3.0, 0), (3.0, .5), (2.85, .55), (0, .55)], 'black', 56); ring('Stage', 0, 0, [(3.03, .40), (3.05, .5), (2.88, .57), (2.75, .57)], 'gold', 56); ring('Stage', 0, 0, [(3.01, .1), (3.01, .2)], 'neon', 56); mark('stage', 0, 0, .56)
    for i in range(3): t = math.pi / 2 + (i - 1) * .62; x, z = 4.05 * math.cos(t), 4.05 * math.sin(t); C('Stage', x, z, 0, 1.0, .10, .07, 'gold', 14); R('Stage', x, z, 1.0, .56, .40, .05, 'black', .02, yaw=0); R('Stage', x, z, 1.05, .46, .30, .02, 'neon', .008, seg=1); mark('pick_%d' % i, 4.75 * math.cos(t), 4.75 * math.sin(t), face='+y')
    # ---- the jet desk (left of the door)
    B(K, -9.6, -5.8, 8.6, 9.4, 0, 1.02, 'black', 2); B('Fine', -9.7, -5.7, 8.5, 9.5, 1.02, 1.08, 'stone'); [B('Fine', -9.5 + i * .4, -9.46 + i * .4, 8.57, 8.6, .1, .98, 'gold') for i in range(10)]; mark('desk', -7.7, 7.6, face='-y'); mark('sales', -7.7, 10.1, face='+y'); R('Fine', -6.6, 9.0, 1.08, .55, .05, .36, 'dark', .02, tilt=0); B('Fine', -9.4, -9.2, 8.9, 9.1, 1.08, 1.1, 'gold'); X.vase('Fine', -9.2, 9.0, 1.08, .42, 'flower'); text('PRIVATE JETS', -7.7, 4.3, D - .1, .72, 'neon', 'N', .03); text('Yours today. Any colour. Your name on it.', -7.7, 3.55, D - .1, .28, 'gold', 'N', .01)
    # ---- the bar on the right wall
    X.bar(K, 8.6, 15.8, 10.4, 11.0, 1.08, -1); X.shelf('Fine', 8.6, 15.8, D - .08, -1, 1.0, 5, .46, .26); mark('barman', 12.2, 12.2, face='+y'); mark('bar', 12.2, 9.35, face='-y'); text('FREE FOR BILLIONAIRES', 12.2, 4.3, D - .1, .42, 'neon', 'N', .02)
    for i in range(6): x = 9.3 + i * 1.15; C('Fine', x, 9.75, 0, .03, .22, .2, 'gold', 16); C('Fine', x, 9.75, .03, .70, .03, .03, 'gold', 8); R('Fine', x, 9.75, .70, .40, .40, .11, 'velvet', .05); X.glass('Fine', x + .35, 10.5, 1.08, 'wine' if i % 2 else 'flute')
    # ---- two lounges: rug, sofas round a stone table
    def lounge(x, z, seat):
        B('Fine', x - 3.4, x + 3.4, z - 2.9, z + 2.9, 0, .02, 'rug', bottom=False); [B('Fine', a, b, c, d, .0, .025, 'gold', bottom=False) for a, b, c, d in ((x - 3.4, x + 3.4, z - 2.9, z - 2.82), (x - 3.4, x + 3.4, z + 2.82, z + 2.9), (x - 3.4, x - 3.32, z - 2.9, z + 2.9), (x + 3.32, x + 3.4, z - 2.9, z + 2.9))]
        X.sofa(K, x, z - 2.1, -math.pi / 2, 4, .74, seat, names=N); X.sofa(K, x, z + 2.1, math.pi / 2, 4, .74, seat, names=N)
        for s in (-1, 1): X.chair(K, x + s * 2.7, z, 0 if s < 0 else math.pi, seat, w=.86, name='seat_%d' % N[0]); N[0] += 1
        X.table(K, x, z, 1.7, .95, .42, 'stone', legs=2); X.vase('Fine', x, z, .42, .42, 'flower'); [X.glass('Fine', x + g * .6, z + .2 * g, .42) for g in (-1, 1)]; X.bottle('Fine', x + .35, z - .22, .42)
    lounge(-14.2, -4.6, 'leather'); lounge(14.2, 3.0, 'velvet')
    # ---- the warm pool behind gold rails (left front), towels, two beds
    R(K, -15.6, 7.6, 0, 7.4, 6.2, .62, 'stone', .18); R('Fine', -15.6, 7.6, .52, 6.6, 5.4, .12, 'water', .03); ring('Fine', -15.6, 7.6, [(.9, .64), (.8, .72), (.2, .74), (.2, 1.5), (.5, 1.7), (.0, 1.72)], 'gold', 24); [B('Fine', -15.6 + g * 3.32 - .04, -15.6 + g * 3.32 + .04, 5.0, 10.2, .45, .5, 'aqua') for g in (-1, 1)]; mark('pool', -11.4, 7.0, face='-x')
    # ---- the fish wall, the piano, a wall of names
    B(K, W - .9, W, -9.8, -3.4, 0, .7, 'black', 2); B(K, W - .9, W, -9.8, -3.4, 3.2, 3.6, 'gold'); B(K, W - .55, W - .5, -9.8, -3.4, .7, 3.2, 'aqua'); B('Glass', W - .92, W - .88, -9.8, -3.4, .7, 3.2, 'glass')
    for i in range(26): z, y = -9.4 + 5.6 * X.RND.random(), .95 + 2.0 * X.RND.random(); s = X.RND.choice([-1, 1]); q = .16 + .12 * X.RND.random(); m = X.RND.choice(['flower', 'gold', 'lamp', 'white']); x = W - .6 - .2 * X.RND.random(); F('Fine', [(x, z - s * q, y), (x, z, y + q * .5), (x, z + s * q * .8, y), (x, z, y - q * .5)], m, (-1, 0, 0)); F('Fine', [(x, z - s * q * .8, y), (x, z - s * q * 1.5, y + q * .5), (x, z - s * q * 1.5, y - q * .5)], m, (-1, 0, 0))
    mark('fish', W - 1.7, -6.6, face='+x'); px, pz = 6.4, -9.2   # the grand piano
    pr = [(px - .75, pz + 1.0), (px + .75, pz + 1.0), (px + .75, pz - .2), (px + .45, pz - .75), (px + .2, pz - 1.25), (px - .25, pz - 1.45), (px - .6, pz - 1.3), (px - .75, pz - .9)]
    F(K, [(x, z, 1.0) for x, z in pr], 'piano', UP); F(K, [(x, z, .72) for x, z in pr], 'piano', (0, 0, -1)); [F(K, [(a[0], a[1], .72), (b[0], b[1], .72), (b[0], b[1], 1.0), (a[0], a[1], 1.0)], 'piano', ((a[0] + b[0]) / 2 - px, (a[1] + b[1]) / 2 - pz, 0)) for a, b in zip(pr, pr[1:] + pr[:1])]
    F(K, [(x + .0, z, 1.03 + (x - (px - .75)) * -.0 + max(0, (px + .75 - x)) * .0 + (px + .75 - x) * 0) if False else (px - .75 + (x - px + .75) * .72, z, 1.02 + (x - px + .75) * .72) for x, z in pr[1:]], 'piano', (-1, 0, 1)); B(K, px - .72, px + .72, pz + 1.0, pz + 1.28, .70, .78, 'piano'); B('Fine', px - .66, px + .66, pz + 1.02, pz + 1.22, .78, .80, 'key'); [B('Fine', px - .62 + i * .058, px - .59 + i * .058, pz + 1.02, pz + 1.13, .80, .815, 'piano') for i in range(22) if i % 7 not in (2, 6)]
    [C(K, x, z, 0, .72, .05, .06, 'gold', 10) for x, z in ((px - .6, pz + .85), (px + .6, pz + .85), (px - .3, pz - 1.1))]; R(K, px, pz + 1.85, .42, .8, .36, .09, 'velvet', .03); [C(K, px + g * .3, pz + 1.85, 0, .42, .03, .03, 'gold', 8) for g in (-1, 1)]; mark('piano', px, pz + 1.9, .0, face='+y', h=.52); mark('song', px - 1.6, pz + 1.6, face='-x')
    # ---- plants in gold pots, columns with gold rings
    for x, z in ((-19.8, 12.8), (19.8, 12.8), (-19.8, -12.6), (19.8, -12.4), (-3.6, 12.9), (3.6, 12.9)):
        C(K, x, z, 0, .7, .28, .42, 'gold', 18)
        for i in range(13): t = i * 2.4; r = .5 + .4 * X.RND.random(); y = 1.5 + .8 * X.RND.random(); u, v = math.cos(t), math.sin(t); q = [(x, z, .6), (x + u * r * .5 - v * .11, z + v * r * .5 + u * .11, y), (x + u * r, z + v * r, y * .8), (x + u * r * .5 + v * .11, z + v * r * .5 - u * .11, y)]; F('Fine', q, 'leaf', UP); F('Fine', q, 'leaf', (0, 0, -1))
    for x in (-8.8, 8.8):
        for z in (-9.6, 4.9 if x < 0 else -1.6): C(K, x, z, 0, H, .42, .42, 'black', 28); [C('Fine', x, z, y, y + .12, .47, .47, 'gold', 28) for y in (.0, 2.6, H - .3)]
    text('THE BILLIONAIRES CLUB', 0, 5.0, D - .1, .62, 'neon', 'N', .03); text('Commoners dey outside. Relax.', 0, 4.4, D - .1, .26, 'gold', 'N', .01)
    mark('spawn', 0, 11.6, face='-y', yaw=math.pi); mark('exit', 0, 13.0, face='+y'); mark('back', 0, -12.6, face='-y'); mark('hostess', 2.4, 11.4, face='-y')
    X.finish(OUT, 'int_billion', words='CL_Words')
    if LOOK:
        li = [(x, z, 5.2, 260) for x in (-14, -5, 5, 14) for z in (-6, 6)]; X.shot(os.path.join(OUT, 'look_in_a.png'), (0, 12.6, 2.6), (0, -6, 1.2), 17, amb=.5, lights=li, sun=.4); X.shot(os.path.join(OUT, 'look_in_b.png'), (-3, -11, 2.8), (8, 6, 1.4), 17, amb=.5, lights=li, sun=.4); X.shot(os.path.join(OUT, 'look_in_c.png'), (-3, -10, 2.8), (-15, 6, 1), 17, amb=.5, lights=li, sun=.4)


mats('BL_'); outside(); mats('CL_'); inside()
