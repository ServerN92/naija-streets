"""After articulated_wrap: the scan's shorts leave bulk on the thighs and a step at the hem. Smooth the legs and
hips (seams to the body kept), take a little bulk off the thighs and bum. Works in the CC (unscaled) frame.
python3 legs_clean.py in.npz faces.npz out.npz [bulk=.05] [it=50]"""
import sys, numpy as np, scipy.sparse as sp
from scipy.spatial import cKDTree
m = dict(np.load(sys.argv[1])); fz = np.load(sys.argv[2]); OUT = sys.argv[3]
opt = dict(bulk=.05, it=50, bum=.012)
for kv in sys.argv[4:]: k, v = kv.split('='); opt[k] = float(v)
o = m['origin']; s = float(m['scale']); g = lambda d, w: np.exp(-(d / w) ** 2)
def sm(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
NAMES = ('RP_Body', 'RP_Arm', 'RP_Leg', 'RP_Nails'); off = {}; k0 = 0; Ps = []; Fs = []
for n in NAMES: off[n] = k0; X = (m[n].astype(float) - o) / s + o; Ps.append(X); Fs.append(fz[n + '_F'] + k0); k0 += len(X)
P = np.vstack(Ps); F = np.vstack(Fs); N = len(P)
pairs = cKDTree(P).query_pairs(1e-5, output_type='ndarray')
I = np.r_[F[:, 0], F[:, 1], F[:, 2], pairs[:, 0]]; J = np.r_[F[:, 1], F[:, 2], F[:, 0], pairs[:, 1]]
A = sp.coo_matrix((np.ones(2 * len(I)), (np.r_[I, J], np.r_[J, I])), (N, N)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
x, y, z = P[:, 0], P[:, 1], P[:, 2]
legs = np.zeros(N, bool); legs[off['RP_Leg']:off['RP_Leg'] + len(m['RP_Leg'])] = True; legs |= (np.arange(N) < off['RP_Arm']) & (z < .95)
w = legs * sm(z, .18, .26) * (1 - sm(z, .95, 1.0))            # ankles and above, up to the waist
for _ in range(int(opt['it'])):                     # Taubin smoothing: removes the bumps, keeps the volume
    for f_ in (.5, -.53):
        P = P + f_ * w[:, None] * (np.asarray(A @ P) / deg[:, None] - P)
    mm = (P[pairs[:, 0]] + P[pairs[:, 1]]) / 2; P[pairs[:, 0]] = mm; P[pairs[:, 1]] = mm
x, y, z = P[:, 0], P[:, 1], P[:, 2]
for sd in (1, -1):                                              # thighs: a little slimmer around each leg's own line
    c = np.array([.085 * sd, .01]); r = P[:, :2] - c
    wt = legs * (np.sign(x) == sd) * g(z - .66, .14) * (1 - sm(z, .86, .92))
    P[:, :2] -= r * (opt['bulk'] * wt)[:, None]
P[:, 1] -= opt['bum'] * g(z - .82, .06) * sm(y, .04, .1)                                      # bum: shorts bulk off
for n in NAMES: m[n] = ((P[off[n]:off[n] + len(m[n])] - o) * s + o).astype(np.float32)
np.savez(OUT, **m); print('legs cleaned')
