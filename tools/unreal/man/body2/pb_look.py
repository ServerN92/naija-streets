import bpy, math, os
from mathutils import Vector
D=r'C:\Users\user\Documents\naija_rooms\men\body2'
TAG=os.environ.get('TAG','a')
sc=bpy.context.scene
body=[o for o in bpy.data.objects if o.type=='MESH' and (o.name.startswith('pb.body') or o.name=='body')][0]
for o in [o for o in bpy.data.objects if o.type in ('LIGHT','CAMERA')]: bpy.data.objects.remove(o)
KEEP=os.environ.get('KEEP')
mat=bpy.data.materials.new('skin'); mat.use_nodes=True; nt=mat.node_tree; bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
tex=os.environ.get('TEX')
if tex and os.path.exists(tex):
    ti=nt.nodes.new('ShaderNodeTexImage'); ti.image=bpy.data.images.load(tex); nt.links.new(ti.outputs['Color'],bs.inputs['Base Color'])
    nrm=os.environ.get('NRM')
    if nrm:
        tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=bpy.data.images.load(nrm); tn.image.colorspace_settings.name='Non-Color'
        nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=1.0; nt.links.new(tn.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs['Normal'],bs.inputs['Normal'])
else:
    bs.inputs['Base Color'].default_value=(0.16,0.085,0.055,1)
bs.inputs['Roughness'].default_value=0.42
if not KEEP: body.data.materials.clear(); body.data.materials.append(mat)
for p in body.data.polygons: p.use_smooth=True
w=sc.world; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=0.25
def light(loc,e,size=2):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=size; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector((0,0,1.2))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
light((1.6,-2.2,2.6),160,1.2); light((-2.5,-1.0,1.8),50,3); light((0,2.5,2.5),90,2)
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
sc.view_settings.view_transform='AgX'
H=max(v.co.z for v in body.data.vertices)
sc.render.resolution_x=700; sc.render.resolution_y=1050; sc.render.image_settings.file_format='JPEG'
def shot(name,az,tz,dist,lens=50):
    a=math.radians(az); t=Vector((0,0,tz)); cam.location=t+Vector((math.sin(a),-math.cos(a),0.05))*dist
    cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.lens=lens
    sc.render.filepath=D+'\\look_%s_%s.jpg'%(TAG,name); bpy.ops.render.render(write_still=True)
shot('front',0,0.92,4.4); shot('34',30,0.92,4.4); shot('torso',15,1.3,1.9); shot('back',180,0.92,4.4); shot('neck',20,1.5,0.9)
open(D+'\\look_done.txt','w').write('ok')
