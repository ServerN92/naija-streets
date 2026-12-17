import bpy, numpy as np, json
from mathutils import Vector
SRC=r'C:\Users\user\Documents\naija_rooms\men\outfits\src_agbada.blend'
OUT=r'C:\Users\user\Documents\naija_rooms\men\outfits\measure.json'
with bpy.data.libraries.load(SRC) as (a,b): b.objects=list(a.objects)
for o in b.objects: bpy.context.scene.collection.objects.link(o)
bpy.context.view_layer.update()
def W(o):
    M=o.matrix_world; return np.array([M@v.co for v in o.data.vertices])
res={}
for o in b.objects:
    if o.type!='MESH': continue
    P=W(o); res[o.name]={'min':P.min(0).round(3).tolist(),'max':P.max(0).round(3).tolist(),'n':len(P)}
man=[o for o in b.objects if o.name=='Man_Body_0'][0]; P=W(man)
# silhouette widths by height, and arm/hand extents
prof=[]
for z in np.arange(0,1.72,0.05):
    m=(P[:,2]>=z)&(P[:,2]<z+0.05)
    if m.sum(): prof.append([round(z,2),round(P[m,0].min(),3),round(P[m,0].max(),3),round(P[m,1].min(),3),round(P[m,1].max(),3)])
res['profile']=prof
# our body
body=bpy.data.objects
bpy.ops.wm.open_mainfile(filepath=r'C:\Users\user\Documents\naija_rooms\men\african_man_v2.blend')
ob=[o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('body')][0]
rig=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
P=W(ob); prof=[]
for z in np.arange(0,1.82,0.05):
    m=(P[:,2]>=z)&(P[:,2]<z+0.05)
    if m.sum(): prof.append([round(z,2),round(P[m,0].min(),3),round(P[m,0].max(),3),round(P[m,1].min(),3),round(P[m,1].max(),3)])
res['ours']=prof
res['bones']={bn.name:[list(map(lambda x:round(x,3),rig.matrix_world@bn.head_local)),list(map(lambda x:round(x,3),rig.matrix_world@bn.tail_local))] for bn in rig.data.bones if any(k in bn.name for k in ['Arm','Shoulder','Neck','Head','Hips','UpLeg','Spine','Hand'] ) and 'Hand' not in bn.name[16:]}
json.dump(res,open(OUT,"w"),default=float)
