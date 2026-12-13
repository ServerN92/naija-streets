"""Naija Streets: the men, second make (December 2026). His own MakeHuman head stays (no sculpt swapped on): the face is
shaped with MakeHuman's own targets, his eyes sit inside his own lids (the swapped head had none, which is why the old men
stared), the skin keeps the detail of the MakeHuman skin picture under his tone, brows and beard are painted on.
Run after mload.py (naija_men.blend): build2(name, x) in place of build(name, x). Everything after it (haircut, dress_m,
export_m) is the old pipeline: the head is cut off the body as <name>.head and the eyeballs copied as <name>.eyes, so the
later steps find what they expect."""
import bpy, bmesh, math, time
import numpy as np
from mathutils import Vector

def LRt(n, v): return [T('l-' + n, v), T('r-' + n, v)]
# every man: eyes a little smaller and calmer, a broad nose, full lips, cheekbones, a real neck
EYES_M = LRt('eye-scale-decr', .35) + LRt('eye-height2-decr', .3) + LRt('eye-height1-decr', .15) + LRt('eye-height3-decr', .15) + LRt('eye-eyefold-down', .2)
def face_m(shape='head-invertedtriangular', fat=.05, cheek=.12, extra=()):
    return ([T('head-fat-decr', fat), T('head-scale-horiz-decr', .22), T('head-scale-depth-decr', .1), T('measure-neck-circ-incr', .3),
             T('nose-width2-incr', .2), T('nose-flaring-incr', .15), T('nose-point-width-incr', .15), T('nose-scale-vert-decr', .15),
             T('mouth-upperlip-volume-incr', .15), T('mouth-lowerlip-volume-incr', .15), T('mouth-scale-horiz-decr', .1), T('mouth-angles-up', .15),
             T('forehead-scale-vert-decr', .2), T(shape, .4), T('chin-width-decr', .2), T('chin-height-decr', .1)]
            + EYES_M + LRt('cheek-volume-incr', cheek) + LRt('cheek-bones-incr', .3) + list(extra))
# each man's own face (the approved one is Tunde's: sharp chin, a little flesh)
FACE2 = {   # nine different men, not brothers: head shape, nose, lips, jaw, brow and age each pushed their own way
    'Tunde':     face_m(),
    'Emeka':     face_m('head-oval', .35, -.2, [T('head-age-decr', .4), T('head-scale-horiz-decr', .3), T('head-scale-vert-incr', .3), T('nose-scale-vert-incr', .25), T('nose-width2-decr', .05),
                        T('chin-width-decr', .2), T('chin-height-incr', .15), T('mouth-scale-horiz-decr', .1)] + LRt('cheek-inner-decr', .3)),
    'Dayo':      face_m('head-round', .0, .55, [T('head-round', .4), T('head-scale-vert-decr', .2), T('nose-width3-incr', .45), T('nose-flaring-incr', .35), T('nose-scale-vert-decr', .15), T('mouth-upperlip-volume-incr', .3),
                        T('mouth-lowerlip-volume-incr', .4), T('mouth-scale-horiz-incr', .25), T('forehead-scale-vert-decr', .2), T('chin-width-incr', .3)]),
    'Chidi':     face_m('head-square', .0, .15, [T('head-square', .45), T('head-scale-horiz-incr', .2), T('chin-bones-incr', .6), T('chin-prominent-incr', .45), T('chin-width-incr', .35), T('eyebrows-angle-down', .25),
                        T('eyebrows-trans-forward', .3), T('forehead-nubian-incr', .45), T('nose-width3-incr', .3), T('neck-scale-horiz-incr', .3)] + LRt('eye-height2-decr', .2)),
    'Musa':      face_m('head-oval', .3, -.25, [T('head-scale-vert-incr', .4), T('head-scale-horiz-decr', .25), T('nose-scale-vert-incr', .35), T('nose-width2-decr', .25), T('nose-width3-decr', .2),
                        T('nose-point-up', .2), T('nose-hump-incr', .25), T('mouth-upperlip-volume-decr', .15), T('mouth-lowerlip-volume-decr', .1), T('chin-height-incr', .2)]
                        + LRt('cheek-bones-incr', .3) + LRt('cheek-inner-decr', .3)),
    'Femi':      face_m('head-invertedtriangular', .2, .05, [T('head-age-decr', .45), T('mouth-angles-up', .3), T('mouth-dimples-in', .5), T('mouth-upperlip-volume-incr', .25),
                        T('mouth-lowerlip-volume-incr', .3), T('nose-point-width-incr', .2)] + LRt('eye-corner1-up', .2)),
    'Segun':     face_m('head-round', .0, .65, [T('neck-double-incr', .55), T('head-fat-incr', .55), T('head-scale-horiz-incr', .3), T('nose-width3-incr', .4),
                        T('nose-flaring-incr', .3), T('mouth-scale-horiz-incr', .2), T('chin-width-incr', .45), T('mouth-angles-up', .1)] + LRt('eye-bag-incr', .3)),
    'Baba Sule': face_m('head-oval', .3, -.35, [T('head-age-incr', .7), T('head-scale-vert-incr', .15), T('nose-scale-vert-incr', .2), T('chin-height-incr', .2),
                        T('mouth-angles-down', .2), T('eyebrows-angle-down', .1)] + LRt('eye-bag-incr', .6) + LRt('eye-bag-height-incr', .3) + LRt('cheek-inner-decr', .5)),
    'Sgt Okon':  face_m('head-rectangular', .0, .3, [T('head-scale-horiz-incr', .35), T('head-fat-incr', .15), T('forehead-scale-vert-incr', .25), T('chin-bones-incr', .45), T('chin-width-incr', .4),
                        T('eyebrows-angle-down', .35), T('eyebrows-trans-forward', .25), T('nose-width3-incr', .5), T('nose-scale-depth-decr', .2), T('mouth-angles-down', .15),
                        T('mouth-scale-horiz-incr', .15)]),
}
# skin from deep to light brown, so the nine read as nine (SKIN in women_lib: deep, dark, medium, caramel, fair; 'brown' in men_lib)
# the look he picked (December 2026, "B strong"): clear jaw and brow, slimmer cheeks, cleaner nose; on top of each man's own face
APPEAL_B = ([T('head-fat-decr', .3), T('chin-prominent-incr', .35), T('chin-bones-incr', .3), T('eyebrows-trans-forward', .2), T('forehead-nubian-incr', .3),
             T('nose-scale-horiz-decr', .1), T('nose-hump-decr', .2), T('mouth-cupidsbow-incr', .4), T('neck-scale-horiz-incr', .2),
             T('head-square', .3), T('chin-width-incr', .2), T('eyebrows-angle-up', .1), T('mouth-scale-depth-incr', .2)]   # (brows level, not a frown)
            + LRt('cheek-volume-decr', .25) + LRt('cheek-bones-incr', .3) + LRt('eye-height2-decr', .15))
for _n in list(FACE2): FACE2[_n] = FACE2[_n] + APPEAL_B
TONE2 = {'Tunde': 'brown', 'Emeka': 'caramel', 'Dayo': 'medium', 'Chidi': 'dark', 'Musa': 'caramel', 'Femi': 'medium', 'Segun': 'brown', 'Baba Sule': 'medium', 'Sgt Okon': 'dark'}
if 'MEN' in globals():
    for _n, _t in TONE2.items():
        if _n in MEN:
            MEN[_n]['tone'] = _t; _c = SKIN[_t]; MEN[_n]['lips'] = (_c[0] * .85, _c[1] * .62, _c[2] * .62)
BROWS2 = {'Chidi': 'eyebrow006', 'Sgt Okon': 'eyebrow006', 'Segun': 'eyebrow004', 'Baba Sule': 'eyebrow003'}
EYE = dict(k=1.38, white=(.3, .28, .265))   # (a full iris: his lids now cover the rest)
SKIN_DETAIL = .55
SKIN_LIFT = 1.8   # (lighter than the first make: the face reads better in the game's light)

def make_man2(name, x=0., subdiv=1, clothes=()):
    from bl_ext.blender_org.mpfb.services import AssetService
    P = MEN[name]; B = MBODY[P['body']]; HS = svc()
    info = HS._create_default_human_info_dict()
    phen = dict(B['phen']); phen['age'] = P['age']; phen['race'] = dict(african=1., asian=0., caucasian=0.)
    br = BROWS2.get(name, 'eyebrow004')
    info.update(name=name, phenotype=phen, rig='mixamo', eyes='high-poly/high-poly.mhclo', eyebrows=f'{br}/{br}.mhclo', eyelashes='eyelashes01/eyelashes01.mhclo',
                teeth='', tongue='', hair='', proxy='', targets=merge(B['targets'], FACE2.get(name) or face_m()), clothes=list(clothes),
                skin_mhmat=P['skin'], skin_material_type='MAKESKIN', eyes_material_type='MAKESKIN')
    st = HS.get_default_deserialization_settings(); st['subdiv_levels'] = subdiv; st['load_clothes'] = bool(clothes)
    bpy.ops.object.select_all(action='DESELECT')
    body = HS.deserialize_from_dict(info, st); rig = body.parent or body
    rig.location.x = x; rig.name = 'NW_' + name.replace(' ', '_')
    for o in [rig] + list(rig.children_recursive): o['nw'] = name
    skin_path = str(AssetService.find_asset_absolute_path(P['skin'], 'skins'))
    tune(name, rig, body, skin_path, dict(skin=SKIN[P['tone']], lips=P.get('lips')))
    makeup_masks(name, rig, body)
    m = skin_material(name, skin_path, skin=tuple(c * SKIN_LIFT for c in SKIN[P['tone']]), lips=P.get('lips'), detail=SKIN_DETAIL); paint_layers(m, grey=P.get('beard') == 'grey', beard=bool(P.get('beard')))
    for sl in body.material_slots: sl.material = m
    log('man2', name, P['body'], 'height', round(body.dimensions.z, 3))
    return rig, body

def paint_layers(m, grey=False, beard=True, brow_col=(.014, .011, .009), brow_k=.78):
    """brows (strong: the brow cards are hidden) and a beard, mixed over the skin from the head's painted values"""
    nt = m.node_tree; L = nt.links; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    cur = b.inputs['Base Color'].links[0].from_socket
    def layer(key, col, k, noise=None):
        nonlocal cur
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = key; a.attribute_type = 'GEOMETRY'; f = a.outputs['Fac']
        if noise:
            bn = nt.nodes.new('ShaderNodeTexNoise'); bn.inputs['Scale'].default_value = noise; bn.inputs['Detail'].default_value = 2.
            br = nt.nodes.new('ShaderNodeMapRange'); br.inputs['From Min'].default_value = .3; br.inputs['From Max'].default_value = .55; L.new(bn.outputs['Fac'], br.inputs['Value'])
            mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'; L.new(f, mm.inputs[0]); L.new(br.outputs['Result'], mm.inputs[1]); f = mm.outputs[0]
        mk = nt.nodes.new('ShaderNodeMath'); mk.operation = 'MULTIPLY'; mk.inputs[1].default_value = k; L.new(f, mk.inputs[0])
        n = nt.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = 'MIX'
        L.new(mk.outputs[0], next(i for i in n.inputs if i.name == 'Factor' and i.type == 'VALUE'))
        L.new(cur, next(i for i in n.inputs if i.name == 'A' and i.type == 'RGBA')); next(i for i in n.inputs if i.name == 'B' and i.type == 'RGBA').default_value = (*col, 1)
        cur = next(o for o in n.outputs if o.type == 'RGBA')
    layer('mk_brow2', brow_col if not grey else (.06, .057, .055), brow_k)
    if beard: layer('mk_beard', (.01, .008, .007) if not grey else (.24, .23, .22), .85, noise=1400.)
    L.new(cur, b.inputs['Base Color'])
    sc = b.inputs.get('Subsurface Color')
    if sc is not None and sc.is_linked: L.new(cur, sc)

def _sm2(x, a, b):
    t = max(0., min(1., (x - a) / (b - a))); return t * t * (3 - 2 * t)

def native_head(name):
    """<name>.head: his own head, cut off the body along the base of the neck (the body hides it: NW_HideOldHead), with its
    uvs, weights and painted masks; <name>.eyes: his own eyeballs. Brows from his brow cards, the beard by where it grows."""
    rig = bpy.data.objects['NW_' + name.replace(' ', '_')]; body = bpy.data.objects[name + '.body']; me = body.data
    for o in list(bpy.data.objects):
        if o.get('nw_head') == name: bpy.data.objects.remove(o, do_unlink=True)
    V = _rest_positions(body); n = len(V)
    neck = rig.matrix_world @ rig.pose.bones['mixamorig:Neck'].head; hb = rig.matrix_world @ rig.pose.bones['mixamorig:Head'].head
    zc = neck.z + .012
    # only the real body (MakeHuman keeps helper geometry in the same mesh, hidden by a mask)
    hm = next((m for m in body.modifiers if m.type == 'MASK' and m.name.startswith('Hide')), None)
    gi = body.vertex_groups[hm.vertex_group].index if hm and hm.vertex_group in body.vertex_groups else None
    real = [True] * n
    if gi is not None:
        real = [any(g.group == gi and g.weight > .5 for g in v.groups) for v in me.vertices]
    polys = [tuple(p.vertices) for p in me.polygons]
    c0 = Vector(((hb.x + neck.x) / 2, (hb.y + neck.y) / 2, 0))
    def is_head(i): return real[i] and V[i].z > zc and (Vector((V[i].x, V[i].y, 0)) - c0).length < .16
    hf = [all(is_head(i) for i in p) for p in polys]
    cnt_all = [0] * n; cnt_head = [0] * n
    for p, h_ in zip(polys, hf):
        if not all(real[i] for i in p): continue
        for i in p:
            cnt_all[i] += 1
            if h_: cnt_head[i] += 1
    inner = [cnt_all[i] > 0 and cnt_all[i] == cnt_head[i] for i in range(n)]
    faces = [p for p in polys if all(real[i] for i in p) and any(inner[i] for i in p)]
    pidx = [k for k, p in enumerate(polys) if all(real[i] for i in p) and any(inner[i] for i in p)]
    used = sorted({i for p in faces for i in p}); ix = {i: k for k, i in enumerate(used)}
    hme = bpy.data.meshes.new(name + '.head'); hme.from_pydata([V[i] - Vector(rig.location) + Vector(rig.location) for i in used], [], [[ix[i] for i in p] for p in faces]); hme.update()
    h = bpy.data.objects.new(name + '.head', hme); body.users_collection[0].objects.link(h); h['nw'] = name; h['nw_head'] = name
    # uvs
    if me.uv_layers:
        src = me.uv_layers[0].data; uv = hme.uv_layers.new(name='UVMap'); k = 0
        for pi in pidx:
            p = me.polygons[pi]
            for li in p.loop_indices: uv.data[k].uv = src[li].uv; k += 1
    # weights
    names = {g.index: g.name for g in body.vertex_groups if g.name.startswith('mixamorig:')}
    grp = {}
    for i in used:
        for g in me.vertices[i].groups:
            if g.group in names and g.weight > .001:
                nm = names[g.group]
                if nm not in grp: grp[nm] = h.vertex_groups.new(name=nm)
                grp[nm].add([ix[i]], g.weight, 'REPLACE')
    # painted masks from the body (lips, liner, brow from his own cards)
    for key in ('mk_lips', 'mk_blush', 'mk_liner', 'mk_brow'):
        a = me.attributes.get(key)
        vals = [a.data[i].value for i in used] if a else [0.] * len(used)
        if key == 'mk_brow': vals = [0.] * len(used)   # (the soft fill is replaced by mk_brow2)
        b_ = hme.attributes.new(key, 'FLOAT', 'POINT'); b_.data.foreach_set('value', vals)
    kids = list(rig.children_recursive); brow = next((o for o in kids if o.type == 'MESH' and ('eyebrow' in o.name.lower() or o.name.lower().endswith('.brows'))), None)
    HV = [V[i] for i in used]
    b2 = _near(HV, brow, *globals().get('BROW_BAND', (.003, .0065))) if brow else [0.] * len(used)
    log('brow', name, brow.name if brow else None, round(sum(b2), 1))
    a = hme.attributes.new('mk_brow2', 'FLOAT', 'POINT'); a.data.foreach_set('value', [float(max(0., min(1., x))) for x in b2])
    # the beard: placed from his own lips (the mk_lips mask MakeHuman's lip targets left on the head), in metres
    oL, oR = our_eyes(name); om = (oL + oR) / 2; s = (oR - oL).length / .0797
    kind = globals().get('MEN', {}).get(name, {}).get('beard'); beard = []
    la = hme.attributes.get('mk_lips'); LV = [la.data[k].value for k in range(len(HV))] if la else [0.] * len(HV)
    lp = [p for p, v in zip(HV, LV) if v > .3 and abs(p.x - om.x) < .04]
    if lp: zt, zb, mz = max(p.z for p in lp), min(p.z for p in lp), sum(p.z for p in lp) / len(lp); hw = max(abs(p.x - om.x) for p in lp)
    else: mz = om.z - .072 * s; zt, zb, hw = mz + .007, mz - .008, .024
    for p, lv in zip(HV, LV):
        x = p.x - om.x; ax = abs(x); y = p.y - om.y; z = p.z; b = 0.
        if kind:
            front = 1 - _sm2(y, .02, .045)
            must = _sm2(z, zt + .0015, zt + .003) * (1 - _sm2(z, zt + .009, zt + .012)) * (1 - _sm2(ax, hw - .002, hw + .004)) * front
            chin = (1 - _sm2(z, zb - .004, zb - .001)) * _sm2(z, zb - .055, zb - .045) * (1 - _sm2(ax, .018, .026)) * front
            cheek = (1 - _sm2(z, mz + .006, mz + .016)) * _sm2(z, zb - .06, zb - .05) * _sm2(ax, hw - .004, hw + .004) * (1 - _sm2(ax, .058, .066)) * (1 - _sm2(y, .03, .05))
            under = (1 - _sm2(z, zb - .05, zb - .04)) * _sm2(z, zb - .085, zb - .075) * (1 - _sm2(ax, .04, .05)) * (1 - _sm2(y, .03, .05))
            if kind == 'moustache': b = must
            elif kind == 'goatee': b = max(must, chin * (1 - _sm2(ax, .012, .018)))
            elif kind == 'full': b = max(must, chin, cheek, under * .8)
            elif kind == 'grey': b = max(must * .8, chin, cheek * .25)
            elif kind == 'stubble': b = max(must, chin, cheek, under) * .7
            b *= 1 - min(1., lv / .15)   # (never on the lips)
        beard.append(b)
    a = hme.attributes.new('mk_beard', 'FLOAT', 'POINT'); a.data.foreach_set('value', beard)
    h['nw_T'] = [om.x, om.y, om.z, 0., 0., 0., 0., s]
    h.parent = rig; h.matrix_parent_inverse = rig.matrix_world.inverted()
    am = h.modifiers.new('Armature', 'ARMATURE'); am.object = rig
    sub = h.modifiers.new('Smooth', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1
    for p in hme.polygons: p.use_smooth = True
    hme.materials.append(body.data.materials[0])
    # the body lets go of its head
    g = body.vertex_groups.get('NW_OldHead') or body.vertex_groups.new(name='NW_OldHead')
    g.remove(list(range(n))); g.add([i for i in range(n) if inner[i]], 1., 'REPLACE')
    mk = body.modifiers.get('NW_HideOldHead') or body.modifiers.new('NW_HideOldHead', 'MASK')
    mk.vertex_group = 'NW_OldHead'; mk.invert_vertex_group = True
    ixm = list(body.modifiers).index(mk); sb = next((k for k, m in enumerate(body.modifiers) if m.type == 'SUBSURF'), None)
    if sb is not None and ixm > sb: body.modifiers.move(ixm, sb)
    # his eyes: the MakeHuman eyeballs as they are (inside his lids)
    e0 = bpy.data.objects[name + '.high-poly']; dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    subs = [m for m in e0.modifiers if m.type == 'SUBSURF']
    for m in subs: m.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); ev = e0.evaluated_get(dg); em = bpy.data.meshes.new_from_object(ev)
    for m in subs: m.show_viewport = True
    em.transform(e0.matrix_world); em.name = name + '.eyes'
    eo = bpy.data.objects.new(name + '.eyes', em); body.users_collection[0].objects.link(eo); eo['nw'] = name; eo['nw_head'] = name
    gg = eo.vertex_groups.new(name='mixamorig:Head'); gg.add(list(range(len(em.vertices))), 1., 'REPLACE')
    eo.parent = rig; eo.matrix_parent_inverse = rig.matrix_world.inverted(); a2 = eo.modifiers.new('Armature', 'ARMATURE'); a2.object = rig
    for p in em.polygons: p.use_smooth = True
    for o in kids:
        if any(k in o.name for k in ('high-poly', 'eyebrow', 'eyelash', 'teeth', 'tongue')): o.hide_render = True; o.hide_set(True)
    log('native head', name, len(used), 'verts', len(faces), 'faces; beard', kind, round(sum(beard), 1), 'brow', round(sum(b2), 1))
    return h, eo

def build2(name, x):
    t = time.time(); P = MEN[name]
    for o in list(bpy.data.objects):
        if o.get('nw') == name: bpy.data.objects.remove(o, do_unlink=True)
    r, b = make_man2(name, x=x, clothes=PREVIEW_WEAR_M)
    h, eo = native_head(name); eye_mats(name)
    if 'face_keys' in globals(): face_keys(name)   # blink, mouth_open, smile (face_units.py)
    kind, src = P['hair']
    if kind == 'cap': haircut(name, src)
    elif kind == 'dl':
        head_scalp(name, front=.056)
        hh = dreads_src().copy(); hh.data = hh.data.copy(); hh.name = 'HAIR_' + name.replace(' ', '_'); bpy.context.scene.collection.objects.link(hh)
        hh.hide_render = False; hh.hide_set(False); fit(hh, name, **P.get('hair_fit', dict(lift=.006)))
        trim_front(hh, name); hh.data.materials.clear(); hh.data.materials.append(dreads_mat())
        for pl in hh.data.polygons: pl.material_index = 0
        to_head(hh, name)
    log('built2', name, round(time.time() - t, 1), 's')
    return r, b

# ---- Tobi: the schoolboy (about 14), who takes the old scanned schoolboy's part in the street (white shirt, navy trousers)
if 'MEN' in globals() and 'Tobi' not in MEN:
    MBODY['Boy'] = dict(phen=dict(gender=1., age=.26, muscle=.5, weight=.42, proportions=.5, height=.42), targets=[T('stomach-tone-incr', .5)])
    MEN['Tobi'] = dict(body='Boy', tone='medium', age=.26, skin=YOUNG_M, hair=('cap', 'low'), beard=None, lips=None, shape={})
    _c = SKIN['medium']; MEN['Tobi']['lips'] = (_c[0] * .85, _c[1] * .62, _c[2] * .62)
    FACE2['Tobi'] = face_m('head-round', .15, .15, [T('head-age-decr', .6), T('mouth-angles-up', .2), T('nose-scale-vert-decr', .15)])
    TONE2['Tobi'] = 'medium'
    if 'PAL' in globals() and 'Emeka' in PAL:
        PAL['Tobi'] = dict(PAL['Emeka']); PAL['Tobi'].update(polo='#f4f4f2', chinos='#1f2d4d', tee='#f4f4f2', jersey='#0f8a4a', jshorts='#f2f2f2')
TOBI_KEYS = ['polo', 'tee_jeans', 'jersey']
