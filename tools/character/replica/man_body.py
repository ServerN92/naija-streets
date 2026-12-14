"""Turn the CC woman's base body (Carla's rig pose, no figure added) into a man's body, all in posed world metres
(front = -y). Flat chest with pecs, straighter waist, slimmer hips, flatter bum, broader shoulders, fuller arms,
then the whole man scaled up about the ground. Writes new positions per mesh and the new joints.
python3 man_body.py <dir with carla_posed_bodies.npz carla_preshape_posed.npz carla_body_faces.npz> out.npz [scale=1.10]"""
import sys, os, numpy as np, scipy.sparse as sp
from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from figure import figure
D = sys.argv[1]; OUT = sys.argv[2]
opt = dict(rib=.018, torso=.10, thigh=.10, scale=1.10, shoulder=.026, arm=1.12, forearm=1.07, pec=.010, waist=-.035, hips=-.055, bum=-.014)
for kv in sys.argv[3:]: k, v = kv.split('='); opt[k] = float(v)
c = np.load(os.path.join(D, 'carla_posed_bodies.npz')); p = np.load(os.path.join(D, 'carla_preshape_posed.npz')); fz = np.load(os.path.join(D, 'carla_body_faces.npz'))
NAMES = ('RP_Body', 'RP_Arm', 'RP_Leg', 'RP_Nails')
V = {'RP_Body': p['RP_Body_Vpre'].astype(float), 'RP_Leg': p['RP_Leg_Vpre'].astype(float),
     'RP_Arm': c['RP_Arm_V'].astype(float), 'RP_Nails': c['RP_Nails_V'].astype(float)}
JN = [str(n) for n in c['JN']]; J = c['JP'].astype(float).copy()
g = lambda d, s: np.exp(-(d / s) ** 2)
def sm(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
# one welded graph over all meshes (they meet at seams), for smoothing
off = {}; allV = []; allF = []; k0 = 0
for n in NAMES: off[n] = k0; allV.append(V[n]); allF.append(fz[n + '_F'] + k0); k0 += len(V[n])
P = np.vstack(allV); F = np.vstack(allF); N = len(P)
pairs = cKDTree(P).query_pairs(1e-5, output_type='ndarray')
I = np.r_[F[:, 0], F[:, 1], F[:, 2], pairs[:, 0]]; Jx = np.r_[F[:, 1], F[:, 2], F[:, 0], pairs[:, 1]]
A = sp.coo_matrix((np.ones(2 * len(I)), (np.r_[I, Jx], np.r_[Jx, I])), (N, N)).tocsr(); deg = np.asarray(A.sum(1)).ravel()
def smooth_region(Q, w, it):
    for _ in range(it): Q = Q + w[:, None] * (np.asarray(A @ Q) / deg[:, None] - Q)
    return Q
x, y, z = P[:, 0], P[:, 1], P[:, 2]
# 1. chest: the breasts go (harmonic fill over the breast weights), then a man's pecs
wb = np.zeros(N); b0 = off['RP_Body']
for s in ('L_Breast_074', 'R_Breast_076'):
    wb[b0:b0 + len(V['RP_Body'])] = np.maximum(wb[b0:b0 + len(V['RP_Body'])], p['RP_Body_CC_Base_' + s])
wl = np.zeros(N); wl[off['RP_Leg']:off['RP_Leg'] + len(V['RP_Leg'])] = 0
geo = np.zeros(N)
for s_ in (1, -1): geo = np.maximum(geo, g(np.linalg.norm((P - [.07 * s_, -.10, 1.19]) * [1, .6, 1], axis=1), .075))
reg = np.clip(np.maximum(wb * 1.6, geo * 1.3), 0, 1); reg = np.maximum(reg, smooth_region(reg[:, None], np.ones(N) * .5, 3)[:, 0])
front = sm(-(y + .02), 0, .03)
P = smooth_region(P, .95 * reg * front, 260)
x, y, z = P[:, 0], P[:, 1], P[:, 2]
P[:, 1] -= opt['rib'] * g(z - 1.17, .075) * g(x, .10) * front                    # a full, flat ribcage (no dip under the chest)
for s in (1, -1):
    pc = np.array([.062 * s, -.10, 1.235]); P[:, 1] -= opt['pec'] * g(np.linalg.norm((P - pc) * [.8, 2.2, 1.6], axis=1), .07) * front
x, y, z = P[:, 0], P[:, 1], P[:, 2]
isbody = np.zeros(N, bool); isbody[off['RP_Body']:off['RP_Body'] + len(V['RP_Body'])] = True
P[:, 0] *= 1 + opt['torso'] * g(z - 1.24, .09) * (1 - sm(np.abs(x), .17, .24)) * isbody   # a wider upper back and chest (V shape)
x, y, z = P[:, 0], P[:, 1], P[:, 2]
# 2. torso: straighter waist, slimmer hips, flatter bum (the women's figure field, run backwards)
P = figure(P, bust=0, waist=opt['waist'], hips=opt['hips'], bum=opt['bum'])
x, y, z = P[:, 0], P[:, 1], P[:, 2]
# slimmer thighs (a man's legs are straighter): pull the upper legs in toward each leg's own line
for s_ in (1, -1):
    cx = .085 * s_; wt = g(z - .70, .14) * (np.sign(x) == s_) * (1 - sm(z, .86, .95)) * (~np.isin(np.arange(N), np.arange(off['RP_Arm'], off['RP_Arm'] + len(V['RP_Arm']))))
    P[:, 0] -= (x - cx) * opt['thigh'] * wt; P[:, 1] -= (y - .01) * opt['thigh'] * .6 * wt
x, y, z = P[:, 0], P[:, 1], P[:, 2]
# 3. broader shoulders: the arms and the top of the torso move out, the joints with them
isarm = np.zeros(N, bool); isarm[off['RP_Arm']:off['RP_Arm'] + len(V['RP_Arm'])] = True; isarm[off['RP_Nails']:] = True
ramp = np.where(isarm, 1.0, sm(np.abs(x), .06, .14) * sm(z, 1.12, 1.24))
P[:, 0] += np.sign(x) * opt['shoulder'] * ramp
for i, n in enumerate(JN):
    if any(n.startswith(s + t) for s in ('Left', 'Right') for t in ('Arm', 'ForeArm', 'Hand')): J[i, 0] += np.sign(J[i, 0]) * opt['shoulder']
    elif n in ('LeftShoulder', 'RightShoulder'): J[i, 0] += np.sign(J[i, 0]) * opt['shoulder'] * .5
# 4. fuller upper arms and forearms: push out from the bone, most at the middle of each segment
ji = {n: i for i, n in enumerate(JN)}
for s in ('Left', 'Right'):
    for a, b, k in ((s + 'Arm', s + 'ForeArm', opt['arm']), (s + 'ForeArm', s + 'Hand', opt['forearm'])):
        A0, B0 = J[ji[a]], J[ji[b]]; ab = B0 - A0; L = np.linalg.norm(ab); u = ab / L
        t = np.clip((P - A0) @ u / L, 0, 1); foot = A0 + t[:, None] * ab; r = P - foot; rd = np.linalg.norm(r, axis=1)
        w = np.sin(np.pi * t) ** .7 * (rd < .07) * (np.sign(P[:, 0]) == np.sign(A0[0])) * isarm
        P += r * ((k - 1) * w)[:, None]
# seams between body, arms and legs: both sides of every seam end up in the same place, eased over a few rings
D0 = P - np.vstack([V[n] for n in NAMES])
for _ in range(3):
    m_ = (D0[pairs[:, 0]] + D0[pairs[:, 1]]) / 2; D0[pairs[:, 0]] = m_; D0[pairs[:, 1]] = m_
near = np.zeros(N); near[pairs.ravel()] = 1
for _ in range(5): near = np.maximum(near, np.asarray(A @ near).ravel() / deg * .9)
for _ in range(30):
    m_ = (D0[pairs[:, 0]] + D0[pairs[:, 1]]) / 2; D0[pairs[:, 0]] = m_; D0[pairs[:, 1]] = m_
    D0 = D0 + .5 * near[:, None] * (np.asarray(A @ D0) / deg[:, None] - D0)
m_ = (D0[pairs[:, 0]] + D0[pairs[:, 1]]) / 2; D0[pairs[:, 0]] = m_; D0[pairs[:, 1]] = m_
P = np.vstack([V[n] for n in NAMES]) + D0
print('seam gap after', float(np.abs(P[pairs[:, 0]] - P[pairs[:, 1]]).max()))
# 5. a man's height: scale about the ground under the hips
o = np.array([J[ji['Hips']][0], J[ji['Hips']][1], 0.])
P = (P - o) * opt['scale'] + o; J = (J - o) * opt['scale'] + o
out = {'JN': np.array(JN), 'JP': J.astype(np.float32), 'scale': opt['scale'], 'origin': o}
for n in NAMES: out[n] = P[off[n]:off[n] + len(V[n])].astype(np.float32)
np.savez(OUT, **out)
print('man body', {k: round(v, 3) for k, v in opt.items()}, 'height of body top', round(float(P[:, 2].max()), 3), 'shoulder joints x', J[ji['LeftArm']].round(3))
