"""A man's lower body on the fitted man (man_body.npz from male_wrap.py): no hip flare, a flatter, higher bum,
straight parallel legs with knees apart, slightly fuller calves. Works in the woman's scale (undo the man's scale,
shape, scale back), so the same numbers as figure.py apply.
python3 man_lower.py in.npz out.npz"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from figure import figure
m = dict(np.load(sys.argv[1])); o = m['origin']; s = float(m['scale'])
g = lambda d, w: np.exp(-(d / w) ** 2)
def sm(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
for k in ('RP_Body', 'RP_Leg'):
    Q = (m[k].astype(float) - o) / s + o
    Q = figure(Q, bust=0, waist=0, hips=-.085, bum=-.035)
    x, y, z = Q[:, 0], Q[:, 1], Q[:, 2]
    Q[:, 0] -= np.sign(x) * .012 * g(z - .80, .07) * sm(np.abs(x), .05, .12)                  # straight outer hip line
    Q[:, 1] -= .010 * g(z - .80, .05) * sm(y, .04, .10) * (1 - sm(np.abs(x), .12, .16))      # a man's glutes
    x, y, z = Q[:, 0], Q[:, 1], Q[:, 2]
    Q[:, 0] += np.sign(x) * .011 * g(z - .42, .16) * (np.abs(x) > .005) * (z < .76)          # knees apart, legs parallel
    for sd in (1, -1):
        c = np.array([.085 * sd, .03]); r = Q[:, :2] - c
        wc = g(z - .30, .08) * (np.sign(x) == sd) * (np.linalg.norm(r, axis=1) < .08)
        Q[:, :2] += r * (.08 * wc)[:, None]                                                    # fuller calves
    m[k] = ((Q - o) * s + o).astype(np.float32)
np.savez(sys.argv[2], **m); print('man lower body done')
