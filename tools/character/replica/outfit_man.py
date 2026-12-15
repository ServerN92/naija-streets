"""Outfit for the man (NM_* static body, man's frame), made on his own body:
black crew-neck T-shirt with short sleeves, straight dark jeans with waistband, white sneakers.
Reuses the shell / drape / material tools of outfit_street.py.  Run in Blender:
    exec(open(R + r'\\outfit_man.py').read())"""
import bpy, bmesh, math, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
R = r'C:\Users\user\Documents\naija_rooms\replica'
src = open(R + r'\outfit_street.py').read().split('def build():')[0]
exec(src.replace("COL = bpy.data.collections['REPLICA']", "COL = bpy.data.collections['MAN']"))
MB = np.load(R + r'\man_body.npz'); JN = [str(n) for n in MB['JN']]; JP = MB['JP']; SC = float(MB['scale'])
def J(n): return Vector(JP[JN.index(n)])
BODY = bpy.data.objects['NM_Body']; LOC = BODY.matrix_world.copy()
TEE_HEM, WAIST_Z, HEM_Z = 0.935 * SC, 0.985 * SC, 0.072 * SC
SLEEVE = .19

def posed_full(name):
    """bmesh of a man's part in the man's own frame (NM_Body's object space)"""
    o = bpy.data.objects[name]; me = o.data.copy(); me.transform(LOC.inverted() @ o.matrix_world)
    b = bmesh.new(); b.from_mesh(me); bpy.data.meshes.remove(me); return b

def skin_union(names=('NM_Body', 'NM_Arm', 'AF_Head')):
    me = bpy.data.meshes.new('t'); u = bmesh.new()
    for n in names: posed_full(n).to_mesh(me); u.from_mesh(me)
    bpy.data.meshes.remove(me); u.normal_update(); return u

def place(o): o.matrix_world = LOC; return o

def build():
    out = []
    # T-shirt: body from the hem up + short sleeves, crew neck
    tb = posed_full('NM_Body'); cut(tb, Vector((0, 0, TEE_HEM)), Vector((0, 0, -1)))
    arms = posed_full('NM_Arm'); sl = []
    for s in ('Left', 'Right'):
        a = arms.copy(); j = J(s + 'Arm'); e = J(s + 'ForeArm'); d = (e - j).normalized()
        cut(a, j + d * SLEEVE, d); cut(a, Vector((0, 0, 0)), Vector((-1 if s == 'Left' else 1, 0, 0))); sl.append(a)
    top = merge([tb] + sl)
    nb = J('Neck'); scoop(top, depth=nb.z - .035, width=.072, top=nb.z + .05)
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
    o = place(shell(top, 'NM_Tee', .006, mat_knit('NM_knit_black', (.018, .018, .02)), smooth=6))
    sk = skin_union()
    drape(o, sk, 70, .006, lambda p: p.z > TEE_HEM + .02)      # a T-shirt hangs off the chest, it does not hug
    # the cloth spans the chest: no nipple points through a T-shirt
    bt = bmesh.new(); bt.from_mesh(o.data); bt.transform(LOC.inverted() @ o.matrix_world)
    nz = [v for v in bt.verts if not v.is_boundary and v.co.y < -.02 and 1.12 < v.co.z < 1.42 and abs(v.co.x) < .15]
    for _ in range(25): bmesh.ops.smooth_vert(bt, verts=nz, factor=.6, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bt.transform((LOC.inverted() @ o.matrix_world).inverted()); bt.to_mesh(o.data); o.data.update()
    drape(o, sk, 0, .0075, lambda p: False)            # and still clear of the skin everywhere (collarbones)
    out.append(o.name)
    # jeans: straight, a little loose
    jb = posed_full('NM_Body'); cut(jb, Vector((0, 0, WAIST_Z)), Vector((0, 0, 1)))
    jl = posed_full('NM_Leg'); cut(jl, Vector((0, 0, HEM_Z)), Vector((0, 0, -1)))
    je = merge([jb, jl]); o = place(shell(je, 'NM_Jeans', .013, mat_denim()))
    lg = skin_union(('NM_Body', 'NM_Leg'))
    drape(o, lg, 90, .011, lambda p: p.z < WAIST_Z - .05); out.append(o.name)          # straight legs, the hips spanned          # straight shins, no cling
    wb = posed_full('NM_Body'); cut(wb, Vector((0, 0, WAIST_Z)), Vector((0, 0, 1))); cut(wb, Vector((0, 0, WAIST_Z - .038)), Vector((0, 0, -1)))
    o = place(shell(wb, 'NM_Waistband', .0145, bpy.data.materials['RP_denim'], smooth=1)); out.append(o.name)
    # sneakers (as hers, scaled to his feet)
    fb = posed_full('NM_Leg'); fb.normal_update(); res = bmesh.new(); me = bpy.data.meshes.new('t')
    for side in (1, -1):
        pts = [v.co.copy() for v in fb.verts if v.co.z < .09 * SC and v.co.x * side > 0]
        ymin = min(p.y for p in pts); ymax = max(p.y for p in pts); L = ymax - ymin
        b = bmesh.new()
        for p in pts: b.verts.new(p)
        bmesh.ops.convex_hull(b, input=b.verts[:]); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
        bmesh.ops.subdivide_edges(b, edges=b.edges[:], cuts=3, use_grid_fill=True); bmesh.ops.triangulate(b, faces=b.faces[:]); b.normal_update()
        for v in b.verts:
            v.co = v.co + v.normal * (.0036 if v.co.z > .004 else .0)
            if v.co.z < .006: v.co.z = -.004 if v.co.z < .003 else v.co.z
        for _ in range(4): bmesh.ops.smooth_vert(b, verts=[v for v in b.verts if v.co.z > .01], factor=.4, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        cut(b, Vector((0, ymax, .068 * SC)), Vector((0, .022 / L, 1)).normalized())
        b.to_mesh(me); res.from_mesh(me)
    bpy.data.meshes.remove(me)
    o = bpy.data.objects.get('NM_Sneakers')
    if o: bpy.data.objects.remove(o)
    me = bpy.data.meshes.new('NM_Sneakers'); res.to_mesh(me); o = bpy.data.objects.new('NM_Sneakers', me); COL.objects.link(o); place(o)
    me.materials.append(mat_flat('RP_sneaker_white', (.80, .80, .78), .45)); me.materials.append(mat_flat('RP_sneaker_sole', (.30, .18, .09), .7))
    for p in me.polygons: p.use_smooth = True; p.material_index = 1 if p.center.z < .013 else 0
    s = o.modifiers.new('Solid', 'SOLIDIFY'); s.thickness = .002; s.offset = 1; out.append(o.name)
    return out

print(build())
