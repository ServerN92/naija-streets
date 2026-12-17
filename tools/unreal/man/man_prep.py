import bpy, os, bmesh
LOG=r'C:\Users\user\Documents\naija_rooms\men\man_prep_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
try:
    col=bpy.data.collections['TMP_MAN']; bpy.context.scene.collection.children.link(col)
    o=[x for x in col.all_objects if x.type=='MESH'][0]
    bpy.context.view_layer.update()
    mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me=o.data
    zs=[v.co.z for v in me.vertices]; h=max(zs)-min(zs); s=1.78/h; z0=min(zs)
    for v in me.vertices: v.co.z-=z0
    for v in me.vertices: v.co*=s
    bm=bmesh.new(); bm.from_mesh(me); n0=len(bm.verts); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.00002); bm.to_mesh(me); bm.free()
    log('verts',n0,'->',len(me.vertices),'faces',len(me.polygons),'scale',s)
    m=o.modifiers.new('dec','DECIMATE'); m.ratio=36000/len(me.polygons); m.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier='dec')
    log('faces after',len(me.polygons))
    xs=[v.co.x for v in me.vertices]; ys=[v.co.y for v in me.vertices]; zs=[v.co.z for v in me.vertices]
    log('bbox',min(xs),max(xs),min(ys),max(ys),min(zs),max(zs))
    for im in bpy.data.images:
        if im.size[0]>2048: im.scale(2048,2048); log('scaled',im.name)
    o.name='african_man'
    for x in bpy.context.scene.objects:
        if x!=o: x.hide_set(True)
    bpy.ops.wm.save_as_mainfile(filepath=r'C:\Users\user\Documents\naija_rooms\men\african_man_work.blend')
    out=r'C:\Users\user\Documents\NiZ_tools\import\african_man_static.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=90)
    log('exported',os.path.getsize(out))
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
