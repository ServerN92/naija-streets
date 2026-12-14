"""Write the replica woman (RP_* objects in the live Blender, on the CC rig RP_Rig) in the same parts format as
women_export.py, so women_glb.py builds her game file.  The CC skeleton is written as a Mixamo skeleton (twist / share /
face bones folded into their Mixamo parent), the meshes as they stand (the rig's current pose is her rest pose).
Run inside Blender:  exec(open(r'...\\replica_export.py').read())   ->  <REPLICA>/export/<NAME>/parts.npz, parts.json, *.png"""
import bpy, bmesh, os, json, math, shutil
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

REPLICA = r'C:\Users\user\Documents\naija_rooms\replica'
NAME, PID = 'Carla', 'p_carla'
OUT = os.path.join(REPLICA, 'export', NAME)
RIG = 'RP_Rig'

def mix(cc):
    """CC_Base bone -> Mixamo bone"""
    n = cc.replace('CC_Base_', '')
    n = n.rsplit('_', 1)[0] if n[-1].isdigit() and '_' in n else n
    side = 'Left' if n.startswith('L_') else 'Right' if n.startswith('R_') else ''
    b = n[2:] if side else n
    if b in ('Hip', 'Pelvis', 'BoneRoot'): return 'Hips'
    if b == 'Waist': return 'Spine'
    if b == 'Spine01': return 'Spine1'
    if b in ('Spine02', 'RibsTwist', 'Breast'): return 'Spine2'
    if b.startswith('NeckTwist'): return 'Neck'
    if b in ('Head', 'FacialBone', 'JawRoot', 'UpperJaw', 'Eye') or b.startswith(('Tongue', 'Teeth')): return 'Head'
    if b == 'Clavicle': return side + 'Shoulder'
    if b.startswith('Upperarm'): return side + 'Arm'
    if b.startswith(('Forearm', 'ElbowShare')): return side + 'ForeArm'
    if b == 'Hand': return side + 'Hand'
    for cc_f, mx_f in (('Thumb', 'Thumb'), ('Index', 'Index'), ('Mid', 'Middle'), ('Ring', 'Ring'), ('Pinky', 'Pinky')):
        if b.startswith(cc_f) and b[len(cc_f):].isdigit(): return f'{side}Hand{mx_f}{b[len(cc_f):]}'
    if b.startswith('Thigh'): return side + 'UpLeg'
    if b.startswith(('Calf', 'KneeShare')): return side + 'Leg'
    if b == 'Foot': return side + 'Foot'
    if b.startswith('ToeBase') or b.endswith('Toe1'): return side + 'ToeBase'
    return None

PARENT = {'Hips': None, 'Spine': 'Hips', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck', 'HeadTop_End': 'Head'}
for s in ('Left', 'Right'):
    PARENT.update({s + 'Shoulder': 'Spine2', s + 'Arm': s + 'Shoulder', s + 'ForeArm': s + 'Arm', s + 'Hand': s + 'ForeArm',
                   s + 'UpLeg': 'Hips', s + 'Leg': s + 'UpLeg', s + 'Foot': s + 'Leg', s + 'ToeBase': s + 'Foot', s + 'Toe_End': s + 'ToeBase'})
    for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'):
        for k in range(1, 5): PARENT[f'{s}Hand{f}{k}'] = f'{s}Hand' if k == 1 else f'{s}Hand{f}{k - 1}'

def skeleton():
    rig = bpy.data.objects[RIG]; mw = rig.matrix_world; bpy.context.view_layer.update()
    heads = {}; tails = {}
    for pb in rig.pose.bones:
        m = mix(pb.name)
        if not m: continue
        h = mw @ pb.head
        # the Mixamo joint sits at the head of the first (highest-up the chain) CC bone that maps onto it
        depth = len(pb.parent_recursive)
        if m not in heads or depth < heads[m][1]: heads[m] = (h, depth); tails[m] = mw @ pb.tail
    J = {k: v[0] for k, v in heads.items()}
    J['Hips'] = mw @ rig.pose.bones['CC_Base_Hip_02'].head
    J['Spine'] = mw @ rig.pose.bones['CC_Base_Waist_033'].head
    top = max((o.matrix_world @ v.co).z for o in [bpy.data.objects['RP_Head2']] for v in o.data.vertices)
    J['HeadTop_End'] = Vector((J['Head'].x, J['Head'].y, top))
    for s in ('Left', 'Right'):
        for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'):
            k3 = f'{s}Hand{f}3'
            if k3 in J: J[f'{s}Hand{f}4'] = tails[k3]
        if s + 'ToeBase' in J:
            leg = bpy.data.objects['RP_Leg']; side = 1 if s == 'Left' else -1
            P = [leg.matrix_world @ v.co for v in leg.data.vertices if v.co.x * side > 0 and (leg.matrix_world @ v.co).z < .04]
            tip = min(P, key=lambda p: p.y) if P else tails[s + 'ToeBase']
            J[s + 'Toe_End'] = Vector((J[s + 'ToeBase'].x, tip.y, J[s + 'ToeBase'].z))
    order = [b for b in PARENT if b in J]
    bones = [dict(name='mixamorig:' + b, head=list(J[b]), tail=list(J[b] + Vector((0, 0, .05))), parent=('mixamorig:' + PARENT[b]) if PARENT[b] else None) for b in order]
    return bones, {b: i for i, b in enumerate(order)}

# ------------------------------------------------------------------ meshes
def grab(o, bix, uv_names=None, attrs=()):
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); me = ev.to_mesh()
    try:
        n, nl, npo = len(me.vertices), len(me.loops), len(me.polygons)
        co = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
        M = np.array(o.matrix_world, np.float64); V = co @ M[:3, :3].T + M[:3, 3]
        L = np.zeros(nl, np.int32); me.loops.foreach_get('vertex_index', L)
        LS = np.zeros(npo, np.int32); me.polygons.foreach_get('loop_start', LS)
        LT = np.zeros(npo, np.int32); me.polygons.foreach_get('loop_total', LT)
        MI = np.zeros(npo, np.int32); me.polygons.foreach_get('material_index', MI)
        N = np.zeros(nl * 3, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
        Nm = np.linalg.inv(M[:3, :3]).T; N = N @ Nm.T; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        out = dict(V=V.astype(np.float32), L=L, LS=LS, LT=LT, MI=MI, N=N.astype(np.float32))
        for uv in me.uv_layers:
            if uv_names and uv.name not in uv_names: continue
            a = np.zeros(nl * 2, np.float32); uv.data.foreach_get('uv', a); out['UV_' + (uv_names[uv.name] if uv_names else uv.name)] = a.reshape(-1, 2)
        for nm in attrs:
            at = me.attributes.get(nm)
            if at and at.domain == 'POINT':
                a = np.zeros(n, np.float32); at.data.foreach_get('value', a); out['A_' + nm] = a
        names = [g.name for g in o.vertex_groups]; gmap = [bix.get(mix(nm)) if nm.startswith('CC_Base_') else bix.get(nm) for nm in names]
        JI = np.zeros((n, 4), np.uint8); JW = np.zeros((n, 4), np.float32)
        for v in o.data.vertices if len(o.data.vertices) == n else []:
            acc = {}
            for g in v.groups:
                j = gmap[g.group] if g.group < len(gmap) else None
                if j is not None and g.weight > 1e-4: acc[j] = acc.get(j, 0.) + g.weight
            ws = sorted(((w, j) for j, w in acc.items()), reverse=True)[:4]; s = sum(w for w, _ in ws)
            for k, (w, j) in enumerate(ws): JI[v.index, k] = j; JW[v.index, k] = w / s if s > 0 else 0
        out['JI'] = JI; out['JW'] = JW
        return out
    finally: ev.to_mesh_clear()

def joined(names, new):
    """one mesh from several (as they stand, world space), keeping uv maps and vertex groups"""
    old = bpy.data.objects.get(new)
    if old: bpy.data.objects.remove(old)
    dg = bpy.context.evaluated_depsgraph_get(); objs = []
    for nm in names:
        s = bpy.data.objects[nm]; me = bpy.data.meshes.new_from_object(s.evaluated_get(dg)); me.transform(s.matrix_world)
        o = bpy.data.objects.new(new + '_' + nm, me); bpy.context.scene.collection.objects.link(o)
        for g in s.vertex_groups: o.vertex_groups.new(name=g.name)
        src = s.data if len(s.data.vertices) == len(me.vertices) else None
        if src:
            for v in src.vertices:
                for ge in v.groups:
                    if ge.group < len(s.vertex_groups): o.vertex_groups[s.vertex_groups[ge.group].name].add([v.index], ge.weight, 'REPLACE')
        objs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = new
    return o

def copy_weights(dst, src_names, k=3):
    """skin a static piece from the body: inverse-distance blend of the nearest body vertices' weights"""
    pts = []; wts = []
    for nm in src_names:
        s = bpy.data.objects[nm]; full = bpy.data.meshes.get(s.get('full_mesh', '')) or s.data
        t = s.copy(); t.data = full; bpy.context.scene.collection.objects.link(t)        # the uncut body, posed by the rig
        dg = bpy.context.evaluated_depsgraph_get(); ev = t.evaluated_get(dg); me = ev.to_mesh(); mw = t.matrix_world
        gn = [g.name for g in s.vertex_groups]
        for v, v0 in zip(me.vertices, full.vertices):
            pts.append(mw @ v.co); wts.append({gn[g.group]: g.weight for g in v0.groups if g.group < len(gn)})
        ev.to_mesh_clear(); bpy.data.objects.remove(t)
    kd = KDTree(len(pts))
    for i, p in enumerate(pts): kd.insert(p, i)
    kd.balance()
    dst.vertex_groups.clear(); groups = {}
    mw = dst.matrix_world
    for v in dst.data.vertices:
        hits = kd.find_n(mw @ v.co, k); acc = {}; tot = 0
        for _, i, d in hits:
            w = 1 / max(d, 1e-4); tot += w
            for g, x in wts[i].items(): acc[g] = acc.get(g, 0) + x * w
        for g, x in acc.items():
            if g not in groups: groups[g] = dst.vertex_groups.new(name=g)
            groups[g].add([v.index], x / tot, 'REPLACE')

def bake_image(o, path, size, src_uv, dst_uv):
    """the material's base colour, looked up through src_uv, written over dst_uv (emission bake)"""
    sc = bpy.context.scene; eng = sc.render.engine; sc.render.engine = 'CYCLES'; sc.cycles.samples = 2
    sc.render.bake.use_selected_to_active = False; sc.render.bake.use_cage = False
    hidden = [(x, x.hide_render) for x in sc.objects if x.type == 'MESH' and x is not o]
    for x, _ in hidden: x.hide_render = True
    o.hide_render = False; o.hide_viewport = False
    img = bpy.data.images.new('RPX_' + os.path.basename(path), size, size, alpha=False)
    undo = []
    for m in [s.material for s in o.material_slots if s.material]:
        nt = m.node_tree; P = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None); outn = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
        em = nt.nodes.new('ShaderNodeEmission'); bc = P.inputs['Base Color']
        if bc.is_linked: nt.links.new(bc.links[0].from_socket, em.inputs['Color'])
        else: em.inputs['Color'].default_value = bc.default_value
        old = outn.inputs['Surface'].links[0].from_socket if outn.inputs['Surface'].is_linked else None
        nt.links.new(em.outputs['Emission'], outn.inputs['Surface'])
        uvn = nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map = src_uv; added_links = []
        for t in [n for n in nt.nodes if n.type == 'TEX_IMAGE' and not n.inputs['Vector'].is_linked]:
            added_links.append(nt.links.new(uvn.outputs['UV'], t.inputs['Vector']))
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
        for n in nt.nodes: n.select = False
        tx.select = True; nt.nodes.active = tx
        undo.append((nt, em, tx, uvn, old, outn))
    try:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        o.data.uv_layers.active = o.data.uv_layers[dst_uv]
        bpy.ops.object.bake(type='EMIT', margin=8, use_clear=True)
        img.filepath_raw = path; img.file_format = 'PNG'; img.save()
    finally:
        for nt, em, tx, uvn, old, outn in undo:
            if old: nt.links.new(old, outn.inputs['Surface'])
            nt.nodes.remove(em); nt.nodes.remove(tx); nt.nodes.remove(uvn)
        bpy.data.images.remove(img)
        for x, h in hidden: x.hide_render = h
        sc.render.engine = eng
    return os.path.basename(path)

def smart_uv(o, name, margin=.01):
    if name not in o.data.uv_layers: o.data.uv_layers.new(name=name)
    o.data.uv_layers.active = o.data.uv_layers[name]
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=margin)
    bpy.ops.object.mode_set(mode='OBJECT')

def atlas_uv(o, src='UVMap', name='Atlas', quads=None):
    """each source part's uvs into its own quarter, chosen by the part's material (body, arm, leg, nails)"""
    if name not in o.data.uv_layers: o.data.uv_layers.new(name=name)
    a = o.data.uv_layers[src].data; b = o.data.uv_layers[name].data
    def q_of(m):
        n = m.name.lower() if m else ''
        return 1 if 'arm' in n else 2 if 'leg' in n else 3 if 'nail' in n else 0
    qm = [q_of(m) for m in o.data.materials]
    for poly in o.data.polygons:
        q = qm[poly.material_index] if poly.material_index < len(qm) else 0
        ox, oy = (q % 2) * .5, (q // 2) * .5
        lis = list(poly.loop_indices)
        tu = math.floor(sum(a[li].uv[0] for li in lis) / len(lis)); tv = math.floor(sum(a[li].uv[1] for li in lis) / len(lis))   # one tile per face
        for li in lis:
            u, v = a[li].uv; b[li].uv = (ox + .5 * min(max(u - tu, 0.0), 1.0), oy + .5 * min(max(v - tv, 0.0), 1.0))

def ruv(o): return next(u.name for u in o.data.uv_layers if u.active_render)

def eye_angle(o):
    """per vertex: the angle from its eyeball's front (looking toward -y), as women_export's eye_a"""
    me = o.data; mw = o.matrix_world; P = np.array([(mw @ v.co)[:] for v in me.vertices])
    cx = P[:, 0].mean(); a = np.zeros(len(P), np.float32)
    for m in (P[:, 0] < cx, P[:, 0] >= cx):
        c = P[m].mean(0); d = P[m] - c; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
        a[m] = np.arccos(np.clip(-d[:, 1], -1, 1))
    at = me.attributes.get('eye_a') or me.attributes.new('eye_a', 'FLOAT', 'POINT'); at.data.foreach_set('value', a)

def run():
    os.makedirs(OUT, exist_ok=True)
    if bpy.context.object and bpy.context.object.mode != 'OBJECT': bpy.ops.object.mode_set(mode='OBJECT')
    bones, bix = skeleton()
    parts, arrays = [], {}
    def add(o, kind, mats, extra=None, uv_names=None, attrs=()):
        k = f'p{len(parts)}'; d = grab(o, bix, uv_names, attrs)
        for a_, v in d.items(): arrays[f'{k}_{a_}'] = v
        parts.append(dict(key=k, name=o.name, kind=kind, mats=mats, **(extra or {}))); return k
    temp = []
    # body: the full (uncut) body, arms and legs in one mesh, their three skin pictures in one atlas
    full = []
    for nm in ('RP_Body', 'RP_Arm', 'RP_Leg', 'RP_Nails'):
        s = bpy.data.objects[nm]; f = s.copy(); f.data = (bpy.data.meshes[s['full_mesh']] if s.get('full_mesh') else s.data).copy()
        f.name = 'RPX_full_' + nm; bpy.context.scene.collection.objects.link(f); full.append(f.name); temp.append(f.name)
    counts = [len(bpy.data.objects[n].data.vertices) for n in full]
    body = joined(full, 'RPX_body'); temp.append(body.name)
    edges = np.cumsum([0] + counts); su = ruv(body); atlas_uv(body, su, 'Atlas', list(zip(edges[:-1], edges[1:])))
    bake_image(body, os.path.join(OUT, 'skin.png'), 2048, su, 'Atlas')
    add(body, 'body', [dict(kind='bake', img='skin.png', rough=.55)], uv_names={'Atlas': 'UVMap'})
    # head: our wrapped head and its picture
    h = bpy.data.objects['RP_Head2']; img = bpy.data.images['RP_head_diffuse']
    shutil.copy(bpy.path.abspath(img.filepath), os.path.join(OUT, 'face.png'))
    add(h, 'head', [dict(kind='bake', img='face.png', rough=.5)], uv_names={ruv(h): 'UVMap'})
    # eyes
    eyes = joined(['RP_EyeL', 'RP_EyeR'], 'RPX_eyes'); temp.append(eyes.name); eye_angle(eyes)
    add(eyes, 'eyes', [dict(kind='eye', iris=(.03, .014, .007))], attrs=('eye_a',))
    # hair (Carla's own), skinned to the head
    hr = bpy.data.objects['RP_Hair']; hc = hr.copy(); hc.data = hr.data.copy(); hc.name = 'RPX_hair'; bpy.context.scene.collection.objects.link(hc); temp.append(hc.name)
    hc.vertex_groups.clear(); g = hc.vertex_groups.new(name='CC_Base_Head_038'); g.add(list(range(len(hc.data.vertices))), 1.0, 'REPLACE')
    src_uv = ruv(hc); smart_uv(hc, 'Bake', .004)
    bake_image(hc, os.path.join(OUT, 'hair.png'), 1024, src_uv, 'Bake')
    add(hc, 'hair', [dict(kind='hair', img='hair.png', tint=None, alpha=False, range=None, rough=.55)], dict(hide=[]), uv_names={'Bake': 'UVMap'})
    # the outfit 'street': red crop top and skinny jeans made on her own body, white sneakers
    for nm, piece in (('RP_CropTop', 'croptop'), ('RP_Jeans', 'jeans')):
        s = bpy.data.objects[nm]; c = s.copy(); c.data = s.data.copy(); c.name = 'RPX_' + piece; bpy.context.scene.collection.objects.link(c); temp.append(c.name)
        copy_weights(c, ['RP_Body', 'RP_Arm', 'RP_Leg'])
        src_uv = ruv(c); smart_uv(c, 'Bake', .004)
        bake_image(c, os.path.join(OUT, piece + '.png'), 1024, src_uv, 'Bake')
        add(c, 'cloth', [dict(kind='image', img=piece + '.png', rough=.8)], dict(outfit=0, piece=piece), uv_names={'Bake': 'UVMap'})
    for nm, piece, col in (('RP_Waistband', 'waistband', (.02, .034, .08)), ('RP_Pockets', 'pockets', (.012, .022, .055)), ('RP_Cuffs', 'cuffs', (.085, .12, .20))):
        if not bpy.data.objects.get(nm): continue
        c = joined([nm], 'RPX_' + piece); temp.append(c.name); copy_weights(c, ['RP_Body', 'RP_Leg'])
        add(c, 'cloth', [dict(kind='flat', color=col, rough=.85)], dict(outfit=0, piece=piece))
    c = joined(['RP_Sneakers'], 'RPX_sneakers'); temp.append(c.name)
    # a shoe is stiff: each one rides its foot bone alone (bending at the toes would fold it)
    c.vertex_groups.clear(); gl_ = c.vertex_groups.new(name='CC_Base_L_Foot_06'); gr_ = c.vertex_groups.new(name='CC_Base_R_Foot_021')
    for v in c.data.vertices: (gl_ if (c.matrix_world @ v.co).x > 0 else gr_).add([v.index], 1.0, 'REPLACE')
    add(c, 'shoe', [dict(kind='flat', color=(.80, .80, .78), rough=.45), dict(kind='flat', color=(.30, .18, .09), rough=.7)], dict(outfits=[0], shoe='sneakers'))
    outfits = [dict(id='street', name='Street', shoes='sneakers', sw=['#8a0f18', '#1d2c55'])]
    height = max((h.matrix_world @ v.co).z for v in h.data.vertices)
    meta = dict(person=NAME, id=PID, skin=[0.33, 0.13, 0.065], height=float(height), outfits=outfits, bones=bones, parts=parts,
                eye=dict(k=1.25, white=[.36, .33, .31]))
    np.savez_compressed(os.path.join(OUT, 'parts.npz'), **arrays)
    json.dump(meta, open(os.path.join(OUT, 'parts.json'), 'w'), indent=1)
    for nm in temp:
        o = bpy.data.objects.get(nm)
        if o: bpy.data.objects.remove(o)
    return OUT, len(parts), sum(v.nbytes for v in arrays.values()) // 1000

print(run())
