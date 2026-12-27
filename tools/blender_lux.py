"""Naija Streets: shared shapes for the billionaires' things (blender_jets.py, blender_billion.py): soft cushions, armchairs,
sofas, beds, tables, a bar, words, marks, pictures. Runs only in a background Blender. Points are (x, z, y), the game's frame."""
import bpy, bmesh, os, sys, math, random
import numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import blender_airroad as AR
from blender_airroad import Acc, box, cyl, tube, material, UP
RND = random.Random(5)
M = {}; A = {}; MARKS = []; WORDS = []


def acc(n):
    if n not in A: A[n] = Acc(n)
    return A[n]


def clear():
    A.clear(); MARKS.clear(); WORDS.clear()
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)


def out(name, sub):
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    d = argv[0] if argv else os.path.join(AR.HOME, 'Documents', 'naija_rooms', 'life', sub); AR.TEX = os.path.join(d, 'tex'); os.makedirs(AR.TEX, exist_ok=True); return d


def tex(name, f, tint, k, n):   # a photo texture in our own colour
    a = AR.down(AR.src_px(name), f)[..., :3]; l = a.mean(-1, keepdims=True)
    return AR.save_img(np.clip(np.array(tint)[None, None, :] * (1 + k * (l - l.mean()) / l.mean()), 0, 1), n)


def marble(n, base, vein, seed, N=512, amt=1.0):   # polished stone with veins, it tiles
    a = AR.noise(N, 40, seed) + .5 * AR.noise(N, 14, seed + 1); v = np.exp(-(a / .045) ** 2) * (.5 + .5 * np.clip(AR.noise(N, 50, seed + 2), -1, 1)); b = np.exp(-((a - .8) / .02) ** 2) * .5
    c = np.array(base)[None, None] * (1 + .05 * AR.noise(N, 30, seed + 3)[..., None]); t = np.clip((v + b) * amt, 0, 1)[..., None]; return AR.save_img(c * (1 - t) + np.array(vein)[None, None] * t, n)


def glow(m, k): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = k; return m


def B(a, x0, x1, z0, z1, y0, y1, m, uv=1.0, bottom=True): box(acc(a), min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1), y0, y1, M[m], uv, True, bottom)
def C(a, x, z, y0, y1, r0, r1, m, n=14): cyl(acc(a), x, z, y0, y1, r0, r1, M[m], n)
def F(a, p, m, up, uv=None, smooth=False): acc(a).face(p, uv or [((q[0] + q[1]) / 2, q[2] / 2) if abs(up[2]) < .5 else (q[0] / 2, q[1] / 2) for q in p], M[m], up, smooth)


_RB = {}
def rbox(sx, sz, sy, r, seg):
    k = (round(sx, 3), round(sz, 3), round(sy, 3), round(r, 3), seg)
    if k not in _RB:
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(sx, sz, sy), verts=bm.verts); r = min(r, .49 * min(sx, sz, sy))
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, profile=.5, affect='EDGES'); bm.normal_update()
        _RB[k] = [([v.co.copy() for v in f.verts], f.normal.copy()) for f in bm.faces]; bm.free()
    return _RB[k]


def R(a, x, z, y, sx, sz, sy, m, r=.05, yaw=0.0, tilt=0.0, seg=2, at=None):
    """a soft box: its middle at (x, z), its foot at y; tilt leans it back (about its foot), then yaw turns it about `at`"""
    c, s = math.cos(yaw), math.sin(yaw); ct, st = math.cos(tilt), math.sin(tilt); ox, oz = at if at else (x, z); lx, lz = x - ox, z - oz
    def P(v, off=True):
        px, pz, py = v.x, v.y, v.z + (sy / 2 if off else 0); px, py = px * ct - py * st, px * st + py * ct
        if off: px += lx; pz += lz
        qx, qz = px * c + pz * s, -px * s + pz * c; return (qx + ox, qz + oz, py + y) if off else (qx, qz, py)
    for vs, n in rbox(sx, sz, sy, r, seg):
        p = [P(v) for v in vs]; acc(a).face(p, [((v.x + v.z * .5) * 1.4, (v.y + v.z) * 1.4) for v in vs], M[m], P(n, False), True)


def yawed(x, z, yaw): return lambda lx, lz: (x + lx * math.cos(yaw) + lz * math.sin(yaw), z - lx * math.sin(yaw) + lz * math.cos(yaw))   # local forward = +x


def chair(a, x, z, yaw, seat='leather', trim='gold', w=.62, name=None, cls=None, low=False):
    """a deep armchair on a gold foot; yaw 0 looks along +x, pi/2 along -z"""
    k = dict(yaw=yaw, at=(x, z)); C(a, x, z, 0, .03, .24, .24, trim, 18); C(a, x, z, .03, .2, .06, .06, trim, 10)
    R(a, x, z, .18, .62, w - .06, .14, seat, .05, **k); R(a, x + .03, z, .30, .58, w - .2, .16, seat, .06, **k)
    R(a, x - .25, z, .34, .17, w - .1, .74 if not low else .5, seat, .07, tilt=.17, **k)
    if not low: R(a, x - .335, z, .90, .10, w - .3, .20, 'pillow', .045, tilt=.17, **k)
    for s in (-1, 1): R(a, x + .0, z + s * (w / 2 - .02), .22, .62, .13, .38, seat, .05, **k); R(a, x + .02, z + s * (w / 2 - .02), .595, .50, .10, .03, 'wood', .012, **k)
    if name is not None: mark(name, x + .06 * math.cos(yaw), z - .06 * math.sin(yaw), yaw=math.pi / 2 + yaw, h=.46, **({'cls': cls} if cls else {}))


def sofa(a, x, z, yaw, n=3, w=.68, seat='leather', trim='gold', names=None, back=True):
    """n places in a row; its middle at (x, z), looking along yaw"""
    k = dict(yaw=yaw, at=(x, z)); L = n * w; T = yawed(x, z, yaw)
    R(a, x, z, .06, .82, L + .16, .18, seat, .05, **k); R(a, x, z, .0, .74, L + .06, .07, trim, .015, seg=1, **k)
    for i in range(n):
        q = -L / 2 + (i + .5) * w; R(a, x + .06, z + q, .24, .70, w - .015, .20, seat, .07, **k); R(a, x - .29, z + q, .38, .20, w - .02, .46, seat, .08, tilt=.2, **k)
        if names is not None: p = T(.10, q); mark('seat_%d' % names[0], p[0], p[1], yaw=math.pi / 2 + yaw, h=.44); names[0] += 1
    for s in (-1, 1): R(a, x, z + s * (L / 2 + .08), .08, .84, .20, .50, seat, .07, **k)
    if n > 1:
        for s in (-1, 1): R(a, x - .10, z + s * (L / 2 - .2), .44, .13, .38, .36, 'cushion', .06, tilt=.42, **k)


def table(a, x, z, sx, sz, h=.72, top='wood', trim='gold', legs=1):
    R(a, x, z, h - .05, sx, sz, .05, top, .02); R(a, x, z, h - .065, sx - .05, sz - .05, .02, trim, .008, seg=1)
    for q in ([0] if legs == 1 else [-sx * .32, sx * .32] if sx > sz else [0]):
        for v in ([0] if legs == 1 or sx > sz else [-sz * .32, sz * .32]): C(a, x + q, z + v, .02, h - .05, .05, .05, trim, 12); C(a, x + q, z + v, 0, .03, .2, .18, trim, 18)


def glass(a, x, z, y, kind='flute'):
    C(a, x, z, y, y + .008, .03, .03, 'crystal', 10); C(a, x, z, y + .008, y + .09, .005, .005, 'crystal', 6); C(a, x, z, y + .09, y + .20, .012, .026, 'drink' if kind == 'flute' else 'wine', 10)


def bottle(a, x, z, y, m='bottle', h=.30): C(a, x, z, y, y + h * .62, .038, .038, m, 10); C(a, x, z, y + h * .62, y + h * .75, .038, .014, m, 10); C(a, x, z, y + h * .75, y + h, .014, .014, 'gold', 8)


def bar(a, x0, x1, z, zb, h=1.05, side=1):
    """a counter along x at z (front) .. zb (behind it), a lit shelf of bottles is separate (shelf)"""
    B(a, x0, x1, z, zb, 0, h - .05, 'wood'); B(a, x0 - .06, x1 + .06, z + side * .08, zb - side * .02, h - .05, h, 'stone'); s = side
    for i in range(int((x1 - x0) / .30)): B(a, x0 + .06 + i * .30, x0 + .085 + i * .30, z + s * .012, z, .08, h - .1, 'gold')
    B(a, x0, x1, z + s * .02, z, .02, .08, 'gold'); B(a, x0, x1, z + s * .015, z, h - .09, h - .06, 'lamp')


def shelf(a, x0, x1, z, face, y0=1.0, rows=3, step=.42, d=.24):
    """lit bottle shelves on a wall along x; face = +1/-1 the side (z) they look to"""
    B(a, x0, x1, z, z + face * .03, y0 - .1, y0 + rows * step + .05, 'dark')
    for r in range(rows + 1): B(a, x0, x1, z, z + face * d, y0 + r * step - .02, y0 + r * step, 'gold'); (r < rows) and B(a, x0 + .02, x1 - .02, z + face * .03, z + face * .045, y0 + r * step + .01, y0 + r * step + .04, 'lamp')
    for r in range(rows):
        n = int((x1 - x0 - .1) / .13)
        for i in range(n):
            if RND.random() < .12: continue
            bottle(a, x0 + .1 + i * .13, z + face * d * .6, y0 + r * step, RND.choice(['bottle', 'amber', 'crystal', 'red', 'amber']), .27 + .06 * RND.random())
    for x in (x0, x1): B(a, x - .02, x + .02, z, z + face * d, y0 - .1, y0 + rows * step + .05, 'gold')


def bed(a, x, z, w=1.7, L=2.05, yaw=0.0):
    """the head at x - L/2 (yaw 0), feet toward +x"""
    k = dict(yaw=yaw, at=(x, z)); R(a, x, z, .05, L, w, .26, 'leather', .05, **k); R(a, x, z, .02, L + .02, w + .02, .05, 'gold', .015, seg=1, **k); R(a, x + .02, z, .30, L - .06, w - .06, .22, 'linen', .08, **k); R(a, x + .32, z, .40, L - .66, w + .02, .16, 'cushion', .07, **k); R(a, x + .72, z, .43, .42, w + .04, .15, 'carpetlux', .06, **k)
    for s in (-1, 1): R(a, x - L / 2 + .28, z + s * w * .24, .50, .36, w * .42, .15, 'linen', .07, tilt=.35, **k); R(a, x - L / 2 + .48, z + s * w * .22, .50, .16, w * .34, .28, 'leather', .06, tilt=.5, **k)
    n = max(3, int(w / .34))
    for i in range(n):
        for j in range(3): R(a, x - L / 2 - .06, z - w * .56 + (i + .5) * w * 1.12 / n, .35 + j * .32, .14, w * 1.12 / n - .008, .312, 'leather', .06, **k)


def vase(a, x, z, y, h=.3, flower='red'):
    C(a, x, z, y, y + h * .5, .05, .08, 'gold', 12); C(a, x, z, y + h * .5, y + h * .62, .08, .035, 'gold', 12)
    for i in range(9): t = i * 2.4; r = .05 + .09 * (i / 9); R(a, x + r * math.cos(t), z + r * math.sin(t), y + h * .7 + .13 * (1 - i / 9), .085, .085, .075, flower if i % 3 else 'linen', .03, seg=1)


def chandelier(a, x, z, y, r=.5, rings=3):
    C(a, x, z, y, y + .4, .015, .015, 'gold', 6)
    for k in range(rings):
        q = r * (1 - k * .28); yy = y - k * .13; tube(acc(a), [(x + q * math.cos(2 * math.pi * i / 24), z + q * math.sin(2 * math.pi * i / 24), yy) for i in range(25)], .013, M['gold'], 6)
        for i in range(max(8, int(q * 44))):
            t = 2 * math.pi * i / max(8, int(q * 44)); C(a, x + q * math.cos(t), z + q * math.sin(t), yy - .12, yy - .01, .004, .012, 'spark' if i % 2 else 'crystal', 5)


def text(s, x, y, z, size, mat, face='S', depth=0.0, align='CENTER', font=None, grp='W'):
    """words: face S = read by somebody standing at +z, N at -z, E at +x, W at -x"""
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.align_x = align; c.align_y = 'CENTER'; c.resolution_u = 2; c.extrude = depth
    if depth == 0: c.fill_mode = 'FRONT'
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, {'S': 0, 'N': math.pi, 'E': math.pi / 2, 'W': -math.pi / 2}[face]); o.location = (x, -z, y); c.materials.append(M[mat]); WORDS.append((o, grp)); return o


def mark(n, x, z, y=0.0, **pr):
    e = bpy.data.objects.new('MARK_' + n, None); bpy.context.scene.collection.objects.link(e); e.location = (x, -z, y)
    for k, v in pr.items(): e[k] = v
    MARKS.append(e)


def finish(path, name, merge=True, words='LUX_Words'):
    obs = [a.build(merge) for a in A.values() if a.faces]
    for g in sorted({g for _, g in WORDS}):
        L = [o for o, k in WORDS if k == g]; bpy.ops.object.select_all(action='DESELECT')
        for o in L: o.select_set(True)
        bpy.context.view_layer.objects.active = L[0]; bpy.ops.object.convert(target='MESH')
        if len(L) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; o.name = words + ('' if g == 'W' else g); obs.append(o)
    print('TRIS', name, sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs)); bpy.ops.object.select_all(action='DESELECT')
    for o in obs + MARKS: o.select_set(True)
    f = os.path.join(path, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_extras=True, export_animations=False, export_image_format='WEBP',
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6, export_draco_position_quantization=16)
    print('OUT', name, os.path.getsize(f) // 1024, 'KB'); return obs


def shot(path, cam, aim, lens=35, size=(1200, 700), sun=3.0, sky=(.55, .7, .9), amb=.9, lights=()):
    """a quick look (EEVEE) for checking the shapes"""
    S = bpy.context.scene
    try: S.render.engine = 'BLENDER_EEVEE'
    except TypeError: S.render.engine = 'BLENDER_EEVEE_NEXT'
    w = S.world or bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (*sky, 1); bg.inputs[1].default_value = amb
    for o in [o for o in bpy.data.objects if o.name.startswith('SHOT_')]: bpy.data.objects.remove(o, do_unlink=True)
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('SHOT_cam', c); S.collection.objects.link(o); P = Vector((cam[0], -cam[1], cam[2])); o.location = P; o.rotation_euler = (Vector((aim[0], -aim[1], aim[2])) - P).to_track_quat('-Z', 'Y').to_euler(); S.camera = o
    l = bpy.data.lights.new('s', 'SUN'); l.energy = sun; l.angle = .05; q = bpy.data.objects.new('SHOT_sun', l); q.rotation_euler = (.7, .25, .6); S.collection.objects.link(q)
    for (x, z, y, e) in lights: l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = (1, .86, .68); l.shadow_soft_size = .3; q = bpy.data.objects.new('SHOT_p', l); q.location = (x, -z, y); S.collection.objects.link(q)
    S.view_settings.view_transform = 'AgX'; S.render.resolution_x, S.render.resolution_y = size; S.render.filepath = path; bpy.ops.render.render(write_still=True); print('SHOT', path)
