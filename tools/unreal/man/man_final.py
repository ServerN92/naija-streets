import bpy, os, bmesh
from mathutils import Vector
LOG=r'C:\Users\user\Documents\naija_rooms\men\man_final_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
try:
    ao=bpy.data.objects['ManRig']; o=bpy.data.objects['african_man']
    el=ao.matrix_world@ao.data.bones['mixamorigLeftForeArm'].head_local
    bm=bmesh.new(); bm.from_mesh(o.data)
    vs=[v for v in bm.verts if (v.co-el).length<0.07]
    for it in range(6): bmesh.ops.smooth_vert(bm,verts=vs,factor=0.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(o.data); bm.free(); log('smoothed elbow verts',len(vs))
    # scale to 1.80
    s=1.80/max((o.matrix_world@v.co).z for v in o.data.vertices); log('scale',s)
    for v in o.data.vertices: v.co*=s
    bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
    for b in ao.data.edit_bones: b.head*=s; b.tail*=s
    bpy.ops.object.mode_set(mode='OBJECT')
    o.data.name='african_man'; o.name='african_man'
    bpy.ops.wm.save_as_mainfile(filepath=r'C:\Users\user\Documents\naija_rooms\men\african_man_final.blend')
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ao.select_set(True)
    out=r'C:\Users\user\Documents\NiZ_tools\import\african_man_rigged.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=90)
    log('exported',os.path.getsize(out))
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
