# Fit an MPFB male to the reference photo's measured proportions (front view, normalised by height)
import bpy, os, sys, json, math, numpy as np
from mathutils import Vector, Matrix
D=r'C:\Users\user\Documents\naija_rooms\men\body2'
LOG=D+r'\pb_fit_log.txt'; open(LOG,'w').write('')
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
P=json.load(open(D+r'\pb_params.json'))
try:
    from bl_ext.blender_org.mpfb.services.humanservice import HumanService as HS
    from bl_ext.blender_org.mpfb.services.targetservice import TargetService as TS
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    info=HS._create_default_human_info_dict()
    info.update(name='pb', phenotype=P['phenotype'], rig='', proxy='', eyes='', eyebrows='', eyelashes='', teeth='', tongue='', hair='', clothes=[], skin_mhmat='',
                targets=[{'target':t,'value':0.0001} for t in P['all_targets']])
    st=HS.get_default_deserialization_settings(); st['subdiv_levels']=0; st['load_clothes']=False; st['mask_helpers']=True
    body=HS.deserialize_from_dict(info,st)
    for m in body.modifiers: m.show_viewport=False
    keys=body.data.shape_keys.key_blocks
    log('made',body.name,'keys',len(keys))
    rig=HS.add_builtin_rig(body,'mixamo',import_weights=True)
    log('rig',rig.name,len(rig.data.bones))
    bn=[b.name for b in rig.data.bones]
    def part(n):
        n=n.lower()
        if 'head' in n and 'hand' not in n or 'neck' in n or 'eye' in n or 'jaw' in n: return 'H'
        side='L' if 'left' in n else 'R' if 'right' in n else ''
        if any(k in n for k in ('arm','hand','thumb','index','middle','ring','pinky')) and 'shoulder' not in n: return side+'A'
        if any(k in n for k in ('upleg','leg','foot','toe')): return side+'L'
        return 'T'
    bset=set(bn)
    gi={g.index:part(g.name) for g in body.vertex_groups if g.name in bset}
    log('bone groups',len(gi),list(bset)[:6])
    nv=len(body.data.vertices); lab=np.array(['X']*nv,dtype=object)
    for v in body.data.vertices:
        best=None
        for g in v.groups:
            if g.group in gi and (best is None or g.weight>best[1]): best=(gi[g.group],g.weight)
        if best: lab[v.index]=best[0]
    hg=[g.index for g in body.vertex_groups if g.name in ('HelperGeometry','JointCubes')]
    for v in body.data.vertices:
        if any(g.group in hg and g.weight>0.5 for g in v.groups): lab[v.index]='X'
    import collections; log('labels',collections.Counter(lab.tolist()))
    # arms-down pose like the photo
    pb=rig.pose.bones
    def aim(bname,target_dir):
        b=pb[bname]; bpy.context.view_layer.update()
        head=rig.matrix_world@b.head; tail=rig.matrix_world@b.tail
        cur=(tail-head).normalized(); q=cur.rotation_difference(Vector(target_dir).normalized())
        M=rig.matrix_world@b.matrix
        R=q.to_matrix().to_4x4()
        newM=Matrix.Translation(head)@R@Matrix.Translation(-head)@M
        b.matrix=rig.matrix_world.inverted()@newM; bpy.context.view_layer.update()
    ab=P.get('arm_abduct',0.16)
    for S,s in (('Left',1),('Right',-1)):
        nm=[n for n in bn if n.endswith(S+'Arm')][0]; aim(nm,(s*ab,0.05,-1))
        nf=[n for n in bn if n.endswith(S+'ForeArm')][0]; aim(nf,(s*0.0,-0.35,-1))
    def measure(vals):
        for k,v in list(vals.items())+list(P.get('fixed',{}).items()):
            for kk in ([k,'r-'+k[2:]] if k.startswith('l-') else [k]):
                if kk in keys: keys[kk].value=v
        bpy.context.view_layer.update()
        dg=bpy.context.evaluated_depsgraph_get(); ev=body.evaluated_get(dg); me=ev.to_mesh()
        V=np.array([(body.matrix_world@v.co)[:] for v in me.vertices]); ev.to_mesh_clear()
        ok=lab!='X'; z0,z1=V[ok,2].min(),V[ok,2].max(); H=z1-z0
        f=(z1-V[:,2])/H; x=V[:,0]/H
        out={}
        def band(lo,hi,parts):
            m=ok&(f>=lo)&(f<hi)&np.isin(lab,parts)
            return x[m]
        def width(fr,parts,dz=0.006):
            xs=band(fr-dz,fr+dz,parts); return (xs.max()-xs.min()) if len(xs) else 0
        out['head_w']=max(width(fr,['H']) for fr in (0.06,0.08,0.10))
        out['neck_w']=width(0.13,['H','T'])
        out['delt_w']=max(width(fr,['T','LA','RA']) for fr in np.arange(0.19,0.33,0.01))
        out['chest_t']=width(0.255,['T']); out['waist_t']=width(0.35,['T'])
        legL=lambda fr: width(fr,['LL']); legR=lambda fr: width(fr,['RL'])
        out['thigh']=(legL(0.60)+legR(0.60))/2; out['knee']=min((legL(fr)+legR(fr))/2 for fr in np.arange(0.68,0.74,0.01))
        out['calf']=max((legL(fr)+legR(fr))/2 for fr in np.arange(0.74,0.82,0.01)); out['ankle']=(legL(0.90)+legR(0.90))/2
        # crotch height fraction: highest point where legs separate
        out['crotch']=float(f[ok&np.isin(lab,['LL','RL'])&(np.abs(x)<0.02)].min()) if (ok&np.isin(lab,['LL','RL'])&(np.abs(x)<0.02)).any() else 0
        out['uparm']=(width(0.30,['LA'])+width(0.30,['RA']))/2
        out['H_m']=H
        return out
    T=P['targets_ref']; Wt=P.get('weights',{})
    def err(m): return sum(Wt.get(k,1.0)*((m[k]-T[k])/T[k])**2 for k in T)
    vals={k:P['start'].get(k,0.0) for k in P['opt_keys']}
    cur=measure(vals); e=err(cur); log('start err',round(e,4),{k:round(cur[k],4) for k in T})
    step=P.get('step',0.25)
    for it in range(P.get('iters',6)):
        improved=False
        for k in P['opt_keys']:
            for d in (step,-step):
                tv=dict(vals); tv[k]=min(1.0,max(0.0,vals[k]+d))
                if tv[k]==vals[k]: continue
                m=measure(tv); ee=err(m)
                if ee<e-1e-6: vals,e,cur=tv,ee,m; improved=True
        log('iter',it,'step',step,'err',round(e,4))
        if not improved: step*=0.5
    measure(vals)
    log('final err',round(e,4)); log('final',{k:(round(cur[k],4),T[k]) for k in T}); log('vals',json.dumps({k:round(v,3) for k,v in vals.items() if v>0.001}))
    json.dump({'vals':vals,'meas':cur},open(D+r'\pb_result.json','w'))
    # front render for visual compare
    sc=bpy.context.scene
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
    cam.data.type='ORTHO'; cam.data.ortho_scale=cur['H_m']*1.15; cam.location=(0,-6,cur['H_m']/2); cam.rotation_euler=(math.radians(90),0,0)
    l=bpy.data.lights.new('l','SUN'); l.energy=3; lo=bpy.data.objects.new('l',l); sc.collection.objects.link(lo); lo.rotation_euler=(math.radians(60),0,math.radians(20))
    w=sc.world or bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=0.7
    mat=bpy.data.materials.new('clay'); mat.use_nodes=True; [n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0].inputs['Base Color'].default_value=(0.25,0.15,0.1,1)
    body.data.materials.clear(); body.data.materials.append(mat)
    sc.render.engine='BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    sc.render.resolution_x=466; sc.render.resolution_y=700; sc.render.filepath=D+r'\pb_front.jpg'; sc.render.image_settings.file_format='JPEG'
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=D+r'\pb_fit.blend')
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
