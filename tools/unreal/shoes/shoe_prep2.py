import bpy, os
LOG=r'C:\Users\user\Documents\naija_rooms\shoes\shoe_prep2_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
try:
    col=bpy.data.collections['TMP_SHOE']; bpy.context.scene.collection.children.link(col)
    o=[x for x in col.all_objects if x.type=='MESH'][0]
    bpy.context.view_layer.update()
    mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    import bmesh
    bm=bmesh.new(); bm.from_mesh(o.data); v0=len(bm.verts)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.00003)
    bm.to_mesh(o.data); bm.free(); log('weld',v0,'->',len(o.data.vertices),'faces',len(o.data.polygons))
    m=o.modifiers.new('dec','DECIMATE'); m.ratio=9000/len(o.data.polygons); m.use_collapse_triangulate=True; m.use_symmetry=False
    for im in bpy.data.images:
        if im.size[0]>2048:
            im.scale(2048,2048); log('scaled',im.name)
    for x in bpy.context.scene.objects:
        if x!=o: x.hide_set(True)
    out=r'C:\Users\user\Documents\NiZ_tools\import\sneaker_leopard.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=90, export_animations=False, export_skins=False)
    log('exported', os.path.getsize(out), 'faces', len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons))
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
