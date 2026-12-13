"""Move Carla's scan clothes onto our body: torso/legs pre-shift (grid search), then push out anything
closer than `gap` to the body along the body normal, with the push spread smoothly over the garment."""
import numpy as np, scipy.sparse as sp
from scipy.spatial import cKDTree
D = '/mnt/user-data/uploads/Documents/naija_rooms/replica/'; O = '/mnt/user-data/outputs/replica/'
C = np.load(D+'carla_full.npz'); B = np.load(D+'cc_body_posed.npz'); lab = np.load(O+'carla_labels.npy')
V, F = C['V'].copy(), C['F']; BV, BN = B['V'], B['N']; tree = cKDTree(BV)
n = len(V)
vlab = np.full(n, '', object)
for k in ['skin', 'hair', 'shoes', 'trousers', 'top']:            # later labels win on shared verts
    vlab[np.unique(F[lab == k])] = k
def sd(P):
    d, i = tree.query(P); return ((P-BV[i])*BN[i]).sum(1), i
def sm(v, lo, hi): q = np.clip((v-lo)/(hi-lo), 0, 1); return q*q*(3-2*q)
X = V.copy()
# one vertical shift for both garments (keeps the shirt tucked in), separate front/back shifts
mt = vlab == 'top'; mr = vlab == 'trousers'
Pt = V[mt]; Pr = V[mr]; ct = np.abs(Pt[:, 0]) < .17
def cost(P, dy, dz):
    s, _ = sd(P + [0, dy, dz]); return 10*np.maximum(0, .006-s).mean() + np.abs(s-.012).mean()
best = None
for dz in np.arange(-.05, .031, .005):
    bt = min((cost(Pt[ct], dy, dz), dy) for dy in np.arange(-.06, .061, .005))
    br = min((cost(Pr, dy, dz), dy) for dy in np.arange(-.06, .061, .005))
    c = bt[0] + br[0]
    if best is None or c < best[0]: best = (c, dz, bt[1], br[1])
_, dz, dyt, dyr = best
wt = 1-sm(np.abs(Pt[:, 0]), .17, .26)
X[mt] = Pt + np.c_[0*wt, dyt*wt, dz*wt]; X[mr] = Pr + [0, dyr, dz]
print('shared dz %.3f  top dy %.3f  trousers dy %.3f' % (dz, dyt, dyr))
# push-out with smoothing on the garment graph
gm = np.isin(vlab, ['top', 'trousers'])
I = np.r_[F[:, 0], F[:, 1], F[:, 2]]; J = np.r_[F[:, 1], F[:, 2], F[:, 0]]
A = sp.coo_matrix((np.ones(2*len(I)), (np.r_[I, J], np.r_[J, I])), (n, n)).tocsr(); A.data[:] = 1
Aw = sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
gap = .005
for it in range(8):
    s, i = sd(X); push = np.where(gm, np.maximum(0, gap - s), 0)
    Dp = push[:, None]*BN[i]
    for _ in range(6): Dp = np.where(gm[:, None], .5*Dp + .5*(Aw @ Dp), 0)    # spread
    Dp = np.where((push > 0)[:, None], np.maximum(np.linalg.norm(Dp, axis=1), push)[:, None]*BN[i], Dp)
    X += Dp
s, _ = sd(X)
for k in ['top', 'trousers']:
    m = vlab == k; print(k, 'after: inside %.1f%%  p5 %.1fmm p50 %.1fmm' % ((s[m] < 0).mean()*100, *np.percentile(s[m]*1e3, [5, 50])))
np.savez(O+'clothes_fit.npz', X=X, vlab=vlab.astype('U8'))
