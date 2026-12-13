# NAIJA STREETS hairstyles: every style as one small game mesh, fitted to a reference head, plus how it sits on every
# person's head (a scale and an anchor), so the game can put any style on anybody. Runs in a background Blender:
#   blender -b naija_women.blend -P hair_job.py -- women      the shared styles (MakeHuman + downloaded hairs), the women's fits,
#                                                              their low-cut caps, pictures of every style on Amaka
#   blender -b naija_men.blend   -P hair_job.py -- men         the men's fits for the shared styles, their caps (low, fade,
#                                                              waves, mohawk), pictures on Tunde
# Output: naija_rooms/hair/out/  hair_<style>.glb  hair_<style>_<pid>.glb (caps)  thumbs/<style>.png  hair_women.json / hair_men.json
import bpy, bmesh, os, sys, time, json, math, traceback
import numpy as np
from mathutils import Vector, Matrix
MODE = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'women'
R = r'C:\Users\user\Documents\naija_rooms'; W0 = os.path.join(R, 'women'); M0 = os.path.join(R, 'men')
HOUT = os.path.join(R, 'hair', 'out'); TH = os.path.join(HOUT, 'thumbs'); TEX = os.path.join(HOUT, 'tex'); SRC_BLEND = os.path.join(R, 'hair', 'hair_srcs.blend')
for d in (HOUT, TH, TEX): os.makedirs(d, exist_ok=True)
LOGF = os.path.join(R, 'hair', 'job_log.txt')
def log(*a):
    with open(LOGF, 'a', encoding='utf-8') as f: f.write(time.strftime('%H:%M:%S ') + MODE + ' ' + ' '.join(str(x) for x in a) + '\n')
exec(compile(open(os.path.join(W0 if MODE == 'women' else M0, 'wload.py' if MODE == 'women' else 'mload.py'), encoding='utf8').read(), 'load.py', 'exec'), globals())

# ------------------------------------------------------------------------------------------------ the styles
# id, name, source (an object in the file, or an MakeHuman hair), fit options, tint (luminance x colour; None = as it is), who wears it
# cat: cut (barber), natural, braids, euro, wig; price in naira; long: hangs below the neck (the game lets it follow the shoulders)
STYLES = [
 dict(id='cornrows', name='Cornrows', src='HAIR_cornrows', fit=dict(scale=1.0, lift=.006), cat='braids', sex='fm', price=[6000, 8000], tint=None),
 dict(id='afro', name='Afro', src='HAIR_afro', fit=dict(width=.30, lift=.03), fitm=dict(width=.27, lift=.02), cat='natural', sex='fm', price=[4000, 5000], tint=None),
 dict(id='puff', name='Afro puff', src='HAIR_bun', fit=dict(scale=1.0, lift=.004), cat='natural', sex='f', price=[5000], tint=None),
 dict(id='locs', name='Locs (dreadlocks)', src='HAIR_dreads', fit=dict(scale=1.0, lift=.004), cat='natural', sex='fm', price=[15000, 12000], tint=(.02, .015, .012), rng=(.3, .9), long=1),
 dict(id='ponytail', name='Sleek ponytail', src='HAIR_Chioma', fit=dict(lift=.004), cat='euro', sex='f', price=[7000], tint=None, long=1),
 dict(id='bone', name='Bone straight (wig)', src='HAIR_Bisi', fit=dict(lift=.004), cat='wig', sex='f', price=[120000], tint=None, long=1),
 dict(id='bone_blonde', name='Blonde bone straight (wig)', src='HAIR_Bisi', fit=dict(lift=.004), cat='wig', sex='f', price=[150000], tint=(.62, .42, .16), rng=(.35, 1.3), long=1),
 dict(id='bone_wine', name='Wine bone straight (wig)', src='HAIR_Bisi', fit=dict(lift=.004), cat='wig', sex='f', price=[150000], tint=(.30, .03, .06), rng=(.35, 1.3), long=1),
 dict(id='short_nat', name='Short natural', src='HAIR_Kemi', fit=dict(lift=.004), cat='natural', sex='f', price=[3000], tint=None),
 dict(id='bob', name='Bob (wig)', src='HAIR_Funmi', fit=dict(lift=.004), cat='wig', sex='f', price=[80000], tint=None),
 dict(id='bob_brown', name='Brown bob (wig)', src='HAIR_Funmi', fit=dict(lift=.004), cat='wig', sex='f', price=[90000], tint=(.26, .13, .06), rng=(.35, 1.3)),
 dict(id='bob_red', name='Red bob (wig)', src='HAIR_Funmi', fit=dict(lift=.004), cat='wig', sex='f', price=[95000], tint=(.55, .09, .05), rng=(.35, 1.3)),
 dict(id='pixie', name='Pixie bob (wig)', src='mh:bob01', fit=dict(lift=.004), cat='wig', sex='f', price=[70000], tint=(.02, .015, .012), rng=(.5, 1.2)),
 dict(id='pixie_blue', name='Blue pixie (wig)', src='mh:bob01', fit=dict(lift=.004), cat='wig', sex='f', price=[85000], tint=(.05, .12, .45), rng=(.4, 1.3)),
 dict(id='boxbraids', name='Box braids', src='mh:braid01', fit=dict(lift=.004), cat='braids', sex='fm', price=[12000, 10000], tint=(.02, .015, .012), rng=(.5, 1.2), long=1),
 dict(id='knotless', name='Knotless braids, brown', src='mh:braid01', fit=dict(lift=.004), cat='braids', sex='f', price=[18000], tint=(.22, .11, .05), rng=(.45, 1.3), long=1),
 dict(id='sidepart', name='Side part', src='mh:short01', fit=dict(lift=.004), cat='euro', sex='m', price=[3500], tint=(.02, .015, .012), rng=(.5, 1.2)),
 dict(id='slick', name='Slick back', src='mh:short02', fit=dict(lift=.004), cat='euro', sex='m', price=[3500], tint=(.02, .015, .012), rng=(.5, 1.2)),
 dict(id='curtains', name='Curtains', src='mh:short03', fit=dict(lift=.004), cat='euro', sex='m', price=[4000], tint=(.02, .015, .012), rng=(.5, 1.2)),
 dict(id='messy', name='Messy crop', src='mh:short04', fit=dict(lift=.004), cat='euro', sex='fm', price=[4000, 4000], tint=(.02, .015, .012), rng=(.2, .7)),
]
CAPS_M = [('lowcut', 'Low cut', 'low', 2000), ('fade', 'Skin fade', 'fade', 2500), ('waves', '360 waves', 'waves', 3000), ('mohawk', 'Mohawk', 'low', 3500)]
IDS_W = {'Mama Nkechi': 'p_nkechi', 'Iya Basira': 'p_basira', 'Sgt Halima': 'p_halima'}
def pid(name): return IDS_W.get(name, 'p_' + name.lower()) if MODE == 'women' else man_id(name)
PEOPLE = list(WOMEN) if MODE == 'women' else list(MEN)
REF = 'Amaka' if MODE == 'women' else 'Tunde'

# ------------------------------------------------------------------------------------------------ helpers
def rig_of(name): return bpy.data.objects['NW_' + slug(name)]
def head_info(name):
    H = head_of(name); rig = rig_of(name); o = rig.location
    nk = rig.data.bones.get('mixamorig:Neck'); hd = rig.data.bones.get('mixamorig:Head')
    H['neckz'] = float((rig.matrix_world @ nk.head_local).z - o.z) if nk else H['eyez'] - .16 - o.z
    H['headz'] = float((rig.matrix_world @ hd.head_local).z - o.z) if hd else H['neckz'] + .06
    return H
def copy_mesh(src, name):
    """a plain copy of a hair object in world space (modifiers applied, no parent, no armature)"""
    return as_mesh([src], name)
def pixels(img):
    w, h = img.size; a = np.zeros(w * h * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(h, w, 4)
def to_lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def to_srgb(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
def baked_tex(src_img, tint, rng, alpha, key, size=512):
    """the hair picture as the game shows it: its light and dark as detail, coloured by the tint"""
    path = os.path.join(TEX, key + '.png')
    px = pixels(src_img); rgb = to_lin(px[..., :3]); a = px[..., 3:4] if alpha else np.ones_like(px[..., 3:4])
    if tint is not None:
        bw = rgb @ np.array([.2126, .7152, .0722]); t = np.array(tint[:3])
        if rng: r0, r1 = rng; f = np.clip(r0 + bw * (r1 - r0), min(r0, r1), max(r0, r1)); rgb = t[None, None] * f[..., None]
        else: rgb = bw[..., None] * t[None, None]
    a = np.where(a > .03, np.clip(.4 + a * 1.4, 0, 1), 0.)   # thin strands at the crown made solid (the game cuts the alpha at one level, no soft blending)
    out = np.concatenate([to_srgb(rgb), a], 2)
    h, w = out.shape[:2]
    im = bpy.data.images.new('T_' + key, w, h, alpha=True); im.pixels.foreach_set(np.clip(out, 0, 1).astype(np.float32).ravel())
    if max(w, h) > size: im.scale(size, int(h * size / w))
    im.filepath_raw = path; im.file_format = 'PNG'; im.save(); return im
def hair_src_mat(m):
    """what a hair material is made of: its picture, the tint it is multiplied by, the range, whether it has holes"""
    nt = m.node_tree if m and m.use_nodes else None
    if not nt: return dict(img=None, tint=None, rng=None, alpha=False)
    texs = [n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image]
    col = next((t for t in texs if 'normal' not in t.image.name.lower()), None)
    mix = next((n for n in nt.nodes if n.type == 'MIX' and n.blend_type == 'MULTIPLY'), None); tint = None
    if mix:
        for s in mix.inputs:
            if s.type == 'RGBA' and not s.is_linked: tint = tuple(s.default_value)[:3]
    mr = next((n for n in nt.nodes if n.type == 'MAP_RANGE'), None)
    P = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    return dict(img=col.image if col else None, tint=tint, rng=(mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value) if mr else None,
                alpha=bool(P and P.inputs['Alpha'].is_linked), color=tuple(P.inputs['Base Color'].default_value)[:3] if P else (.02, .015, .012))
def game_mat(key, img=None, color=(.02, .015, .012), alpha=False, rough=.55):
    m = bpy.data.materials.new('G_' + key); m.use_nodes = True; nt = m.node_tree; P = nt.nodes['Principled BSDF']
    P.inputs['Roughness'].default_value = rough; P.inputs['Metallic'].default_value = 0.
    if img is not None:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.links.new(t.outputs['Color'], P.inputs['Base Color'])
        if alpha:
            nt.links.new(t.outputs['Alpha'], P.inputs['Alpha'])
            for k, v in (('blend_method', 'CLIP'), ('surface_render_method', 'DITHERED')):
                try: setattr(m, k, v)
                except Exception: pass
            try: m.alpha_threshold = .32
            except Exception: pass
    else: P.inputs['Base Color'].default_value = (*color, 1)
    m.use_backface_culling = False
    return m
def export_glb(o, path):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    args = dict(filepath=path, use_selection=True, export_format='GLB', export_yup=True, export_apply=True, export_extras=True, export_skins=False,
                export_animations=False, export_lights=False, export_cameras=False, export_image_format='WEBP', export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
    try: bpy.ops.export_scene.gltf(**args)
    except TypeError:
        args.pop('export_image_format', None); bpy.ops.export_scene.gltf(**args)
    log('glb', os.path.basename(path), os.path.getsize(path) // 1024, 'KB', len(o.data.vertices), 'verts')
def prep_for_game(o, mat, name):
    """one material, a name, custom props the game reads, no modifiers"""
    for m in list(o.modifiers): o.modifiers.remove(m)
    o.data.materials.clear(); o.data.materials.append(mat); o.name = name; o.data.name = name
    for k in list(o.keys()): del o[k]

# ------------------------------------------------------------------------------------------------ sources
SRC = {}
def mh_hair(h):
    """a MakeHuman hair as a plain mesh (made on a body of the kind the heads were fitted from)"""
    r, b = make('_hsrc_' + h, 'Figure 8' if MODE == 'women' else 'Figure 8', x=8., hair=h + '/' + h + '.mhclo')
    o = next((c for c in r.children_recursive if c.name.endswith('.' + h)), None)
    if not o: raise RuntimeError('no hair ' + h + ' in ' + str([c.name for c in r.children_recursive]))
    m = copy_mesh(o, 'SRC_' + h); m.data.materials.clear()
    for sl in o.material_slots: m.data.materials.append(sl.material)
    for c in list(r.children_recursive): bpy.data.objects.remove(c, do_unlink=True)
    bpy.data.objects.remove(r, do_unlink=True)
    return m
def source(spec):
    s = spec['src']
    if s in SRC: return SRC[s]
    if s.startswith('mh:'): SRC[s] = mh_hair(s[3:]); return SRC[s]
    o = bpy.data.objects.get(s)
    if not o:   # (a hair in the other file: the men's locs, the women's afro and cornrows)
        other = os.path.join(M0, 'naija_men.blend') if MODE == 'women' else os.path.join(W0, 'naija_women.blend')
        with bpy.data.libraries.load(other, link=False) as (a, b): b.objects = [s]
        o = b.objects[0]; bpy.context.scene.collection.objects.link(o)
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        for m in list(o.modifiers): o.modifiers.remove(m)
    SRC[s] = o; return o

# ------------------------------------------------------------------------------------------------ pictures
def studio():
    sc = bpy.context.scene
    for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try: sc.render.engine = e; break
        except Exception: pass
    sc.render.resolution_x = sc.render.resolution_y = 256; sc.render.resolution_percentage = 100; sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    try: sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    except Exception: pass
    cd = bpy.data.cameras.new('HairCam'); cd.lens = 85; cam = bpy.data.objects.new('HairCam', cd); sc.collection.objects.link(cam); sc.camera = cam
    for nm, loc, e in (('HK', (-1.2, -2.0, 2.4), 600), ('HF', (1.6, -1.4, 1.8), 250), ('HR', (.4, 1.8, 2.2), 300)):
        ld = bpy.data.lights.new(nm, 'AREA'); ld.energy = e; ld.size = 1.5; lo = bpy.data.objects.new(nm, ld); sc.collection.objects.link(lo); lo.location = loc
        lo.rotation_euler = (Vector((0, 0, 1.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return cam
def shot(cam, H, path, hide):
    """Amaka's / Tunde's head, from the front-left, the style on"""
    for o in hide: o.hide_render = True
    ctr = Vector((H['cx'], H['cy'], H['eyez'] + .05)); d = Vector((-.55, -1.0, .22)).normalized(); cam.location = ctr + d * .92
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
def lights_to(H):
    ctr = Vector((H['cx'], H['cy'], H['eyez'] + .04))
    for nm, loc in (('HK', (-1.2, -2.0, .8)), ('HF', (1.6, -1.4, .3)), ('HR', (.4, 1.8, .7))):
        o = bpy.data.objects[nm]; o.location = ctr + Vector(loc); o.rotation_euler = (ctr - o.location).to_track_quat('-Z', 'Y').to_euler()

# ------------------------------------------------------------------------------------------------ the job
T0 = time.time(); OUTJ = dict(mode=MODE, people={}, styles=[], caps={})
try:
    heads = {}
    for name in PEOPLE:
        try: heads[name] = head_info(name); OUTJ['people'][pid(name)] = dict(name=name, neck=round(heads[name]['neckz'], 4), head=round(heads[name]['headz'], 4), w=round(heads[name]['w'], 4))
        except Exception as e: log('head fail', name, repr(e))
    log('heads', list(heads))
    cam = studio(); lights_to(heads[REF])
    own_hair = [o for o in bpy.data.objects if (o.get('nw_hair') or o.get('nw_headwear')) and o.get('nw') == REF]
    others = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and o.get('nw') and o.get('nw') != REF]   # (the rest of the people, out of the pictures)
    for o in others: o.hide_render = True
    for o in own_hair: o.hide_render = True
    sexes = 'f' if MODE == 'women' else 'm'
    for spec in STYLES:
        if sexes not in spec['sex']: continue
        sid = spec['id']; t0 = time.time()
        try:
            S = source(spec); opts = dict(spec.get('fitm', spec['fit'])) if MODE == 'men' else dict(spec['fit'])
            # the reference copy: fitted to the reference head, then moved so the anchor (head top, with lift and back) is the origin
            ref = copy_mesh(S, 'REF_' + sid); s_ref, H = fit(ref, REF, **opts)
            A = Vector((H['cx'], H['cy'] + opts.get('back', 0.), H['top'] + opts.get('lift', 0.)))
            info = hair_src_mat(S.data.materials[0] if S.data.materials else None)
            tint = spec['tint'] if spec['tint'] is not None else info['tint']; rng = spec.get('rng') if spec['tint'] is not None else info['rng']
            if tint is None and info['img'] is not None: tint, rng = (.02, .015, .012), (.5, 1.2)   # (a hair with no tint of its own: black)
            if info['img'] is not None: mat = game_mat(sid, baked_tex(info['img'], tint, rng, info['alpha'], sid), alpha=info['alpha'])
            else: mat = game_mat(sid, None, color=tint or info['color'])
            prep_for_game(ref, mat, 'hair_' + sid); ref['nw_style'] = sid
            if MODE == 'women' or not os.path.exists(os.path.join(HOUT, f'hair_{sid}.glb')):
                shot(cam, H, os.path.join(TH, sid + '.png'), [])
                ref.data.transform(Matrix.Translation(-A)); ref.data.update()
                export_glb(ref, os.path.join(HOUT, f'hair_{sid}.glb'))
                ref.data.transform(Matrix.Translation(A)); ref.data.update()
            else: shot(cam, H, os.path.join(TH, sid + '_m.png'), [])
            # how it sits on everybody: fit a copy of the reference mesh to each head -> a scale and an anchor (in the person's own frame)
            fits = {}
            for name in heads:
                cp = copy_mesh(ref, 'FIT_' + sid); s_p, Hp = fit(cp, name, **opts); o = rig_of(name).location
                Ap = (Hp['cx'] - o.x, Hp['cy'] + opts.get('back', 0.) - o.y, Hp['top'] + opts.get('lift', 0.) - o.z)
                fits[pid(name)] = dict(k=round(s_p, 4), a=[round(Ap[0], 4), round(Ap[1], 4), round(Ap[2], 4)])
                bpy.data.objects.remove(cp, do_unlink=True)
            bpy.data.objects.remove(ref, do_unlink=True)
            OUTJ['styles'].append(dict(id=sid, name=spec['name'], cat=spec['cat'], sex=spec['sex'], price=spec['price'], long=spec.get('long', 0), fits=fits))
            log('style', sid, 'ref scale %.3f' % s_ref, 'fits', len(fits), '%.0fs' % (time.time() - t0))
        except Exception:
            log('style FAIL', sid, traceback.format_exc()[-1200:])
    # the caps: the women's low cut (their scalp cap), the men's cuts (made on each head)
    for name in heads:
        p = pid(name); o = rig_of(name).location
        try:
            if MODE == 'women':
                cap = head_scalp(name, front=.052); c = copy_mesh(cap, 'CAP_lowcut'); c.data.transform(Matrix.Translation(-o)); c.data.update()
                prep_for_game(c, game_mat('lowcut_' + p, None, color=(.02, .015, .012), rough=.85), 'hair_lowcut'); export_glb(c, os.path.join(HOUT, f'hair_lowcut_{p}.glb'))
                if name == REF: shot(cam, heads[name], os.path.join(TH, 'lowcut.png'), [])
                bpy.data.objects.remove(c, do_unlink=True); OUTJ['caps'].setdefault('lowcut', {})[p] = 1
            else:
                for cid, cname, style, price in CAPS_M:
                    cap = haircut(name, style); col = cut_colour(cap)
                    c = copy_mesh(cap, 'CAP_' + cid)
                    if cid == 'mohawk':   # a crest: only the strip over the crown, a little thicker
                        H = heads[name]; bm = bmesh.new(); bm.from_mesh(c.data); bm.verts.ensure_lookup_table()
                        gone = [v for v in bm.verts if abs(v.co.x - H['cx']) > .026]; bmesh.ops.delete(bm, geom=gone, context='VERTS')
                        for v in bm.verts: v.co += v.normal * .014 * max(0., min(1., (v.co.z - H['eyez'] - .05) / .05))
                        bm.to_mesh(c.data); bm.free(); c.data.update()
                    c.data.transform(Matrix.Translation(-o)); c.data.update()
                    prep_for_game(c, game_mat(f'{cid}_{p}', None, color=col, rough=.85), 'hair_' + cid); export_glb(c, os.path.join(HOUT, f'hair_{cid}_{p}.glb'))
                    if name == REF: shot(cam, heads[name], os.path.join(TH, cid + '.png'), [])
                    bpy.data.objects.remove(c, do_unlink=True); OUTJ['caps'].setdefault(cid, {})[p] = 1
                    OUTJ.setdefault('capinfo', {})[cid] = dict(name=cname, price=price)
                if name == REF:   # bald: the head as it is
                    sc_ = bpy.data.objects.get(name + '.scalp')
                    if sc_: sc_.hide_render = True
                    shot(cam, heads[name], os.path.join(TH, 'bald.png'), [])
                    if sc_: sc_.hide_render = False
        except Exception: log('cap FAIL', name, traceback.format_exc()[-1000:])
    json.dump(OUTJ, open(os.path.join(HOUT, f'hair_{MODE}.json'), 'w'), indent=1)
    log('done %.0fs' % (time.time() - T0))
except Exception:
    log('JOB FAIL', traceback.format_exc()[-2000:])
