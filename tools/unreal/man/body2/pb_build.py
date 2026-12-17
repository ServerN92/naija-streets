# NEW BODY from the reference photo: MPFB male fitted to the photo's measurements, MPFB mixamo rig + professional weights,
# his own scanned head on the neck (stitched), MPFB hands, boxers. Exports african_man_v2.glb
import bpy, bmesh, os, json, math, numpy as np
from mathutils import Vector, Matrix, kdtree
D=r'C:\Users\user\Documents\naija_rooms\men'; B2=D+r'\body2'
LOG=B2+r'\pb_build_log.txt'; open(LOG,'w').write('')
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
try:
    from bl_ext.blender_org.mpfb.services.humanservice import HumanService as HS
    P=json.load(open(B2+r'\pb_params.json')); R=json.load(open(B2+r'\pb_result.json'))
    vals=dict(P.get('fixed',{})); vals.update({k:v for k,v in R['vals'].items() if v>0.001})
    tl=[]
    for k,v in vals.items():
        tl.append({'target':k,'value':v})
        if k.startswith('l-'): tl.append({'target':'r-'+k[2:],'value':v})
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    sc=bpy.context.scene
    info=HS._create_default_human_info_dict()
    info.update(name='man', phenotype=P['phenotype'], rig='', proxy='', eyes='', eyebrows='', eyelashes='', teeth='', tongue='', hair='', clothes=[], skin_mhmat='', targets=tl)
    st=HS.get_default_deserialization_settings(); st['subdiv_levels']=0; st['load_clothes']=False; st['mask_helpers']=False
    body=HS.deserialize_from_dict(info,st)
    rig=HS.add_builtin_rig(body,'mixamo',import_weights=True)
    log('human',body.name,'rig',rig.name,'targets',len(tl))
    # apply shape keys, drop helper geometry and non-armature modifiers
    bpy.context.view_layer.objects.active=body
    for o in bpy.context.selected_objects: o.select_set(False)
    body.select_set(True)
    if body.data.shape_keys: bpy.ops.object.shape_key_remove(all=True,apply_mix=True)
    for m in list(body.modifiers):
        if m.type!='ARMATURE': body.modifiers.remove(m)
    hg=[g.index for g in body.vertex_groups if g.name in ('HelperGeometry','JointCubes')]
    bm=bmesh.new(); bm.from_mesh(body.data); dl_=bm.verts.layers.deform.active
    dv=[v for v in bm.verts if any(v[dl_].get(i,0)>0.5 for i in hg)]
    bmesh.ops.delete(bm,geom=dv,context='VERTS'); bm.to_mesh(body.data); bm.free()
    for g in list(body.vertex_groups):
        if not g.name.startswith('mixamorig'): body.vertex_groups.remove(g)
    sub=body.modifiers.new('sub','SUBSURF'); sub.levels=1; sub.render_levels=1; sub.uv_smooth='PRESERVE_BOUNDARIES'
    for o in bpy.context.selected_objects: o.select_set(False)
    body.select_set(True); bpy.context.view_layer.objects.active=body
    while body.modifiers[0].name!='sub': bpy.ops.object.modifier_move_up(modifier='sub')
    bpy.ops.object.modifier_apply(modifier='sub')
    log('subdivided verts',len(body.data.vertices))
    # rename bones to the names our Unreal retargeter uses (mixamorigHips ...)
    for b in rig.data.bones: b.name=b.name.replace('mixamorig:','mixamorig')
    for g in body.vertex_groups: g.name=g.name.replace('mixamorig:','mixamorig')
    # scale to 1.80 m, feet on the floor
    zs=[(body.matrix_world@v.co).z for v in body.data.vertices]; H=max(zs)-min(zs); s=1.80/H
    rig.scale=(s,s,s); rig.location.z-=min(zs)*s
    bpy.context.view_layer.update()
    for o in bpy.context.selected_objects: o.select_set(False)
    rig.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active=rig
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    zs=[(body.matrix_world@v.co).z for v in body.data.vertices]; log('height',round(max(zs)-min(zs),3),'floor',round(min(zs),4),'verts',len(body.data.vertices))
    # ---- his scanned head, aligned neck-to-neck
    with bpy.data.libraries.load(D+r'\african_man_final.blend') as (a,b): b.objects=['african_man','ManRig']
    scan=[o for o in b.objects if o.type=='MESH'][0]; srig=[o for o in b.objects if o.type=='ARMATURE'][0]
    sc.collection.objects.link(scan); sc.collection.objects.link(srig)
    sneck=srig.matrix_world@srig.data.bones['mixamorigNeck'].head_local
    mneck=rig.matrix_world@rig.data.bones['mixamorigNeck'].head_local
    shead=srig.matrix_world@srig.data.bones['mixamorigHead'].head_local
    mhead=rig.matrix_world@rig.data.bones['mixamorigHead'].head_local
    off=Vector((0.0,mneck.y-sneck.y,mneck.z-sneck.z))
    me_s=scan.data.copy(); head=bpy.data.objects.new('head',me_s); sc.collection.objects.link(head)
    head.matrix_world=Matrix.Translation(off)@scan.matrix_world
    bpy.context.view_layer.update()
    for o in bpy.context.selected_objects: o.select_set(False)
    head.select_set(True); bpy.context.view_layer.objects.active=head; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    head.vertex_groups.clear()
    log('neck scan',tuple(round(x,3) for x in sneck),'mpfb',tuple(round(x,3) for x in mneck),'head joints scan',tuple(round(x,3) for x in shead),'mpfb',tuple(round(x,3) for x in mhead))
    NECK_NO=Vector((0,-0.22,1)).normalized(); NECK_CO=mneck+Vector((0,0,0.038))
    # keep a full copy of the MPFB body for weight transfer to the head
    ref=body.copy(); ref.data=body.data.copy(); ref.name='ref'; sc.collection.objects.link(ref); ref.modifiers.clear()
    # cut the MPFB body below the plane, the scan head above it (head side only, nothing else of the scan)
    def cut(ob,keep_above):
        bm=bmesh.new(); bm.from_mesh(ob.data)
        bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=NECK_CO,plane_no=NECK_NO,dist=1e-5)
        dl=[f for f in bm.faces if ((f.calc_center_median()-NECK_CO).dot(NECK_NO)>0)!=keep_above]
        if keep_above:   # head: only the neck column and the head (no trapezius/strap fins)
            ax=Vector((NECK_CO.x,NECK_CO.y,0))
            dl+= [f for f in bm.faces if f not in dl and (f.calc_center_median()-NECK_CO).dot(NECK_NO)<0.04 and abs(f.calc_center_median().x)>0.07]
            dl=list(set(dl))
        bmesh.ops.delete(bm,geom=dl,context='FACES')
        # keep only the largest connected piece
        bm.verts.ensure_lookup_table(); seen=set(); comps=[]
        for v in bm.verts:
            if v in seen: continue
            stck=[v]; comp=[]; seen.add(v)
            while stck:
                x=stck.pop(); comp.append(x)
                for e in x.link_edges:
                    y=e.other_vert(x)
                    if y not in seen: seen.add(y); stck.append(y)
            comps.append(comp)
        comps.sort(key=len)
        for c in comps[:-1]: bmesh.ops.delete(bm,geom=c,context='VERTS')
        bm.to_mesh(ob.data); bm.free()
    cut(body,False); cut(head,True)
    log('body verts',len(body.data.vertices),'head verts',len(head.data.vertices))
    # ---- materials
    def mk(name,tex,nrm=None,strength=1.0):
        m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
        ti=nt.nodes.new('ShaderNodeTexImage'); ti.image=bpy.data.images.load(tex); ti.image.pack(); nt.links.new(ti.outputs['Color'],bs.inputs['Base Color'])
        if nrm:
            tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=bpy.data.images.load(nrm); tn.image.colorspace_settings.name='Non-Color'; tn.image.pack()
            nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=strength
            nt.links.new(tn.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs['Normal'],bs.inputs['Normal'])
        bs.inputs['Roughness'].default_value=0.5; return m
    mb=mk('M_ManBody',B2+r'\T_PB_D.jpg',D+r'\tex_mindfront\skin_male_african_middleage_NRM.png',0.9)
    mh=mk('M_ManHead',B2+r'\T_PB_Head_D.jpg' if os.path.exists(B2+r'\T_PB_Head_D.jpg') else D+r'\body\T_ManScan_D.jpg',D+r'\body\T_ManScan_N.png',0.8)
    body.data.materials.clear(); body.data.materials.append(mb)
    head.data.materials.clear(); head.data.materials.append(mh)
    # ---- snap the body's neck ring onto the scan's neck ring (smooth falloff), then stitch
    bm=bmesh.new(); bm.from_mesh(body.data)
    onp=lambda p: abs((p-NECK_CO).dot(NECK_NO))<0.003
    hb=bmesh.new(); hb.from_mesh(head.data)
    segs=[(e.verts[0].co.copy(),e.verts[1].co.copy()) for e in hb.edges if e.is_boundary and all(onp(v.co) for v in e.verts)]
    hb.free()
    ring=[v for v in bm.verts if v.is_boundary and onp(v.co)]
    A_=np.array([a for a,b_ in segs]); B_=np.array([b_ for a,b_ in segs])
    deltas=[]; kd=kdtree.KDTree(len(ring))
    for i,v in enumerate(ring):
        p=np.array(v.co); ab=B_-A_; t=np.clip(((p-A_)*ab).sum(1)/np.maximum((ab*ab).sum(1),1e-12),0,1); q=A_+ab*t[:,None]; j=np.argmin(((q-p)**2).sum(1))
        deltas.append(Vector(q[j]-p)); kd.insert(v.co,i)
    kd.balance(); mx=max(d.length for d in deltas)
    for v in bm.verts:
        dpl=-(v.co-NECK_CO).dot(NECK_NO)
        if -1e-4<=dpl<0.06:
            c_,i,dd=kd.find(v.co); w=1-dpl/0.06; w=w*w*(3-2*w); v.co+=deltas[i]*w
    bm.to_mesh(body.data); bm.free()
    log('neck ring verts',len(ring),'scan segs',len(segs),'max step closed mm',round(mx*1000,1))
    # join
    for o in bpy.context.selected_objects: o.select_set(False)
    head.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active=body
    bpy.ops.object.join()
    bm=bmesh.new(); bm.from_mesh(body.data)
    bmi=0
    def ringe(body_side): return [e for e in bm.edges if e.is_valid and e.is_boundary and all(onp(v.co) for v in e.verts) and ((e.link_faces[0].material_index==bmi)==body_side)]
    def nearest_on(edges,p):
        best=None
        for e in edges:
            a_,b_=e.verts[0].co,e.verts[1].co; ab=b_-a_; L2=ab.length_squared
            t=0.0 if L2<1e-14 else max(0.0,min(1.0,(p-a_).dot(ab)/L2)); q=a_+ab*t; d=(q-p).length
            if best is None or d<best[0]: best=(d,e,t,q)
        return best
    def imprint(src_body):
        src=list({v for e in ringe(src_body) for v in e.verts}); tm={}; n=0
        for v in src:
            dst=ringe(not src_body)
            if not dst: break
            if any(v in e_.verts for e_ in dst): continue
            d,e,t,q=nearest_on(dst,v.co)
            if d>0.01: continue
            a_,b_=e.verts
            if (a_.co-q).length<2e-4: tgt=a_
            elif (b_.co-q).length<2e-4: tgt=b_
            else:
                ne,nv=bmesh.utils.edge_split(e,a_,t); nv.co=q; tgt=nv
            if tgt is v or tgt in tm or v in tm.values(): continue
            tm[v]=tgt; n+=1
        bmesh.ops.weld_verts(bm,targetmap=tm); return n
    log('stitch',imprint(True),imprint(False),imprint(True))
    bmesh.ops.dissolve_degenerate(bm,edges=bm.edges[:],dist=1e-6)
    for tries in range(3):
        be=[e for e in bm.edges if e.is_boundary and all(onp(v.co) for v in e.verts)]
        if not be: break
        bmesh.ops.remove_doubles(bm,verts=list({v for e in be for v in e.verts}),dist=0.002+0.002*tries)
        be=[e for e in bm.edges if e.is_boundary and all(onp(v.co) for v in e.verts)]
        if be:
            r_=bmesh.ops.holes_fill(bm,edges=be,sides=0)
            for f in r_['faces']: f.material_index=bmi
    # smooth the jaw-to-neck step on the sides/back (it showed as a dark shadow strip under the ears)
    bm.verts.ensure_lookup_table()
    sw={}
    for v in bm.verts:
        d=(v.co-NECK_CO).dot(NECK_NO)
        if -0.03<d<0.085 and abs(v.co.x)>0.02 and not (abs(v.co.x)>0.068 and d>0.055) and v.co.y>NECK_CO.y-0.09:
            t=1-abs(d-0.025)/0.06; sw[v]=max(0.0,min(1.0,t))
    for it in range(14):
        newp={}
        for v,wt in sw.items():
            if wt<=0 or not v.link_edges: continue
            avg=sum((e.other_vert(v).co for e in v.link_edges),Vector())/len(v.link_edges)
            newp[v]=v.co.lerp(avg,0.5*wt)
        for v,p in newp.items(): v.co=p
    log('neck smooth verts',len(sw))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    nb=sum(1 for e in bm.edges if e.is_boundary and onp(e.verts[0].co))
    bm.to_mesh(body.data); bm.free()
    for p in body.data.polygons: p.use_smooth=True
    log('neck open edges left',nb,'total boundary',sum(1 for e in body.data.edges if False))
    # ---- head weights: transfer from the full MPFB body (head/neck bones)
    headv=[p.vertices[:] for p in body.data.polygons if p.material_index==1]
    hv=sorted({i for t in headv for i in t})
    mask=body.vertex_groups.new(name='_head'); mask.add(hv,1.0,'REPLACE')
    dt=body.modifiers.new('dt','DATA_TRANSFER'); dt.object=ref; dt.use_vert_data=True; dt.data_types_verts={'VGROUP_WEIGHTS'}
    dt.vert_mapping='NEAREST'; dt.layers_vgroup_select_src='ALL'; dt.layers_vgroup_select_dst='NAME'; dt.vertex_group='_head'
    for o in bpy.context.selected_objects: o.select_set(False)
    body.select_set(True); bpy.context.view_layer.objects.active=body
    bpy.ops.object.datalayout_transfer(modifier='dt')
    while body.modifiers[0].name!='dt': bpy.ops.object.modifier_move_up(modifier='dt')
    bpy.ops.object.modifier_apply(modifier='dt')
    body.vertex_groups.remove(body.vertex_groups['_head'])
    # the scanned face must follow the head bone rigidly above the jaw line
    gH=body.vertex_groups['mixamorigHead']; gN=body.vertex_groups['mixamorigNeck']
    hz=(rig.matrix_world@rig.data.bones['mixamorigHead'].head_local).z
    for i in hv:
        v=body.data.vertices[i]; z=(body.matrix_world@v.co).z
        if z>hz+0.02:
            for g in list(v.groups):
                if g.group not in (gH.index,): body.vertex_groups[g.group].remove([i])
            gH.add([i],1.0,'REPLACE')
    log('head verts weighted',len(hv))
    bpy.data.objects.remove(ref,do_unlink=True); bpy.data.objects.remove(scan,do_unlink=True); bpy.data.objects.remove(srig,do_unlink=True)
    body.name='body'; body.data.name='body'; rig.name='ManRig'
    # ---- boxers from the pelvis (before export)
    bx=body.copy(); bx.data=body.data.copy(); bx.name='boxers'; bx.data.name='boxers'; sc.collection.objects.link(bx)
    hip=rig.matrix_world@rig.data.bones['mixamorigHips'].head_local
    bm=bmesh.new(); bm.from_mesh(bx.data)
    g=lambda: bm.verts[:]+bm.edges[:]+bm.faces[:]
    bmesh.ops.bisect_plane(bm,geom=g(),plane_co=Vector((0,0,hip.z+0.035)),plane_no=Vector((0,-0.25,1)).normalized(),clear_outer=True,dist=1e-5)
    bmesh.ops.bisect_plane(bm,geom=g(),plane_co=Vector((0,0,hip.z-0.28)),plane_no=Vector((0,0,-1)),clear_outer=True,dist=1e-5)
    dl=[f for f in bm.faces if any(abs(v.co.x)>0.26 for v in f.verts)]
    bmesh.ops.delete(bm,geom=dl,context='FACES')
    bm.verts.ensure_lookup_table(); seen=set(); comps=[]
    for v in bm.verts:
        if v in seen: continue
        stck=[v]; comp=[]; seen.add(v)
        while stck:
            x=stck.pop(); comp.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if y not in seen: seen.add(y); stck.append(y)
        comps.append(comp)
    comps.sort(key=len)
    for c in comps[:-1]: bmesh.ops.delete(bm,geom=c,context='VERTS')
    bm.normal_update()
    for v in bm.verts: v.co+=v.normal*0.004
    bm.to_mesh(bx.data); bm.free()
    so=bx.modifiers.new('so','SOLIDIFY'); so.thickness=0.0025; so.offset=-1
    for o in bpy.context.selected_objects: o.select_set(False)
    bx.select_set(True); bpy.context.view_layer.objects.active=bx; bpy.ops.object.modifier_apply(modifier='so')
    bmat=bpy.data.materials.new('M_Boxers'); bmat.use_nodes=True
    bb=[n for n in bmat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; bb.inputs['Base Color'].default_value=(0.035,0.04,0.05,1); bb.inputs['Roughness'].default_value=0.85
    bx.data.materials.clear(); bx.data.materials.append(bmat)
    log('boxers faces',len(bx.data.polygons))
    bpy.ops.wm.save_as_mainfile(filepath=D+r'\african_man_v2.blend')
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in (body,bx,rig): o.select_set(True)
    out=r'C:\Users\user\Documents\NiZ_tools\import\african_man_v2.glb'
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,export_skins=True,export_animations=False,export_image_format='JPEG',export_jpeg_quality=92)
    log('exported',os.path.getsize(out),'bones',[b.name for b in rig.data.bones][:12])
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
