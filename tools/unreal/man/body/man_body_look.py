import bpy, math, os
from mathutils import Vector
D=r'C:\Users\user\Documents\naija_rooms\men'
OUT=D+r'\body\look'; os.makedirs(OUT,exist_ok=True)
sc=bpy.context.scene
for n in ['top_tank','bottom_shorts','shoes_red','Sketchfab_model','031M_04SET_01SHOT.obj.cleaner.materialmerger.gles']:
    o=bpy.data.objects.get(n)
    if o: o.hide_render=True
sc.render.engine='BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
sc.render.resolution_x=900; sc.render.resolution_y=1200; sc.render.image_settings.file_format='JPEG'
w=sc.world or bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.25,0.27,0.3,1); w.node_tree.nodes['Background'].inputs[1].default_value=0.35
for o in [o for o in bpy.data.objects if o.type in ('LIGHT','CAMERA')]: bpy.data.objects.remove(o)
def light(loc,e):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=3; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector((0,0,1.0))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
light((2,-3,3),300); light((-3,-1,2),120); light((0,3,3),160)
sc.view_settings.view_transform='AgX'
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
def shot(name,target,dist,az,el=5,lens=50):
    t=Vector(target); a=math.radians(az); e=math.radians(el)
    cam.location=t+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*dist
    cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.lens=lens
    sc.render.filepath=OUT+'\\'+name+'.jpg'; bpy.ops.render.render(write_still=True)
shot('full_front',(0,0,0.95),4.2,0); shot('full_back',(0,0,0.95),4.2,180); shot('full_side',(0,0,0.95),4.2,90)
shot('neck_front',(0,0,1.45),0.9,0); shot('neck_back',(0,0,1.45),0.9,180); shot('wrist_L',(0.55,0.05,1.12),0.6,60); shot('neck_side',(0,0,1.5),0.55,70); shot('wrist_close',(0.55,0.05,1.1),0.3,40); shot('torso34',(0,0,1.2),1.6,35)
bpy.data.objects['boxers'].hide_render=True; shot('nobox_front',(0,0,0.95),4.2,0)
open(OUT+'\\done.txt','w').write('ok')
