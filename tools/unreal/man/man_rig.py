
import bpy, os, json, math
from mathutils import Vector, Matrix, Quaternion
LOG=r'C:\Users\user\Documents\naija_rooms\men\man_rig_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
JB={"root": [0, 0, 0], "Hips": [0.02, 0.06, 0.96], "Spine": [0.02, 0.05, 1.06], "Spine1": [0.01, 0.05, 1.18], "Spine2": [0.01, 0.05, 1.3], "Neck": [0.0, 0.04, 1.5], "Head": [0.0, 0.01, 1.58], "HeadTop_End": [0.0, -0.0, 1.78], "LeftShoulder": [0.04, 0.04, 1.44], "LeftArm": [0.185, 0.04, 1.44], "LeftForeArm": [0.235, 0.01, 1.11], "LeftHand": [0.11, -0.29, 1.21], "LeftHandEnd": [0.08, -0.38, 1.25], "RightShoulder": [-0.04, 0.04, 1.44], "RightArm": [-0.19, 0.06, 1.44], "RightForeArm": [-0.235, 0.165, 1.13], "RightHand": [-0.235, 0.11, 0.88], "RightHandEnd": [-0.23, 0.11, 0.78], "LeftUpLeg": [0.09, 0.05, 0.9], "LeftLeg": [0.052, -0.003, 0.48], "LeftFoot": [0.005, 0.03, 0.09], "LeftToeBase": [0.006, -0.14, 0.03], "LeftToe_End": [0.006, -0.224, 0.02], "RightUpLeg": [-0.09, 0.07, 0.9], "RightLeg": [-0.063, 0.214, 0.479], "RightFoot": [0.0, 0.37, 0.13], "RightToeBase": [-0.012, 0.25, 0.03], "RightToe_End": [-0.017, 0.18, 0.02]}; PAR={"Hips": "root", "Spine": "Hips", "Spine1": "Spine", "Spine2": "Spine1", "Neck": "Spine2", "Head": "Neck", "HeadTop_End": "Head", "LeftShoulder": "Spine2", "LeftArm": "LeftShoulder", "LeftForeArm": "LeftArm", "LeftHand": "LeftForeArm", "LeftHandEnd": "LeftHand", "RightShoulder": "Spine2", "RightArm": "RightShoulder", "RightForeArm": "RightArm", "RightHand": "RightForeArm", "RightHandEnd": "RightHand", "LeftUpLeg": "Hips", "LeftLeg": "LeftUpLeg", "LeftFoot": "LeftLeg", "LeftToeBase": "LeftFoot", "LeftToe_End": "LeftToeBase", "RightUpLeg": "Hips", "RightLeg": "RightUpLeg", "RightFoot": "RightLeg", "RightToeBase": "RightFoot", "RightToe_End": "RightToeBase"}
try:
    o=bpy.data.objects['african_man']
    for x in bpy.context.scene.objects: x.hide_set(x!=o)
    arm=bpy.data.armatures.new('ManRig'); ao=bpy.data.objects.new('ManRig',arm); bpy.context.scene.collection.objects.link(ao)
    bpy.context.view_layer.objects.active=ao; ao.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb={}
    kids={}
    for k,p in PAR.items(): kids.setdefault(p,[]).append(k)
    ends=[k for k in JB if k.endswith('End') or k.endswith('_End')]
    names=['root']+[k for k in PAR if k not in ends]
    for k in names:
        b=arm.edit_bones.new('mixamorig'+k if k!='root' else 'root')
        h=Vector(JB[k]); 
        if k=='root': t=Vector((0,0.0,0.1)); h=Vector((0,0,0))
        else:
            ch=[c for c in kids.get(k,[])]
            # main child for tail
            pref={'Hips':'Spine','Spine2':'Neck','LeftShoulder':'LeftArm','RightShoulder':'RightArm'}
            c=pref.get(k, ch[0] if ch else None)
            t=Vector(JB[c]) if c else h+Vector((0,0,0.05))
        b.head=h; b.tail=t if (t-h).length>1e-3 else h+Vector((0,0,0.05))
        eb[k]=b
    for k in names:
        if k=='root': continue
        p=PAR[k]; eb[k].parent=eb[p]
        if p!='root' and (eb[p].tail-eb[k].head).length<1e-4: eb[k].use_connect=True
    bpy.ops.object.mode_set(mode='OBJECT')
    log('bones',len(arm.bones))
    # skin
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active=ao
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    vg={g.index:g.name for g in o.vertex_groups}
    empty=sum(1 for v in o.data.vertices if not any(g.weight>0 for g in v.groups))
    log('vgroups',len(vg),'unweighted verts',empty,'of',len(o.data.vertices))
    bpy.ops.wm.save_as_mainfile(filepath=r'C:\Users\user\Documents\naija_rooms\men\african_man_rigged_walk.blend')
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
