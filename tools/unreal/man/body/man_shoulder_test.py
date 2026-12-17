import bpy, bmesh, math, os, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D=r'C:\Users\user\Documents\naija_rooms\men'
LOG=D+r'\shoulder_test_log.txt'; open(LOG,'w').write('')
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
MODE=os.environ.get('SHMODE','fix')
try:
    exec(open(D+r'\body\man_body_look.py').read().split("shot('full_front'")[0])
    rig=bpy.data.objects['ManRig']; body=bpy.data.objects['body']
    for n in ['top_tank','bottom_shorts','shoes_red','boxers']:
        o=bpy.data.objects.get(n)
        if o: o.hide_render=True
    bones=rig.data.bones; mw=rig.matrix_world
    def ss(x): x=max(0.0,min(1.0,x)); return x*x*(3-2*x)
    if MODE=='fix':
        vg=body.vertex_groups
        for S in ('Left','Right'):
            A=mw@bones['mixamorig%sArm'%S].head_local; E=mw@bones['mixamorig%sForeArm'%S].head_local
            ax=(E-A).normalized()
            gA=vg['mixamorig%sArm'%S]; gS=vg['mixamorig%sShoulder'%S]; gT=vg['mixamorigSpine2']
            iA,iS,iT=gA.index,gS.index,gT.index; n=0
            for v in body.data.vertices:
                ws={g.group:g.weight for g in v.groups}
                wa=ws.get(iA,0)
                if wa<1e-4: continue
                p=body.matrix_world@v.co
                t=(p-A).dot(ax)
                r=((p-A)-ax*t).length
                if t>0.07: continue
                # how much the arm bone may own this vertex: 0 medial of the joint, 1 out along the arm (deltoid kept)
                keep=ss((t+0.035)/0.09)
                # deltoid cap (above the joint) stays with the arm a bit more
                if p.z>A.z: keep=max(keep,ss((t+0.06)/0.09))
                nwa=wa*keep; give=wa-nwa
                if give<1e-5: continue
                up=ss((p.z-(A.z-0.08))/0.08)          # upper part -> clavicle/shoulder bone, lower (pec, lats) -> spine
                gA.add([v.index],nwa,'REPLACE') if nwa>1e-4 else gA.remove([v.index])
                gS.add([v.index],ws.get(iS,0)+give*up,'REPLACE')
                gT.add([v.index],ws.get(iT,0)+give*(1-up),'REPLACE')
                n+=1
            log('shoulder fix',S,'verts',n)
    # idle-like pose: arms down
    pb=rig.pose.bones
    for S,sg in (('Left',1),('Right',-1)):
        b=pb['mixamorig%sArm'%S]; b.rotation_mode='XYZ'
    bpy.context.view_layer.update()
    # find which local axis lowers the arm: try candidates and pick the one that moves the hand down most
    def hand_z():
        bpy.context.view_layer.update(); return (rig.matrix_world@pb['mixamorigLeftHand'].head).z
    best=None
    for axis in range(3):
        for sgn in (1,-1):
            e=[0,0,0]; e[axis]=sgn*math.radians(40); pb['mixamorigLeftArm'].rotation_euler=e
            z=hand_z()
            if best is None or z<best[0]: best=(z,axis,sgn)
    _,axis,sgn=best
    eL=[0,0,0]; eL[axis]=sgn*math.radians(42); pb['mixamorigLeftArm'].rotation_euler=eL
    # mirror for the right: same axis, test sign
    bestR=None
    for s2 in (1,-1):
        e=[0,0,0]; e[axis]=s2*math.radians(40); pb['mixamorigRightArm'].rotation_euler=e
        bpy.context.view_layer.update(); z=(rig.matrix_world@pb['mixamorigRightHand'].head).z
        if bestR is None or z<bestR[0]: bestR=(z,s2)
    eR=[0,0,0]; eR[axis]=bestR[1]*math.radians(42); pb['mixamorigRightArm'].rotation_euler=eR
    bpy.context.view_layer.update()
    log('pose axis',axis,'signs',sgn,bestR[1])
    dg=bpy.context.evaluated_depsgraph_get(); ev=body.evaluated_get(dg); me=ev.to_mesh()
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=bm.faces[:]); bm.faces.ensure_lookup_table()
    t=BVHTree.FromBMesh(bm); bad=set()
    for i,j in t.overlap(t):
        if i==j: continue
        if set(v.index for v in bm.faces[i].verts)&set(v.index for v in bm.faces[j].verts): continue
        bad.add(i); bad.add(j)
    ch=[i for i in bad if 1.15<bm.faces[i].calc_center_median().z<1.55]
    log('posed self-intersections total',len(bad),'chest/shoulder',len(ch))
    bm.free(); ev.to_mesh_clear()
    # clay render (no texture) + textured
    shot('sh_%s_front'%MODE,(0,0,1.3),1.25,0,5); shot('sh_%s_34'%MODE,(0,0,1.3),1.25,35,5)
    for m in body.data.materials:
        if m and m.use_nodes:
            bs=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
            for l in list(m.node_tree.links):
                if l.to_socket==bs.inputs['Base Color'] or l.to_socket.name=='Normal': m.node_tree.links.remove(l)
            bs.inputs['Base Color'].default_value=(0.5,0.4,0.35,1)
    shot('sh_%s_clay'%MODE,(0,0,1.3),1.25,25,5)
    if MODE=='fix' and os.environ.get('SAVE'): 
        for b in pb: b.rotation_euler=(0,0,0)
        bpy.ops.wm.save_mainfile()
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
