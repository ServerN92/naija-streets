"""Bake the African scan's skin (Object_2.001, deep3dstudio 223) onto AF_Head (CC head UV).
The scan is put where it was when it was aligned (root at x=1.6), then moved by af_align (skull ICP) and af2_align
(face landmarks) into the head's frame.  Writes af_head_bake_<TAG>.png.  exec with TAG set."""
import bpy, numpy as np
R = r'C:\Users\user\Documents\naija_rooms\replica'; TAG = globals().get('TAG', 'x')
bpy.data.objects['Sketchfab_model.004'].location.x = 1.6; bpy.context.view_layer.update()
a1 = np.load(R + r'\af_align.npz'); a2 = np.load(R + r'\af2_align.npz')
src = bpy.data.objects['Object_2.001']; dg = bpy.context.evaluated_depsgraph_get()
m2 = bpy.data.meshes.new_from_object(src.evaluated_get(dg)); m2.transform(src.matrix_world)
V = np.zeros(len(m2.vertices) * 3); m2.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
V = (V - a1['piv']) @ a1['R'].T * float(a1['s']) + a1['piv'] + a1['t']
V = (V - a2['ms']) @ a2['R2'].T * float(a2['s2']) + a2['mc']
m2.vertices.foreach_set('co', V.ravel()); m2.update()
b = bpy.data.objects.get('AF_bakesrc')
if b: bpy.data.objects.remove(b)
b = bpy.data.objects.new('AF_bakesrc', m2); bpy.data.collections['MAN'].objects.link(b)
h = bpy.data.objects['AF_Head']; b.matrix_world = h.matrix_world.copy()
mt = m2.materials[0].copy(); m2.materials[0] = mt; nt = mt.node_tree
P = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(P.inputs['Base Color'].links[0].from_socket, em.inputs['Color']); nt.links.new(em.outputs[0], out.inputs['Surface'])
sc = bpy.context.scene; eng = sc.render.engine; sc.render.engine = 'CYCLES'; sc.cycles.samples = 4
img = bpy.data.images.new('AF_bake_' + TAG, 2048, 2048, alpha=False)
tm = bpy.data.materials.get('AF_head_bakemat') or bpy.data.materials.new('AF_head_bakemat'); tm.use_nodes = True
tx = next((n for n in tm.node_tree.nodes if n.type == 'TEX_IMAGE'), None) or tm.node_tree.nodes.new('ShaderNodeTexImage'); tx.image = img
for n in tm.node_tree.nodes: n.select = False
tx.select = True; tm.node_tree.nodes.active = tx
keep = list(h.data.materials); h.data.materials.clear(); h.data.materials.append(tm); h.data.uv_layers.active = h.data.uv_layers['UVMap']
for o in (b, h): o.hide_render = False; o.hide_viewport = False
bpy.ops.object.select_all(action='DESELECT'); b.select_set(True); h.select_set(True); bpy.context.view_layer.objects.active = h
bk = sc.render.bake; bk.use_selected_to_active = True; bk.use_cage = False; bk.cage_extrusion = .015; bk.max_ray_distance = .035
bpy.ops.object.bake(type='EMIT', margin=16, use_clear=True)
img.filepath_raw = R + rf'\af_head_bake_{TAG}.png'; img.file_format = 'PNG'; img.save()
bk.use_selected_to_active = False; sc.render.engine = eng; b.hide_viewport = True
h.data.materials.clear()
for m in keep: h.data.materials.append(m)
print('baked', TAG)
