"""Rebuild the man's head (AF_Head + eyes) in cast_v2.blend from the saved files: af_head_r.npy (shape, CC head
topology, Carla-head frame), af_skin11.png (face picture), af_eyes.npz (per-eye moves of Carla's eye set).
exec(open(R + r'\\man_rebuild.py').read())"""
import bpy, numpy as np
R = r'C:\Users\user\Documents\naija_rooms\replica'
HEAD = globals().get('HEAD', 'af_head_r.npy'); SKIN = globals().get('SKIN', 'af_skin11.png')
sc = bpy.context.window.scene
c = bpy.data.collections.get('MAN') or bpy.data.collections.new('MAN')
if c.name not in sc.collection.children: sc.collection.children.link(c)
X = np.load(R + '\\' + HEAD)
o = bpy.data.objects.get('AF_Head')
if o: bpy.data.objects.remove(o)
me = bpy.data.objects['RP_Head2'].data.copy(); me.name = 'AF_Head'; me.vertices.foreach_set('co', X.ravel()); me.update()
for p in me.polygons: p.use_smooth = True
o = bpy.data.objects.new('AF_Head', me); c.objects.link(o); o.location.x = -0.8
img = bpy.data.images.load(R + '\\' + SKIN, check_existing=True)
m = bpy.data.materials.get('AF_skin') or bpy.data.materials.new('AF_skin'); m.use_nodes = True; nt = m.node_tree
P = nt.nodes['Principled BSDF']; tx = nt.nodes.get('SKIN') or nt.nodes.new('ShaderNodeTexImage'); tx.name = 'SKIN'; tx.image = img
nt.links.new(tx.outputs['Color'], P.inputs['Base Color']); P.inputs['Roughness'].default_value = .5
me.materials.clear(); me.materials.append(m)
E = np.load(R + r'\af_eyes.npz'); dg = bpy.context.evaluated_depsgraph_get()
for n in ('RP_EyeR', 'RP_CorneaR', 'RP_EyeL', 'RP_CorneaL', 'RP_Lash', 'RP_TearR', 'RP_TearL', 'RP_TeethU', 'RP_TeethL', 'RP_Tongue'):
    s = bpy.data.objects.get(n)
    if not s: continue
    nm = 'AF_' + n[3:]; e = bpy.data.objects.get(nm)
    if e: bpy.data.objects.remove(e)
    m2 = bpy.data.meshes.new_from_object(s.evaluated_get(dg)); m2.transform(s.matrix_world)
    if n not in ('RP_TeethU', 'RP_TeethL', 'RP_Tongue'):
        V = np.zeros(len(m2.vertices) * 3); m2.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
        for k in (0, 1):
            sel = (V[:, 0] < 0) if E[f'c{k}'][0] < 0 else (V[:, 0] >= 0)
            V[sel] = (V[sel] - E[f'mp{k}']) @ E[f'R{k}'].T * float(E[f's{k}']) + E[f'mq{k}']
        m2.vertices.foreach_set('co', V.ravel()); m2.update()
    e = bpy.data.objects.new(nm, m2); c.objects.link(e); e.location.x = -0.8
print('man head rebuilt', HEAD, SKIN)
