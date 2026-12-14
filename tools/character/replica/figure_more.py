"""Add more figure to the replica woman's uncut meshes (RP_Body, RP_Leg full meshes) in the live Blender.
The figure field (figure.py) is in posed world metres; the meshes are in rest-pose object units, so each vertex's
world displacement is taken back through its own skinning matrix (linear part).  Run with
    DELTA = dict(bust=.., waist=.., hips=.., bum=..)   # what to ADD to the current figure
    exec(open(R + r'\\figure_more.py').read())
The current full meshes are saved as *_full_fig<N>.npy first, so a step can be undone."""
import bpy, numpy as np, os
from mathutils import Matrix
R = r'C:\Users\user\Documents\naija_rooms\replica'
exec(open(R + r'\figure.py').read())
DELTA = globals().get('DELTA', dict(bust=0, waist=0, hips=0, bum=0))

def skin_mats(o, me):
    """per-vertex 3x3 rest->world linear map and the world positions, from the armature's current pose"""
    arm = next(m.object for m in o.modifiers if m.type == 'ARMATURE')
    Mo = np.array(o.matrix_world); Ma = np.array(arm.matrix_world); Mai = np.linalg.inv(Ma)
    bone = {pb.name: Ma @ np.array(pb.matrix @ pb.bone.matrix_local.inverted()) @ Mai for pb in arm.pose.bones}
    gn = [g.name for g in o.vertex_groups]
    n = len(me.vertices); A = np.zeros((n, 4, 4))
    for i, v in enumerate(me.vertices):
        tw = 0.
        for g in v.groups:
            b = bone.get(gn[g.group])
            if b is None or g.weight <= 0: continue
            A[i] += g.weight * b; tw += g.weight
        A[i] = A[i] / tw if tw > 0 else np.eye(4)
    A = A @ Mo
    C = np.array([v.co for v in me.vertices]); W = (A[:, :3, :3] @ C[:, :, None])[:, :, 0] + A[:, :3, 3]
    return A[:, :3, :3], C, W

def field(W, d):
    zero = dict(bust=0, waist=0, hips=0, bum=0, thigh=0); zero.update(d)
    return figure(W, **zero) - W

out = {}
for nm in ('RP_Body', 'RP_Leg'):
    o = bpy.data.objects[nm]; me = bpy.data.meshes[o['full_mesh']]
    k = 0
    while os.path.exists(os.path.join(R, f'{nm}_full_fig{k}.npy')): k += 1
    J, C, W = skin_mats(o, me); np.save(os.path.join(R, f'{nm}_full_fig{k}.npy'), C.astype(np.float32))
    Dw = field(W, DELTA); Dr = np.linalg.solve(J, Dw[:, :, None])[:, :, 0]
    C2 = C + Dr; me.vertices.foreach_set('co', C2.astype(np.float32).ravel()); me.update()
    out[nm] = (k, round(float(np.linalg.norm(Dw, axis=1).max()), 4))
print('figure_more', DELTA, out)
