"""Outfit 'Street' for the replica woman, made on her own body (so it hugs her figure):
red crop top with short sleeves, high-waist skinny jeans, white sneakers.
Run in Blender after rp_helpers:  exec(open(r'...\\outfit_street.py').read())"""
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

COL = bpy.data.collections['REPLICA']
CROP_Z, WAIST_Z, HEM_Z, SLEEVE = 1.072, 0.995, 0.072, 0.115

def posed_full(name):
    """bmesh of the uncut body part as posed by the rig (world space)"""
    s = bpy.data.objects[name]; full = bpy.data.meshes.get(s.get('full_mesh', '')) or s.data
    t = s.copy(); t.data = full; bpy.context.scene.collection.objects.link(t)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(t.evaluated_get(dg))
    me.transform(t.matrix_world); bpy.data.objects.remove(t)
    b = bmesh.new(); b.from_mesh(me); bpy.data.meshes.remove(me); return b

def cut(b, co, no):
    bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=co, plane_no=no, clear_outer=True)
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')

def joint(n):
    rig = bpy.data.objects['RP_Rig']; return rig.matrix_world @ rig.pose.bones[n].head

def merge(parts):
    me = bpy.data.meshes.new('tmp'); out = bmesh.new()
    for b in parts:
        b.to_mesh(me); out.from_mesh(me)
    bpy.data.meshes.remove(me)
    bmesh.ops.remove_doubles(out, verts=out.verts[:], dist=0.0006); return out

def shell(b, name, off, mat, smooth=2, tuck=True):
    b.normal_update()
    for v in b.verts: v.co = v.co + v.normal * off
    for _ in range(smooth):
        bnd = [v for v in b.verts if v.is_boundary]
        bmesh.ops.smooth_vert(b, verts=bnd, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    # tuck the open edges in to the skin, so no gap shows between cloth and body at hems and sleeves
    b.normal_update(); bnd = [e for e in b.edges if e.is_boundary]
    if bnd and tuck:
        nrm = {v: v.normal.copy() for e in bnd for v in e.verts}
        res = bmesh.ops.extrude_edge_only(b, edges=bnd)
        new = [x for x in res['geom'] if isinstance(x, bmesh.types.BMVert)]
        for v in new:
            src = min(nrm, key=lambda q: (q.co - v.co).length_squared)
            v.co = v.co - nrm[src]*(off*1.6)
    o = bpy.data.objects.get(name)
    if o: bpy.data.objects.remove(o)
    me = bpy.data.meshes.new(name); b.to_mesh(me); o = bpy.data.objects.new(name, me); COL.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat); return o

def scoop(b, depth=1.262, width=.088, top=1.36):
    dead = [f for f in b.faces if (lambda c: c.y < 0 and (c.x/width)**2 + ((c.z-top)/(top-depth))**2 < 1)(f.calc_center_median())]
    bmesh.ops.delete(b, geom=dead, context='FACES'); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')

def skin_union(names=('RP_Body', 'RP_Arm', 'RP_Head2')):
    me = bpy.data.meshes.new('t'); u = bmesh.new()
    for n in names:
        b = posed_full(n); b.to_mesh(me); u.from_mesh(me)
    bpy.data.meshes.remove(me); u.normal_update(); return u

def drape(o, body_bm, it=25, gap=.0022, zone=lambda p: True):
    """smooth the shell (so it spans hollows like real cloth), then keep it outside the body"""
    tree = BVHTree.FromBMesh(body_bm); b = bmesh.new(); b.from_mesh(o.data)
    vs = [v for v in b.verts if not v.is_boundary and zone(v.co)]
    def push():
        for v in b.verts:
            if v.is_boundary: continue                      # the tucked-in hem edges stay at the skin
            loc, n, i, d = tree.find_nearest(v.co)
            if loc is not None and (v.co-loc).dot(n) < gap: v.co = loc + n*gap
    def pushback():
        # the other way round: body points poking out between the cloth's corners lift those corners (bounded)
        b.verts.ensure_lookup_table(); b.faces.ensure_lookup_table(); ct = BVHTree.FromBMesh(b); lift = {}
        for v in body_bm.verts:
            if not zone(v.co): continue
            loc, n, fi, d = ct.find_nearest(v.co)
            if loc is None or d > .008: continue
            s = (v.co - loc).dot(n)
            if s > -gap*.5:
                for cv in b.faces[fi].verts: lift[cv.index] = max(lift.get(cv.index, 0), min(s + gap, .004))
        for i, h in lift.items(): b.verts[i].co = b.verts[i].co + b.verts[i].normal*h
        return len(lift)
    for k in range(it):
        bmesh.ops.smooth_vert(b, verts=vs, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        if k % 5 == 4: push()
    push(); push(); b.normal_update()
    for _ in range(3):
        if not pushback(): break
        b.normal_update()
    b.to_mesh(o.data); o.data.update()

def mat_knit(name, rgb):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes
    for n in list(N):
        if n.type not in ('OUTPUT_MATERIAL',): N.remove(n)
    out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); P = N.new('ShaderNodeBsdfPrincipled'); nt.links.new(P.outputs[0], out.inputs[0])
    tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = 'Z'; w.inputs['Scale'].default_value = 260; w.inputs['Distortion'].default_value = 1.5
    nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 90; nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'FLOAT'; mx.inputs[0].default_value = .5; nt.links.new(w.outputs['Fac'], mx.inputs[2]); nt.links.new(nz.outputs['Fac'], mx.inputs[3])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .82; mr.inputs['To Max'].default_value = 1.08; nt.links.new(mx.outputs[0], mr.inputs['Value'])
    c = N.new('ShaderNodeMix'); c.data_type = 'RGBA'; c.blend_type = 'MULTIPLY'; c.inputs[0].default_value = 1; c.inputs[6].default_value = (*rgb, 1)
    cr = N.new('ShaderNodeCombineColor'); [nt.links.new(mr.outputs[0], cr.inputs[k]) for k in range(3)]; nt.links.new(cr.outputs[0], c.inputs[7])
    nt.links.new(c.outputs[2], P.inputs['Base Color']); P.inputs['Roughness'].default_value = .8
    return m

def mat_denim():
    m = bpy.data.materials.get('RP_denim') or bpy.data.materials.new('RP_denim'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes
    for n in list(N):
        if n.type != 'OUTPUT_MATERIAL': N.remove(n)
    out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); P = N.new('ShaderNodeBsdfPrincipled'); nt.links.new(P.outputs[0], out.inputs[0])
    tc = N.new('ShaderNodeTexCoord')
    # twill: fine diagonal bands
    mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, math.radians(35), math.radians(45)); nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    tw = N.new('ShaderNodeTexWave'); tw.wave_type = 'BANDS'; tw.inputs['Scale'].default_value = 420; tw.inputs['Distortion'].default_value = 2; nt.links.new(mp.outputs[0], tw.inputs['Vector'])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 18; nz.inputs['Detail'].default_value = 3; nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    # fade: lighter on the front of the thighs and the knees
    sep = N.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
    sz = N.new('ShaderNodeMapRange'); sz.interpolation_type = 'SMOOTHSTEP'; sz.inputs['From Min'].default_value = .82; sz.inputs['From Max'].default_value = .55; nt.links.new(sep.outputs['Z'], sz.inputs['Value'])
    sz2 = N.new('ShaderNodeMapRange'); sz2.interpolation_type = 'SMOOTHSTEP'; sz2.inputs['From Min'].default_value = .4; sz2.inputs['From Max'].default_value = .62; nt.links.new(sep.outputs['Z'], sz2.inputs['Value'])
    fy = N.new('ShaderNodeMapRange'); fy.inputs['From Min'].default_value = .0; fy.inputs['From Max'].default_value = -.08; nt.links.new(sep.outputs['Y'], fy.inputs['Value'])
    m1 = N.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; nt.links.new(sz2.outputs[0], m1.inputs[0]); nt.links.new(fy.outputs[0], m1.inputs[1])
    m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; nt.links.new(m1.outputs[0], m2.inputs[0]); nt.links.new(nz.outputs['Fac'], m2.inputs[1])
    dark = (.016, .028, .068, 1); light = (.060, .090, .165, 1)
    base = N.new('ShaderNodeMix'); base.data_type = 'RGBA'; base.inputs[6].default_value = dark; base.inputs[7].default_value = light; nt.links.new(m2.outputs[0], base.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .78; mr.inputs['To Max'].default_value = 1.15; nt.links.new(tw.outputs['Fac'], mr.inputs['Value'])
    cr = N.new('ShaderNodeCombineColor'); [nt.links.new(mr.outputs[0], cr.inputs[k]) for k in range(3)]
    c = N.new('ShaderNodeMix'); c.data_type = 'RGBA'; c.blend_type = 'MULTIPLY'; c.inputs[0].default_value = 1; nt.links.new(base.outputs[2], c.inputs[6]); nt.links.new(cr.outputs[0], c.inputs[7])
    nt.links.new(c.outputs[2], P.inputs['Base Color']); P.inputs['Roughness'].default_value = .85
    return m

def mat_flat(name, rgb, rough=.5):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    P = m.node_tree.nodes.get('Principled BSDF'); P.inputs['Base Color'].default_value = (*rgb, 1); P.inputs['Roughness'].default_value = rough; return m

def build():
    # crop top: the body above the crop line (its neck opening is the body/head seam) + short sleeves
    tb = posed_full('RP_Body'); cut(tb, Vector((0, 0, CROP_Z)), Vector((0, 0, -1)))
    arms = posed_full('RP_Arm'); sl = []
    for s in ('Left', 'Right'):
        a = arms.copy(); j = joint(f'CC_Base_{"L" if s == "Left" else "R"}_Upperarm_{"050" if s == "Left" else "078"}')
        e = joint(f'CC_Base_{"L" if s == "Left" else "R"}_Forearm_{"051" if s == "Left" else "079"}'); d = (e - j).normalized()
        cut(a, j + d * SLEEVE, d)                                  # keep the shoulder side
        cut(a, Vector((0, 0, 0)), Vector((-1 if s == 'Left' else 1, 0, 0)))   # one side only
        sl.append(a)
    top = merge([tb] + sl); scoop(top)
    # the body's own small openings (nipples) must not show; the sleeve ends, hem and neck stay open
    left = {e for e in top.edges if e.is_boundary}; holes = []
    while left:
        loop = [left.pop()]; i = 0
        while i < len(loop):
            for v in loop[i].verts:
                for e2 in v.link_edges:
                    if e2 in left: left.discard(e2); loop.append(e2)
            i += 1
        pts = [v.co for e in loop for v in e.verts]; c = sum(pts, Vector()) / len(pts)
        if max((p - c).length for p in pts) < .02: holes += loop
    bmesh.ops.holes_fill(top, edges=holes, sides=60)
    o = shell(top, 'RP_CropTop', .0022, mat_knit('RP_knit_red', (.30, .010, .022)), smooth=6)
    drape(o, skin_union(), 30, .0022, lambda p: p.z > 1.12 and abs(p.x) < .16 and p.y < .02)     # across the bust
    drape(o, skin_union(), 0, .0022, lambda p: False)                                             # and nothing under the skin anywhere
    # jeans: body below the waist + legs, hem above the ankle
    jb = posed_full('RP_Body'); cut(jb, Vector((0, 0, WAIST_Z)), Vector((0, 0, 1)))
    jl = posed_full('RP_Leg'); cut(jl, Vector((0, 0, HEM_Z)), Vector((0, 0, -1)))
    je = merge([jb, jl]); shell(je, 'RP_Jeans', .0028, mat_denim())
    # waistband: a narrow ring at the top of the jeans, a little proud
    wb = posed_full('RP_Body'); cut(wb, Vector((0, 0, WAIST_Z)), Vector((0, 0, 1))); cut(wb, Vector((0, 0, WAIST_Z - .035)), Vector((0, 0, -1)))
    shell(wb, 'RP_Waistband', .0042, bpy.data.materials['RP_denim'], smooth=1)
    # back pockets and rolled cuffs: patches of the jeans, a little proud
    def patch(name, keep, off, mat):
        b = posed_full('RP_Body'); l = posed_full('RP_Leg'); u = merge([b, l])
        dead = [f for f in u.faces if not keep(f.calc_center_median())]
        bmesh.ops.delete(u, geom=dead, context='FACES'); bmesh.ops.delete(u, geom=[v for v in u.verts if not v.link_faces], context='VERTS')
        return shell(u, name, off, mat, smooth=1)
    def pocket(c):
        for sx in (1, -1):
            dx = c.x*sx - .068; dz = c.z - .868
            if c.y > .045 and abs(dx) < .052 - max(0, -dz-.03)*.9 and -.075 < dz < .045: return True
        return False
    patch('RP_Pockets', pocket, .0045, mat_flat('RP_denim_dark', (.012, .022, .055), .8))
    cf = posed_full('RP_Leg'); cut(cf, Vector((0, 0, HEM_Z)), Vector((0, 0, -1))); cut(cf, Vector((0, 0, HEM_Z + .028)), Vector((0, 0, 1)))
    shell(cf, 'RP_Cuffs', .0052, mat_flat('RP_denim_light', (.085, .12, .20), .85), smooth=0)
    # sneakers: rounded hull of each foot, collar at the ankle, sole as its own material
    leg = bpy.data.objects['RP_Leg']; fb = posed_full('RP_Leg'); fb.normal_update(); foot = BVHTree.FromBMesh(fb)
    out = bmesh.new(); me = bpy.data.meshes.new('t')
    for side in (1, -1):
        pts = [v.co.copy() for v in fb.verts if v.co.z < .09 and v.co.x * side > 0]
        ymin = min(p.y for p in pts); ymax = max(p.y for p in pts); L = ymax - ymin
        b = bmesh.new()
        for p in pts: b.verts.new(p)
        bmesh.ops.convex_hull(b, input=b.verts[:]); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
        bmesh.ops.subdivide_edges(b, edges=b.edges[:], cuts=3, use_grid_fill=True); bmesh.ops.triangulate(b, faces=b.faces[:]); b.normal_update()
        for v in b.verts:
            v.co = v.co + v.normal * (.0032 if v.co.z > .004 else .0)
            if v.co.z < .006: v.co.z = -.004 if v.co.z < .003 else v.co.z      # a sole under the foot
        for _ in range(4): bmesh.ops.smooth_vert(b, verts=[v for v in b.verts if v.co.z > .01], factor=.4, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        cut(b, Vector((0, ymax, .068)), Vector((0, .022 / L, 1)).normalized())
        b.to_mesh(me); out.from_mesh(me)
    bpy.data.meshes.remove(me)
    o = bpy.data.objects.get('RP_Sneakers')
    if o: bpy.data.objects.remove(o)
    me = bpy.data.meshes.new('RP_Sneakers'); out.to_mesh(me); o = bpy.data.objects.new('RP_Sneakers', me); COL.objects.link(o)
    me.materials.append(mat_flat('RP_sneaker_white', (.80, .80, .78), .45)); me.materials.append(mat_flat('RP_sneaker_sole', (.30, .18, .09), .7))
    for p in me.polygons:
        p.use_smooth = True; p.material_index = 1 if p.center.z < .013 else 0
    s = o.modifiers.new('Solid', 'SOLIDIFY'); s.thickness = .002; s.offset = 1
    return [x.name for x in COL.objects if x.name in ('RP_CropTop', 'RP_Jeans', 'RP_Waistband', 'RP_Sneakers')]

print(build())
