"""Give the CC base body (Carla's rig pose, no figure) a real man's shape from an MPFB male body (fine boy), with no
joints needed: each body part of fine boy (torso, upper arm, forearm, thigh, shin) is moved onto the same part of the
CC body by its own rigid fit (ICP), the parts are blended by fine boy's own skin weights, and the CC surface is then
pulled onto that male surface (smoothly, hands, feet and the neck ring kept). Then scaled to a man's height.
python3 male_wrap.py <replica dir> out.npz [scale=1.10]"""
import sys, os, numpy as np, scipy.sparse as sp
from scipy.spatial import cKDTree
U = sys.argv[1]; OUT = sys.argv[2]
opt = dict(scale=1.10, pre=0.953, maxd=.06, smooth=40)
for kv in sys.argv[3:]:
    k, v = kv.split('='); opt[k] = v if k == 'target' else float(v)
f = np.load(os.path.join(U, opt.get('target', 'fineboy_rest.npz')), allow_pickle=True); c = np.load(os.path.join(U, 'carla_posed_bodies.npz'))
p = np.load(os.path.join(U, 'carla_preshape_posed.npz')); fz = np.load(os.path.join(U, 'carla_body_faces.npz'))
def sm(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
# ---- the CC body (target frame) and its parts
NAMES = ('RP_Body', 'RP_Arm', 'RP_Leg', 'RP_Nails')
V = {'RP_Body': p['RP_Body_Vpre'].astype(float), 'RP_Leg': p['RP_Leg_Vpre'].astype(float), 'RP_Arm': c['RP_Arm_V'].astype(float), 'RP_Nails': c['RP_Nails_V'].astype(float)}
JN = [str(n) for n in c['JN']]; J = c['JP'].astype(float)
Wc = np.vstack([c[n + '_W'] for n in NAMES]).astype(float); P = np.vstack([V[n] for n in NAMES])
off = {}; k0 = 0
for n in NAMES: off[n] = k0; k0 += len(V[n])
F = np.vstack([fz[n + '_F'] + off[n] for n in NAMES]); N = len(P)
SEG = {'torso': ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftShoulder', 'RightShoulder')}
for s in ('Left', 'Right'):
    SEG[s + 'Upper'] = (s + 'Arm',); SEG[s + 'Fore'] = (s + 'ForeArm',)
    SEG[s + 'Thigh'] = (s + 'UpLeg',); SEG[s + 'Shin'] = (s + 'Leg',)
    SEG[s + 'HandSeg'] = tuple(n for n in JN if n.startswith(s + 'Hand'))
    SEG[s + 'FootSeg'] = (s + 'Foot', s + 'ToeBase', s + 'Toe_End')
SEG['head'] = ('Head', 'HeadTop_End')
def segw(W, names):
    idx = {n: i for i, n in enumerate(names)}
    return {k: W[:, [idx[b] for b in v if b in idx]].sum(1) if any(b in idx for b in v) else np.zeros(len(W)) for k, v in SEG.items()}
Sc = segw(Wc, JN)
# ---- fine boy, scaled to the CC body's height first
Vf = f['V'].astype(float) * opt['pre']; Vf[:, 2] -= Vf[:, 2].min() - P[:, 2].min()
Vf[:, :2] -= Vf[:, :2].mean(0) - P[:, :2].mean(0)
if 'W' in f.files: Wf = f['W'].astype(float); Sf = segw(Wf, list(f['names']))
else:
    # no skin weights on the target: line it up as a whole (rigid ICP), then each target point takes the body part
    # of the nearest CC point
    tp = cKDTree(P)
    for it in range(25):
        d, i = tp.query(Vf); keep = d < np.percentile(d, 85); A_, B_ = Vf[keep], P[i[keep]]
        ma, mb = A_.mean(0), B_.mean(0); U_, S_, Vt = np.linalg.svd((B_ - mb).T @ (A_ - ma))
        R0 = U_ @ np.diag([1, 1, np.sign(np.linalg.det(U_ @ Vt))]) @ Vt; Vf = (Vf - ma) @ R0.T + mb
    # each target point goes to the body part of the nearest bone (skeleton segments, CC joints)
    PARENT = {}
    for n in JN:
        for s_ in ('Left', 'Right'):
            pass
    segs = []   # (segment name, a, b)
    def add(seg, a_, b_):
        if a_ in JN and b_ in JN: segs.append((seg, J[JN.index(a_)], J[JN.index(b_)]))
    add('torso', 'Hips', 'Spine'); add('torso', 'Spine', 'Spine1'); add('torso', 'Spine1', 'Spine2'); add('torso', 'Spine2', 'Neck')
    add('head', 'Neck', 'Head'); add('head', 'Head', 'HeadTop_End')
    for s_ in ('Left', 'Right'):
        add('torso', 'Spine2', s_ + 'Shoulder'); add('torso', s_ + 'Shoulder', s_ + 'Arm')
        add(s_ + 'Upper', s_ + 'Arm', s_ + 'ForeArm'); add(s_ + 'Fore', s_ + 'ForeArm', s_ + 'Hand')
        add(s_ + 'HandSeg', s_ + 'Hand', s_ + 'HandMiddle1'); add(s_ + 'HandSeg', s_ + 'HandMiddle1', s_ + 'HandMiddle4')
        add('torso', 'Hips', s_ + 'UpLeg'); add(s_ + 'Thigh', s_ + 'UpLeg', s_ + 'Leg'); add(s_ + 'Shin', s_ + 'Leg', s_ + 'Foot')
        add(s_ + 'FootSeg', s_ + 'Foot', s_ + 'ToeBase'); add(s_ + 'FootSeg', s_ + 'ToeBase', s_ + 'Toe_End')
    D_ = np.zeros((len(Vf), len(segs)))
    for k_, (sg, a_, b_) in enumerate(segs):
        ab = b_ - a_; t_ = np.clip((Vf - a_) @ ab / max(ab @ ab, 1e-9), 0, 1); D_[:, k_] = np.linalg.norm(Vf - (a_ + t_[:, None] * ab), axis=1)
    best = np.argmin(D_, 1); Sf = {k: np.zeros(len(Vf)) for k in SEG}
    for k_, (sg, a_, b_) in enumerate(segs): Sf[sg][best == k_] = 1
    # soften the part borders over the target mesh
    Ft = f['F']; nT = len(Vf); I_ = np.r_[Ft[:, 0], Ft[:, 1], Ft[:, 2]]; J_ = np.r_[Ft[:, 1], Ft[:, 2], Ft[:, 0]]
    At = sp.coo_matrix((np.ones(2 * len(I_)), (np.r_[I_, J_], np.r_[J_, I_])), (nT, nT)).tocsr(); dt = np.maximum(np.asarray(At.sum(1)).ravel(), 1)
    for k in Sf:
        for _ in range(6): Sf[k] = .5 * Sf[k] + .5 * np.asarray(At @ Sf[k]).ravel() / dt
    print('target lined up, median gap mm', round(float(np.median(d) * 1000), 1))
def rigid(A, B):
    ma, mb = A.mean(0), B.mean(0); U_, S_, Vt = np.linalg.svd((B - mb).T @ (A - ma)); D = np.eye(3); D[2, 2] = np.sign(np.linalg.det(U_ @ Vt)); R = U_ @ D @ Vt
    return R, mb - R @ ma
T = {}
for k in SEG:
    if k == 'head': continue
    a = Vf[Sf[k] > .6]; b = P[Sc[k] > .6]
    if len(a) < 20 or len(b) < 20: T[k] = (np.eye(3), np.zeros(3)); continue
    # start: centroids and principal axes lined up (same sense), then ICP both ways
    ca, cb = a.mean(0), b.mean(0)
    ea = np.linalg.svd(a - ca)[2][0]; eb = np.linalg.svd(b - cb)[2][0]
    if k != 'torso':
        if ea @ eb < 0: ea = -ea
        v_ = np.cross(ea, eb); s_ = np.linalg.norm(v_); cth = ea @ eb
        K = np.array([[0, -v_[2], v_[1]], [v_[2], 0, -v_[0]], [-v_[1], v_[0], 0]]) / max(s_, 1e-9)
        R0 = np.eye(3) + s_ * K + (1 - cth) * K @ K if s_ > 1e-9 else np.eye(3)
    else: R0 = np.eye(3)
    R, t = R0, cb - R0 @ ca; tb = cKDTree(b)
    for it in range(30):
        X = a @ R.T + t; d, i = tb.query(X); keep = d < np.percentile(d, 90)
        da, ia = cKDTree(X).query(b); keep2 = da < np.percentile(da, 90)
        A_ = np.vstack([a[keep], a[ia[keep2]]]); B_ = np.vstack([b[i[keep]], b[keep2]])
        R, t = rigid(A_, B_)
    T[k] = (R, t)
    print(f'{k:12s} {len(a):5d}->{len(b):5d} fit mm {np.median(d) * 1000:.1f}')
# fine boy, posed part by part like the CC body
Vfp = np.zeros_like(Vf); ws = np.zeros(len(Vf))
for k, (R, t) in T.items(): w = Sf[k]; Vfp += w[:, None] * (Vf @ R.T + t); ws += w
Vfp /= np.maximum(ws, 1e-9)[:, None]
np.save(OUT.replace('.npz', '_fbposed.npy'), Vfp.astype(np.float32))
# ---- pull the CC surface onto the male surface
pairs = cKDTree(P).query_pairs(1e-5, output_type='ndarray')
I = np.r_[F[:, 0], F[:, 1], F[:, 2], pairs[:, 0]]; Jx = np.r_[F[:, 1], F[:, 2], F[:, 0], pairs[:, 1]]
A = sp.coo_matrix((np.ones(2 * len(I)), (np.r_[I, Jx], np.r_[Jx, I])), (N, N)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
# how free each vertex is: hands, feet and the neck ring (the head joins there) stay put
free = 1 - np.clip(Sc['LeftHandSeg'] + Sc['RightHandSeg'] + Sc['LeftFootSeg'] + Sc['RightFootSeg'] + Sc['head'], 0, 1)
free *= 1 - sm(P[:, 2], 1.335, 1.36)
free[off['RP_Nails']:] = 0
tf = cKDTree(Vfp); Q = P.copy()
for it in range(8):
    d, i = tf.query(Q); Dl = Vfp[i] - Q; Dl[d > opt['maxd']] = 0; Dl *= free[:, None]
    for _ in range(int(opt['smooth'])): Dl = .5 * Dl + .5 * np.asarray(A @ Dl) / deg[:, None]
    Q = Q + .8 * Dl
    print('pass', it, 'median gap mm', round(float(np.median(d[free > .5]) * 1000), 1))
for _ in range(3):
    m_ = (Q[pairs[:, 0]] + Q[pairs[:, 1]]) / 2; Q[pairs[:, 0]] = m_; Q[pairs[:, 1]] = m_
o = np.array([J[JN.index('Hips')][0], J[JN.index('Hips')][1], 0.])
Q = (Q - o) * opt['scale'] + o; Jo = (J - o) * opt['scale'] + o
out = {'JN': np.array(JN), 'JP': Jo.astype(np.float32), 'scale': opt['scale'], 'origin': o}
for n in NAMES: out[n] = Q[off[n]:off[n] + len(V[n])].astype(np.float32)
np.savez(OUT, **out); print('done', OUT)
