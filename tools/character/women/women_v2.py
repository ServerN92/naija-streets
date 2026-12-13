"""Naija Streets: the women, second make (December 2026), as men_v2.py for the men: her own MakeHuman head stays (the swapped
sculpt had no eyelids and a pencil neck), the face is shaped with MakeHuman's own targets (one approved face for all, plus her
own changes), her eyes sit inside her lids, the skin keeps the MakeHuman skin's detail under her tone, brows painted on.
Run after wload.py and men_v2.py (which holds native_head, paint_layers): build2w(name, x), then dress / export as before."""
import bpy, time

def LRw(n, v): return [T('l-' + n, v), T('r-' + n, v)]
WFACE = ([T('measure-neck-circ-incr', .2), T('head-oval', .4), T('head-fat-decr', .35), T('head-scale-horiz-decr', .1), T('forehead-temple-decr', .2),
          T('chin-width-decr', .3), T('chin-bones-decr', .3), T('chin-jaw-drop-decr', .2), T('chin-height-decr', .1),
          T('nose-width2-incr', .2), T('nose-flaring-incr', .15), T('nose-point-width-incr', .1), T('nose-scale-vert-decr', .1),
          T('mouth-upperlip-volume-incr', .08), T('mouth-lowerlip-volume-incr', .14), T('mouth-scale-horiz-decr', .12), T('mouth-cupidsbow-incr', .35), T('mouth-angles-up', .18),
          T('eyebrows-trans-up', .2), T('eyebrows-angle-up', .15)]
         + LRw('eye-scale-decr', .18) + LRw('eye-height2-decr', .2) + LRw('eye-height1-decr', .1) + LRw('eye-height3-decr', .1) + LRw('eye-eyefold-down', .2)
         + LRw('cheek-bones-incr', .3) + LRw('cheek-volume-decr', .1) + LRw('eye-corner1-up', .15) + LRw('eye-bag-decr', .5))
# the same clearer definition for the women, kept soft: cheekbones, a cleaner nose, a little chin; no square jaw
WFACE = WFACE + [T('chin-prominent-incr', .15), T('nose-scale-horiz-decr', .1), T('nose-hump-decr', .15), T('eyebrows-trans-backward', .15), T('eyebrows-angle-up', .1)] + LRw('cheek-inner-decr', .15) + LRw('cheek-bones-incr', .15)
BROW_BAND = (.0013, .0036)   # (her brows thin and shaped, not a man's)
W_SKIN_LIFT = 1.5
LOOK2 = {   # her hair (as build_women.LOOK)
    'Amaka': ('dl', 'HAIR_cornrows', dict(scale=1.0, lift=.006)), 'Ada': ('dl', 'HAIR_afro', dict(width=.30, lift=.03)), 'Chioma': ('mh', 'ponytail01', {}),
    'Bisi': ('mh', 'long01', {}), 'Kemi': ('mh', 'short02', {}), 'Funmi': ('mh', 'bob02', {}), 'Mama Nkechi': ('gele', None, {}), 'Iya Basira': ('scarf', None, {}),
    'Sgt Halima': ('dl', 'HAIR_cornrows', dict(scale=1.0, lift=.006)),   # (neat, pulled back: a sergeant; the bun styles put strands across her face)
}

def to_head(h, name):
    rig = bpy.data.objects['NW_' + name.replace(' ', '_')]
    mw = h.matrix_world.copy(); h.parent = rig; h.matrix_world = mw
    g = h.vertex_groups.get('mixamorig:Head') or h.vertex_groups.new(name='mixamorig:Head'); g.add(list(range(len(h.data.vertices))), 1., 'REPLACE')
    if not any(m.type == 'ARMATURE' for m in h.modifiers): m = h.modifiers.new('Armature', 'ARMATURE'); m.object = rig
    h['nw'] = name; h['nw_hair'] = 1

def make_woman2(name, x=0., subdiv=1, clothes=()):
    from bl_ext.blender_org.mpfb.services import AssetService
    P = WOMEN[name]; B = BODY[P['body']]; HS = svc()
    info = HS._create_default_human_info_dict()
    phen = dict(B['phen']); phen['age'] = P['age']; phen['race'] = dict(african=1., asian=0., caucasian=0.)
    info.update(name=name, phenotype=phen, rig='mixamo', eyes='high-poly/high-poly.mhclo', eyebrows=P.get('brows', BROWS), eyelashes=P.get('lashes', LASHES),
                teeth='', tongue='', hair=P['hair'], proxy='', targets=merge(B['targets'], WFACE, P['face']), clothes=list(clothes),
                skin_mhmat=P['skin'], skin_material_type='MAKESKIN', eyes_material_type='MAKESKIN')
    st = HS.get_default_deserialization_settings(); st['subdiv_levels'] = subdiv; st['load_clothes'] = bool(clothes)
    bpy.ops.object.select_all(action='DESELECT')
    body = HS.deserialize_from_dict(info, st); rig = body.parent or body
    rig.location.x = x; rig.name = 'NW_' + name.replace(' ', '_')
    for o in [rig] + list(rig.children_recursive): o['nw'] = name
    skin_path = str(AssetService.find_asset_absolute_path(P['skin'], 'skins'))
    tune(name, rig, body, skin_path, dict(skin=SKIN[P['tone']], lips=P.get('lips', (.4, .08, .1))))
    if P.get('booty'): add_booty(body, rig, P['booty'])
    makeup_masks(name, rig, body)
    sk = tuple(c * W_SKIN_LIFT for c in SKIN[P['tone']]); lp = P.get('lips', (.4, .08, .1))
    lp = tuple(a * .5 + b * .4 for a, b in zip(lp, sk))   # (her own lip colour, softened toward her skin: natural, not painted)
    m = skin_material(name, skin_path, skin=sk, lips=lp, detail=SKIN_DETAIL)
    paint_layers(m, beard=False, brow_col=(.04, .028, .022), brow_k=.45)
    for sl in body.material_slots: sl.material = m
    log('woman2', name, P['body'], 'height', round(body.dimensions.z, 3))
    return rig, body

def build2w(name, x):
    t = time.time(); kind, src, opt = LOOK2[name]
    for n in ('HAIR_cornrows', 'HAIR_afro', 'HAIR_bun'):   # the downloaded hairs are kept: let go of her before she is rebuilt
        hh = bpy.data.objects.get(n)
        if hh and hh.get('nw') == name:
            mw = hh.matrix_world.copy(); hh.parent = None; hh.matrix_world = mw; del hh['nw']
            for m in list(hh.modifiers):
                if m.type == 'ARMATURE': hh.modifiers.remove(m)
    for o in list(bpy.data.objects):
        if o.get('nw') == name: bpy.data.objects.remove(o, do_unlink=True)
    r, b = make_woman2(name, x=x, clothes=PREVIEW_WEAR)
    mh = None
    if kind == 'mh':
        o = next((c for c in r.children_recursive if src in c.name), None)
        if o:
            mh = as_mesh([o], 'HAIR_' + name.replace(' ', '_')); mh.data.materials.clear()
            for sl in o.material_slots: mh.data.materials.append(sl.material)
            bpy.data.objects.remove(o, do_unlink=True)
    h, eo = native_head(name); eye_mats(name)
    if 'face_keys' in globals(): face_keys(name)   # blink, mouth_open, smile (face_units.py)
    if kind in ('dl', 'mh'): head_scalp(name, front=.052)
    if kind == 'dl':
        hh = bpy.data.objects[src]; hh.hide_render = False; hh.hide_set(False); fit(hh, name, **opt); to_head(hh, name)
    elif kind == 'mh' and mh: fit(mh, name, width=None, lift=.004); to_head(mh, name)
    elif kind == 'gele': gele2(name)
    elif kind == 'scarf': scarf(name)
    log('built2w', name, round(time.time() - t, 1), 's')
    return r, b
