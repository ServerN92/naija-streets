import bpy, os
from mathutils import Vector
LOG=r'C:\Users\user\Documents\naija_rooms\men\man_arm_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
g2b=lambda p: Vector((p[0],-p[2],p[1]))
try:
    ao=bpy.data.objects['ManRig']; o=bpy.data.objects['african_man']
    SL=g2b((0.198,1.453,-0.060)); EL=g2b((0.457,1.197,-0.041)); WL=g2b((0.649,1.008,-0.053))
    ER=g2b((-0.414,1.257,-0.102)); WR=g2b((-0.560,1.090,-0.090)); SR=g2b((-0.209,1.487,-0.072))
    ax=(WL-SL).normalized(); tE=(EL-SL).length; tW=(WL-SL).length
    dU=tE-(ER-SR).length; dF=(tW-tE)-(WR-ER).length
    log('tE',round(tE,3),'tW',round(tW,3),'shrink upper',round(dU,3),'forearm',round(dF,3))
    names={'mixamorigLeftArm','mixamorigLeftForeArm','mixamorigLeftHand'}
    gidx={g.index for g in o.vertex_groups if g.name in names}
    moved=0
    for v in o.data.vertices:
        w=sum(g.weight for g in v.groups if g.group in gidx)
        if w<=0.01: continue
        t=(v.co-SL).dot(ax)
        if t<=0: continue
        if t<tE: d=dU*(t/tE)
        elif t<tW: d=dU+dF*((t-tE)/(tW-tE))
        else: d=dU+dF
        v.co-=ax*d*min(1.0,w); moved+=1
    log('moved verts',moved)
    EL2=SL+ax*(tE-dU); WL2=SL+ax*(tW-dU-dF)
    bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
    eb=ao.data.edit_bones
    def setb(n,h,t): b=eb[n]; b.use_connect=False; b.head=h; b.tail=t
    setb('mixamorigLeftArm', eb['mixamorigLeftArm'].head.copy(), EL2)
    setb('mixamorigLeftForeArm', EL2, WL2)
    setb('mixamorigLeftHand', WL2, WL2+ax*0.09)
    axr=(WR-ER).normalized()
    setb('mixamorigRightArm', eb['mixamorigRightArm'].head.copy(), ER)
    setb('mixamorigRightForeArm', ER, WR)
    setb('mixamorigRightHand', WR, WR+axr*0.09)
    for n in ('LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand'):
        b=eb['mixamorig'+n]; log(n,'len',round(b.length,3),tuple(round(x,3) for x in b.head))
    bpy.ops.object.mode_set(mode='OBJECT')
    for m in [m for m in o.modifiers if m.type=='ARMATURE']: o.modifiers.remove(m)
    o.parent=None; o.vertex_groups.clear()
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ao.select_set(True); bpy.context.view_layer.objects.active=ao
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    if 'root' in o.vertex_groups:
        gr=o.vertex_groups['root']
        for v in o.data.vertices:
            w=[g.weight for g in v.groups if g.group==gr.index]
            if not w or w[0]<=0: continue
            p=v.co; side='Left' if p.x>0 else 'Right'
            tgt=('mixamorig'+side+('Foot' if p.z<0.3 else 'Leg')) if p.z<0.6 else 'mixamorigHips'
            o.vertex_groups[tgt].add([v.index],w[0],'ADD')
        o.vertex_groups.remove(gr)
    log('reskinned, unweighted', sum(1 for v in o.data.vertices if not any(g.weight>0 for g in v.groups)))
    bpy.ops.wm.save_as_mainfile(filepath=r'C:\Users\user\Documents\naija_rooms\men\african_man_final.blend')
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
