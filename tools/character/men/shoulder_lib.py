"""Shoulders for the men (Dec 2026): slope the trapezius down from the neck and round the deltoid cap (no hard 'shoulder pad'
corner), and smooth how the skin follows clavicle / arm / upper spine so lowering or swinging the arm rolls the shoulder
instead of denting it. shape_body() before dress_m (the clothes are cut from the reshaped body); smooth_weights() on the
body before dress_m and on his clothes after."""
import bpy, numpy as np

def _shs(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
SH_SKIP = ('head', 'scalp', 'eye', 'kufi', 'beret', 'fila', 'cap', 'hair', 'high-poly', 'HAIR')

def rig_of(name):
    return next(o for o in bpy.data.objects if o.type == 'ARMATURE' and (o.get('nw') == name or o.name == 'NW_' + name.replace(' ', '_')))

def parts_of(name, rig):
    return [o for o in bpy.data.objects if o.type == 'MESH' and o.parent == rig and len(o.data.vertices) and not any(w in o.name for w in SH_SKIP)]

def _sh_field(rig, A=.022, ROUND=.010):
    RW = rig.matrix_world; B = lambda b: np.array(RW @ rig.data.bones[b].head_local)
    neck = B('mixamorig:Neck'); J = {s: B('mixamorig:%sArm' % s) for s in ('Left', 'Right')}
    def f(P):
        D = np.zeros_like(P)
        for s, sx in (('Left', 1), ('Right', -1)):
            j = J[s]; x = (P[:, 0] - neck[0]) * sx; jx = (j[0] - neck[0]) * sx; x0 = .055
            t = (x - x0) / (jx + .05 - x0)                                   # 0 beside the neck .. 1 just past the shoulder joint
            above = _shs((P[:, 2] - (j[2] - .05)) / .07)                      # the top of the shoulder only, not the armpit
            depth = _shs(1 - np.abs(P[:, 1] - j[1]) / .11)
            dz = -A * _shs(t / .75) * (1 - .35 * _shs((t - .75) / .4)) * above * depth * (x > x0 - .02)
            corner = _shs(1 - np.hypot(x - (jx + .015), P[:, 2] - (j[2] + .035)) / .06) * depth
            D[:, 2] += dz - ROUND * .6 * corner; D[:, 0] += -sx * ROUND * corner
        return D
    return f

def shape_body(name, objs=None, **kw):
    rig = rig_of(name); field = _sh_field(rig, **kw); out = []
    for o in objs or parts_of(name, rig):
        me = o.data; Mw = np.array(o.matrix_world); Mi = np.linalg.inv(Mw)
        keys = me.shape_keys.key_blocks if me.shape_keys else None
        if keys:   # the shape you see is basis + the mixed keys: move by what the field says for THAT shape, the same on every key
            K = {k.name: np.array([v.co for v in k.data]) for k in keys}; mix = K[keys[0].name].copy()
            for k in keys[1:]:
                if not k.mute and k.value: mix += k.value * (K[k.name] - K[k.relative_key.name])
            sets = [k.data for k in keys]
        else: mix = np.array([v.co for v in me.vertices]); sets = [me.vertices]
        D = field(mix @ Mw[:3, :3].T + Mw[:3, 3])
        if np.abs(D).max() < 1e-6: continue
        Dl = D @ Mi[:3, :3].T
        for data in sets:
            co = np.array([v.co for v in data]) + Dl
            for i, v in enumerate(data): v.co = co[i]
        me.update(); out.append('%s %.1fmm' % (o.name, np.abs(D).max() * 1000))
    return out

SH_G = ['mixamorig:LeftShoulder', 'mixamorig:LeftArm', 'mixamorig:RightShoulder', 'mixamorig:RightArm', 'mixamorig:Spine2', 'mixamorig:Spine1', 'mixamorig:Neck']
def smooth_weights(name, objs=None, IT=25, RAD=.16, K=.5):
    rig = rig_of(name); out = []
    joints = [np.array(rig.matrix_world @ rig.data.bones['mixamorig:%sArm' % s].head_local) for s in ('Left', 'Right')]
    for o in objs or parts_of(name, rig):
        me = o.data; vg = {g.name: g.index for g in o.vertex_groups}; idx = [vg[g] for g in SH_G if g in vg]
        if len(idx) < 3: continue
        Mw = o.matrix_world; P = np.array([list(Mw @ v.co) for v in me.vertices])
        d = np.min([np.linalg.norm(P - j, axis=1) for j in joints], axis=0)
        wf = _shs(1 - d / RAD); sel = np.where(wf > 0)[0]
        if not len(sel): continue
        n = len(me.vertices); W = np.zeros((n, len(idx)), np.float32); col = {g: i for i, g in enumerate(idx)}
        for v in me.vertices:
            for ge in v.groups:
                if ge.group in col: W[v.index, col[ge.group]] = ge.weight
        tot0 = W.sum(1); nb = [[] for _ in range(n)]
        for e in me.edges: a, b = e.vertices; nb[a].append(b); nb[b].append(a)
        for _ in range(IT):
            A = np.array([W[x].mean(0) if x else W[i] for i, x in enumerate(nb)]); f = (K * wf)[:, None]; W = W * (1 - f) + A * f
        s = W.sum(1); m = s > 1e-6; W[m] *= (tot0[m] / s[m])[:, None]          # each vertex keeps its share of these bones
        for gi, g in enumerate(idx):
            grp = o.vertex_groups[g]
            for i in sel:
                if W[i, gi] > 1e-4: grp.add([int(i)], float(W[i, gi]), 'REPLACE')
                else: grp.remove([int(i)])
        out.append('%s %d' % (o.name, len(sel)))
    return out
