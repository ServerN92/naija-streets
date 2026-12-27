"""Naija Streets: the three private jets (our own designs) and their cabins, made in a background Blender:
   blender -b --factory-startup --python tools/blender_jets.py -- <out folder>
Outside (jet_<k>.glb): x forward (the nose at +L/2), y up, z to the jet's right, wheels on 0. The game paints it: JT_Body (its UV: along the
jet from the nose, and belly to back), JT_Fin, JT_Engine, JT_Accent, JT_Wing, JT_Name (both sides, reads right on each), JT_Emblem.
Inside (int_jet_<k>.glb): x forward, the front wall at 0; the game recolours JI_Leather, JI_Carpet, JI_Wood, JI_Wall, JI_Cushion, JI_Trim."""
import bpy, os, sys, math, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import blender_lux as X
from blender_lux import M, B, C, F, R, acc, mark, material, glow, text, tube, AR
OUT = X.out('jets', 'jets'); LOOK = os.environ.get('LOOK', '1') == '1'; ONLY = os.environ.get('ONLY', ''); INFO = {}

J = {   # L long, D the body's height, W half width, by the belly over the ground, door/first window/last window in D from the nose
    'swift': dict(L=16.2, D=1.95, by=.78, span=15.8, nw=6, win=(.40, .30), wy=.555, big=0),
    'royal': dict(L=31.0, D=2.95, by=1.35, span=30.0, nw=13, win=(.52, .40), wy=.56, big=0),
    'palace': dict(L=58.0, D=6.3, by=2.35, span=58.0, nw=30, win=(.42, .56), wy=.56, big=1),
}


def pchip(xs, ys):
    xs, ys = np.array(xs, float), np.array(ys, float); h = np.diff(xs); d = np.diff(ys) / h; m = np.zeros(len(xs)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(xs) - 1): m[i] = 0 if d[i - 1] * d[i] <= 0 else 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])
    def f(x):
        x = min(max(x, xs[0]), xs[-1]); i = min(max(int(np.searchsorted(xs, x)) - 1, 0), len(h) - 1); t = (x - xs[i]) / h[i]
        return (2 * t ** 3 - 3 * t ** 2 + 1) * ys[i] + (t ** 3 - 2 * t ** 2 + t) * h[i] * m[i] + (-2 * t ** 3 + 3 * t ** 2) * ys[i + 1] + (t ** 3 - t ** 2) * h[i] * m[i + 1]
    return f


class Body:
    def __init__(s, k):
        q = s.q = J[k]; s.k = k; s.L, s.D = q['L'], q['D']; n = s.L / s.D; s.cy = q['by'] + s.D / 2
        nose = [0, .03, .1, .22, .4, .62, .9, 1.25, 1.7, 2.3]; wid = [.0, .17, .32, .48, .65, .79, .90, .97, 1, 1]
        if q['big']: top = [-.30, -.12, .06, .28, .60, .92, 1.16, 1.27, 1.30, 1.30]; bot = [-.30, -.44, -.57, -.70, -.82, -.91, -.97, -1, -1, -1]; hump = [(3.6, 1.30), (4.2, 1.22), (4.9, 1.05), (5.4, 1.0)]
        else: top = [-.34, -.18, -.04, .11, .29, .56, .85, .97, 1, 1]; bot = [-.34, -.48, -.60, -.72, -.83, -.92, -.98, -1, -1, -1]; hump = []
        te = [3.3, 2.5, 1.7, .95, .4, .12, 0]; tw = [1, .93, .73, .46, .24, .11, .03]; tt = [1, .99, .94, .84, .73, .66, .60]; tb = [-1, -.86, -.48, .02, .36, .50, .56]
        s.w = pchip(nose + [n - e for e in te], wid + tw); s.t = pchip(nose + [a for a, _ in hump] + [n - e for e in te], top + [b for _, b in hump] + tt); s.b = pchip(nose + [n - e for e in te], bot + tb); s.n = n; s.hw = s.D / 2 * (.96 if q['big'] else 1.0)

    def P(s, d, th, side, off=0.0):   # d in D from the nose, th 0 belly .. pi back, side +1 right / -1 left
        w = s.w(d) * s.hw + off; t, b = s.t(d) * s.D / 2 + off, s.b(d) * s.D / 2 - off; c, h = (t + b) / 2, (t - b) / 2
        return (s.L / 2 - d * s.D, side * w * math.sin(th), s.cy + c - h * math.cos(th))

    def th(s, d, y):   # the angle where the skin is at height y
        t, b = s.t(d) * s.D / 2, s.b(d) * s.D / 2; return math.acos(max(-1, min(1, -((y - s.cy) - (t + b) / 2) / ((t - b) / 2))))

    def skin(s):
        n = s.n; D = list(np.concatenate([[0, .012, .03, .06, .1, .16, .23, .31, .4, .5, .62, .75, .9, 1.08, 1.3, 1.6, 2.0], np.linspace(2.5, n - 3.2, 9 if not s.q['big'] else 16), n - np.array([2.9, 2.5, 2.1, 1.7, 1.3, .95, .65, .4, .2, .08, 0])])); N = 16
        for a, b in zip(D, D[1:]):
            for sd in (-1, 1):
                for i in range(N):
                    t0, t1 = math.pi * i / N, math.pi * (i + 1) / N; p = [s.P(a, t0, sd), s.P(b, t0, sd), s.P(b, t1, sd), s.P(a, t1, sd)]; uv = [(a / n, t0 / math.pi), (b / n, t0 / math.pi), (b / n, t1 / math.pi), (a / n, t1 / math.pi)]
                    if a == 0: p = p[1:]; uv = uv[1:]; p[2] = s.P(0, t1, sd)
                    tm = (t0 + t1) / 2; acc('Jet').face(p, uv, M['body'], (.4 if b < 1 else 0, sd * math.sin(tm), -math.cos(tm)), True)
        e = [s.P(n, math.pi * i / 8, 1) for i in range(9)] + [s.P(n, math.pi * i / 8, -1) for i in range(7, 0, -1)]; F('Jet', e, 'metal', (-1, 0, 0))

    def patch(s, mat, f, nu, nv, off, side, uvf=None):   # a piece lying on the skin: f(u, v) -> (d, th)
        G = [[s.P(*f(i / nu, j / nv), side, off) for j in range(nv + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nv):
                p = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]; t = f((i + .5) / nu, (j + .5) / nv)[1]; g = uvf or (lambda u, v: (u, v))
                acc('Jet').face(p, [g(i / nu, j / nv), g((i + 1) / nu, j / nv), g((i + 1) / nu, (j + 1) / nv), g(i / nu, (j + 1) / nv)], M[mat], (.3 if f(.5, .5)[0] < 1.2 else 0, side * math.sin(t), -math.cos(t)), True)

    def oval(s, d, y, w, h, side, mat, off, n=14, p=.72):   # a rounded window
        c = s.P(d, s.th(d, y), side, off); q = lambda v: math.copysign(abs(v) ** p, v); ring = []
        for k in range(n):
            t = 2 * math.pi * (k + .5) / n; dd = d + q(math.cos(t)) * w / 2 / s.D; ring.append(s.P(dd, s.th(dd, y + q(math.sin(t)) * h / 2), side, off))
        for k in range(n): F('Jet', [c, ring[k], ring[(k + 1) % n]], mat, (0, side, 0), None, True)


FOIL = [(1, .002), (.8, .030), (.55, .055), (.32, .063), (.14, .050), (.045, .027), (0, 0), (.045, -.020), (.14, -.032), (.32, -.038), (.55, -.032), (.8, -.014)]


def loft(st, mat, lead='chrome', cap=True):
    """st: (x of the leading edge, z, y, chord, thickness, (nz, ny) the way the top looks)"""
    rings = [[(x - c * u, z + nz * v * t * c / .12, y + ny * v * t * c / .12) for u, v in FOIL] for x, z, y, c, t, (nz, ny) in st]; n = len(FOIL)
    for r0, r1, a, b in zip(rings, rings[1:], st, st[1:]):
        nz, ny = (a[5][0] + b[5][0]) / 2, (a[5][1] + b[5][1]) / 2
        for k in range(n):
            j = (k + 1) % n; g = 1 if k < 6 else -1; le = k in (5, 6); F('Jet', [r0[k], r0[j], r1[j], r1[k]], lead if le and lead else mat, (.9 if le else 0, nz * g, ny * g), [(0, 0)] * 4, True)
    if cap: F('Jet', rings[-1], mat, (0, st[-1][1] - st[0][1], st[-1][2] - st[0][2]), [(0, 0)] * n)


def turn(x, z, y, prof, mat, n=22, inside=False):   # a round thing about a line along x
    for (a, ra), (b, rb) in zip(prof, prof[1:]):
        for i in range(n):
            t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; p = lambda u, r, t: (x + u, z + r * math.cos(t), y + r * math.sin(t)); tm = (t0 + t1) / 2; g = -1 if inside else 1; sl = (rb - ra) / ((a - b) or 1e-6)
            q = [p(a, ra, t0), p(a, ra, t1), p(b, rb, t1), p(b, rb, t0)]
            if ra < 1e-5: q = q[1:]
            if rb < 1e-5: q = q[:3] if ra >= 1e-5 else q
            F('Jet', q, mat, (max(-2, min(2, sl)) * g, math.cos(tm) * g, math.sin(tm) * g), [(0, 0)] * len(q), True)


def engine(x, z, y, r, L):
    """x: the lip; the nacelle goes back L"""
    turn(x, z, y, [(0, r * .90), (-.03 * L, r * .985), (-.09 * L, r * 1.03)], 'chrome'); turn(x, z, y, [(-.09 * L, r * 1.03), (-.3 * L, r * 1.09), (-.55 * L, r * 1.05), (-.8 * L, r * .88), (-L, r * .70)], 'engine'); turn(x, z, y, [(-.30 * L, r * 1.095), (-.34 * L, r * 1.095)], 'accent')
    turn(x, z, y, [(0, r * .90), (-.04 * L, r * .84), (-.24 * L, r * .82)], 'chrome', inside=True); turn(x, z, y, [(-.241 * L, 0), (-.242 * L, r * .82)], 'dark')
    for i in range(22):
        t = 2 * math.pi * i / 22; p = lambda a, q, u: (x - .235 * L + u, z + q * math.cos(a), y + q * math.sin(a)); F('Jet', [p(t, r * .22, .0), p(t + .10, r * .22, .03), p(t + .30, r * .80, .03), p(t + .16, r * .80, .0)], 'fan', (1, 0, 0))
    turn(x, z, y, [(-.14 * L, 0), (-.155 * L, r * .07), (-.19 * L, r * .16), (-.235 * L, r * .22)], 'accent', 14); turn(x, z, y, [(-L, r * .70), (-.93 * L, r * .62)], 'dark', inside=True); turn(x, z, y, [(-.93 * L, r * .55), (-1.08 * L, r * .42), (-1.26 * L, r * .06), (-1.27 * L, 0)], 'metal', 16); turn(x, z, y, [(-.93 * L, r * .62), (-.931 * L, r * .5)], 'dark')


def wheel(x, z, r, w):
    for g in (-1, 1):
        for (ra, za), (rb, zb), m in (((r * .86, w / 2), (r, w * .3), 'tyre'), ((r * .5, w / 2 - .01), (r * .86, w / 2), 'tyre'), ((0, w * .3), (r * .5, w / 2 - .01), 'chrome')):
            for i in range(18):
                t0, t1 = 2 * math.pi * i / 18, 2 * math.pi * (i + 1) / 18; p = lambda rr, zz, t: (x + rr * math.cos(t), z + g * zz, r + rr * math.sin(t)); q = [p(ra, za, t0), p(ra, za, t1), p(rb, zb, t1), p(rb, zb, t0)]
                F('Jet', q if ra else q[1:], m, (math.cos(t0) * .3, g, math.sin(t0) * .3), [(0, 0)] * (4 if ra else 3), True)
    for i in range(18): t0, t1 = 2 * math.pi * i / 18, 2 * math.pi * (i + 1) / 18; F('Jet', [(x + r * math.cos(t0), z - w * .3, r + r * math.sin(t0)), (x + r * math.cos(t1), z - w * .3, r + r * math.sin(t1)), (x + r * math.cos(t1), z + w * .3, r + r * math.sin(t1)), (x + r * math.cos(t0), z + w * .3, r + r * math.sin(t0))], 'tyre', (math.cos(t0), 0, math.sin(t0)), [(0, 0)] * 4, True)


def gear(x, z, top, r, w, twin=1, axles=1):
    ax = [0] if axles == 1 else [-(axles - 1) * r * 1.12 + 2 * i * r * 1.12 for i in range(axles)]
    for a in ax:
        for s in ((-1, 1) if twin else (0,)): wheel(x + a, z + s * w * .85, r, w)
        tube(acc('Jet'), [(x + a, z - w, r), (x + a, z + w, r)], r * .16, M['metal'], 8)
    if axles > 1: tube(acc('Jet'), [(x + ax[0], z, r), (x + ax[-1], z, r)], r * .2, M['metal'], 8)
    tube(acc('Jet'), [(x, z, r), (x, z, top)], r * .2, M['chrome'], 10); tube(acc('Jet'), [(x, z, r * 2.1), (x, z, top)], r * .3, M['alu'], 10); tube(acc('Jet'), [(x, z, r * 2.3), (x + r * 1.8, z, top)], r * .12, M['alu'], 8)


def outside(k):
    X.clear(); s = Body(k); q, L, D, n, big = s.q, s.L, s.D, s.n, s.q['big']; s.skin(); H = L / 2
    # ---- windows
    ywin = q['by'] + D * q['wy']; ww, wh = q['win']; d0 = (3.0 if k == 'swift' else 2.7 if not big else 2.35); d1 = n - (3.6 if k == 'swift' else 3.7 if not big else 2.6)
    for sd in (-1, 1):
        for i in range(q['nw']):
            d = d0 + (d1 - d0) * i / (q['nw'] - 1); s.oval(d, ywin, ww + .10, wh + .10, sd, 'chrome', .006); s.oval(d, ywin, ww, wh, sd, 'glass', .012)
        if big:
            for i in range(11): d = 1.45 + i * .235; y = s.cy + D * .47; s.oval(d, y, ww + .1, wh + .08, sd, 'chrome', .008); s.oval(d, y, ww, wh, sd, 'glass', .014)
    # ---- the windscreen: two front panes and a side pane each side, on a dark frame
        if big: pf = [(.50, .985), (.565, .80), (.70, .815), (.655, .985)]; ps = [(.58, .785), (.80, .715), (.865, .775), (.715, .805)]
        else: pf = [(.60, .985), (.74, .735), (.955, .775), (.865, .985)]; ps = [(.765, .715), (1.14, .615), (1.18, .725), (.985, .765)]
        for c, m, o, e in ((pf, 'dark', .008, .0), (ps, 'dark', .008, .0), (pf, 'glass', .014, .07), (ps, 'glass', .014, .08)):
            def f(u, v, c=c, e=e):
                u, v = e + u * (1 - 2 * e), e + v * (1 - 2 * e); a = [c[0][i] * (1 - u) + c[1][i] * u for i in (0, 1)]; b = [c[3][i] * (1 - u) + c[2][i] * u for i in (0, 1)]; return (a[0] * (1 - v) + b[0] * v, (a[1] * (1 - v) + b[1] * v) * math.pi)
            s.patch(m, f, 6, 5, o * (2 if big else 1), sd)
    # ---- the name: large, on both sides, over the windows; it reads right from each side
    nd0, nd1, yb, yt = {'swift': (2.55, 5.75, .645, .965), 'royal': (2.45, 7.0, .66, .955), 'palace': (2.75, 7.0, .645, .915)}[k]; Y0, Y1 = q['by'] + D * yb, q['by'] + D * yt
    if big: nd0, nd1, Y0, Y1 = 5.45, 0, 0, 0; nd0, nd1 = 2.2, 6.5; Y0, Y1 = q['by'] + D * .20, q['by'] + D * .475
    for sd in (-1, 1): s.patch('name', lambda u, v: (lambda d: (d, s.th(d, Y0 + (Y1 - Y0) * v)))(nd0 + (nd1 - nd0) * u), 24, 6, .02 if not big else .035, sd, (lambda u, v: (u, v)) if sd < 0 else (lambda u, v: (1 - u, v)))
    INFO[k] = {'L': L, 'H': 0, 'span': q['span'], 'name': [round((nd1 - nd0) * D, 2), round((Y1 - Y0) * 1.12, 2)], 'n': n}
    # ---- the door with its stairs (left side)
    dd = {'swift': 1.75, 'royal': 1.55, 'palace': 1.72}[k]; dw, dh = {'swift': (.78, 1.16), 'royal': (.95, 1.75), 'palace': (1.5, 2.3)}[k]; fy = q['by'] + D * {'swift': .20, 'royal': .27, 'palace': .40}[k]
    for w, h, m, o in ((dw + .16, dh + .14, 'accent', .012), (dw, dh, 'cabin', .02)): s.patch(m, lambda u, v: (lambda d: (d, s.th(d, fy - (h - dh) / 2 + h * v)))(dd + (u - .5) * w / D), 4, 8, o, -1)
    xd = H - dd * D; z0 = s.P(dd, s.th(dd, fy + .05), -1)[1]; m = max(4, round(fy / .21)); rise = fy / m; run = .27; w = dw * .5 + .03
    for i in range(m):   # each step: a gold edge, a red carpet
        y = fy - rise * i; za = z0 - run * i + .04; X.box(acc('Jet'), xd - w, xd + w, za - run - .03, za, y - .06, y, M['step'], 1, True, True); X.box(acc('Jet'), xd - w + .1, xd + w - .1, za - run - .032, za, y - .01, y + .012, M['carpet'], 1, True, False)
    zf = z0 - run * m
    for g in (-1, 1):
        a, b = (xd + g * w, z0 + .02, fy), (xd + g * w, zf, .05); F('Jet', [(a[0], a[1], a[2] - .02), (b[0], b[1], b[2] + .02), (b[0], b[1], .0), (a[0], a[1], a[2] - .3)], 'step', (g, 0, 0)); F('Jet', [(a[0], a[1], a[2] - .02), (b[0], b[1], b[2] + .02), (b[0], b[1], .0), (a[0], a[1], a[2] - .3)], 'step', (-g, 0, 0))
        tube(acc('Jet'), [(a[0], a[1] - .05, a[2] + .92), (b[0], b[1] + .1, b[2] + .95), (b[0], b[1] - .12, b[2] + .85), (b[0], b[1] - .12, b[2])], .024, M['gold'], 8)
        for i in range(1, m, 2 if m < 12 else 3): t = i / m; tube(acc('Jet'), [(a[0], a[1] + (b[1] - a[1]) * t, a[2] * (1 - t)), (a[0], a[1] + (b[1] - a[1]) * t, a[2] * (1 - t) + .93)], .013, M['gold'], 6)
    X.box(acc('Jet'), xd - w + .1, xd + w - .1, zf - 3.2, zf, .0, .03, M['carpet'], 1, True, False); INFO[k]['foot'] = [round(xd, 2), round(float(zf) - .5, 2)]; INFO[k]['door'] = [round(xd, 2), round(float(z0), 2), round(fy, 2)]
    # ---- wings, tail, engines, wheels
    S = q['span'] / 2; up = lambda a, sd: (-sd * math.sin(a), math.cos(a))
    if not big:
        cr, ct, sw, xw, yw = (3.5, 1.25, 1.9, -.2, q['by'] + .22) if k == 'swift' else (7.4, 2.1, 6.6, 1.9, q['by'] + .32); th = .12
        for sd in (-1, 1):
            r0 = s.hw * .35; zt = S - .5 * (1 if k == 'swift' else 1.7); dy = .10 * (zt - r0) * .55; st = [(xw + (.9 if k == 'swift' else 1.9), sd * r0, yw - .05, cr * 1.35, .10, up(0, sd)), (xw, sd * s.hw * 1.12, yw, cr, th, up(.05, sd)), (xw - sw * .42, sd * (zt * .5), yw + dy * .45, cr * .60 + ct * .2, .105, up(.05, sd)), (xw - sw, sd * zt, yw + dy, ct, .09, up(.07, sd))]; loft(st, 'wing', cap=False)
            h = .85 if k == 'swift' else 1.9; e = st[-1]; g = .28 if k == 'swift' else .62; wl = [e, (e[0] - ct * .12, e[1] + sd * g * .55, e[2] + g * .14, ct * .93, .085, up(.45, sd)), (e[0] - ct * .28, e[1] + sd * g * .95, e[2] + g * .55, ct * .82, .08, up(1.0, sd)), (e[0] - ct * .75, e[1] + sd * g * 1.15, e[2] + h, ct * .42, .07, up(1.42, sd))]; loft(wl, 'accent')
            lamp = wl[1]; R('Jet', lamp[0] - .04, lamp[1], lamp[2] - .03, .16, .09, .07, 'red' if sd < 0 else 'green', .03, seg=1)
            # T-tail
            hT = q['by'] + D * (1.72 if k == 'swift' else 1.95); xT = -H + D * (.62 if k == 'swift' else .72); hs = S * (.36 if k == 'swift' else .34); c0 = 1.75 if k == 'swift' else 3.5
            loft([(xT + c0 * .55, 0, hT, c0, .10, (0, 1)), (xT + c0 * .55 - hs * .62, sd * hs, hT + .04, c0 * .45, .09, (0, 1))], 'fin')
            er, el = (.40, 2.0) if k == 'swift' else (.86, 4.6); ze = s.hw * .93 + er * 1.35; ye = q['by'] + D * .73; xe = -H + D * (3.15 if k == 'swift' else 3.25); engine(xe, sd * ze, ye, er, el)
            loft([(xe - el * .20, sd * s.hw * .55, ye - .02, el * .62, .09, (0, 1)), (xe - el * .22, sd * (ze - er * .95), ye, el * .56, .09, (0, 1))], 'body0', lead='chrome', cap=False)
            gear(xw - cr * .62, sd * (s.hw * (1.5 if k == 'swift' else 1.35)), yw + .02, .30 if k == 'swift' else .50, .16 if k == 'swift' else .30, 0 if k == 'swift' else 1)
        gear(H - D * 1.35, 0, q['by'] + .25, .22 if k == 'swift' else .36, .12 if k == 'swift' else .20, 1)
        # the fin with its long root in front
        xF = xT + c0 * .55; c1 = c0 * 1.55; yr = q['by'] + D * .90; fr = [(xF + (hT - yr) * 1.05 + c0 * .55, 0, yr - D * .06, c1 * 1.45, .06, (1, 0)), (xF + (hT - yr) * .80, 0, yr + D * .06, c1 * 1.10, .085, (1, 0)), (xF + .1, 0, hT + .02, c0 * .98, .09, (1, 0))]
        loft(fr, 'fin'); R('Jet', xF - c0 * .1, 0, hT - .06, c0 * 1.1, .24 if k == 'swift' else .42, .2 if k == 'swift' else .36, 'fin', .09); em = (xF + (hT - yr) * .42 - c1 * .36, yr + (hT - yr) * .50, (hT - yr) * .40)
    else:
        cr, ct, xw, yw = 14.5, 3.6, 8.6, q['by'] + 1.15; zt = S - 1.4; sw = 21.5
        for sd in (-1, 1):
            at = lambda t: (xw - sw * t, sd * (s.hw * .9 + (zt - s.hw * .9) * t), yw + 3.1 * t); c = lambda t: cr * (1 - t) ** 1.25 * .82 + cr * .18 * (1 - t) + ct * t
            st = [(xw + 2.6, sd * s.hw * .3, yw - .2, cr * 1.18, .10, up(0, sd))] + [(*at(t), c(t), .115 - .03 * t, up(.10, sd)) for t in (0, .2, .42, .7, 1)]; loft(st, 'wing', cap=False); e = st[-1]
            wl = [e, (e[0] - .45, e[1] + sd * .75, e[2] + .25, ct * .9, .085, up(.5, sd)), (e[0] - 1.1, e[1] + sd * 1.2, e[2] + .95, ct * .75, .08, up(1.05, sd)), (e[0] - 3.0, e[1] + sd * 1.45, e[2] + 3.3, ct * .36, .07, up(1.42, sd))]; loft(wl, 'accent'); R('Jet', e[0] - .5, e[1] + sd * .7, e[2] + .2, .35, .2, .16, 'red' if sd < 0 else 'green', .06, seg=1)
            for t, r, l in ((.27, 1.42, 5.8), (.58, 1.30, 5.4)):
                p = at(t); ex, ey = p[0] + l * .72, p[2] - r * 1.22; engine(ex, p[1], ey, r, l); loft([(ex - l * .22, p[1], ey + r * .95, l * .95, .07, (1, 0)), (p[0] + l * .10, p[1], p[2] - .02, l * .95, .06, (1, 0))], 'engine', cap=False)
            hs = 9.6; xT = -H + D * 1.55; yT = s.cy + D * .20; loft([(xT + 1.4, 0, yT, 7.0, .10, (0, 1)), (xT - 6.6, sd * hs, yT + 1.0, 2.6, .09, up(.08, sd))], 'fin')
            gear(xw - cr * .62, sd * s.hw * .95, yw, .62, .42, 1, 3); gear(xw - cr * .30, sd * s.hw * .42, q['by'] + .3, .62, .42, 1, 2)
        gear(H - D * 1.15, 0, q['by'] + .4, .56, .36, 1); yr = s.cy + D * .42; hT = s.cy + D * .5 + 10.6; xF = -H + 1.7
        loft([(xF + 16.8, 0, yr - .2, 15.5, .05, (1, 0)), (xF + 12.6, 0, yr + 1.1, 11.4, .08, (1, 0)), (xF + 4.0, 0, hT - .2, 5.0, .085, (1, 0)), (xF + 3.2, 0, hT, 4.0, .05, (1, 0))], 'fin'); em = (xF + 3.7, yr + (hT - yr) * .50, 3.8)
    x, y, e = em
    for sd in (-1, 1): z = sd * {'swift': .135, 'royal': .30, 'palace': .52}[k]; F('Jet', [(x + e / 2, z, y - e / 2), (x - e / 2, z, y - e / 2), (x - e / 2, z, y + e / 2), (x + e / 2, z, y + e / 2)], 'emblem', (0, sd, 0), [(0, 0), (1, 0), (1, 1), (0, 1)] if sd < 0 else [(1, 0), (0, 0), (0, 1), (1, 1)])
    R('Jet', -H + D * 1.6, 0, q['by'] + D * .995, .3, .12, .1, 'red', .04, seg=1); R('Jet', H - D * 1.5, 0, q['by'] - .05, .2, .12, .08, 'lamp', .03, seg=1); INFO[k]['H'] = round(hT, 2)
    X.finish(OUT, 'jet_' + k)
    if LOOK:
        f = L * 1.0; X.shot(os.path.join(OUT, 'look_%s_a.png' % k), (H * 1.15, -f * .85, D * 1.3), (-L * .02, 0, D * .85), 40); X.shot(os.path.join(OUT, 'look_%s_b.png' % k), (H + D * 1.4, -D * 1.75, q['by'] + D * .9), (H - D * 1.3, 0, q['by'] + D * .55), 32)


# ================================================================ the cabins
def inside(k):
    X.clear(); hw, top, LX = {'swift': (1.45, 2.22, 9.4), 'royal': (1.95, 2.42, 17.2), 'palace': (3.1, 2.75, 27.0)}[k]; N = [0]; XB = -LX; WY = (.72, 1.46); K = 'Cab'
    side = [(hw - .14, 0), (hw - .03, .36), (hw, .72)]; pt = lambda t: (hw - .03 - (hw * .62) * (1 - math.cos(t * math.pi / 2)), 1.46 + (top - .06 - 1.46) * math.sin(t * math.pi / 2)); roof = [pt(t) for t in (0, .25, .5, .75, 1)]
    def wall(x0, x1, win):
        for s in (-1, 1):
            for (a, b), m in ((side[0:2], 'leather'), (side[1:3], 'wall')): F(K, [(x0, s * a[0], a[1]), (x1, s * a[0], a[1]), (x1, s * b[0], b[1]), (x0, s * b[0], b[1])], m, (0, -s, 0), None, True)
            for a, b in zip(roof, roof[1:]): F(K, [(x0, s * a[0], a[1]), (x1, s * a[0], a[1]), (x1, s * b[0], b[1]), (x0, s * b[0], b[1])], 'wall', (0, -s, -.4), None, True)
            z = s * hw; c = (x0 + x1) / 2; hx = (x1 - x0) / 2; yc = (WY[0] + WY[1]) / 2; hy = (WY[1] - WY[0]) / 2; za = lambda y: s * (hw - .03 * (y - WY[0]) / (WY[1] - WY[0]))
            if not win: F(K, [(x0, za(WY[0]), WY[0]), (x1, za(WY[0]), WY[0]), (x1, za(WY[1]), WY[1]), (x0, za(WY[1]), WY[1])], 'wall', (0, -s, 0)); continue
            q = lambda v, p=.62: math.copysign(abs(v) ** p, v); n = 16; O, Q, I = [], [], []
            for i in range(n):
                t = 2 * math.pi * i / n; u, v = math.cos(t), math.sin(t); m = max(abs(u), abs(v)); O.append((c + hx * u / m, yc + hy * v / m)); Q.append((c + .295 * q(u), yc + .265 * q(v))); I.append((c + .25 * q(u), yc + .22 * q(v)))
            p = lambda a, d=0: (a[0], za(a[1]) + s * d, a[1])
            for i in range(n):
                j = (i + 1) % n; F(K, [p(O[i]), p(O[j]), p(Q[j]), p(Q[i])], 'wall', (0, -s, 0)); F(K, [p(Q[i], -.014), p(Q[j], -.014), p(I[j], .02), p(I[i], .02)], 'trim', (0, -s, 0), None, True); F(K, [p(I[i], .02), p(I[j], .02), p(I[j], .13), p(I[i], .13)], 'wall', (c - I[i][0], 0, yc - I[i][1]))
        ys = [(-1, 0)]; za, zb = roof[-1][0], roof[-1][1]; F(K, [(x0, -za, zb), (x1, -za, zb), (x1, za, zb), (x0, za, zb)], 'wall', (0, 0, -1))
        for s in (-1, 1):   # warm light along the ceiling's edge, a gold line, the lit ledge over the windows
            F(K, [(x0, s * za, zb - .012), (x1, s * za, zb - .012), (x1, s * (za - .05), zb - .012), (x0, s * (za - .05), zb - .012)], 'mood', (0, 0, -1)); B(K, x0, x1, s * (za - .055), s * (za - .075), zb - .025, zb - .005, 'trim'); B(K, x0, x1, s * (hw - .04), s * (hw - .10), 1.50, 1.53, 'trim'); F(K, [(x0, s * (hw - .05), 1.54), (x1, s * (hw - .05), 1.54), (x1, s * (hw - .10), 1.545), (x0, s * (hw - .10), 1.545)], 'mood', (0, 0, 1))
            B(K, x0, x1, s * (hw - .055), s * (hw - .07), .37, .39, 'trim')
        for i in range(int((x1 - x0) * za * 14)): x, z = x0 + X.RND.random() * (x1 - x0), (X.RND.random() * 2 - 1) * (za - .12); r = .006 + .006 * X.RND.random(); F(K, [(x - r, z - r, zb - .004), (x + r, z - r, zb - .004), (x + r, z + r, zb - .004), (x - r, z + r, zb - .004)], 'spark', (0, 0, -1))
    def cross(x, a, b, h=2.02, m='wood'):   # a wall across with a gold-framed doorway
        for (p, q) in ((-hw - .05, a), (b, hw + .05)):
            z = p
            while z < q - .01: zb = min(q, z + .6); B(K, x - .035, x + .035, z, zb, 0, top, m, 1.2); z = zb
        B(K, x - .035, x + .035, a, b, h, top, m)
        for z in (a, b): B(K, x - .045, x + .045, z - .025, z + .025, 0, h, 'trim')
        B(K, x - .045, x + .045, a, b, h - .025, h + .025, 'trim')
    def screen(x, z, y, w, h, face): d = 1 if face == '+x' else -1; B(K, x, x + d * .03, z - w / 2 - .03, z + w / 2 + .03, y - .03, y + h + .03, 'trim'); F(K, [(x + d * .035, z - w / 2, y), (x + d * .035, z + w / 2, y), (x + d * .035, z + w / 2, y + h), (x + d * .035, z - w / 2, y + h)], 'screen', (d, 0, 0), [(1, 0), (0, 0), (0, 1), (1, 1)] if d > 0 else [(0, 0), (1, 0), (1, 1), (0, 1)])
    # ---- shell and floor
    st = .8; x = 0.0; doors = 2.2
    while x > XB + .01: xb = max(XB, x - st); wall(xb, x, x < -doors + .05 and xb > XB + (.1 if k == 'swift' else .5) and x - xb > .7); x = xb
    F(K, [(-doors, -hw, 0), (0, -hw, 0), (0, hw, 0), (-doors, hw, 0)], 'stone', UPV); x = -doors
    while x > XB + .01: xb = max(XB, x - 2); F(K, [(xb, -hw, 0), (x, -hw, 0), (x, hw, 0), (xb, hw, 0)], 'carpet2', UPV, [(xb, -hw), (x, -hw), (x, hw), (xb, hw)]); x = xb
    for s in (-1, 1): B(K, XB, -doors, s * (hw - .16), s * (hw - .19), 0, .035, 'trim'); B(K, XB, -doors, s * (hw - .19), s * (hw - .195), .005, .025, 'mood')
    for z in (-hw, ): pass
    B(K, -.08, 0, -hw - .05, hw + .05, 0, top, 'wood', 1.2); B(K, XB, XB + .08, -hw - .05, hw + .05, 0, top, 'wood', 1.2)
    B(K, -.11, -.08, -.42, .42, 0, 1.98, 'leather'); B(K, -.12, -.10, -.45, .45, 1.98, 2.02, 'trim'); B(K, -.15, -.11, .27, .32, .95, 1.12, 'trim'); text('COCKPIT', -.125, 1.6, 0, .09, 'trim', 'W')
    # the way in: left side, the open door with daylight, the stairs' gold rails
    B(K, -1.75, -.75, -hw + .06, -hw + .02, .02, 2.0, 'day'); [B(K, x - .04, x + .04, -hw + .16, -hw - .02, 0, 2.05, 'trim') for x in (-1.79, -.71)]; B(K, -1.83, -.67, -hw + .16, -hw - .02, 2.0, 2.08, 'trim')
    # the kitchen on the right: polished stone, gold taps, a coffee machine
    B(K, -doors + .1, -.12, hw - .58, hw - .08, 0, .92, 'wood', 1.2); B(K, -doors + .08, -.12, hw - .62, hw - .04, .92, .96, 'stone'); [B(K, -.25 - i * .48, -.65 - i * .48, hw - .60, hw - .58, .10, .84, 'leather') for i in range(4)]; [B(K, -.42 - i * .48, -.48 - i * .48, hw - .62, hw - .60, .72, .76, 'trim') for i in range(4)]
    R(K, -.5, hw - .32, .96, .32, .30, .36, 'dark', .03); B(K, -.6, -.4, hw - .49, hw - .47, 1.12, 1.2, 'lamp'); X.vase(K, -1.1, hw - .33, .96, .3); [X.glass(K, -1.5 - i * .1, hw - .34 + (i % 2) * .09, .96) for i in range(4)]
    names = N; low = hw > 1.6
    if k == 'swift':
        cross(-doors, -.42, .42)
        for x, y in ((-3.05, math.pi), (-4.75, 0)):
            for s in (-1, 1): X.chair(K, x, s * (hw - .47), y, name='seat_%d' % N[0]); N[0] += 1
        for s in (-1, 1): X.table(K, -3.9, s * (hw - .42), .62, .50, .66); X.vase(K, -3.9, s * (hw - .22), .66, .16, 'red'); X.glass(K, -3.75, s * (hw - .5), .66); X.glass(K, -4.05, s * (hw - .42), .66)
        X.sofa(K, -6.6, hw - .52, math.pi / 2, 3, .64, names=N); B(K, -5.85, -7.35, -hw + .08, -hw + .50, 0, .62, 'wood', 1.2); B(K, -5.83, -7.37, -hw + .06, -hw + .52, .62, .66, 'stone'); X.bottle(K, -6.2, -hw + .3, .66); X.bottle(K, -6.35, -hw + .25, .66, 'amber'); [X.glass(K, -6.6 - i * .12, -hw + .3, .66) for i in range(3)]; X.vase(K, -7.1, -hw + .28, .66, .3)
        cross(-7.9, -.38, .38); R(K, -8.9, 0, 0, .55, .46, .46, 'stone', .08); R(K, -8.9, 0, .46, .5, .42, .05, 'leather', .02); B(K, -8.0, -8.7, hw - .55, hw - .06, 0, .84, 'wood', 1.2); B(K, -7.98, -8.72, hw - .58, hw - .04, .84, .88, 'stone'); C(K, -8.35, hw - .3, .88, .93, .17, .19, 'trim', 18); B(K, -8.0, -8.7, hw - .07, hw - .05, 1.1, 1.5, 'mirror'); screen(-7.86, .95, 1.25, .62, .38, '+x'); mark('bar', -6.6, -hw + .95, face='+y')
    elif k == 'royal':
        cross(-doors, -.45, .45)
        for x, y in ((-3.1, math.pi), (-4.95, 0)):
            for s in (-1, 1): X.chair(K, x, s * (hw - .56), y, w=.74, name='seat_%d' % N[0]); N[0] += 1
        for s in (-1, 1): X.table(K, -4.02, s * (hw - .52), .74, .66, .66); X.vase(K, -4.02, s * (hw - .28), .66, .18); X.glass(K, -3.85, s * (hw - .62), .66); X.glass(K, -4.2, s * (hw - .55), .66)
        X.sofa(K, -7.35, hw - .55, math.pi / 2, 4, .68, names=N); X.table(K, -7.35, .42, 1.1, .42, .42, 'stone'); X.vase(K, -7.35, .42, .42, .2); B(K, -6.0, -8.7, -hw + .08, -hw + .5, 0, .60, 'wood', 1.2); B(K, -5.98, -8.72, -hw + .06, -hw + .53, .60, .64, 'stone')
        B(K, -6.35, -8.35, -hw + .13, -hw + .16, .74, 1.46, 'trim'); F(K, [(-6.4, -hw + .165, .78), (-8.3, -hw + .165, .78), (-8.3, -hw + .165, 1.42), (-6.4, -hw + .165, 1.42)], 'screen', (0, 1, 0), [(0, 0), (1, 0), (1, 1), (0, 1)][::1]); X.bottle(K, -8.55, -hw + .32, .64); X.bottle(K, -6.12, -hw + .32, .64, 'amber')
        cross(-9.3, -.45, .45); B(K, -9.4, -11.6, -hw + .1, -hw + .62, 0, 1.0, 'wood', 1.2); B(K, -9.38, -11.62, -hw + .08, -hw + .70, 1.0, 1.05, 'stone'); [B(K, -9.5 - i * .28, -9.52 - i * .28, -hw + .62, -hw + .635, .08, .95, 'trim') for i in range(8)]; B(K, -9.4, -11.6, -hw + .62, -hw + .64, .95, .98, 'lamp')
        for i in range(12): X.bottle(K, -9.55 - i * .16, -hw + .22, 1.05, ['amber', 'bottle', 'crystal', 'red'][i % 4], .28 + .05 * (i % 3))
        for i in range(5): X.glass(K, -9.75 - i * .36, -hw + .52, 1.05, 'wine' if i % 2 else 'flute')
        for i in range(2): X.chair(K, -10.05 - i * 1.05, hw - .52, math.pi / 2, name='seat_%d' % N[0]); N[0] += 1
        mark('bar', -10.5, -hw + 1.05, face='+y'); cross(-12.0, -.42, .42); X.bed(K, -14.55, 0, 1.7, 2.1, 0); [(R(K, -15.4, s * (hw - .42), 0, .46, .5, .5, 'wood', .03), C(K, -15.4, s * (hw - .42), .5, .72, .02, .02, 'trim', 8), C(K, -15.4, s * (hw - .42), .70, .92, .13, .08, 'lamp', 16)) for s in (-1, 1)]
        mark('bed', -13.15, 1.25, face='-x'); mark('lie', -14.6, 0, .56, yaw=math.pi / 2); screen(-12.05, 1.22, 1.05, .9, .54, '-x'); B(K, -16.0, -15.94, -hw - .02, hw + .02, 0, top, 'wood', 1.2); R(K, -15.98, 0, 1.46, .1, 1.5, .5, 'trim', .03); R(K, -15.92, 0, 1.5, .06, 1.42, .42, 'mirror', .02)
    else:
        cross(-doors, -.6, .6, 2.15); text('OBA', -2.26, 2.42, 0, .22, 'trim', 'W'); text('OBA', -2.155, 2.42, 0, .22, 'trim', 'E')
        for s in (-1, 1):   # the grand lounge: sofas round a stone table, armchairs, under a chandelier
            X.sofa(K, -5.2, s * (hw - .56), s * math.pi / 2, 4, .72, names=N)
            X.chair(K, -3.05, s * 1.0, math.pi, w=.8, name='seat_%d' % N[0]); N[0] += 1; X.chair(K, -7.35, s * 1.15, 0, w=.8, name='seat_%d' % N[0]); N[0] += 1
            [(R(K, x, s * (hw - .5), 0, .5, .5, .52, 'wood', .03), C(K, x, s * (hw - .5), .52, .74, .025, .025, 'trim', 8), C(K, x, s * (hw - .5), .72, 1.0, .17, .10, 'lamp', 18)) for x in (-3.25, -7.15)]
        X.table(K, -5.2, 0, 1.5, .8, .42, 'stone', legs=2); X.vase(K, -5.2, 0, .42, .34); [X.glass(K, -4.75 - i * .9, .2 - .4 * i, .42) for i in range(2)]; X.chandelier(K, -5.2, 0, top - .34, .55, 3)
        cross(-8.2, -.6, .6, 2.15); X.bar(K, -12.2, -8.7, -hw + 1.25, -hw + .75, 1.05, 1); X.shelf(K, -12.2, -8.7, -hw + .12, 1, .95, 3, .36, .20); mark('barman', -10.4, -hw + .52, face='+y', yaw=0.0); mark('bar', -10.4, -hw + 1.85, face='+y')
        for i in range(4): x = -9.1 - i * .85; C(K, x, -hw + 1.68, 0, .03, .2, .18, 'trim', 16); C(K, x, -hw + 1.68, .03, .66, .03, .03, 'trim', 8); R(K, x, -hw + 1.68, .66, .36, .36, .10, 'leather', .045); X.glass(K, x + .3, -hw + 1.15, 1.05, 'wine' if i % 2 else 'flute')
        for i in range(3): X.chair(K, -9.2 - i * 1.25, hw - .55, math.pi / 2, w=.74, name='seat_%d' % N[0]); N[0] += 1
        cross(-12.9, -.6, .6, 2.15); X.table(K, -15.4, .95, 3.4, 1.15, .75, legs=2); X.vase(K, -15.4, .95, .75, .36); X.chandelier(K, -15.4, .95, top - .3, .42, 2)   # dining for eight
        for i in range(4):
            for s in (-1, 1): x = -14.05 - i * .9; X.chair(K, x, .95 + s * .93, -s * math.pi / 2 if s < 0 else math.pi / 2, w=.62, name='seat_%d' % N[0], low=True); N[0] += 1; C(K, x, .95 + s * .36, .75, .762, .13, .13, 'linen', 20); C(K, x, .95 + s * .36, .762, .768, .09, .09, 'trim', 20); X.glass(K, x + .2, .95 + s * .22, .75, 'wine')
        screen(-12.94, -1.7, 1.0, 1.5, .85, '-x'); cross(-18.0, -1.75, -.75, 2.1); text('MASTER SUITE', -17.955, 1.75, 1.2, .16, 'trim', 'E')
        X.bed(K, -21.6, .55, 2.2, 2.2, 0); [(R(K, -22.45, z, 0, .5, .55, .55, 'wood', .03), C(K, -22.45, z, .55, .78, .025, .025, 'trim', 8), C(K, -22.45, z, .76, 1.04, .16, .10, 'lamp', 18)) for z in (-1.1, 2.2)]; mark('bed', -20.0, -1.15, face='-x'); mark('lie', -21.65, .55, .56, yaw=math.pi / 2)
        screen(-18.05, 1.35, 1.0, 1.7, .95, '-x'); X.chandelier(K, -20.4, .3, top - .32, .4, 2); cross(-23.1, -2.3, -1.4, 2.1); R(K, -25.2, 1.4, 0, 1.9, 1.15, .62, 'stone', .16); R(K, -25.2, 1.4, .54, 1.55, .82, .09, 'water', .03); tube(acc(K), [(-26.0, 1.4, .6), (-26.0, 1.4, .92), (-25.75, 1.4, .95), (-25.75, 1.4, .84)], .02, M['trim'], 8)   # the gold bathroom
        B(K, -26.85, -26.35, -2.6, -.4, 0, .84, 'wood', 1.2); B(K, -26.9, -26.3, -2.62, -.38, .84, .89, 'stone'); [C(K, -26.6, z, .89, .95, .2, .22, 'trim', 20) for z in (-2.0, -1.0)]; B(K, -26.9, -26.88, -2.5, -.5, 1.05, 1.9, 'mirror'); text('BATH', -23.055, 2.3, -1.85, .12, 'trim', 'E')
    mark('spawn', -1.25, -.35, face='-x'); mark('exit', -1.25, -hw + .55, face='-y'); mark('crew', -1.75 if k != 'palace' else -1.8, .55 if k == 'swift' else .85, face='-y', yaw=math.pi); INFO.setdefault(k, {})['cab'] = [hw, top, LX]
    X.finish(OUT, 'int_jet_' + k)
    if LOOK:
        li = [(-1.2 - i * 2.4, 0, top - .35, 45) for i in range(int(LX / 2.4))]; X.shot(os.path.join(OUT, 'look_in_%s_a.png' % k), (-2.5, -.2, 1.55), (-8, .15, .95), 18, amb=.6, lights=li, sun=.5)
        if k != 'swift': X.shot(os.path.join(OUT, 'look_in_%s_b.png' % k), (-12.3 if k == 'royal' else -18.4, -.1 if k == 'royal' else -1.2, 1.6), (-16, 0, .8) if k == 'royal' else (-23, .6, .7), 18, amb=.6, lights=li, sun=.5); X.shot(os.path.join(OUT, 'look_in_%s_c.png' % k), (-8.3, .5, 1.6), (-13, -.6, .9), 18, amb=.6, lights=li, sun=.5)


UPV = (0, 0, 1)
def mats(pre):
    M.clear(); mk = lambda n, c, r=.5, me=0.0, **kw: M.__setitem__(n, material(pre + n[0].upper() + n[1:], color=c, rough=r, metal=me, **kw))
    if pre == 'JT_':
        for n, c, r, me in (('body', (.96, .96, .95), .2, 0), ('body0', (.96, .96, .95), .2, 0), ('fin', (.05, .06, .08), .2, 0), ('engine', (.05, .06, .08), .2, 0), ('accent', (.83, .65, .18), .2, .8), ('wing', (.82, .83, .85), .3, .2), ('name', (.8, .6, .2), .2, .5), ('emblem', (.8, .6, .2), .2, .5), ('chrome', (.86, .87, .89), .1, 1), ('metal', (.35, .34, .34), .35, 1), ('alu', (.7, .71, .73), .35, .8), ('step', (.80, .81, .83), .3, .8), ('gold', (.86, .66, .24), .18, 1), ('dark', (.03, .03, .04), .4, 0), ('glass', (.02, .03, .045), .05, .3), ('fan', (.45, .46, .5), .3, 1), ('tyre', (.03, .03, .03), .9, 0), ('carpet', (.55, .02, .03), .95, 0)): mk(n, c, r, me)
        for n, c, k in (('cabin', (1, .80, .5), 1.0), ('red', (1, .08, .05), 1.2), ('green', (.05, 1, .3), 1.2), ('lamp', (1, 1, .95), 1.5)): mk(n, c, emit=c); glow(M[n], k)
        return
    M['leather'] = material('JI_Leather', X.tex('brown_leather_diff.jpg', 8, (.93, .87, .77), .35, 'ji_leather') if os.path.exists(os.path.join(AR.TEXSRC, 'brown_leather_diff.jpg')) else None, color=(.93, .87, .77), rough=.42); M['wood'] = material('JI_Wood', X.tex('dark_wood_diff.jpg', 8, (.42, .24, .13), .9, 'ji_wood'), rough=.16); M['carpet2'] = material('JI_Carpet', X.tex('dirty_carpet_diff.jpg', 8, (.72, .64, .52), .5, 'ji_carpet'), rough=.98); M['stone'] = material('JI_Stone', X.marble('ji_stone', (.93, .91, .87), (.72, .56, .30), 31), rough=.08)
    for n, c, r, me in (('wall', (.95, .92, .86), .5, 0), ('trim', (.86, .66, .26), .2, 1), ('gold', (.86, .66, .26), .2, 1), ('pillow', (.98, .96, .92), .8, 0), ('linen', (.98, .97, .95), .85, 0), ('cushion', (.60, .45, .22), .7, 0), ('carpetlux', (.72, .55, .26), .8, 0), ('dark', (.05, .05, .06), .3, .2), ('crystal', (.93, .96, 1), .05, .1), ('drink', (.95, .82, .42), .1, 0), ('wine', (.4, .02, .05), .1, 0), ('bottle', (.04, .16, .08), .1, 0), ('amber', (.55, .25, .05), .1, 0), ('red', (.62, .04, .08), .5, 0), ('mirror', (.85, .88, .92), .04, 1), ('water', (.55, .80, .88), .03, 0)): mk(n, c, r, me)
    for n, c, k in (('lamp', (1, .88, .68), 1.5), ('mood', (1, .74, .40), 1.3), ('spark', (1, .95, .85), 2.2), ('day', (.80, .90, 1), 1.1)): mk(n, c, emit=c); glow(M[n], k)
    h, w = 256, 420; a = np.zeros((h, w, 3)); a[:] = (.02, .06, .13); yy, xx = np.mgrid[0:h, 0:w]; a[((xx - 130) ** 2 / 9500 + (yy - 120) ** 2 / 6500) < 1] = (.10, .30, .20); a[((xx - 330) ** 2 / 3200 + (yy - 165) ** 2 / 3600) < 1] = (.10, .30, .20); a[(xx % 60 == 0) | (yy % 60 == 0)] += .035
    for i in range(700): t = i / 699; x = int(90 + 270 * t); y = int(100 + 190 * t * (1 - t) + 50 * t); a[y - 2:y + 2, x - 1:x + 2] = (.95, .75, .25)
    M['screen'] = material('JI_Screen', AR.save_img(a, 'ji_screen'), rough=.15)


K = [k for k in J if not ONLY or k in ONLY]
mats('JT_'); [outside(k) for k in K]
mats('JI_'); [inside(k) for k in K]
json.dump(INFO, open(os.path.join(OUT, 'jets.json'), 'w'), separators=(',', ':')); print('INFO', INFO)
