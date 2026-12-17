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
    HAND={'L':(Vector((0.4254,0.0391,1.2456)),Vector((0.6018,0.0567,1.0516)),1),'R':(Vector((-0.4254,0.0391,1.2456)),Vector((-0.6018,0.0567,1.0516)),-1)}   # anatomical arm: upper 33.5 cm, forearm 26.3 cm, straight
    DELTA=Vector((0.0258,0.0030,-0.0284)); OLDWR={'L':(Vector((0.576,0.054,1.08)),Vector((0.418,0.057,1.236)))}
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
    tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=bpy.data.images.load(D+r'\body\T_ManBody_N.png'); tn.image.colorspace_settings.name='Non-Color'; tn.image.pack()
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
    g=lambda: bm.verts[:]+bm.edges[:]+bm.faces[:]
    bmesh.ops.bisect_plane(bm,geom=g(),plane_co=Vector((0,0,1.02)),plane_no=Vector((0,-0.25,1)).normalized(),clear_outer=True,dist=1e-5)
    bmesh.ops.bisect_plane(bm,geom=g(),plane_co=Vector((0,0,0.70)),plane_no=Vector((0,0,-1)),clear_outer=True,dist=1e-5)
    dl=[f for f in bm.faces if any(abs(v.co.x)>0.30 for v in f.verts)]   # nothing from the arms
    bmesh.ops.delete(bm,geom=dl,context='FACES')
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
    for c in comps[:-1]: bmesh.ops.delete(bm,geom=c,context='VERTS')
    bm.normal_update()
    for v in bm.verts: v.co+=v.normal*0.004
    for it in range(2): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=0.3,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(bx.data); bm.free()
    so=bx.modifiers.new('so','SOLIDIFY'); so.thickness=0.0025; so.offset=-1
    bpy.context.view_layer.objects.active=bx; bpy.ops.object.modifier_apply(modifier='so')
    bmat=bpy.data.materials.new('M_Boxers'); bmat.use_nodes=True
    bb=[n for n in bmat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; bb.inputs['Base Color'].default_value=(0.035,0.04,0.05,1); bb.inputs['Roughness'].default_value=0.85
    bx.data.materials.clear(); bx.data.materials.append(bmat)
    log('boxers faces',len(bx.data.polygons))
    # ---- scan pieces: head + hands, cut exactly on the same planes
    sm=scan.data.copy(); scut=bpy.data.objects.new('scan_cut',sm); sc.collection.objects.link(scut)
    bm=bmesh.new(); bm.from_mesh(sm)
    h_,f_=OLDWR['L']; axo=(h_-f_).normalized(); co_=h_-0.02*axo; nmv=0
    for v in bm.verts:
        if v.co.x>0.3 and (v.co-co_).dot(axo)>-0.06: v.co+=DELTA; nmv+=1
    log('scan left hand moved with the longer forearm, verts',nmv)
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=NECK_CO,plane_no=NECK_NO,dist=1e-5)
    for S,(co,no,s) in WR.items():
        g=[v for v in bm.verts if v.co.x*s>0.25]; ge=[e for e in bm.edges if all(v.co.x*s>0.25 for v in e.verts)]; gf=[f for f in bm.faces if all(v.co.x*s>0.25 for v in f.verts)]
        bmesh.ops.bisect_plane(bm,geom=g+ge+gf,plane_co=co,plane_no=no,dist=1e-5)
    dl=[f for f in bm.faces if mb_side(f.calc_center_median())]
    bmesh.ops.delete(bm,geom=dl,context='FACES')
    # right hand = mirror of the left hand (the scan's right arm/hand was bent; arms are now symmetric)
    rh=[f for f in bm.faces if f.calc_center_median().x<-0.3]
    bmesh.ops.delete(bm,geom=rh,context='FACES')
    lh=[f for f in bm.faces if f.calc_center_median().x>0.3]
    dup=bmesh.ops.duplicate(bm,geom=lh)
    nv=[g for g in dup['geom'] if isinstance(g,bmesh.types.BMVert)]; nf=[g for g in dup['geom'] if isinstance(g,bmesh.types.BMFace)]
    for v in nv: v.co.x=-v.co.x
    bmesh.ops.reverse_faces(bm,faces=nf)
    loose=[v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm,geom=loose,context='VERTS')
    log('right hand replaced by mirrored left hand: faces',len(nf),'removed',len(rh))
    # remove bisect slivers and relax the scan band at every seam (no lips, no spikes)
    def seamdist(p):
        d=abs((p-NECK_CO).dot(NECK_NO)) if (Vector((p.x,p.y,0))-Vector((0,0.05,0))).length<0.14 else 9
        for S,(co,no,s) in WR.items():
            if p.x*s>0.3: d=min(d,abs((p-co).dot(no)))
        return d
    def project(v):
        p=v.co
        if (Vector((p.x,p.y,0))-Vector((0,0.05,0))).length<0.14 and abs((p-NECK_CO).dot(NECK_NO))<0.0025:
            v.co=p-NECK_NO*((p-NECK_CO).dot(NECK_NO)); return
        for S,(co,no,s) in WR.items():
            if p.x*s>0.3 and abs((p-co).dot(no))<0.0025: v.co=p-no*((p-co).dot(no)); return
    near=[v for v in bm.verts if seamdist(v.co)<0.0025]
    for v in near:
        if not v.is_boundary: project(v)
    bmesh.ops.remove_doubles(bm,verts=near,dist=0.0018)
    bmesh.ops.dissolve_degenerate(bm,edges=bm.edges[:],dist=1e-5)
    band=[]
    # drop small disconnected scan bits (fins, stray strap pieces) - keep head and the two hands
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
    small=[c for c in comps if len(c)<150]
    for c in small: bmesh.ops.delete(bm,geom=c,context='VERTS')
    log('scan components',sorted(len(c) for c in comps)[-6:],'removed small',len(small))
    log('scan seam cleanup: near verts',len(near),'band relaxed',len(band))
    # neck band of the scan: blend onto the wrapped body surface (removes scan fins/folds right at the seam)
    from mathutils.bvhtree import BVHTree
    tv=[tuple(V[v]) for v in used]
    bvh=BVHTree.FromPolygons(tv,faces)
    nmv=0
    for v in bm.verts:
        dd=(v.co-NECK_CO).dot(NECK_NO)
        if 0<=dd<0.015 and (Vector((v.co.x,v.co.y,0))-Vector((0,0.05,0))).length<0.14:
            hit=bvh.find_nearest(v.co)
            if hit[0] is not None and hit[3]<(0.06 if v.is_boundary else 0.03):
                w=1-dd/0.015; w=w*w*(3-2*w); tgt=hit[0]
                if v.is_boundary: tgt=tgt-NECK_NO*((tgt-NECK_CO).dot(NECK_NO))   # seam verts stay exactly on the plane
                v.co=v.co.lerp(tgt,w); nmv+=1
    log('scan neck band verts blended',nmv)
    # remove scan flaps at the neck seam that stand off the (conformed) body surface
    fl=[]
    for f in bm.faces:
        c=f.calc_center_median(); dd=(c-NECK_CO).dot(NECK_NO)
        if dd<0.02 and (Vector((c.x,c.y,0))-Vector((0,0.05,0))).length<0.16:
            hit=bvh.find_nearest(c)
            if hit[0] is None or hit[3]>0.008: fl.append(f)
    bmesh.ops.delete(bm,geom=fl,context='FACES')
    loose=[v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm,geom=loose,context='VERTS')
    log('neck flap faces removed',len(fl))
    bm.to_mesh(sm); bm.free()
    log('scan head+hands verts',len(sm.vertices),'faces',len(sm.polygons))
    # ---- join (scan material first, then body material)
    for ob in bpy.context.selected_objects: ob.select_set(False)
    scut.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active=body
    bpy.ops.object.join()
    body.vertex_groups.clear()
    # scan head/hands use a copy of the scan material whose texture is blended into the body colour at the seams
    for i,m in enumerate(body.data.materials):
        if m and not m.name.startswith('M_ManBody'):
            mc=m.copy(); mc.name='M_ManHeadHands'; body.data.materials[i]=mc
            for nd in mc.node_tree.nodes:
                if nd.type=='TEX_IMAGE' and nd.image and 'normal' not in nd.image.name.lower():
                    im=bpy.data.images.load(D+r'\body\T_ManScan_D.jpg'); im.pack(); nd.image=im; log('head/hands texture replaced in',mc.name)
                elif nd.type=='TEX_IMAGE' and nd.image:
                    im=bpy.data.images.load(D+r'\body\T_ManScan_N.png'); im.colorspace_settings.name='Non-Color'; im.pack(); nd.image=im; log('head/hands normal replaced')
    # ---- snap the body's seam rings onto the scan's cut rings (no step, no ledge), smooth falloff into the body
    import numpy as np
    from mathutils import kdtree
    bm=bmesh.new(); bm.from_mesh(body.data)
    bmi=[i for i,m in enumerate(body.data.materials) if m.name.startswith('M_ManBody')][0]
    SEAMS=[(NECK_CO,NECK_NO,lambda p: (Vector((p.x,p.y,0))-Vector((0,0.05,0))).length<0.14)]
    for S,(co,no,s) in WR.items(): SEAMS.append((co,no,(lambda co,no,s: lambda p: p.x*s>0.3 and ((p-co)-no*(p-co).dot(no)).length<0.08)(co,no,s)))
    for co,no,inreg in SEAMS:
        onp=lambda p: abs((p-co).dot(no))<0.003 and inreg(p)
        segs=[(e.verts[0].co.copy(),e.verts[1].co.copy()) for e in bm.edges if e.is_boundary and e.link_faces[0].material_index!=bmi and all(onp(v.co) for v in e.verts)]
        mb=[v for v in bm.verts if v.is_boundary and onp(v.co) and all(f.material_index==bmi for f in v.link_faces)]
        if not segs or not mb: log('snap: nothing for seam',len(segs),len(mb)); continue
        A_=np.array([a for a,b in segs]); B_=np.array([b for a,b in segs])
        kd=kdtree.KDTree(len(mb)); deltas=[]
        for i,v in enumerate(mb):
            p=np.array(v.co); ab=B_-A_; t=np.clip(((p-A_)*ab).sum(1)/np.maximum((ab*ab).sum(1),1e-12),0,1)
            q=A_+ab*t[:,None]; j=np.argmin(((q-p)**2).sum(1)); deltas.append(Vector(q[j]-p)); kd.insert(v.co,i)
        kd.balance()
        mx=max(d.length for d in deltas)
        moved=0
        for v in bm.verts:
            if not all(f.material_index==bmi for f in v.link_faces): continue
            dpl=-(v.co-co).dot(no)
            if -1e-4<=dpl<0.03 and inreg(v.co):
                c_,i,dd=kd.find(v.co); w=1-dpl/0.03; w=w*w*(3-2*w)
                v.co+=deltas[i]*w; moved+=1
        log('snap seam: body ring verts',len(mb),'scan segs',len(segs),'max step closed mm',round(mx*1000,1),'verts moved',moved)
    bm.to_mesh(body.data); bm.free()
    # ---- stitch the 3 seams exactly: imprint each ring's vertices on the other ring, then weld (no strip, no holes)
    bm=bmesh.new(); bm.from_mesh(body.data); uvl=bm.loops.layers.uv.active
    bmi_=[i for i,m in enumerate(body.data.materials) if m.name=='M_ManBody'][0]
    SEAMT=[lambda p: abs((p-NECK_CO).dot(NECK_NO))<0.002 and (Vector((p.x,p.y,0))-Vector((0,0.05,0))).length<0.14]
    for S,(co,no,s) in WR.items():
        SEAMT.append((lambda co,no,s: lambda p: p.x*s>0.3 and abs((p-co).dot(no))<0.002 and ((p-co)-no*(p-co).dot(no)).length<0.08)(co,no,s))
    def ring(test,body_side):
        return [e for e in bm.edges if e.is_valid and e.is_boundary and all(test(v.co) for v in e.verts) and ((e.link_faces[0].material_index==bmi_)==body_side)]
    def nearest_on(edges,p):
        best=None
        for e in edges:
            a_,b_=e.verts[0].co,e.verts[1].co; ab=b_-a_; L2=ab.length_squared
            t=0.0 if L2<1e-14 else max(0.0,min(1.0,(p-a_).dot(ab)/L2)); q=a_+ab*t; d=(q-p).length
            if best is None or d<best[0]: best=(d,e,t,q)
        return best
    def imprint(test,src_body):
        # every vertex of one ring gets a partner vertex on the other ring (split edge if needed), then weld
        src=list({v for e in ring(test,src_body) for v in e.verts})
        tm={}; splits=0
        for v in src:
            dst=ring(test,not src_body)
            if not dst: break
            if any(v in e_.verts for e_ in dst): continue          # already shared by both rings
            d,e,t,q=nearest_on(dst,v.co)
            if d>0.008: continue
            a_,b_=e.verts
            if (a_.co-q).length<2e-4: tgt=a_
            elif (b_.co-q).length<2e-4: tgt=b_
            else:
                ne,nv=bmesh.utils.edge_split(e,a_,t); nv.co=q; tgt=nv; splits+=1
            if tgt is v or tgt in tm or v in tm.values(): continue
            if tgt not in tm.values(): tm[v]=tgt
        bmesh.ops.weld_verts(bm,targetmap=tm)
        return len(tm),splits
    names=['neck','wristL','wristR']
    for nm_,test in zip(names,SEAMT):
        n1=imprint(test,True); n2=imprint(test,False); n3=imprint(test,True)
        left=len([e for e in bm.edges if e.is_boundary and all(test(v.co) for v in e.verts)])
        log('stitch',nm_,'pass welds/splits',n1,n2,n3,'open edges left',left)
    bmesh.ops.dissolve_degenerate(bm,edges=bm.edges[:],dist=1e-6)
    be=[e for e in bm.edges if e.is_boundary]
    if be:
        r=bmesh.ops.holes_fill(bm,edges=be,sides=0)
        for f in r['faces']:
            f.material_index=bmi_; f.smooth=True
            for l in f.loops:
                src_=[l2 for l2 in l.vert.link_loops if l2.face.material_index==bmi_ and l2.face not in r['faces']]
                if src_: l[uvl].uv=src_[0][uvl].uv
        log('small seam gaps filled',len(be),'faces',len(r['faces']))
    for tries in range(3):
        be=[e for e in bm.edges if e.is_boundary]
        if not be: break
        bv=list({v for e in be for v in e.verts})
        bmesh.ops.remove_doubles(bm,verts=bv,dist=0.002+0.002*tries)
        be=[e for e in bm.edges if e.is_boundary]
        if be:
            r=bmesh.ops.holes_fill(bm,edges=be,sides=0)
            for f in r['faces']: f.material_index=bmi_; f.smooth=True
        log('gap close pass',tries,'boundary left',len([e for e in bm.edges if e.is_boundary]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bodymat=[i for i,m in enumerate(body.data.materials) if m.name.startswith('M_ManBody')][0]
    nonstrip=[f for f in bm.faces if len(f.verts)>0]
    # strip faces = faces with verts from both sides: detect as faces whose verts all lie within 4 mm of a seam plane
    def onseam(p):
        if abs((p-NECK_CO).dot(NECK_NO))<0.004: return True
        for S,(co,no,s) in WR.items():
            if p.x*s>0.3 and abs((p-co).dot(no))<0.004: return True
        return False
    strip=[] and [f for f in bm.faces if all(onseam(v.co) for v in f.verts) and len({x.material_index for x in [f]})==1 and
           any(lf.material_index==bodymat for e in f.edges for lf in e.link_faces if lf is not f) and
           any(lf.material_index!=bodymat for e in f.edges for lf in e.link_faces if lf is not f)]
    # uv lookup from body-material faces
    from mathutils import kdtree
    bl=[(l.vert.co.copy(),l[uvl].uv.copy()) for f in bm.faces if f.material_index==bodymat and f not in strip for l in f.loops if onseam(l.vert.co)]
    kd=kdtree.KDTree(len(bl))
    for i,(co,_) in enumerate(bl): kd.insert(co,i)
    kd.balance()
    smat=mat.copy(); smat.name='M_ManBody_Seam'
    for nd in list(smat.node_tree.nodes):
        if nd.type=='NORMAL_MAP': smat.node_tree.nodes.remove(nd)
    body.data.materials.append(smat); seammat=len(body.data.materials)-1
    for f in strip:
        f.material_index=seammat
        for l in f.loops:
            co,i,dd=kd.find(l.vert.co); l[uvl].uv=bl[i][1]
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(body.data); bm.free()
    log('bridge strip faces retextured',len(strip))
    for p in body.data.polygons: p.use_smooth=True
    bm=bmesh.new(); bm.from_mesh(body.data); nb=sum(1 for e in bm.edges if e.is_boundary); bm.free()
    log('joined verts',len(body.data.vertices),'tris~',sum(len(p.vertices)-2 for p in body.data.polygons),'boundary edges left',nb)
    # ---- smooth shading across the seams: custom normals from the continuous wrapped surface in a 2 cm band
    refme=bpy.data.meshes.new('ref'); allF=[[int(v) for v in F[i] if v>=0] for i in keepF]
    refme.from_pydata([tuple(x) for x in V],[],allF); refme.update()
    for p in refme.polygons: p.use_smooth=True
    ref=bpy.data.objects.new('ref',refme); sc.collection.objects.link(ref)
    vg=body.vertex_groups.new(name='seamband'); nb_=0
    for v in body.data.vertices:
        p=v.co; d=abs((p-NECK_CO).dot(NECK_NO)) if (Vector((p.x,p.y,0))-Vector((0,0.05,0))).length<0.14 else 9
        for S,(co,no,s) in WR.items():
            if p.x*s>0.3:
                sd=(p-co).dot(no)          # >0 = hand side: the reference hand is not the scan hand, so body side only
                d=min(d,abs(sd) if sd<=0.0005 else 9)
        if d<0.02:
            w=1-d/0.02; vg.add([v.index],w*w*(3-2*w),'REPLACE'); nb_+=1
    dt=body.modifiers.new('nt','DATA_TRANSFER'); dt.object=ref; dt.use_loop_data=True; dt.data_types_loops={'CUSTOM_NORMAL'}
    dt.loop_mapping='POLYINTERP_NEAREST'; dt.vertex_group='seamband'
    bpy.context.view_layer.objects.active=body
    for ob in bpy.context.selected_objects: ob.select_set(False)
    body.select_set(True)
    bpy.ops.object.modifier_apply(modifier='nt')
    g_=body.vertex_groups.get('seamband')
    if g_: body.vertex_groups.remove(g_)
    bpy.data.objects.remove(ref,do_unlink=True)
    log('seam band custom normals verts',nb_,'has custom normals',body.data.has_custom_normals)
    # ---- symmetric arm bones: right arm chain = mirror of the left
    for ob in bpy.context.selected_objects: ob.select_set(False)
    rig.select_set(True); bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    eb=rig.data.edit_bones; names=[b.name for b in eb]; mirrored=[]
    # elbow joint into the arm's real centre (it sat ~4 cm behind it, on the skin of the back of the arm -> rubbery bending)
    if 'mixamorigLeftForeArm' in eb:
        ne_=Vector((0.4254,0.0391,1.2456)); fa=eb['mixamorigLeftForeArm']; ua=eb['mixamorigLeftArm']
        log('left elbow moved from',tuple(round(x,3) for x in fa.head),'to',tuple(ne_))
        fa.head=ne_; ua.tail=ne_
        hb=eb['mixamorigLeftHand']; nw=Vector((0.6018,0.0567,1.0516)); dlt=nw-hb.head
        fa.tail=nw
        for b_ in [hb]+list(hb.children_recursive):
            b_.head=b_.head+dlt; b_.tail=b_.tail+dlt
        log('left wrist moved by',tuple(round(x,4) for x in dlt))
    def partner(n):
        for a,b in (('_r','_l'),('_R','_L'),('.R','.L'),('Right','Left'),('right','left')):
            if a in n: return n.replace(a,b)
        return None
    armkeys=('clavicle','upperarm','lowerarm','hand','thumb','index','middle','ring','pinky','arm','shoulder','finger','wrist','elbow')
    for n in names:
        p=partner(n)
        if p and p in eb and any(k in n.lower() for k in armkeys):
            L_=eb[p]; R_=eb[n]
            R_.head=Vector((-L_.head.x,L_.head.y,L_.head.z)); R_.tail=Vector((-L_.tail.x,L_.tail.y,L_.tail.z)); R_.roll=-L_.roll
            mirrored.append(n)
    bpy.ops.object.mode_set(mode='OBJECT')
    log('mirrored right-arm bones',mirrored)
    # ---- skin to the rig (heat), root never deforms
    rootb=rig.data.bones.get('root')
    if rootb: rootb.use_deform=False
    for ob in bpy.context.selected_objects: ob.select_set(False)
    body.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    empty=[v.index for v in body.data.vertices if len(v.groups)==0]
    log('heat done, unweighted verts',len(empty),'groups',len(body.vertex_groups))
    # ---- arms: crisp anatomical joints (heat weights smear the elbow/wrist into a rubbery bend)
    def ss(x): x=max(0.0,min(1.0,x)); return x*x*(3-2*x)
    bones=rig.data.bones; mw=rig.matrix_world
    for S in ('Left','Right'):
        nU,nF,nH='mixamorig%sArm'%S,'mixamorig%sForeArm'%S,'mixamorig%sHand'%S
        if not all(n in bones and n in body.vertex_groups for n in (nU,nF,nH)): log('arm weights: missing bones for',S); continue
        A=mw@bones[nU].head_local; E=mw@bones[nF].head_local; H=mw@bones[nH].head_local; T=mw@bones[nH].tail_local
        ne=((E-A).normalized()+(H-E).normalized()).normalized(); nw=((H-E).normalized()+(T-H).normalized()).normalized()
        gU,gF,gH=body.vertex_groups[nU],body.vertex_groups[nF],body.vertex_groups[nH]
        iU,iF,iH=gU.index,gF.index,gH.index; n=0
        for v in body.data.vertices:
            ws={g.group:g.weight for g in v.groups}
            m=ws.get(iU,0)+ws.get(iF,0)+ws.get(iH,0)
            if m<1e-4: continue
            p=body.matrix_world@v.co
            de=(p-E).dot(ne); dw=(p-H).dot(nw)
            if (p-A).dot((E-A).normalized())<0.04: continue          # leave the shoulder blend from heat
            we=ss((de+0.03)/0.06); wh=ss((dw+0.018)/0.036)
            wU=(1-wh)*(1-we)*m; wF=(1-wh)*we*m; wH=wh*m
            for g,w in ((gU,wU),(gF,wF),(gH,wH)):
                if w>1e-4: g.add([v.index],w,'REPLACE')
                else: g.remove([v.index])
            n+=1
        log('arm weights rebuilt',S,'verts',n)
    if len(empty)>50:
        # fallback for unweighted verts: copy from the original scan (nearest face)
        dt=body.modifiers.new('dt','DATA_TRANSFER'); dt.object=scan; dt.use_vert_data=True; dt.data_types_verts={'VGROUP_WEIGHTS'}
        dt.vert_mapping='POLYINTERP_NEAREST'; dt.layers_vgroup_select_src='ALL'; dt.layers_vgroup_select_dst='NAME'
        vg=body.vertex_groups.new(name='_fix'); vg.add(empty,1.0,'REPLACE'); dt.vertex_group='_fix'
        bpy.context.view_layer.objects.active=body
        bpy.ops.object.datalayout_transfer(modifier='dt'); bpy.ops.object.modifier_apply(modifier='dt')
        body.vertex_groups.remove(body.vertex_groups['_fix'])
        log('fallback weights applied')
    # ---- professional MPFB mixamo skin weights for the whole MPFB body (same topology); scan head/hands keep heat weights
    import numpy as _np, json as _json
    from mathutils import kdtree as _kd
    WJ=_json.load(open(D+r'\body\weights.mixamo.json'))['weights']
    zb=_np.load(D+r'\mb_body.npz'); zs=_np.load(D+r'\mb_body_sub.npz')
    VB=zb['V']; VS=zs['V']; nb=len(VB)
    def bname(k):
        k=k.replace('mixamorig:','mixamorig')
        for f in ('Thumb','Index','Middle','Ring','Pinky'):
            if f in k: return k.split('Hand')[0]+'Hand'
        return k
    bw={}
    for k,lst in WJ.items():
        bn=bname(k)
        if bn not in body.vertex_groups: continue
        for vi,w in lst:
            d_=bw.setdefault(int(vi),{}); d_[bn]=d_.get(bn,0)+float(w)
    basebody=[i for i in range(nb) if i in bw]
    kdb=_kd.KDTree(len(basebody))
    for j,i in enumerate(basebody): kdb.insert(Vector(VB[i]),j)
    kdb.balance()
    Vcur=_np.load(D+r'\body\mb_wrap_blender.npy')
    kdc=_kd.KDTree(len(used))
    for j,i in enumerate(used): kdc.insert(Vector(Vcur[i]),j)
    kdc.balance()
    bodymi=[i for i,m in enumerate(body.data.materials) if m and m.name in ('M_ManBody','M_ManBody_Seam')]
    isbody=_np.zeros(len(body.data.vertices),bool)
    for p in body.data.polygons:
        if p.material_index in bodymi:
            for vi in p.vertices: isbody[vi]=True
    scanv=_np.zeros(len(body.data.vertices),bool)
    for p in body.data.polygons:
        if p.material_index not in bodymi:
            for vi in p.vertices: scanv[vi]=True
    newW={}
    far=0
    for v in body.data.vertices:
        if not isbody[v.index] or scanv[v.index]: continue
        co_,j,dd=kdc.find(body.matrix_world@v.co)
        if dd>0.02: far+=1
        rest=Vector(VS[used[j]])
        acc={}; tw=0
        for (c2,k2,d2) in kdb.find_n(rest,4):
            wgt=1.0/(d2+1e-4); tw+=wgt
            for bn,w in bw[basebody[k2]].items(): acc[bn]=acc.get(bn,0)+w*wgt
        tot=sum(acc.values())
        newW[v.index]={bn:w/tot for bn,w in acc.items() if w/tot>0.005}
    for vi,ws in newW.items():
        for g in list(body.data.vertices[vi].groups):
            body.vertex_groups[g.group].remove([vi])
        s_=sum(ws.values())
        for bn,w in ws.items(): body.vertex_groups[bn].add([vi],w/s_,'REPLACE')
    log('MPFB mixamo weights applied to verts',len(newW),'far matches',far)
    # blend weights across the neck/wrist joins (shared seam verts + 2 rings each side)
    ed=_np.array([e.vertices[:] for e in body.data.edges]); nv_=len(body.data.vertices)
    band=(isbody&scanv).astype(float)
    for _ in range(3):
        nb_=_np.zeros(nv_); _np.add.at(nb_,ed[:,0],band[ed[:,1]]); _np.add.at(nb_,ed[:,1],band[ed[:,0]]); band=_np.maximum(band,(nb_>0).astype(float))
    GI=[g.index for g in body.vertex_groups]
    W=_np.zeros((nv_,len(GI)))
    for v in body.data.vertices:
        for g in v.groups: W[v.index,g.group]=g.weight
    for it in range(10):
        acc=_np.zeros_like(W); cnt=_np.zeros(nv_)
        _np.add.at(acc,ed[:,0],W[ed[:,1]]); _np.add.at(acc,ed[:,1],W[ed[:,0]]); _np.add.at(cnt,ed[:,0],1); _np.add.at(cnt,ed[:,1],1)
        W=_np.where(band[:,None]>0,0.5*W+0.5*acc/_np.maximum(cnt,1)[:,None],W)
    W=W/_np.maximum(W.sum(1,keepdims=True),1e-9)
    for vi in _np.where(band>0)[0]:
        for gi in range(len(GI)):
            w=float(W[vi,gi])
            if w>0.002: body.vertex_groups[gi].add([int(vi)],w,'REPLACE')
            else: body.vertex_groups[gi].remove([int(vi)])
    log('seam weight blend verts',int(band.sum()))
    # spine: our spine joints sit at other heights than MPFB's rig -> diffuse the spine-chain weights so the torso bends evenly
    sp_names=['mixamorigHips','mixamorigSpine','mixamorigSpine1','mixamorigSpine2']
    sp_idx=[body.vertex_groups[n].index for n in sp_names if n in body.vertex_groups]
    W=_np.zeros((nv_,len(GI)))
    for v in body.data.vertices:
        for g in v.groups: W[v.index,g.group]=g.weight
    spw=W[:,sp_idx].sum(1)
    reg=(spw>0.02)&isbody
    for it in range(60):
        acc=_np.zeros((nv_,len(sp_idx))); cnt=_np.zeros(nv_)
        _np.add.at(acc,ed[:,0],W[ed[:,1]][:,sp_idx]); _np.add.at(acc,ed[:,1],W[ed[:,0]][:,sp_idx]); _np.add.at(cnt,ed[:,0],1); _np.add.at(cnt,ed[:,1],1)
        avg=acc/_np.maximum(cnt,1)[:,None]
        cur=W[:,sp_idx]; tot=cur.sum(1,keepdims=True)
        avg=avg/_np.maximum(avg.sum(1,keepdims=True),1e-9)*tot      # keep each vertex's total spine share (arm/leg/neck share untouched)
        W[:,sp_idx]=_np.where(reg[:,None],0.5*cur+0.5*avg,cur)
    for vi in _np.where(reg)[0]:
        for j,gi in enumerate(sp_idx):
            w=float(W[vi,gi])
            if w>0.002: body.vertex_groups[gi].add([int(vi)],w,'REPLACE')
            else: body.vertex_groups[gi].remove([int(vi)])
    log('spine weights diffused verts',int(reg.sum()))
    # boxers: weights from the body
    bx.parent=rig; am=bx.modifiers.new('Armature','ARMATURE'); am.object=rig
    dt=bx.modifiers.new('dt','DATA_TRANSFER'); dt.object=body; dt.use_vert_data=True; dt.data_types_verts={'VGROUP_WEIGHTS'}
    dt.vert_mapping='POLYINTERP_NEAREST'; dt.layers_vgroup_select_src='ALL'; dt.layers_vgroup_select_dst='NAME'
    bpy.context.view_layer.objects.active=bx
    bpy.ops.object.datalayout_transfer(modifier='dt'); bx.modifiers.move(1,0); bpy.ops.object.modifier_apply(modifier='dt')
    # clothes follow the body exactly: copy the body's skin weights onto every garment (no poke-through when animated)
    for cn in ['top_tank','bottom_shorts','shoes_red']:
        co_=bpy.data.objects.get(cn)
        if not co_: continue
        co_.vertex_groups.clear()
        dt=co_.modifiers.new('dtw','DATA_TRANSFER'); dt.object=body; dt.use_vert_data=True; dt.data_types_verts={'VGROUP_WEIGHTS'}
        dt.vert_mapping='POLYINTERP_NEAREST'; dt.layers_vgroup_select_src='ALL'; dt.layers_vgroup_select_dst='NAME'
        bpy.context.view_layer.objects.active=co_
        for ob in bpy.context.selected_objects: ob.select_set(False)
        co_.select_set(True)
        bpy.ops.object.datalayout_transfer(modifier='dtw')
        while co_.modifiers[0].name!='dtw': bpy.ops.object.modifier_move_up(modifier='dtw')
        bpy.ops.object.modifier_apply(modifier='dtw')
        log('weights from body ->',cn,'groups',len(co_.vertex_groups))
    # no vertex may follow the 'root' bone (it stays on the floor while the legs move -> stretched sheets): move to Hips
    for on in ['body','man_body','boxers','top_tank','bottom_shorts','shoes_red']:
        o_=bpy.data.objects.get(on)
        if not o_ or o_.type!='MESH': continue
        for gname in ('root','Root'):
            g=o_.vertex_groups.get(gname)
            if not g: continue
            hips=o_.vertex_groups.get('mixamorigHips') or o_.vertex_groups.new(name='mixamorigHips')
            n_=0
            for v in o_.data.vertices:
                for e_ in v.groups:
                    if e_.group==g.index and e_.weight>0:
                        cur=[x.weight for x in v.groups if x.group==hips.index]
                        hips.add([v.index],(cur[0] if cur else 0)+e_.weight,'REPLACE'); n_+=1
            o_.vertex_groups.remove(g)
            log('root weights moved to Hips on',on,'verts',n_)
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
