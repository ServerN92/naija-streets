"""Label Carla's scan faces: skin / hair / top (blazer+shirt) / trousers / shoes, then measure them against our body."""
import numpy as np, sys
from scipy.spatial import cKDTree
D = '/mnt/user-data/uploads/Documents/naija_rooms/replica/'
C = np.load(D+'carla_full.npz'); B = np.load(D+'cc_body_posed.npz')
V, F, col = C['V'], C['F'], C['col']
P = V[F].mean(1); x, y, z = P.T
L = col.mean(1); S = col.max(1)-col.min(1)
lab = np.full(len(F), 'other', object)
skin = (S > .12) & (L > .22)
lab[skin] = 'skin'
dark = (L < .32) & (S < .11)
lab[dark & (z > 1.45) & ~((y < -.065) & (z < 1.56))] = 'hair'
head = ((z > 1.385) & (y < -.02)) | (z > 1.45)          # face and head: never part of a garment
lab[dark & (z > .80) & (z <= 1.47) & (lab != 'hair') & ~head] = 'top'
lab[(L >= .32) & (S < .12) & (z < 1.0) & (z > .1)] = 'trousers'
lab[(z < .14) & ~skin] = 'shoes'
# grow garments over their own pattern (checks, cuffs) by connectivity
import scipy.sparse as sp
nf = len(F); E = {}
rows = []; cols = []
for a, b in [(0, 1), (1, 2), (2, 0)]:
    e = np.sort(np.c_[F[:, a], F[:, b]], 1); key = e[:, 0]*len(V) + e[:, 1]
    rows.append(key); cols.append(np.arange(nf))
key = np.concatenate(rows); fid = np.concatenate(cols); o_ = np.argsort(key); key, fid = key[o_], fid[o_]
same = key[1:] == key[:-1]; fa, fb = fid[:-1][same], fid[1:][same]
Adj = sp.coo_matrix((np.ones(2*len(fa)), (np.r_[fa, fb], np.r_[fb, fa])), (nf, nf)).tocsr()
hem = np.percentile(z[lab == 'trousers'], 2)
for k, ok in [('trousers', (np.abs(x) < .26) & (z > hem) & (z < 1.0) & (lab != 'top') & (lab != 'shoes')),
              ('top', (z > .80) & (z < 1.47) & ~head & (lab != 'hair') & (lab != 'skin'))]:
    for _ in range(40):
        g = (Adj @ (lab == k).astype(float) > 0) & ok & (lab != k) & (lab != 'trousers' if k == 'top' else True)
        if not g.any(): break
        lab[g] = k
# close small holes in the blazer (skin-coloured scan patches inside it), never open skin areas
for _ in range(8):
    nb = Adj @ (lab == 'top').astype(float)
    g = (lab == 'skin') & (nb >= 2) & (z < 1.33) & (z > .85) & (np.abs(x) < .44)
    if not g.any(): break
    lab[g] = 'top'
for k in ['skin', 'hair', 'top', 'trousers', 'shoes', 'other']: print(k, (lab == k).sum())
o = lab == 'other'; print('other z range', np.percentile(z[o], [5, 50, 95]).round(3) if o.any() else '')
np.save(D+'../../../../outputs/replica/carla_labels.npy' if False else '/mnt/user-data/outputs/replica/carla_labels.npy', lab.astype('U8'))
# signed distance of each clothing piece to our posed body
BV, BN = B['V'], B['N']; t = cKDTree(BV)
for k in ['top', 'trousers', 'shoes']:
    m = lab == k; d, i = t.query(P[m]); sd = ((P[m]-BV[i])*BN[i]).sum(1)
    print(k, 'signed dist mm  p5 %.1f  p50 %.1f  p95 %.1f  inside %.0f%%' % (*np.percentile(sd*1e3, [5, 50, 95]), (sd < 0).mean()*100))
