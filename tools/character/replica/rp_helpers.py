"""Helpers for the replica scene (MOCKUP in faces2/cast_v2.blend). Run in Blender:
exec(open(r'C:\\Users\\user\\Documents\\naija_rooms\\replica\\rp_helpers.py').read())  -> functions in builtins"""
import bpy, bmesh, os, builtins, hashlib
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

R = r'C:\Users\user\Documents\naija_rooms\replica'

def md5(fn): return hashlib.md5(open(os.path.join(R, fn), 'rb').read()).hexdigest()

def rp_shots(prefix='k_t', clay=True, names=('RP_Head2', 'RP_EyeL', 'RP_EyeR'), views=(('n', (0, -0.07, 1.49), (0, -0.45, 0), 110),)):
    sc = bpy.context.scene; cam = bpy.data.objects['RC_cam']; eng = sc.render.engine
    if clay:
        sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'SINGLE'; sh.single_color = (0.75, 0.6, 0.5)
    saved = {o.name: o.hide_render for o in sc.objects}; lens = cam.data.lens
    for ob in sc.objects:
        if ob.type == 'MESH': ob.hide_render = ob.name not in names
    out = []
    for tag, t, off, ln in views:
        t = Vector(t); cam.location = t + Vector(off); cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = ln
        sc.render.filepath = os.path.join(R, f'{prefix}{tag}.png'); bpy.ops.render.render(write_still=True); out.append(sc.render.filepath)
    for n, hv in saved.items(): bpy.data.objects[n].hide_render = hv
    cam.data.lens = lens; sc.render.engine = eng; return out

def build_garments():
    Z = np.load(R + r'\clothes_fit.npz'); X = Z['X']; lab = np.load(R + r'\carla_labels.npy')
    c = bpy.data.objects['Object_6']; dg = bpy.context.evaluated_depsgraph_get(); col = bpy.data.collections['REPLICA']
    out = {}
    for name, keep in (('RP_Top', {'top'}), ('RP_Trousers', {'trousers'})):
        b = bmesh.new(); b.from_mesh(c.evaluated_get(dg).to_mesh()); b.transform(c.matrix_world)
        b.verts.ensure_lookup_table()
        for v in b.verts: v.co = X[v.index].tolist()
        bmesh.ops.delete(b, geom=[f for f in b.faces if lab[f.index] not in keep], context='FACES')
        bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
        bmesh.ops.subdivide_edges(b, edges=b.edges[:], cuts=1, use_grid_fill=True); bmesh.ops.triangulate(b, faces=b.faces[:])
        o = bpy.data.objects.get(name)
        if o: bpy.data.objects.remove(o)
        me = bpy.data.meshes.new(name); b.to_mesh(me); me.materials.append(c.data.materials[0])
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new(name, me); col.objects.link(o); o['subdiv'] = 1
        out[name + '_V'] = np.array([v.co[:] for v in me.vertices]); out[name + '_F'] = np.array([p.vertices[:] for p in me.polygons])
    np.savez(R + r'\garments_sub.npz', **out); return {k: v.shape for k, v in out.items()}

def cloth_bvh(names=('RP_Top', 'RP_Trousers', 'RP_Shoes', 'RP_Socks')):
    dg = bpy.context.evaluated_depsgraph_get(); b = bmesh.new()
    for n in names:
        o = bpy.data.objects.get(n)
        if not o: continue
        t = bmesh.new(); t.from_mesh(o.evaluated_get(dg).to_mesh()); t.transform(o.matrix_world)
        me = bpy.data.meshes.new('tmp'); t.to_mesh(me); b.from_mesh(me); bpy.data.meshes.remove(me)
    return BVHTree.FromBMesh(b)

def apply_push_and_cull(push=True):
    if push:
        G = np.load(R + r'\garments_push.npz')
        for n in ['RP_Top', 'RP_Trousers']:
            me = bpy.data.objects[n].data; X = G[n]; assert len(X) == len(me.vertices)
            me.vertices.foreach_set('co', X.ravel()); me.update()
    cl = cloth_bvh(); res = []
    for n in ['RP_Body', 'RP_Arm', 'RP_Leg']:
        o = bpy.data.objects[n]; full = bpy.data.meshes[o['full_mesh']]
        old = o.data; o.data = full.copy(); bpy.data.meshes.remove(old)
        dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg).to_mesh(); mw = o.matrix_world
        cov = set()
        for v in ev.vertices:
            p = mw @ v.co; nrm = (mw.to_3x3() @ v.normal).normalized()
            if cl.ray_cast(p + nrm * 0.001, nrm, 0.08)[0] is not None: cov.add(v.index)
        bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
        ring = set(i for i in cov if all(e.other_vert(bm.verts[i]).index in cov for e in bm.verts[i].link_edges))
        dead = [f for f in bm.faces if all(v.index in ring for v in f.verts)]
        bmesh.ops.delete(bm, geom=dead, context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        bm.to_mesh(o.data); o.data.update(); res.append((n, len(o.data.polygons)))
    return res

def export_body_posed():
    """our posed body (full, uncut) for the container tools"""
    dg = bpy.context.evaluated_depsgraph_get(); Vs = []; Ns = []; Fs = []; T = []; off = 0
    for k, n in enumerate(['RP_Body', 'RP_Arm', 'RP_Leg', 'RP_Head2']):
        s = bpy.data.objects[n]; full = bpy.data.meshes.get(s.get('full_mesh', '')) or s.data
        t = s.copy(); t.data = full; bpy.context.scene.collection.objects.link(t)
        dg = bpy.context.evaluated_depsgraph_get()
        b = bmesh.new(); b.from_mesh(t.evaluated_get(dg).to_mesh()); b.transform(t.matrix_world); b.normal_update()
        bmesh.ops.triangulate(b, faces=b.faces[:])
        Vs.append(np.array([v.co[:] for v in b.verts])); Ns.append(np.array([v.normal[:] for v in b.verts]))
        Fs.append(np.array([[v.index for v in f.verts] for f in b.faces]) + off); T += [k] * len(b.verts); off += len(b.verts)
        bpy.data.objects.remove(t)
    np.savez(R + r'\cc_body_posed.npz', V=np.vstack(Vs), N=np.vstack(Ns), F=np.vstack(Fs), T=np.array(T))
    return off

def fill_top_holes(name='RP_Top', zone=lambda c: 0.08 < abs(c.x) < 0.34 and 1.05 < c.z < 1.32, max_edges=200):
    """close the scan blazer's holes at the armpits / back of the arms (the body showed through)"""
    o = bpy.data.objects[name]; bm = bmesh.new(); bm.from_mesh(o.data); uv = bm.loops.layers.uv.active
    seen = set(); filled = 0
    for e in [e for e in bm.edges if e.is_boundary]:
        if e in seen: continue
        stack = [e]; comp = []
        while stack:
            x = stack.pop()
            if x in seen: continue
            seen.add(x); comp.append(x)
            for v in x.verts:
                for y in v.link_edges:
                    if y.is_boundary and y not in seen: stack.append(y)
        c = sum((v.co for x in comp for v in x.verts), Vector()) / (2 * len(comp))
        if len(comp) <= max_edges and zone(c):
            res = bmesh.ops.holes_fill(bm, edges=comp, sides=0); bmesh.ops.triangulate(bm, faces=res['faces']); filled += 1
    for f in bm.faces:
        if all(l[uv].uv.length < 1e-6 for l in f.loops):
            nb = [l2[uv].uv for e in f.edges for g in e.link_faces if g != f for l2 in g.loops if l2[uv].uv.length > 1e-6]
            if nb:
                m = sum(nb, Vector((0, 0))) / len(nb)
                for l in f.loops: l[uv].uv = m
    bm.normal_update(); bm.to_mesh(o.data); o.data.update(); return filled

for f in (md5, rp_shots, fill_top_holes, build_garments, cloth_bvh, apply_push_and_cull, export_body_posed): setattr(builtins, f.__name__, f)
print('rp_helpers loaded')
