import bpy, os
from mathutils import Vector
LOG=r'C:\Users\user\Documents\naija_rooms\men\man_resym_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
try:
    ao=bpy.data.objects['ManRig']; o=bpy.data.objects['african_man']
    bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
    eb=ao.data.edit_bones
    H={b.name:b.head.copy() for b in eb}; T={b.name:b.tail.copy() for b in eb}
    mid=['mixamorigHips','mixamorigSpine','mixamorigSpine1','mixamorigSpine2','mixamorigNeck','mixamorigHead']
    newH={}; newT={}
    for n in H:
        if n=='root': continue
        if n in mid:
            newH[n]=Vector((0,H[n].y,H[n].z)); newT[n]=Vector((0,T[n].y,T[n].z))
        elif 'Left' in n:
            r=n.replace('Left','Right')
            for D,ND in ((H,newH),(T,newT)):
                L=D[n]; R=D[r]
                v=Vector(((L.x-R.x)/2,(L.y+R.y)/2,(L.z+R.z)/2))
                ND[n]=v; ND[r]=Vector((-v.x,v.y,v.z))
    for b in eb:
        if b.name in newH: b.use_connect=False
    for b in eb:
        if b.name in newH: b.head=newH[b.name]; b.tail=newT[b.name]
    for n in newH: log(n,tuple(round(x,3) for x in newH[n]))
    bpy.ops.object.mode_set(mode='OBJECT')
    # fresh heat skinning in the A-pose
    for m in [m for m in o.modifiers if m.type=='ARMATURE']: o.modifiers.remove(m)
    o.parent=None
    o.vertex_groups.clear()
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active=ao
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    empty=sum(1 for v in o.data.vertices if not any(g.weight>0 for g in v.groups))
    log('reskinned groups',len(o.vertex_groups),'unweighted',empty)
    # root must not deform
    if 'root' in o.vertex_groups:
        gr=o.vertex_groups['root']; moved=0
        for v in o.data.vertices:
            w=[g.weight for g in v.groups if g.group==gr.index]
            if not w or w[0]<=0: continue
            p=v.co; side='Left' if p.x>0 else 'Right'
            tgt=('mixamorig'+side+('Foot' if p.z<0.3 else 'Leg')) if p.z<0.6 else 'mixamorigHips'
            o.vertex_groups[tgt].add([v.index],w[0],'ADD'); moved+=1
        o.vertex_groups.remove(gr); log('root moved',moved)
    # mirror-check: weight sums per side
    for side in ('Left','Right'):
        s=0
        for g in o.vertex_groups:
            if side in g.name:
                s+=sum(1 for v in o.data.vertices for gg in v.groups if gg.group==g.index and gg.weight>0.5)
        log(side,'verts >0.5',s)
    bpy.ops.wm.save_as_mainfile(filepath=r'C:\Users\user\Documents\naija_rooms\men\african_man_final.blend')
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
