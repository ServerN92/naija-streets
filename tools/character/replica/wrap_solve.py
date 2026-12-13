"""Laplacian wrap: move the clean CC head toward the scan (targets) while keeping its own local detail
(nostrils, lids, lips). Input npz from Blender (V,N,F,T,ok,occl,bnd,eyes); output offsets npy."""
import sys, numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
d = np.load(sys.argv[1]); V, F, T, ok, occl, bnd, eyes = d['V'], d['F'], d['T'], d['ok'], d['occl'], d['bnd'], d['eyes']
n = len(V)
def sm(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
em = eyes[:, :3].mean(0)
x, y, z = V[:, 0], V[:, 1], V[:, 2]
W = (1-sm(y, em[1]+.075, em[1]+.11))*(1-sm(np.abs(x), .078, .095))*(1-sm(z, em[2]+.035, em[2]+.06))*sm(z, 1.37, 1.40)
eye_r = float(sys.argv[3]) if len(sys.argv) > 3 else 0.015
near_eye = np.min([np.linalg.norm(V-e[:3], axis=1) for e in eyes], 0) < eye_r
c = ok & ~occl & ~near_eye & ~bnd & (W > 0.02)
wc = np.where(c, W, 0.0)
# uniform Laplacian
I = np.r_[F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]]
J = np.r_[F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]]
A = sp.coo_matrix((np.ones(len(I)), (I, J)), (n, n)).tocsr(); A.data[:] = 1
deg = np.asarray(A.sum(1)).ravel()
L = sp.diags(np.ones(n)) - sp.diags(1/deg) @ A
delta = L @ V
keep = (1-W)*0.3 + bnd*5.0            # hold the back of head lightly, the neck seam hard
wcs = 4.0*wc
M = (L.T @ L + sp.diags(wcs + keep)).tocsc()
solve = sl.factorized(M)
X = np.zeros_like(V)
for k in range(3):
    rhs = L.T @ delta[:, k] + wcs*np.where(c, T[:, k], 0) + keep*V[:, k]
    X[:, k] = solve(rhs)
off = X - V
np.save(sys.argv[2], off.astype(np.float32))
r = np.linalg.norm(X-T, axis=1)[c]
print('constrained', c.sum(), 'resid mm mean %.2f p95 %.2f' % (r.mean()*1e3, np.percentile(r, 95)*1e3), 'max move mm %.1f' % (np.linalg.norm(off, axis=1).max()*1e3))
