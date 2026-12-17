# Fit a Sketchfab garment onto the v2 man: pose arms down, scale/align, push out of body,
# skin by nearest-surface weights (+ falloff to spine/hips for loose drape), inverse-skin to rest, export.
import bpy, bmesh, numpy as np, json, os, sys
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
CFG=json.load(open(os.environ['OFCFG']))
D=r'C:\Users\user\Documents\naija_rooms\men'
LOG=os.path.join(D,'outfits',CFG['name']+'_log.txt'); open(LOG,'w').close()
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')

bpy.ops.wm.open_mainfile(filepath=os.path.join(D,'african_man_v2.blend'))
body=[o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('body')][0]
rig=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for o in list(bpy.data.objects):
    if o.type=='MESH' and o is not body and not o.name.startswith('boxers'): bpy.data.objects.remove(o,do_unlink=True)

# ---- append garment
with bpy.data.libraries.load(CFG['src']) as (a,b): b.objects=list(a.objects)
for o in b.objects: bpy.context.scene.collection.objects.link(o)
bpy.context.view_layer.update()
parts=[o for o in b.objects if o.type=='MESH' and o.name not in CFG.get('drop',[])]
MW={o.name:o.matrix_world.copy() for o in parts}
for o in parts:
    o.parent=None; o.data.transform(MW[o.name]); o.matrix_world=Matrix()
for o in b.objects:
    if o not in parts: bpy.data.objects.remove(o,do_unlink=True)
for o in parts:
    # weld split seams first (prevents cracks after skinning/decimation)
    bm0=bmesh.new(); bm0.from_mesh(o.data); bmesh.ops.remove_doubles(bm0,verts=bm0.verts[:],dist=CFG.get('weld',0.0015)); bm0.to_mesh(o.data); bm0.free()
    # decimate heavy parts
    r=CFG.get('decimate',{}).get(o.name)
    if r:
        m=o.modifiers.new('dec','DECIMATE'); m.ratio=r
        bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        bpy.ops.object.modifier_apply(modifier='dec')
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.join()
g=parts[0]; g.name=CFG['name']; g.data.name=CFG['name']
# align: x/y shift, uniform scale about floor
s=CFG['scale']; T=Vector(CFG['shift'])
g.data.transform(Matrix.Translation(T)@Matrix.Diagonal((s,s,s,1)))
log('faces',len(g.data.polygons))

# ---- pose arms down (matches the game's idle), keep forearms straight
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='POSE')
def aim(bn,dirw):
    pb=rig.pose.bones[bn]; bpy.context.view_layer.update()
    cur=(pb.tail-pb.head).normalized(); q=cur.rotation_difference(Vector(dirw).normalized())
    M=pb.matrix.copy(); h=M.to_translation()
    R=q.to_matrix().to_4x4(); NM=Matrix.Translation(h)@R@Matrix.Translation(-h)@M
    pb.matrix=NM; bpy.context.view_layer.update()
for sd,sx in (('Left',1),('Right',-1)):
    ad=CFG.get('arm_dir',[0.17,0.03,-1.0])
    aim('mixamorig%sArm'%sd,(sx*ad[0],ad[1],ad[2]))
    aim('mixamorig%sForeArm'%sd,(sx*ad[0]*0.6,ad[1]-0.12,ad[2]))
    aim('mixamorig%sHand'%sd,(sx*ad[0]*0.4,ad[1]-0.1,ad[2]))
bpy.ops.object.mode_set(mode='OBJECT'); bpy.context.view_layer.update()

# ---- posed body surface
dg=bpy.context.evaluated_depsgraph_get(); be=body.evaluated_get(dg); bm_=be.to_mesh()
BV=np.array([v.co for v in bm_.vertices]); BF=[p.vertices[:] for p in bm_.polygons]
bvh=BVHTree.FromPolygons([Vector(v) for v in BV],BF)
# body weights (rest mesh indexing matches evaluated mesh: armature only)
bones=[bn.name for bn in rig.data.bones if bn.use_deform]
gi={vg.index:vg.name for vg in body.vertex_groups}
BW=np.zeros((len(body.data.vertices),len(bones)),np.float32); bidx={n:i for i,n in enumerate(bones)}
for v in body.data.vertices:
    for gg in v.groups:
        n=gi.get(gg.group)
        if n in bidx: BW[v.index,bidx[n]]=gg.weight
be.to_mesh_clear()

# ---- garments worn underneath (e.g. inner kaftan) count as body for the push-out
bvh_push=bvh
BCY=float(np.median(BV[:,1]))
if CFG.get('under'):
    UV=[BV]; UF=list(BF); off=len(BV)
    for u in CFG['under']:
        with bpy.data.libraries.load(u['blend']) as (a,b2): b2.objects=[u['obj']]
        uo=b2.objects[0]; bpy.context.scene.collection.objects.link(uo); uo.parent=rig
        for md in uo.modifiers:
            if md.type=='ARMATURE': md.object=rig
        bpy.context.view_layer.update(); dg2=bpy.context.evaluated_depsgraph_get()
        ue=uo.evaluated_get(dg2); um=ue.to_mesh()
        uv=np.array([v.co for v in um.vertices]); uv=(np.array(uo.matrix_world)[:3,:3]@uv.T).T+np.array(uo.matrix_world)[:3,3]
        UV.append(uv); UF+=[[i+off for i in p.vertices] for p in um.polygons]; off+=len(uv)
        ue.to_mesh_clear(); bpy.data.objects.remove(uo,do_unlink=True)
    AV=np.vstack(UV); bvh_push=BVHTree.FromPolygons([Vector(v) for v in AV],UF)
    log('under garments added, verts',len(AV))
# ---- push garment out of the body
bm=bmesh.new(); bm.from_mesh(g.data); bm.verts.ensure_lookup_table()
nbr=[[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]
P=np.array([v.co for v in bm.verts]); OFF=CFG.get('offset',0.012)
for it in range(CFG.get('push_iters',4)):
    disp=np.zeros_like(P)
    for i,p in enumerate(P):
        loc,nrm,fi,dist=bvh_push.find_nearest(Vector(p),0.3)
        if loc is None: continue
        radial=Vector((loc.x,loc.y-BCY,0))
        if radial.length>1e-4 and nrm.dot(radial)<0 and abs(loc.x)<0.3: nrm=-nrm   # inner shell of a solidified under-garment: always push outward
        d=(Vector(p)-loc).dot(nrm)
        if d<OFF: disp[i]=np.array(nrm)*(OFF-d)
    for k in range(CFG.get('push_smooth',3)):
        sm=np.array([disp[n].mean(0) if n else disp[i] for i,n in enumerate(nbr)])
        if CFG.get('push_avg'): disp=0.5*disp+0.5*sm if k<CFG['push_smooth']-2 else np.where(np.linalg.norm(disp,axis=1,keepdims=True)>np.linalg.norm(sm,axis=1,keepdims=True),disp,sm)
        else: disp=np.maximum(np.abs(disp),np.abs(sm))*np.sign(disp+sm+1e-12)
    P+=disp; log('push it',it,'moved',int((np.abs(disp).sum(1)>1e-5).sum()))

# ---- overlay parts (e.g. embroidery panels) must sit above the main cloth
ovm=[i for i,m in enumerate(g.data.materials) if m and any(k in m.name for k in CFG.get('overlay_mats',[]))]
if ovm:
    fm=np.array([f.material_index for f in bm.faces])
    ov=set(); base=set()
    for f in bm.faces:
        (ov if f.material_index in ovm else base).update(v.index for v in f.verts)
    base-=ov
    bfaces=[[v.index for v in f.verts] for f in bm.faces if f.material_index not in ovm]
    rb=BVHTree.FromPolygons([Vector(p) for p in P],bfaces)
    moved=0
    for i in ov:
        loc,nrm,fi,dist=bvh.find_nearest(Vector(P[i]),0.5)
        if loc is None: continue
        hit=rb.ray_cast(loc+nrm*0.001,nrm,0.4)
        if hit[0] is None: continue
        r=(hit[0]-loc).length; cur=(Vector(P[i])-loc).dot(nrm)
        if cur<r+0.004: P[i]=np.array(Vector(P[i])+nrm*(r+0.004-cur)); moved+=1
    log('overlay pushed',moved,'of',len(ov))

# ---- weights
anch_up=bidx['mixamorigSpine1']; anch_lo=bidx['mixamorigHips']
hipz=(rig.matrix_world@rig.data.bones['mixamorigHips'].head_local).z
GW=np.zeros((len(P),len(bones)),np.float32)
FALL=CFG.get('fall',(0.03,0.14))
for i,p in enumerate(P):
    loc,nrm,fi,dist=bvh.find_nearest(Vector(p),5.0)
    if fi is None:
        GW[i,anch_up if p[2]>hipz else anch_lo]=1; continue
    vs=BF[fi]; pv=BV[list(vs)]
    dd=np.linalg.norm(pv-np.array(loc),axis=1); wv=1/(dd+1e-4); wv/=wv.sum()
    w=(BW[list(vs)]*wv[:,None]).sum(0)
    f=min(1,max(0,(dist-FALL[0])/FALL[1]))
    a=np.zeros(len(bones)); a[(bidx['mixamorigSpine2'] if p[2]>hipz+0.3 else anch_up) if p[2]>hipz else anch_lo]=1
    GW[i]=(1-f)*w+f*a
# skirt mode: below the hips the cloth must move as ONE piece (no splitting between the legs)
if CFG.get('skirt'):
    legs=[bidx[n] for n in bones if any(k in n for k in ('UpLeg','LeftLeg','RightLeg','Foot','ToeBase'))]
    lu,ru=bidx['mixamorigLeftUpLeg'],bidx['mixamorigRightUpLeg']; hp=bidx['mixamorigHips']
    kmax=CFG['skirt'].get('legs',0.3)
    for i,p in enumerate(P):
        if p[2]>=hipz: continue
        s=GW[i,legs].sum()
        if s<=0: continue
        t=min(1.0,(hipz-p[2])/0.25)           # blend in over 25 cm below the hip joint
        GW[i,legs]*= (1-t)
        GW[i,hp]+= s*t*(1-kmax); GW[i,lu]+=s*t*kmax/2; GW[i,ru]+=s*t*kmax/2
for k in range(CFG.get('wsmooth',6)):
    GW=0.5*GW+0.5*np.array([GW[n].mean(0) if n else GW[i] for i,n in enumerate(nbr)])
# keep top 4
idx=np.argsort(-GW,1)[:,4:]; np.put_along_axis(GW,idx,0,1); GW/=GW.sum(1,keepdims=True)+1e-9

# ---- inverse skin to rest pose
S={}
for n in bones:
    pb=rig.pose.bones[n]; S[n]=np.array(rig.matrix_world@pb.matrix@pb.bone.matrix_local.inverted()@rig.matrix_world.inverted())
Sa=np.stack([S[n] for n in bones])                        # (B,4,4)
R=np.zeros_like(P)
for i,p in enumerate(P):
    M=np.tensordot(GW[i],Sa,1); R[i]=(np.linalg.inv(M)@np.append(p,1))[:3]
for i,v in enumerate(bm.verts): v.co=Vector(R[i])
bm.to_mesh(g.data); bm.free()
for p_ in g.data.polygons: p_.use_smooth=True
for n in bones: g.vertex_groups.new(name=n)
for i in range(len(R)):
    for j in np.nonzero(GW[i])[0]: g.vertex_groups[bones[j]].add([i],float(GW[i,j]),'REPLACE')
g.parent=rig; m=g.modifiers.new('Armature','ARMATURE'); m.object=rig

# optional recolour / re-texture of the garment's own materials (new outfit from the same cut)
for mn,spec in CFG.get('retint',{}).items():
    for i,m in enumerate(g.data.materials):
        if m and (m.name==mn or (mn.startswith('~') and mn[1:] in m.name)):
            m2=m.copy(); m2.name=spec.get('rename',m.name+'_rt'); nt=m2.node_tree
            bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
            for l in list(bs.inputs['Base Color'].links): nt.links.remove(l)
            if 'image' in spec:
                tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(spec['image'])
                nt.links.new(tx.outputs['Color'],bs.inputs['Base Color'])
            else:
                bs.inputs['Base Color'].default_value=(*spec['tint'],1)
            if spec.get('drop_normal'):
                for n in list(nt.nodes):
                    if n.type=='NORMAL_MAP': nt.nodes.remove(n)
            for k in ('Metallic',):
                for l in list(bs.inputs[k].links): nt.links.remove(l)
            bs.inputs['Metallic'].default_value=0.0
            g.data.materials[i]=m2
for im in bpy.data.images:
    if im.size[0]>CFG.get('texmax',1024):
        k=CFG.get('texmax',1024)/im.size[0]; im.scale(int(im.size[0]*k),int(im.size[1]*k))
# ---- export (rest pose) then save preview file with the arms-down pose kept
for pb in rig.pose.bones: pb.matrix_basis=Matrix()
POSE={pb.name:[list(r) for r in pb.matrix_basis] for pb in rig.pose.bones}
bpy.ops.object.select_all(action='DESELECT'); g.select_set(True); rig.select_set(True)
glb=os.path.join(r'C:\Users\user\Documents\NiZ_tools\import','outfit_'+CFG['name']+'.glb')
bpy.ops.export_scene.gltf(filepath=glb,use_selection=True,export_format='GLB',export_animations=False,export_skins=True,export_yup=True,export_image_format='JPEG',export_image_quality=88)
log('exported',os.path.getsize(glb))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'outfits',CFG['name']+'_fit.blend'))
# preview: arms down
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='POSE')
for sd,sx in (('Left',1),('Right',-1)):
    ad=CFG.get('arm_dir',[0.17,0.03,-1.0])
    aim('mixamorig%sArm'%sd,(sx*ad[0],ad[1],ad[2])); aim('mixamorig%sForeArm'%sd,(sx*ad[0]*0.6,ad[1]-0.12,ad[2])); aim('mixamorig%sHand'%sd,(sx*ad[0]*0.4,ad[1]-0.1,ad[2]))
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'outfits',CFG['name']+'_preview.blend'))
log('done')
