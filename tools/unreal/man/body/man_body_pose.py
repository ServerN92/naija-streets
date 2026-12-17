import bpy, math, os
exec(open(r'C:\Users\user\Documents\naija_rooms\men\body\man_body_look.py').read().split("shot('full_front'")[0])
rig=bpy.data.objects['ManRig']
for n in ['top_tank','bottom_shorts','shoes_red']:
    o=bpy.data.objects.get(n); 
    if o: o.hide_render=True
pb=rig.pose.bones
# arms down by the sides with elbows bent 70 deg and wrists bent 30
for S,sg in (('Left',1),('Right',-1)):
    pb['mixamorig%sArm'%S].rotation_mode='XYZ'; pb['mixamorig%sForeArm'%S].rotation_mode='XYZ'; pb['mixamorig%sHand'%S].rotation_mode='XYZ'
    pb['mixamorig%sArm'%S].rotation_euler=(0,0,0)
    pb['mixamorig%sForeArm'%S].rotation_euler=(math.radians(70),0,0)
    pb['mixamorig%sHand'%S].rotation_euler=(math.radians(25),0,0)
bpy.context.view_layer.update()
shot('pose_front',(0,0,1.1),2.6,0); shot('pose_34',(0,0,1.15),2.4,40); shot('pose_side',(0,0,1.15),2.4,90)
open(OUT+'\\done3.txt','w').write('ok')
