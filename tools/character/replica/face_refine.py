"""Refine a fitted head (CC topology): a narrower mouth, a slimmer nose, no swelling under the eyes.
python3 face_refine.py wrap_in.npz head.npy out.npy [mouth=.13] [nose=.10] [undereye=1]"""
import sys, numpy as np, scipy.sparse as sp
a = np.load(sys.argv[1]); F = a['F']; Y = np.load(sys.argv[2]).astype(float); out = sys.argv[3]
opt = dict(mouth=.13, nose=.10, undereye=1.0, tipz=0.0)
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
wm = g(z - mz, .013) * front * (1 - sm(np.abs(x), .045, .06))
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
print('tip', tip.round(3), 'mouth z', round(mz, 3), 'moved max mm', round(float(np.abs(Y - np.load(sys.argv[2])).max() * 1000), 2))
np.save(out, Y.astype(np.float32))
