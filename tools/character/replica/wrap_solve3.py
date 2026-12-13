"""Smooth-displacement refit: X = V0 + D, D minimises thin-plate energy ||L D||^2 with soft scan targets.
Lids, nostrils and lip margins get no targets (they ride along smoothly, keeping the clean CC detail)."""
import sys, numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
a = np.load(sys.argv[1]); b = np.load(sys.argv[2])
V0, F, occl, bnd, eyes = a['V'], a['F'], a['occl'], a['bnd'], a['eyes']
Vp, T, ok = b['Vp'], b['T'], b['ok']
wt = float(sys.argv[4]) if len(sys.argv) > 4 else 0.5
eye_ex = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0175
rings = int(sys.argv[6]) if len(sys.argv) > 6 else 3
n = len(V0)
def sm(x, lo, hi): t = np.clip((x-lo)/(hi-lo), 0, 1); return t*t*(3-2*t)
em = eyes[:, :3].mean(0); x, y, z = V0.T
W = (1-sm(y, em[1]+.075, em[1]+.11))*(1-sm(np.abs(x), .078, .095))*(1-sm(z, em[2]+.035, em[2]+.06))*sm(z, 1.37, 1.40)
de = np.min([np.linalg.norm(V0-e[:3], axis=1) for e in eyes], 0)
I = np.r_[F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]]; J = np.r_[F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]]
A = sp.coo_matrix((np.ones(len(I)), (I, J)), (n, n)).tocsr(); A.data[:] = 1
ex = occl.copy()
for _ in range(rings): ex = ex | (A @ ex.astype(float) > 0)
ex |= de < eye_ex
c = ok & ~ex & ~bnd & (W > .02)
Wl = 1/np.maximum(np.linalg.norm(V0[I]-V0[J], axis=1), 1e-4)       # metric weights: dense areas stay smooth
Aw = sp.coo_matrix((Wl, (I, J)), (n, n)).tocsr(); Aw.data[:] = 1/np.maximum(np.linalg.norm(V0[Aw.nonzero()[0]]-V0[Aw.nonzero()[1]], axis=1), 1e-4)
L = sp.eye(n) - sp.diags(1/np.asarray(Aw.sum(1)).ravel()) @ Aw
w_t = np.where(c, wt*W, 0)
hold = (1-W)*.05 + bnd*5          # far from the face: stay put
D_T = T - V0
solve = sl.factorized((L.T @ L + sp.diags(w_t + hold)).tocsc())
D = np.stack([solve(w_t*D_T[:, k]) for k in range(3)], 1)
X = V0 + D
np.save(sys.argv[3], D.astype(np.float32))
r = np.linalg.norm(X-T, axis=1)[c]
print('targets', c.sum(), 'excluded', ex.sum(), 'resid mm mean %.2f p95 %.2f max %.2f' % (r.mean()*1e3, np.percentile(r, 95)*1e3, r.max()*1e3))
