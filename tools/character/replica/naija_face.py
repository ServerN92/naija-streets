"""Make a fitted CC head read West African (Nigerian): the scan's mouth replaced by the clean CC lips (as Carla), fuller;
a broader nose with wider, rounder wings and a softer, lower bridge; slightly fuller cheeks. All smooth fields on the
CC head (same topology as Carla's), metres, Blender axes (front = -y).
python3 naija_face.py wrap_in.npz D.npy mouthmask.npy out.npy [nose=1.0] [lips=1.0] [bridge=1.0]"""
import sys, numpy as np
from scipy.spatial import cKDTree
a = np.load(sys.argv[1]); V0, F = a['V'], a['F']; X = V0 + np.load(sys.argv[2]); M = np.load(sys.argv[3]); out = sys.argv[4]
opt = dict(nose=1.0, lips=1.0, bridge=1.0, mouth_s=1.0)
for kv in sys.argv[5:]: k, v = kv.split('='); opt[k] = float(v)
def sm(v, a_, b_): t = np.clip((v - a_) / (b_ - a_), 0, 1); return t * t * (3 - 2 * t)
g = lambda d, s: np.exp(-(d / s) ** 2)
n = len(X); I = np.r_[F[:, 0], F[:, 1], F[:, 2]]; J = np.r_[F[:, 1], F[:, 2], F[:, 0]]
import scipy.sparse as sp
A = sp.coo_matrix((np.ones(2 * len(I)), (np.r_[I, J], np.r_[J, I])), (n, n)).tocsr()

# 0. the scan's beard and stubble leave lumps on the jaw, round the mouth and under the eyes: smooth the fit's
#    displacement there (the shape stays, the bumps go)
Dsp = X - V0; deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
c0 = (np.abs(X[:, 0]) < .006) & (X[:, 2] > 1.43) & (X[:, 2] < 1.49); tip0 = X[c0][np.argmin(X[c0][:, 1])]
eyes = a['eyes'][:, :3]
low = (1 - sm(X[:, 2], tip0[2] - .005, tip0[2] + .01)) * sm(X[:, 2], 1.34, 1.37) * (1 - sm(X[:, 1], tip0[1] + .09, tip0[1] + .12))
eye = np.max([g(np.linalg.norm(X - e - [0, -.004, -.012], axis=1), .022) for e in eyes], 0)
ws = np.clip(np.maximum(low, eye) * (1 - .7 * g(X[:, 0], .012) * (X[:, 2] > tip0[2] - .015)), 0, 1)   # keep the nose itself
for _ in range(int(opt.get('smooth', 25))):
    Dsp = Dsp + .6 * ws[:, None] * (np.asarray(A @ Dsp) / deg[:, None] - Dsp)
X = V0 + Dsp

# 1. the mouth: the clean CC lips, placed by a similarity fitted on a ring of skin round the mouth
ring = M.copy()
for _ in range(4): ring = ring | (A @ ring.astype(float) > 0)
ring = ring & ~M & (V0[:, 1] < -0.04)
P, Q = V0[ring], X[ring]; mp, mq = P.mean(0), Q.mean(0)
U, S, Vt = np.linalg.svd((Q - mq).T @ (P - mp)); D = np.eye(3); D[2, 2] = np.sign(np.linalg.det(U @ Vt)); R = U @ D @ Vt
s = (S * np.diag(D)).sum() / ((P - mp) ** 2).sum() * opt['mouth_s']
T = (V0 - mp) @ R.T * s + mq
# weight: 1 deep in the mouth, falling to 0 over the outer rings of the region (no step where the old face starts)
k = np.zeros(n); cur = ~M
for r in range(1, 7):
    cur = cur | (A @ cur.astype(float) > 0); k[M & ~cur] = r
k[M & (k == 0)] = 0; w = np.where(M, sm(k, 0, 5), 0.)
for _ in range(3): w = np.where(M, .5 * w + .5 * np.asarray(A @ w).ravel() / np.maximum(np.asarray(A.sum(1)).ravel(), 1), 0)
Y = X + w[:, None] * (T - X)

# landmarks on the result
c = (np.abs(Y[:, 0]) < .006) & (Y[:, 2] > 1.43) & (Y[:, 2] < 1.49); tip = Y[c][np.argmin(Y[c][:, 1])]
mo = Y[M & (np.abs(Y[:, 0]) < .004)]; mz = np.median(mo[:, 2]) if len(mo) else tip[2] - .035
front = sm(-(Y[:, 1] - tip[1]) , -0.06, -0.035)          # the front of the face only

# 2. lips fuller: forward and a touch taller, most at the lip centre line, nothing at the corners
L = M & (Y[:, 1] < tip[1] + .04)
lw = g(Y[:, 0], .022) * g(Y[:, 2] - mz, .011) * L
Y[:, 1] -= .0028 * opt['lips'] * lw
Y[:, 2] += .0018 * opt['lips'] * lw * np.sign(Y[:, 2] - mz)

# 3. nose: wider rounder wings, a broader, slightly shorter tip, a lower softer bridge
for sgn in (1, -1):
    al = np.array([sgn * .016, tip[1] + .018, tip[2] - .012])
    w = g(np.linalg.norm(Y - al, axis=1), .013) * front
    Y[:, 0] += sgn * .0050 * opt['nose'] * w; Y[:, 1] -= .0012 * opt['nose'] * w
tw = g(np.linalg.norm(Y - (tip + [0, .006, -.004]), axis=1), .011) * front
Y[:, 0] *= 1 + .18 * opt['nose'] * tw; Y[:, 1] += .0022 * opt['nose'] * tw; Y[:, 2] -= .0010 * opt['nose'] * tw
bw = g(Y[:, 0], .012) * sm(Y[:, 2], tip[2] + .006, tip[2] + .018) * (1 - sm(Y[:, 2], tip[2] + .03, tip[2] + .045)) * front
Y[:, 1] += .0030 * opt['bridge'] * bw

# 4. a little more cheek and a slightly wider jaw
for sgn in (1, -1):
    ck = np.array([sgn * .045, tip[1] + .035, tip[2] + .005])
    w = g(np.linalg.norm(Y - ck, axis=1), .025)
    Y[:, 0] += sgn * .0015 * opt.get('cheek', 1.) * w; Y[:, 1] -= .0012 * opt.get('cheek', 1.) * w
np.save(out, Y.astype(np.float32))
print('tip', tip.round(3), 'mouth z', round(float(mz), 3), 'mouth scale', round(float(s), 3), 'moved max', float(np.abs(Y - X).max().round(4)))
