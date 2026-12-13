"""Detail-preserving refit. V0 = clean CC head (its local detail is kept through Laplacian coordinates),
Vp = first wrap (already aligned to the scan), T = tight scan hits from Vp. Output offsets from V0."""
import sys, numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
a = np.load(sys.argv[1]); b = np.load(sys.argv[2])
V0, F, occl, bnd, eyes = a['V'], a['F'], a['occl'], a['bnd'], a['eyes']
Vp, T, ok = b['Vp'], b['T'], b['ok']
wt, wp, wlid, eye_in, eye_lid = [float(x) for x in (sys.argv[4:9] if len(sys.argv) > 8 else (4, .08, 1.0, .0135, .017))]
n = len(V0)
def sm(x, lo, hi): t = np.clip((x-lo)/(hi-lo), 0, 1); return t*t*(3-2*t)
em = eyes[:, :3].mean(0); x, y, z = V0.T
W = (1-sm(y, em[1]+.075, em[1]+.11))*(1-sm(np.abs(x), .078, .095))*(1-sm(z, em[2]+.035, em[2]+.06))*sm(z, 1.37, 1.40)
de = np.min([np.linalg.norm(V0-e[:3], axis=1) for e in eyes], 0)
c = ok & ~occl & ~bnd & (W > .02) & (de > eye_in)
I = np.r_[F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]]; J = np.r_[F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]]
A = sp.coo_matrix((np.ones(len(I)), (I, J)), (n, n)).tocsr(); A.data[:] = 1
L = sp.eye(n) - sp.diags(1/np.asarray(A.sum(1)).ravel()) @ A
delta = L @ V0
w_t = np.where(c, wt*W, 0)
w_p = wp*W + np.where(de < eye_lid, wlid, 0)*W + (1-W)*.3 + bnd*5
solve = sl.factorized((L.T @ L + sp.diags(w_t + w_p)).tocsc())
X = np.stack([solve(L.T @ delta[:, k] + w_t*T[:, k] + w_p*Vp[:, k]) for k in range(3)], 1)
np.save(sys.argv[3], (X-V0).astype(np.float32))
r = np.linalg.norm(X-T, axis=1)[c]
print('targets', c.sum(), 'resid mm mean %.2f p95 %.2f' % (r.mean()*1e3, np.percentile(r, 95)*1e3), 'dev from first wrap mm p95 %.2f' % (np.percentile(np.linalg.norm(X-Vp, axis=1), 95)*1e3))
