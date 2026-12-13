"""Push garment vertices out of the body: dense body samples (nearest surface point + smooth normal),
anything closer than `gap` moves out; the move spreads over the garment so it stays smooth."""
import sys, numpy as np, scipy.sparse as sp
from scipy.spatial import cKDTree
D = '/mnt/user-data/uploads/Documents/naija_rooms/replica/'
B = np.load(D+'cc_body_posed.npz'); G = np.load(D+'garments_sub.npz'); gap = float(sys.argv[1]) if len(sys.argv) > 1 else .006
BV, BN, BF = B['V'], B['N'], B['F']
P0, P1, P2 = BV[BF[:, 0]], BV[BF[:, 1]], BV[BF[:, 2]]
area = .5*np.linalg.norm(np.cross(P1-P0, P2-P0), axis=1); cnt = np.maximum(1, (area/(1.5e-3**2)*2).astype(int))
rng = np.random.default_rng(0); fi = np.repeat(np.arange(len(BF)), cnt); u = rng.random(len(fi)); v = rng.random(len(fi)); f = u+v > 1; u[f], v[f] = 1-u[f], 1-v[f]
S = P0[fi]*(1-u-v)[:, None] + P1[fi]*u[:, None] + P2[fi]*v[:, None]
SN = BN[BF[fi, 0]]*(1-u-v)[:, None] + BN[BF[fi, 1]]*u[:, None] + BN[BF[fi, 2]]*v[:, None]; SN /= np.linalg.norm(SN, axis=1)[:, None]
tree = cKDTree(S); out = {}
for name in ['RP_Top', 'RP_Trousers']:
    X = G[name+'_V'].copy(); F = G[name+'_F']; n = len(X)
    I = np.r_[F[:, 0], F[:, 1], F[:, 2]]; J = np.r_[F[:, 1], F[:, 2], F[:, 0]]
    A = sp.coo_matrix((np.ones(2*len(I)), (np.r_[I, J], np.r_[J, I])), (n, n)).tocsr(); A.data[:] = 1
    Aw = sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for it in range(12):
        d, i = tree.query(X); s = ((X-S[i])*SN[i]).sum(1)
        push = np.maximum(0, gap - s); Dp = push[:, None]*SN[i]
        for _ in range(8): Dp = .5*Dp + .5*(Aw @ Dp)
        need = push > 0
        Dp[need] = np.maximum(np.linalg.norm(Dp[need], axis=1), push[need])[:, None]*SN[i][need]
        X += Dp
    d, i = tree.query(X); s = ((X-S[i])*SN[i]).sum(1)
    print(name, 'inside %.2f%%  min %.1fmm  p5 %.1fmm' % ((s < 0).mean()*100, s.min()*1e3, np.percentile(s, 5)*1e3))
    out[name] = X.astype(np.float32)
np.savez('/mnt/user-data/outputs/replica/garments_push.npz', **out)
