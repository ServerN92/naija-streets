"""Living faces: blink, mouth_open and smile shape keys on <name>.head, from MakeHuman's own expression units
(targets/expression/units/african), taken through the body so they follow each person's own face shape."""
import bpy, os
from mathutils import Vector, kdtree
MPFB_DATA = r'C:\Users\user\AppData\Roaming\Blender Foundation\Blender\5.3\extensions\blender_org\mpfb\data'
FACE_UNITS = {'blink': [('eye-left-closure', 1.), ('eye-right-closure', 1.)],
              'mouth_open': [('mouth-open', .75)],
              'smile': [('mouth-corner-puller', .7)]}

def face_keys(name, race='african'):
    from bl_ext.blender_org.mpfb.services import TargetService as TS
    body = bpy.data.objects[name + '.body']; h = bpy.data.objects[name + '.head']
    V0 = _rest_positions(body)
    kd = kdtree.KDTree(len(V0))
    for i, v in enumerate(V0): kd.insert(v, i)
    kd.balance()
    mw = h.matrix_world; inv = mw.inverted().to_3x3()
    idx = []; worst = 0.
    for v in h.data.vertices:
        co, i, d = kd.find(mw @ v.co); idx.append(i); worst = max(worst, d)
    if not h.data.shape_keys: h.shape_key_add(name='Basis', from_mix=False)
    for key, parts in FACE_UNITS.items():
        D = [Vector() for _ in idx]
        for unit, w in parts:
            path = os.path.join(MPFB_DATA, 'targets', 'expression', 'units', race, unit + '.target.gz')
            before = set(k.name for k in body.data.shape_keys.key_blocks) if body.data.shape_keys else set()
            TS.load_target(body, path, weight=w, name='FU_' + unit.replace('-', '_'))
            V1 = _rest_positions(body)
            for kb in [k for k in body.data.shape_keys.key_blocks if k.name not in before]:
                body.shape_key_remove(kb)
            for k, i in enumerate(idx): D[k] += V1[i] - V0[i]
        s = h.shape_key_add(name=key, from_mix=False)
        for k, v in enumerate(h.data.vertices): s.data[k].co = v.co + inv @ D[k]
        s.value = 0.
    mx = {kb.name: round(max((kb.data[k].co - h.data.vertices[k].co).length for k in range(len(idx))), 4) for kb in h.data.shape_keys.key_blocks[1:]}
    log('face keys', name, 'match', round(worst, 5), mx)
    return h
