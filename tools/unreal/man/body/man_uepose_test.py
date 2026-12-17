import bpy, bmesh, math, os, json
import numpy as np
from mathutils import Vector, Matrix, Quaternion
D=r'C:\Users\user\Documents\naija_rooms\men'
LOG=D+r'\uepose_log.txt'; open(LOG,'w').write('')
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
TAG=os.environ.get('TAG','a')
try:
    exec(open(D+r'\body\man_body_look.py').read().split("shot('full_front'")[0])
    rig=bpy.data.objects['ManRig']; body=bpy.data.objects['body']
    for n in ['top_tank','bottom_shorts','shoes_red']+([] if os.environ.get('BOX') else ['boxers']):
        o=bpy.data.objects.get(n)
        if o: o.hide_render=True
    J=json.load(open(os.path.join(D,'body',os.environ.get('POSEF','ue_pose.json')))); ref,posed=J['ref'],J['posed']
    names=[n for n in ref if n in rig.data.bones]
    A=np.array([ref[n][:3] for n in names]); B=np.array([(rig.matrix_world@rig.data.bones[n].head_local)[:] for n in names])
    ca,cb=A.mean(0),B.mean(0); H=(A-ca).T@(B-cb); U,S,Vt=np.linalg.svd(H); d=np.sign(np.linalg.det(Vt.T@U.T))
    R=Vt.T@np.diag([1,1,d])@U.T; s=S.sum()/((A-ca)**2).sum()
    err=np.linalg.norm((s*(R@(A-ca).T)).T+cb-B,axis=1)
    log('fit scale',s,'det',d,'max err cm',err.max()*100)
    R=np.diag([1.0,-1.0,1.0]); s=0.01; ca=np.zeros(3); cb=np.zeros(3)
    Rm=Matrix(R.tolist())
    def q(v): return Quaternion((v[6],v[3],v[4],v[5]))
    def toB(p): return Vector(((s*(R@(np.array(p)-ca)))+cb).tolist())
    pb=rig.pose.bones; iw=rig.matrix_world.inverted()
    order=[]; 
    def walk(b):
        order.append(b.name); [walk(c) for c in b.children]
    for b in rig.data.bones:
        if b.parent is None: walk(b)
    for n in order:
        if n not in ref: continue
        dq=(q(posed[n])@q(ref[n]).inverted()).to_matrix()
        dB=Rm@dq@Rm.transposed()
        rest=rig.matrix_world@rig.data.bones[n].matrix_local
        M=Matrix.Translation(toB(posed[n][:3]))@dB.to_4x4()@Matrix(rest.to_3x3()).to_4x4()
        pb[n].matrix=iw@M
        bpy.context.view_layer.update()
    errs=sorted(((rig.matrix_world@pb[n].head-toB(posed[n][:3])).length,n) for n in names if n in pb)[-6:]
    log('pose err cm',[(round(e*100,1),n) for e,n in errs])
    fe=sorted((np.linalg.norm(np.array(toB(ref[n][:3])[:])-np.array((rig.matrix_world@rig.data.bones[n].head_local)[:]))*100,n) for n in names)[-4:]
    log('rest fit err',fe)
    log('posed hand', tuple(round(x,3) for x in (rig.matrix_world@pb['mixamorigLeftHand'].head)),'target',tuple(round(x,3) for x in toB(posed['mixamorigLeftHand'][:3])))
    if os.environ.get('BOX'):
        shot('ue_%s_side'%TAG,(0,0,0.85),1.8,90,3); shot('ue_%s_back'%TAG,(0,0,0.85),1.8,180,3); shot('ue_%s_sideL'%TAG,(0,0,0.85),1.8,-90,3); raise SystemExit
    shot('ue_%s_front'%TAG,(0,0,1.25),1.6,0,5); shot('ue_%s_34'%TAG,(0,0,1.3),1.2,30,5); shot('ue_%s_side'%TAG,(0,0,1.0),2.6,90,3)
    for m in body.data.materials:
        if m and m.use_nodes:
            bs=[x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'][0]
            for l in list(m.node_tree.links):
                if l.to_socket==bs.inputs['Base Color'] or l.to_socket.name=='Normal': m.node_tree.links.remove(l)
            bs.inputs['Base Color'].default_value=(0.5,0.4,0.35,1)
    shot('ue_%s_clay'%TAG,(0,0,1.3),1.2,30,5); shot('ue_%s_clayf'%TAG,(0,0,1.3),1.2,-30,5)
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
