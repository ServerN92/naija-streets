"""Give the CC base body a REAL man's body from a scan in any pose (e.g. deep3dstudio 223, walking, tank top and
shorts): the CC body parts are fitted into the scan one by one down the skeleton (torso, then upper arm, forearm,
hand, thigh, shin, foot), each turning about its own joint; the CC surface, posed like the scan, is pulled onto the
scan's surface; then every vertex is taken back through its own blended part-transform to the CC rig pose.
Hands, feet and the neck ring keep the CC shape (scan shoes / fists / head are not body).
python3 articulated_wrap.py <replica dir> scan.npz out.npz [height=1.78]"""
import sys, os, numpy as np, scipy.sparse as sp
from scipy.spatial import cKDTree
D, SCAN, OUT = sys.argv[1:4]
opt = dict(height=1.78, maxd=.05, smooth=30, passes=10)
for kv in sys.argv[4:]: k, v = kv.split('='); opt[k] = float(v)
def sm(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
c = np.load(os.path.join(D, 'carla_posed_bodies.npz')); p = np.load(os.path.join(D, 'carla_preshape_posed.npz')); fz = np.load(os.path.join(D, 'carla_body_faces.npz'))
NAMES = ('RP_Body', 'RP_Arm', 'RP_Leg', 'RP_Nails')
V = {'RP_Body': p['RP_Body_Vpre'].astype(float), 'RP_Leg': p['RP_Leg_Vpre'].astype(float), 'RP_Arm': c['RP_Arm_V'].astype(float), 'RP_Nails': c['RP_Nails_V'].astype(float)}
JN = [str(n) for n in c['JN']]; J = {n: c['JP'][i].astype(float) for i, n in enumerate(JN)}
W = np.vstack([c[n + '_W'] for n in NAMES]).astype(float); P = np.vstack([V[n] for n in NAMES])
off = {}; k0 = 0
for n in NAMES: off[n] = k0; k0 += len(V[n])
F = np.vstack([fz[n + '_F'] + off[n] for n in NAMES]); N = len(P)
# parts: name -> (bones, joint it turns about, parent part)
PART = {'torso': (('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftShoulder', 'RightShoulder', 'Head', 'HeadTop_End'), 'Hips', None)}
for s in ('Left', 'Right'):
    PART[s + 'Upper'] = ((s + 'Arm',), s + 'Arm', 'torso'); PART[s + 'Fore'] = ((s + 'ForeArm',), s + 'ForeArm', s + 'Upper')
    PART[s + 'Hand'] = (tuple(n for n in JN if n.startswith(s + 'Hand')), s + 'Hand', s + 'Fore')
    PART[s + 'Thigh'] = ((s + 'UpLeg',), s + 'UpLeg', 'torso'); PART[s + 'Shin'] = ((s + 'Leg',), s + 'Leg', s + 'Thigh')
    PART[s + 'Foot'] = ((s + 'Foot', s + 'ToeBase', s + 'Toe_End'), s + 'Foot', s + 'Shin')
ji = {n: i for i, n in enumerate(JN)}
Wp = {k: W[:, [ji[b] for b in bs if b in ji]].sum(1) for k, (bs, _, _) in PART.items()}
# ---- the scan, roughly in place: same height, centred, standing on the ground
S = np.load(SCAN)['V'].astype(float)
Hc = P[:, 2].max() + .25                       # CC body top is the neck; the head adds about a quarter metre
s0 = Hc / (S[:, 2].max() - S[:, 2].min()); S = (S - [0, 0, S[:, 2].min()]) * s0
S[:, :2] += P[Wp['torso'] > .6][:, :2].mean(0) - S[(S[:, 2] > .85) & (S[:, 2] < 1.3)][:, :2].mean(0)
ts = cKDTree(S)
def kabsch(A_, B_, about=None):
    if about is not None: A0, B0 = A_ - about, B_ - about
    else: ma, mb = A_.mean(0), B_.mean(0); A0, B0 = A_ - ma, B_ - mb
    U_, S_, Vt = np.linalg.svd(B0.T @ A0); R = U_ @ np.diag([1, 1, np.sign(np.linalg.det(U_ @ Vt))]) @ Vt
    if about is not None: return R, about - R @ about
    return R, mb - R @ ma
T = {}
order = ['torso'] + [s + k for s in ('Left', 'Right') for k in ('Upper', 'Fore', 'Hand', 'Thigh', 'Shin', 'Foot')]
for k in order:
    bones, jn, par = PART[k]; idx = Wp[k] > .6; A_ = P[idx]
    R, t = (np.eye(3), np.zeros(3)) if par is None else T[par]
    piv = None if par is None else R @ J[jn] + t                  # where the joint already is (parent placed it)
    for it in range(40):
        X = A_ @ R.T + t; d, i = ts.query(X)
        keep = d < max(np.percentile(d, 80), .01); keep &= d < .12
        if keep.sum() < 10: break
        dR, dt = kabsch(X[keep], S[i[keep]], about=piv)
        R, t = dR @ R, dR @ t + dt
        if par is None and it == 20: pass
    T[k] = (R, t)
    d, _ = ts.query(A_ @ R.T + t); print(f'{k:10s} {idx.sum():5d} pts  median gap {np.median(d) * 1000:5.1f} mm')
# ---- pose the CC surface like the scan, pull it onto the scan, take it back
wsum = np.zeros(N); M = np.zeros((N, 3, 4))
for k, (R, t) in T.items():
    w = Wp[k]; M[:, :, :3] += w[:, None, None] * R; M[:, :, 3] += w[:, None] * t; wsum += w
M /= np.maximum(wsum, 1e-9)[:, None, None]
Pp = np.einsum('nij,nj->ni', M[:, :, :3], P) + M[:, :, 3]
pairs = cKDTree(P).query_pairs(1e-5, output_type='ndarray')
I = np.r_[F[:, 0], F[:, 1], F[:, 2], pairs[:, 0]]; Jx = np.r_[F[:, 1], F[:, 2], F[:, 0], pairs[:, 1]]
A = sp.coo_matrix((np.ones(2 * len(I)), (np.r_[I, Jx], np.r_[Jx, I])), (N, N)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
free = 1 - np.clip(sum(Wp[s + 'Hand'] + Wp[s + 'Foot'] for s in ('Left', 'Right')) + W[:, [ji['Head']]].sum(1), 0, 1)
free *= 1 - sm(P[:, 2], 1.335, 1.36); free[off['RP_Nails']:] = 0
# each region may only take the scan's points of the same region (a hand resting on a thigh is not thigh)
GROUP = {'torso': 0, 'LeftUpper': 1, 'LeftFore': 1, 'LeftHand': 1, 'RightUpper': 2, 'RightFore': 2, 'RightHand': 2,
         'LeftThigh': 3, 'LeftShin': 3, 'LeftFoot': 3, 'RightThigh': 4, 'RightShin': 4, 'RightFoot': 4}
keys = list(PART); gv = np.array([GROUP[k] for k in keys])
cg = gv[np.argmax(np.stack([Wp[k] for k in keys], 1), 1)]          # each CC vertex's region
_, ni = cKDTree(Pp).query(S); sg = cg[ni]                              # each scan point's region (nearest posed CC point)
trees = {g_: (cKDTree(S[sg == g_]), S[sg == g_]) for g_ in range(5) if (sg == g_).sum() > 10}
def nearest(Qx):
    d = np.full(len(Qx), 9.); tgt = Qx.copy()
    for g_, (tr, pts) in trees.items():
        sel = cg == g_
        if sel.any(): dd, ii = tr.query(Qx[sel]); d[sel] = dd; tgt[sel] = pts[ii]
    return d, tgt
Q = Pp.copy()
for it in range(int(opt['passes'])):
    d, tg = nearest(Q); Dl = tg - Q; Dl[d > opt['maxd']] = 0; Dl *= free[:, None]
    # move along the surface normal only: points cannot slide past each other, so nothing folds
    fn = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); vn = np.zeros_like(Q)
    for j_ in range(3): np.add.at(vn, F[:, j_], fn)
    vn /= np.maximum(np.linalg.norm(vn, axis=1), 1e-12)[:, None]
    Dl = (Dl * vn).sum(1)[:, None] * vn
    for _ in range(int(opt['smooth'])): Dl = .5 * Dl + .5 * np.asarray(A @ Dl) / deg[:, None]
    Q += .8 * Dl
    print('pass', it, 'median gap mm', round(float(np.median(d[free > .5]) * 1000), 1))
Minv = np.linalg.inv(M[:, :, :3]); Qr = np.einsum('nij,nj->ni', Minv, Q - M[:, :, 3])
for _ in range(3):
    m_ = (Qr[pairs[:, 0]] + Qr[pairs[:, 1]]) / 2; Qr[pairs[:, 0]] = m_; Qr[pairs[:, 1]] = m_
# ---- a man's height, about the ground under the hips
o = np.array([J['Hips'][0], J['Hips'][1], 0.]); sc = opt['height'] / Hc
Qr = (Qr - o) * sc + o; JP = np.array([(J[n] - o) * sc + o for n in JN])
out = {'JN': np.array(JN), 'JP': JP.astype(np.float32), 'scale': sc, 'origin': o}
for n in NAMES: out[n] = Qr[off[n]:off[n] + len(V[n])].astype(np.float32)
out['scan_posed_cc'] = Pp.astype(np.float32); out['scan'] = S.astype(np.float32)
np.savez(OUT, **out); print('done', OUT, 'scale', round(sc, 3))
