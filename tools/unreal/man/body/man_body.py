# Real body for the African man: wrapped MPFB body (neck-down, wrists-up) + scan head and hands, seams bridged
import bpy, bmesh, os, numpy as np
from mathutils import Vector
D=r'C:\Users\user\Documents\naija_rooms\men'
LOG=D+r'\man_body_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
try:
    sc=bpy.context.scene
    rig=bpy.data.objects['ManRig']
    old=bpy.data.objects.get('body')
    if old: bpy.data.objects.remove(old,do_unlink=True)
    # ---- scan source (full scan with its weights) from the final file
    with bpy.data.libraries.load(D+r'\african_man_final.blend') as (a,b): b.objects=['african_man']
    scan=b.objects[0]; sc.collection.objects.link(scan)
    for m in scan.modifiers:
        if m.type=='ARMATURE':
            if m.object and m.object!=rig: extra=m.object; m.object=rig
    for ob in list(bpy.data.objects):
        if ob.name.startswith('ManRig.') : bpy.data.objects.remove(ob,do_unlink=True)
    scan.parent=rig
    # ---- planes (blender coords)
    NECK_CO=Vector((0,0,1.54)); NECK_NO=Vector((0,-0.22,1)).normalized()
    HAND={'L':(Vector((0.418,0.057,1.236)),Vector((0.576,0.054,1.08)),1),'R':(Vector((-0.414,0.102,1.257)),Vector((-0.56,0.09,1.09)),-1)}
    WR={}
    for S,(fo,h,s) in HAND.items():
        ax=(h-fo).normalized(); WR[S]=(h-0.02*ax,ax,s)
    def mb_side(p):   # True = body (MPFB) side
        if (p-NECK_CO).dot(NECK_NO)>0: return False
        for S,(co,no,s) in WR.items():
            if p.x*s>0.3 and (p-co).dot(no)>0: return False
        return True
    # ---- MPFB wrapped body mesh from arrays
    z=np.load(D+r'\mb_body_sub.npz'); V=np.load(D+r'\body\mb_wrap_blender.npy'); BMK=np.load(D+r'\body\mb_bodymask.npy')
    F=z['F']; UV=z['UV']; fstart=z['fstart']
    keepF=[i for i,f in enumerate(F) if BMK[f[f>=0]].all()]
    used=sorted(set(int(v) for i in keepF for v in F[i] if v>=0)); remap={v:k for k,v in enumerate(used)}
    me=bpy.data.meshes.new('man_body'); 
    faces=[[remap[int(v)] for v in F[i] if v>=0] for i in keepF]
    me.from_pydata([tuple(V[v]) for v in used],[],faces); me.update()
    uvl=me.uv_layers.new(name='UVMap')
    li=0
    for k,i in enumerate(keepF):
        n=len(faces[k])
        for j in range(n): uvl.data[me.polygons[k].loop_start+j].uv=UV[fstart[i]+j]
    body=bpy.data.objects.new('man_body',me); sc.collection.objects.link(body)
    log('mpfb mesh verts',len(me.vertices),'faces',len(me.polygons))
    # material
    mat=bpy.data.materials.new('M_ManBody'); mat.use_nodes=True; nt=mat.node_tree
    bsdf=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
    ti=nt.nodes.new('ShaderNodeTexImage'); ti.image=bpy.data.images.load(D+r'\body\T_ManBody_D.jpg'); ti.image.pack()
    nt.links.new(ti.outputs['Color'],bsdf.inputs['Base Color'])
    tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=bpy.data.images.load(D+r'\tex_mindfront\skin_male_african_middleage_NRM.png'); tn.image.colorspace_settings.name='Non-Color'; tn.image.pack()
    nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=0.6
    nt.links.new(tn.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs['Normal'],bsdf.inputs['Normal'])
    bsdf.inputs['Roughness'].default_value=0.55
    me.materials.append(mat)
    # ---- cut MPFB: remove head side and hands
    bm=bmesh.new(); bm.from_mesh(me)
    geom=bm.verts[:]+bm.edges[:]+bm.faces[:]
    bmesh.ops.bisect_plane(bm,geom=geom,plane_co=NECK_CO,plane_no=NECK_NO,clear_outer=True,dist=1e-5)
    for S,(co,no,s) in WR.items():
        g=[v for v in bm.verts if v.co.x*s>0.25]; ge=[e for e in bm.edges if all(v.co.x*s>0.25 for v in e.verts)]; gf=[f for f in bm.faces if all(v.co.x*s>0.25 for v in f.verts)]
        bmesh.ops.bisect_plane(bm,geom=g+ge+gf,plane_co=co,plane_no=no,clear_outer=True,dist=1e-5)
    # drop any stray islands not connected to the torso (keep largest)
    bm.verts.ensure_lookup_table(); seen=set(); comps=[]
    for v in bm.verts:
        if v in seen: continue
        st=[v]; comp=[]; seen.add(v)
        while st:
            x=st.pop(); comp.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if y not in seen: seen.add(y); st.append(y)
        comps.append(comp)
    comps.sort(key=len)
    log('mpfb components',[len(c) for c in comps[-5:]])
    for c in comps[:-1]: bmesh.ops.delete(bm,geom=c,context='VERTS')
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth=True
    log('mpfb after cut verts',len(me.vertices))
    # ---- boxers from the pelvis region of the body (before join)
    bx=body.copy(); bx.data=me.copy(); bx.name='boxers'; bx.data.name='boxers'; sc.collection.objects.link(bx)
    bm=bmesh.new(); bm.from_mesh(bx.data)
    dl=[f for f in bm.faces if not all(0.70<v.co.z<1.03 and abs(v.co.x)<0.26 for v in f.verts)]
    bmesh.ops.delete(bm,geom=dl,context='FACES'); bm.normal_update()
    for v in bm.verts: v.co+=v.normal*0.004
    for it in range(3): bmesh.ops.smooth_vert(bm,verts=bm.verts[:],factor=0.3,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(bx.data); bm.free()
    bmat=bpy.data.materials.new('M_Boxers'); bmat.use_nodes=True
    bb=[n for n in bmat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; bb.inputs['Base Color'].default_value=(0.035,0.04,0.05,1); bb.inputs['Roughness'].default_value=0.85
    bx.data.materials.clear(); bx.data.materials.append(bmat)
    log('boxers faces',len(bx.data.polygons))
    # ---- scan pieces: head + hands, cut exactly on the same planes
    sm=scan.data.copy(); scut=bpy.data.objects.new('scan_cut',sm); sc.collection.objects.link(scut)
    bm=bmesh.new(); bm.from_mesh(sm)
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=NECK_CO,plane_no=NECK_NO,dist=1e-5)
    for S,(co,no,s) in WR.items():
        g=[v for v in bm.verts if v.co.x*s>0.25]; ge=[e for e in bm.edges if all(v.co.x*s>0.25 for v in e.verts)]; gf=[f for f in bm.faces if all(v.co.x*s>0.25 for v in f.verts)]
        bmesh.ops.bisect_plane(bm,geom=g+ge+gf,plane_co=co,plane_no=no,dist=1e-5)
    dl=[f for f in bm.faces if mb_side(f.calc_center_median())]
    bmesh.ops.delete(bm,geom=dl,context='FACES')
    bm.to_mesh(sm); bm.free()
    log('scan head+hands verts',len(sm.vertices),'faces',len(sm.polygons))
    # ---- join (scan material first, then body material)
    for ob in bpy.context.selected_objects: ob.select_set(False)
    scut.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active=body
    bpy.ops.object.join()
    body.vertex_groups.clear()
    # ---- bridge the 3 seams
    bpy.ops.object.mode_set(mode='EDIT')
    def seam_select(test):
        bm=bmesh.from_edit_mesh(body.data)
        for e in bm.edges: e.select_set(False)
        for f in bm.faces: f.select_set(False)
        n=0
        for e in bm.edges:
            if e.is_boundary and all(test(v.co) for v in e.verts): e.select_set(True); n+=1
        bmesh.update_edit_mesh(body.data); return n
    seams=[('neck',lambda p: abs((p-NECK_CO).dot(NECK_NO))<0.003 and (Vector((p.x,p.y,0))-Vector((0,0.05,0))).length<0.14)]
    for S,(co,no,s) in WR.items():
        seams.append(('wrist'+S,(lambda co,no: (lambda p: abs((p-co).dot(no))<0.003 and ((p-co)-no*(p-co).dot(no)).length<0.07))(co,no)))
    for nm_,t in seams:
        n=seam_select(t)
        try:
            bpy.ops.mesh.bridge_edge_loops()
            log('bridged',nm_,'edges',n)
        except Exception as ex: log('BRIDGE FAIL',nm_,n,str(ex)[:200])
    bpy.ops.mesh.select_all(action='DESELECT')
    bpy.ops.object.mode_set(mode='OBJECT')
    for p in body.data.polygons: p.use_smooth=True
    bm=bmesh.new(); bm.from_mesh(body.data); nb=sum(1 for e in bm.edges if e.is_boundary); bm.free()
    log('joined verts',len(body.data.vertices),'tris~',sum(len(p.vertices)-2 for p in body.data.polygons),'boundary edges left',nb)
    # ---- skin to the rig (heat), root never deforms
    rootb=rig.data.bones.get('root')
    if rootb: rootb.use_deform=False
    for ob in bpy.context.selected_objects: ob.select_set(False)
    body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    empty=[v.index for v in body.data.vertices if len(v.groups)==0]
    log('heat done, unweighted verts',len(empty),'groups',len(body.vertex_groups))
    if len(empty)>50:
        # fallback for unweighted verts: copy from the original scan (nearest face)
        dt=body.modifiers.new('dt','DATA_TRANSFER'); dt.object=scan; dt.use_vert_data=True; dt.data_types_verts={'VGROUP_WEIGHTS'}
        dt.vert_mapping='POLYINTERP_NEAREST'; dt.layers_vgroup_select_src='ALL'; dt.layers_vgroup_select_dst='NAME'
        vg=body.vertex_groups.new(name='_fix'); vg.add(empty,1.0,'REPLACE'); dt.vertex_group='_fix'
        bpy.context.view_layer.objects.active=body
        bpy.ops.object.datalayout_transfer(modifier='dt'); bpy.ops.object.modifier_apply(modifier='dt')
        body.vertex_groups.remove(body.vertex_groups['_fix'])
        log('fallback weights applied')
    # boxers: weights from the body
    bx.parent=rig; am=bx.modifiers.new('Armature','ARMATURE'); am.object=rig
    dt=bx.modifiers.new('dt','DATA_TRANSFER'); dt.object=body; dt.use_vert_data=True; dt.data_types_verts={'VGROUP_WEIGHTS'}
    dt.vert_mapping='POLYINTERP_NEAREST'; dt.layers_vgroup_select_src='ALL'; dt.layers_vgroup_select_dst='NAME'
    bpy.context.view_layer.objects.active=bx
    bpy.ops.object.datalayout_transfer(modifier='dt'); bx.modifiers.move(1,0); bpy.ops.object.modifier_apply(modifier='dt')
    bpy.data.objects.remove(scan,do_unlink=True)
    body.name='body'; body.data.name='body'
    bpy.ops.wm.save_as_mainfile(filepath=D+r'\african_man_body.blend')
    for ob in bpy.context.selected_objects: ob.select_set(False)
    for n in ['body','boxers','top_tank','bottom_shorts','shoes_red','ManRig']: bpy.data.objects[n].select_set(True)
    out=r'C:\Users\user\Documents\NiZ_tools\import\african_man_body.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=92)
    log('exported',os.path.getsize(out))
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
