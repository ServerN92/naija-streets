"""Iterative smooth refit of the clean CC head onto the scan, all in numpy/scipy.
X = V0 + D; each round: correspondences from current X (nearest scan sample with agreeing normal, shrinking radius),
then D = argmin ||L D||^2 + sum w ||V0+D - T||^2 (metric Laplacian). Lids/nostrils/lip margins carry no targets."""
import sys, numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.spatial import cKDTree
a = np.load(sys.argv[1]); C = np.load(sys.argv[2]); out = sys.argv[3]
opt = dict(start='',relax=40,can0=0.005,can1=0.0115,nose_rings=1,lid_up=16.0,lid_lo=5.0,lid_in=0.013,wt=0.5, eye_ex=0.0175, rings=3, iters=6, r0=0.006, r1=0.0025, dot=0.7)
for kv in sys.argv[4:]: k, v = kv.split('='); opt[k] = type(opt[k])(v)
V0, F, occl, bnd, eyes = a['V'], a['F'], a['occl'], a['bnd'], a['eyes']; n = len(V0)
def sm(x, lo, hi): t = np.clip((x-lo)/(hi-lo), 0, 1); return t*t*(3-2*t)
# --- scan samples (barycentric, ~0.6 mm spacing) with interpolated normals
CV, CN, CF = C['V'], C['N'], C['F']
P0, P1, P2 = CV[CF[:, 0]], CV[CF[:, 1]], CV[CF[:, 2]]
area = 0.5*np.linalg.norm(np.cross(P1-P0, P2-P0), axis=1)
cnt = np.maximum(1, (area/0.6e-3**2*2).astype(int)); rng = np.random.default_rng(1)
fi = np.repeat(np.arange(len(CF)), cnt); u = rng.random(len(fi)); v = rng.random(len(fi)); f = u+v > 1; u[f], v[f] = 1-u[f], 1-v[f]
S = P0[fi]*(1-u-v)[:, None] + P1[fi]*u[:, None] + P2[fi]*v[:, None]
SN = CN[CF[fi, 0]]*(1-u-v)[:, None] + CN[CF[fi, 1]]*u[:, None] + CN[CF[fi, 2]]*v[:, None]; SN /= np.linalg.norm(SN, axis=1)[:, None]
tree = cKDTree(S); print('samples', len(S))
# --- operators
em = eyes[:, :3].mean(0); x, y, z = V0.T
W = (1-sm(y, em[1]+.075, em[1]+.11))*(1-sm(np.abs(x), .078, .095))*(1-sm(z, em[2]+.035, em[2]+.06))*sm(z, 1.37, 1.40)
de = np.min([np.linalg.norm(V0-e[:3], axis=1) for e in eyes], 0)
I = np.r_[F[:, 0], F[:, 1], F[:, 2]]; J = np.r_[F[:, 1], F[:, 2], F[:, 0]]
A = sp.coo_matrix((np.ones(2*len(I)), (np.r_[I, J], np.r_[J, I])), (n, n)).tocsr(); r_, c_ = A.nonzero()
Aw = sp.csr_matrix((1/np.maximum(np.linalg.norm(V0[r_]-V0[c_], axis=1), 1e-4), (r_, c_)), (n, n))
L = sp.eye(n) - sp.diags(1/np.asarray(Aw.sum(1)).ravel()) @ Aw
nose = (np.abs(x) < .03) & (z > em[2]-.05) & (z < em[2]-.02) & (y < em[1]-.01)
ex = occl.copy(); exn = occl.copy()
for _ in range(opt['rings']): ex = ex | (A @ ex.astype(float) > 0)
for _ in range(opt['nose_rings']): exn = exn | (A @ exn.astype(float) > 0)
ex = np.where(nose, exn, ex)
ex |= de < opt['eye_ex']
elig = ~ex & ~bnd & (W > .02)
hold = (1-W)*.05 + bnd*5
LtL = (L.T @ L).tocsc()
def normals(X):
    fn = np.cross(X[F[:, 1]]-X[F[:, 0]], X[F[:, 2]]-X[F[:, 0]]); N = np.zeros_like(X)
    for k in range(3): np.add.at(N, F[:, k], fn)
    return N/np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
D = np.load(opt['start']) if opt['start'] else np.zeros_like(V0)
for it in range(opt['iters']):
    X = V0 + D; XN = normals(X)
    rad = opt['r0'] + (opt['r1']-opt['r0'])*it/max(1, opt['iters']-1)
    dd, ii = tree.query(X, k=12, distance_upper_bound=rad)
    T = np.zeros_like(X); ok = np.zeros(n, bool)
    for j in range(12):
        m = ~ok & np.isfinite(dd[:, j]); idx = np.where(m)[0]
        good = (SN[ii[idx, j]]*XN[idx]).sum(1) > opt['dot']
        T[idx[good]] = S[ii[idx[good], j]]; ok[idx[good]] = True
    c = ok & elig; w = np.where(c, opt['wt']*W, 0)
    solve = sl.factorized((LtL + sp.diags(w + hold)).tocsc())
    D = np.stack([solve(w*(T[:, k]-V0[:, k])) for k in range(3)], 1)
    r = np.linalg.norm(V0+D-T, axis=1)[c]
    print(it, 'rad %.1fmm targets %d resid mean %.2f p95 %.2f' % (rad*1e3, c.sum(), r.mean()*1e3, np.percentile(r, 95)*1e3))
# lid aperture: rotate lids about each eye's horizontal axis (upper down, lower up), fading out by distance
X = V0 + D
for e in eyes:
    ce = e[:3]; dv = X - ce; r = np.linalg.norm(V0 - ce, axis=1)
    wl = 1 - sm(r, opt['lid_in'], opt['eye_ex'])
    up = dv[:, 2] > 0
    ang = np.radians(np.where(up, opt['lid_up'], -opt['lid_lo']))*wl*np.clip(np.abs(dv[:, 2])/.004, 0, 1)*(1-sm(np.abs(dv[:, 0]), opt['can0'], opt['can1']))
    ca, sa = np.cos(ang), np.sin(ang)
    # rotation about x: with the face toward −y, ang>0 moves the front of the upper lid down
    ny = dv[:, 1]*ca - dv[:, 2]*sa; nz = dv[:, 1]*sa + dv[:, 2]*ca
    m = wl > 0
    X[m, 1] = ce[1] + ny[m]; X[m, 2] = ce[2] + nz[m]
D = X - V0
# relax the displacement (not the shape) where there were no targets: lids, nostrils, lip margins
Aw1 = sp.diags(1/np.asarray(Aw.sum(1)).ravel()) @ Aw
deall = np.min([np.linalg.norm(V0-e[:3], axis=1) for e in eyes], 0)
relax = np.clip(np.maximum(ex.astype(float), 1-sm(deall, .016, .022)), 0, 1)*.6
for _ in range(opt['relax']): D = D + relax[:, None]*(Aw1 @ D - D)
np.save(out, D.astype(np.float32))
