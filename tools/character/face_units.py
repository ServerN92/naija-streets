"""Living faces: blink, mouth_open and smile shape keys on <name>.head, from MakeHuman's own expression units
(targets/expression/units/african), taken through the body so they follow each person's own face shape."""
import bpy, os
from mathutils import Vector, kdtree
MPFB_DATA = r'C:\Users\user\AppData\Roaming\Blender Foundation\Blender\5.3\extensions\blender_org\mpfb\data'
FACE_UNITS = {'blink': [('eye-left-closure', 1.), ('eye-right-closure', 1.)],
              'mouth_open': [('mouth-open', .4)],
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
    n0 = len(h.data.vertices)
    if not h.data.shape_keys:
        mouth_dark(name, h); mouth_pocket(name, h)   # (before the shape keys: new geometry can't be added under them)
    if not h.data.shape_keys: h.shape_key_add(name='Basis', from_mix=False)
    zs = [(mw @ v.co).z for v in h.data.vertices[:n0]]; z0 = min(zs)
    def sm(x, a, b):
        t = max(0., min(1., (x - a) / (b - a))); return t * t * (3 - 2 * t)
    seam = [sm(z, z0 + .006, z0 + .04) for z in zs]   # nothing moves at the cut along the neck (the body's side of it can't follow)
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
        for k, v in enumerate(h.data.vertices): s.data[k].co = v.co + (inv @ (D[k] * seam[k]) if k < n0 else Vector())
        s.value = 0.
    mx = {kb.name: round(max((kb.data[k].co - h.data.vertices[k].co).length for k in range(len(idx))), 4) for kb in h.data.shape_keys.key_blocks[1:]}
    log('face keys', name, 'match', round(worst, 5), mx)
    return h

def mouth_dark(name, h):
    """the inside of the mouth painted dark (there are no teeth or tongue): the head's vertices behind the lips, between
    the corners, from the lips' own mask; mixed into the skin material as 'mk_mouth'"""
    me = h.data; mw = h.matrix_world; HV = [mw @ v.co for v in me.vertices]
    la = me.attributes.get('mk_lips'); LV = [la.data[k].value for k in range(len(HV))] if la else [0.] * len(HV)
    lp = [p for p, v in zip(HV, LV) if v > .3]
    if not lp: log('mouth dark', name, 'no lips'); return
    mx = sum(p.x for p in lp) / len(lp); front = min(p.y for p in lp)
    zt, zb = max(p.z for p in lp), min(p.z for p in lp); hw = max(abs(p.x - mx) for p in lp)
    def sm(x, a, b):
        t = max(0., min(1., (x - a) / (b - a))); return t * t * (3 - 2 * t)
    vals = []; nm = mw.to_3x3().inverted().transposed(); c = Vector((mx, front + .025, (zt + zb) / 2))
    for v, p, lv in zip(me.vertices, HV, LV):
        d = sm(p.y, front + .005, front + .011) * (1 - sm(abs(p.x - mx), hw * .6, hw * .85)) * sm(p.z, zb - .008, zb - .003) * (1 - sm(p.z, zt + .003, zt + .008))
        n = (nm @ v.normal).normalized(); inward = n.dot((c - p).normalized())   # the mouth's own inside faces its middle; the cheek's skin faces out
        vals.append(float(d * sm(inward, .05, .35)))   # (depth alone keeps the lips' own outside clear; MakeHuman's lip mask runs inside the mouth too)
    a = me.attributes.get('mk_mouth') or me.attributes.new('mk_mouth', 'FLOAT', 'POINT'); a.data.foreach_set('value', vals)
    m = h.material_slots[0].material if h.material_slots else None
    if m and not any(getattr(n, 'attribute_name', '') == 'mk_mouth' for n in m.node_tree.nodes):
        nt = m.node_tree; L = nt.links; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        cur = b.inputs['Base Color'].links[0].from_socket
        at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'mk_mouth'; at.attribute_type = 'GEOMETRY'
        n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = 'MIX'
        L.new(at.outputs['Fac'], next(i for i in n.inputs if i.name == 'Factor' and i.type == 'VALUE'))
        L.new(cur, next(i for i in n.inputs if i.name == 'A' and i.type == 'RGBA')); next(i for i in n.inputs if i.name == 'B' and i.type == 'RGBA').default_value = (.035, .014, .014, 1)
        o = next(o for o in n.outputs if o.type == 'RGBA'); L.new(o, b.inputs['Base Color'])
        sc = b.inputs.get('Subsurface Color')
        if sc is not None and sc.is_linked: L.new(o, sc)
    log('mouth dark', name, sum(1 for v in vals if v > .5), 'verts')

def mouth_pocket(name, h):
    """a small dark pocket inside the mouth (the head has no inside of its own: an open mouth showed the back of the face
    skin). Part of the head mesh, on the Head bone, its uvs on one dark-painted point so the bake colours it dark."""
    import bmesh
    me = h.data; mw = h.matrix_world; mwi = mw.inverted()
    la = me.attributes.get('mk_lips'); ma = me.attributes.get('mk_mouth')
    if not la or not ma: return
    HV = [mw @ v.co for v in me.vertices]; LV = [d.value for d in la.data]; MV = [d.value for d in ma.data]
    lp = [p for p, v in zip(HV, LV) if v > .3]
    if not lp: return
    mx = sum(p.x for p in lp) / len(lp); front = min(p.y for p in lp); zt, zb = max(p.z for p in lp), min(p.z for p in lp); hw = max(abs(p.x - mx) for p in lp)
    dark = max(range(len(MV)), key=lambda k: MV[k])
    uvl = me.uv_layers.active; duv = None
    for poly in me.polygons:
        for li in poly.loop_indices:
            if me.loops[li].vertex_index == dark: duv = tuple(uvl.data[li].uv); break
        if duv: break
    if duv is None: return
    bm = bmesh.new(); bm.from_mesh(me); n_before = len(bm.verts)
    c = Vector((mx, front + .024, (zt + zb) / 2 - .002))
    res = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=1.)
    rx, ry, rz = hw * .78, .015, (zt - zb) * .75 + .004
    for v in res['verts']: v.co = mwi @ Vector((c.x + v.co.x * rx, c.y + v.co.y * ry, c.z + v.co.z * rz))
    uv = bm.loops.layers.uv.active
    for f in {f for v in res['verts'] for f in v.link_faces}:
        f.material_index = 0
        for l in f.loops: l[uv].uv = duv
    bm.to_mesh(me); bm.free(); me.update()
    new = list(range(n_before, len(me.vertices)))
    g = h.vertex_groups.get('mixamorig:Head') or h.vertex_groups.new(name='mixamorig:Head'); g.add(new, 1., 'REPLACE')
    a = me.attributes.get('mk_mouth'); vals = [d.value for d in a.data]
    for k in new: vals[k] = 1.
    a.data.foreach_set('value', vals)
    log('mouth pocket', name, len(new), 'verts')
