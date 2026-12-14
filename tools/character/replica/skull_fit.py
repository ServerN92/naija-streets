"""After the face wrap: pull the skull (crown, back, sides above the ears) onto the scan, smoothly; the face stays."""
import sys, numpy as np, scipy.sparse as sp
from scipy.spatial import cKDTree
a = np.load(sys.argv[1]); V0, F = a['V'], a['F']; X = V0 + np.load(sys.argv[2]); S = np.load(sys.argv[3])['V']; out = sys.argv[4]
def sm(v, lo, hi): t = np.clip((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
n = len(X); I = np.r_[F[:, 0], F[:, 1], F[:, 2]]; J = np.r_[F[:, 1], F[:, 2], F[:, 0]]
A = sp.coo_matrix((np.ones(2 * len(I)), (np.r_[I, J], np.r_[J, I])), (n, n)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
S = S[(S[:, 2] > 1.40) & (S[:, 2] < 1.70) & (np.abs(S[:, 0]) < .14) & (np.abs(S[:, 1]) < .16)]
tr = cKDTree(S)
w = sm(X[:, 2], 1.50, 1.54) * (1 - .9 * sm(-X[:, 1], .04, .07))        # skull above the brow, not the face
for it in range(int(sys.argv[6]) if len(sys.argv) > 6 else 6):
    d, i = tr.query(X); T = S[i] - X; T[d > float(sys.argv[5]) if len(sys.argv) > 5 else .03] = 0
    Dl = T * w[:, None]
    for _ in range(30): Dl = .5 * Dl + .5 * np.asarray(A @ Dl) / deg[:, None]
    X = X + Dl * .9
    print(it, 'skull gap mm', round(float(np.median(d[w > .5]) * 1000), 2))
np.save(out, (X - V0).astype(np.float32))
