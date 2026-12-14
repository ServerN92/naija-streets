"""Refine a fitted head (CC topology): a narrower mouth, a slimmer nose, no swelling under the eyes.
python3 face_refine.py wrap_in.npz head.npy out.npy [mouth=.13] [nose=.10] [undereye=1]"""
import sys, numpy as np, scipy.sparse as sp
a = np.load(sys.argv[1]); F = a['F']; Y = np.load(sys.argv[2]).astype(float); out = sys.argv[3]
opt = dict(mouth=.13, nose=.10, undereye=1.0, tipz=0.0, nosesize=0.0, lips=0.0, jaw=0.0, ears=0.0)
for kv in sys.argv[4:]: k, v = kv.split('='); opt[k] = float(v)
g = lambda d, s: np.exp(-(d / s) ** 2)
def sm(v, lo, hi): t = np.clip((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
n = len(Y); I = np.r_[F[:, 0], F[:, 1], F[:, 2]]; J = np.r_[F[:, 1], F[:, 2], F[:, 0]]
A = sp.coo_matrix((np.ones(2 * len(I)), (np.r_[I, J], np.r_[J, I])), (n, n)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
c = (np.abs(Y[:, 0]) < .005) & (Y[:, 2] > 1.43) & (Y[:, 2] < 1.5); tip = Y[c][np.argmin(Y[c][:, 1])]
x, y, z = Y[:, 0], Y[:, 1], Y[:, 2]
front = sm(-(y - tip[1]), -0.055, -0.03)
# mouth: pull the corners in toward the centre line (lips keep their height and fullness)
mz = tip[2] - .036
wm = g(z - mz, .017) * front * g(x, .05)
Y[:, 0] = x * (1 - opt['mouth'] * wm)
# nose: slimmer wings and tip, a little less flare
wn = g(z - (tip[2] - .006), .012) * g(x, .028) * front
Y[:, 0] *= (1 - opt['nose'] * wn)
Y[:, 1] += .0012 * opt['nose'] / .1 * wn * sm(np.abs(x), .008, .02)            # wings sit back a touch
# under the eyes: smooth the bags flat and set them back slightly
X0 = Y.copy()
for ex in (-.029, .029):
    wu = g(x - ex, .02) * g(z - 1.482, .010) * (y < -.03) * opt['undereye']
    for _ in range(25):
        L = np.asarray(A @ Y) / deg[:, None] - Y
        Y += .5 * wu[:, None] * L
    Y[:, 1] += .0018 * wu
x, y, z = Y[:, 0], Y[:, 1], Y[:, 2]
# smaller nose overall: the nose pulled toward its own root (bridge stays)
if opt['nosesize']:
    nc = tip + [0, .018, -.006]                                   # middle of the lower nose
    wn2 = g(np.linalg.norm((Y - nc) * [1, .9, 1.1], axis=1), .026) * front
    Y += (nc - Y) * (opt['nosesize'] * wn2)[:, None]               # the whole lower nose a little smaller, same shape
# thinner lips: less forward, a little less tall (toward the mouth line)
if opt['lips']:
    wl = g(z - mz, .010) * g(x, .026) * front
    Y[:, 1] += .004 * opt['lips'] * wl; Y[:, 2] -= (z - mz) * .25 * opt['lips'] * wl
# sharper jaw: the soft flesh under the jaw line taken in, the angle kept
if opt['jaw']:
    for s_ in (1, -1):
        wj = g(np.linalg.norm((Y - [.052 * s_, tip[1] + .075, tip[2] - .072]) * [1, 1, 1.4], axis=1), .028)
        Y[:, 0] -= s_ * .004 * opt['jaw'] * wj; Y[:, 2] += .0025 * opt['jaw'] * wj
    wc = g(np.linalg.norm(Y - [0, tip[1] + .03, tip[2] - .085], axis=1), .025)
    Y[:, 1] -= .002 * opt['jaw'] * wc                                               # a touch more chin
# ears: the clean base ears, placed by a similarity fitted on the skin ring around each ear
if opt['ears']:
    V0 = a['V']
    for s_ in (1, -1):
        e = (V0[:, 0] * s_ > .062) & (V0[:, 2] > 1.43) & (V0[:, 2] < 1.53) & (V0[:, 1] > -.035) & (V0[:, 1] < .04)
        ring = (V0[:, 0] * s_ > .05) & (V0[:, 0] * s_ < .068) & (V0[:, 2] > 1.42) & (V0[:, 2] < 1.55) & (V0[:, 1] > -.04) & (V0[:, 1] < .05) & ~e
        Pm, Qm = V0[ring], Y[ring]; mp, mq = Pm.mean(0), Qm.mean(0)
        U_, S_, Vt = np.linalg.svd((Qm - mq).T @ (Pm - mp)); Dg = np.eye(3); Dg[2, 2] = np.sign(np.linalg.det(U_ @ Vt)); Rr = U_ @ Dg @ Vt
        sc = (S_ * np.diag(Dg)).sum() / ((Pm - mp) ** 2).sum()
        T = (V0 - mp) @ Rr.T * sc + mq
        d = np.where(e, 1., 0.)
        for _ in range(4): d = np.maximum(d, np.asarray(A @ d).ravel() / deg * .8)
        Y = Y + (d * opt['ears'])[:, None] * (T - Y)
# mouth corners: the narrowing bunches the skin there; let it settle
for s_ in (1, -1):
    wc2 = g(np.linalg.norm((Y - [.034 * s_, tip[1] + .022, mz + .002]) * [1, .7, 1], axis=1), .016) * front * opt.get('corners', 1.)
    for _ in range(30): Y += .5 * wc2[:, None] * (np.asarray(A @ Y) / deg[:, None] - Y)
print('tip', tip.round(3), 'mouth z', round(mz, 3), 'moved max mm', round(float(np.abs(Y - np.load(sys.argv[2])).max() * 1000), 2))
np.save(out, Y.astype(np.float32))
