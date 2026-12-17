# Body-derived garments (trousers, tops, caps) for the v2 man: copied from his own skin so they fit and skin perfectly.
import bpy, bmesh, numpy as np, json, os
from mathutils import Vector, Matrix
CFG=json.load(open(os.environ['OFCFG']))
D=r'C:\Users\user\Documents\naija_rooms\men'
LOG=os.path.join(D,'outfits',CFG['name']+'_log.txt'); open(LOG,'w').close()
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
bpy.ops.wm.open_mainfile(filepath=os.path.join(D,'african_man_v2.blend'))
body=[o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('body')][0]
rig=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for o in list(bpy.data.objects):
    if o.type=='MESH' and o is not body: bpy.data.objects.remove(o,do_unlink=True)
B=lambda n:(rig.matrix_world@rig.data.bones[n].head_local)
hipz=B('mixamorigHips').z; headz=B('mixamorigHead').z
def interp(prof,z):
    zs=[p[0] for p in prof]; vs=[p[1] for p in prof]; return float(np.interp(z,zs,vs))

def material(spec):
    if 'from' in spec:
        with bpy.data.libraries.load(spec['from']) as (a,b): b.materials=[spec['mat']]
        m=b.materials[0]; m.name=spec.get('rename',m.name); return m
    m=bpy.data.materials.new(spec['rename']); m.use_nodes=True
    bs=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
    bs.inputs['Base Color'].default_value=(*spec['color'],1); bs.inputs['Roughness'].default_value=spec.get('rough',0.8)
    return m

def build_fila(P):
    from mathutils.bvhtree import BVHTree
    dg=bpy.context.evaluated_depsgraph_get()
    me=body.data; hidx=[i for i,m in enumerate(me.materials) if m and 'Head' in m.name]
    hv=[v.co.copy() for v in me.vertices]
    faces=[p.vertices[:] for p in me.polygons if p.material_index in hidx]
    bvh=BVHTree.FromPolygons(hv,faces)
    hz=max(hv[i].z for f in faces for i in f)
    ax=B('mixamorigHead'); ax=Vector((ax.x,ax.y+P.get('ax_y',0.0),0))
    N=48; rings=P.get('rings',9); H=P['height']
    zf=hz-P['front_drop']; zb=hz-P['back_drop']
    base=[]
    for k in range(N):
        th=2*np.pi*k/N; d=Vector((np.sin(th),-np.cos(th),0))     # k=0 front (-y)
        z=zf+(zb-zf)*(1-np.cos(th))/2
        o=Vector((ax.x,ax.y,z))
        hit=bvh.ray_cast(o+d*0.25,-d,0.3)
        r=(hit[0]-o).length if hit[0] else 0.09
        base.append((o,d,r+P.get('gap',0.006)))
    bm=bmesh.new(); grid=[]
    for j in range(rings+1):
        t=j/rings; row=[]
        for k,(o,d,r) in enumerate(base):
            rr=r*(1+P.get('flare',0.06)*t)
            p=o+d*rr+Vector((P.get('flop',0)*t*t,P.get('back',0)*t*t,H*t))
            row.append(bm.verts.new(p))
        grid.append(row)
    for j in range(rings):
        for k in range(N):
            bm.faces.new((grid[j][k],grid[j][(k+1)%N],grid[j+1][(k+1)%N],grid[j+1][k]))
    top=grid[-1]; cen=sum((v.co for v in top),Vector())/N+Vector((0,0,P.get('dome',0.012)))
    c=bm.verts.new(cen)
    for k in range(N): bm.faces.new((top[k],top[(k+1)%N],c))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    m=bpy.data.meshes.new(P['name']); bm.to_mesh(m); bm.free()
    ob=bpy.data.objects.new(P['name'],m); bpy.context.scene.collection.objects.link(ob)
    ob.parent=rig; ob.vertex_groups.new(name='mixamorigHead').add(range(len(m.vertices)),1.0,'REPLACE')
    a=ob.modifiers.new('Armature','ARMATURE'); a.object=rig
    return ob

made=[]
for P in CFG['pieces']:
    if P['kind']=='fila':
        ob=build_fila(P)
        sub=ob.modifiers.new('sub','SUBSURF'); sub.levels=1
        bpy.context.view_layer.objects.active=ob
        while ob.modifiers[0].name!='sub': bpy.ops.object.modifier_move_up(modifier='sub')
        bpy.ops.object.modifier_apply(modifier='sub')
    else:
        ob=body.copy(); ob.data=body.data.copy(); ob.name=P['name']; ob.data.name=P['name']
        bpy.context.scene.collection.objects.link(ob)
        bm=bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
        hidx=[i for i,m in enumerate(ob.data.materials) if m and 'Head' in m.name]
        if P['kind']=='region':
            zr=(hipz+P['z'][0], hipz+P['z'][1]) if P.get('rel','hip')=='hip' else tuple(P['z'])
            xmax=P.get('xmax',9); arm=P.get('cut_arms_x',None)
            def keep(f):
                if f.material_index in hidx and not P.get('head',False): return False
                for v in f.verts:
                    c=v.co
                    if not (zr[0]<=c.z<=zr[1]) or abs(c.x)>xmax: return False
                    if arm is not None and abs(c.x)>arm and c.z<P.get('arm_zmax',99): return False
                return True
        else:  # cap: head faces above a ring height
            zring=headz+P['ring']
            def keep(f): return f.material_index in hidx and all(v.co.z>=zring for v in f.verts)
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if not keep(f)],context='FACES')
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        bm.normal_update()
        # offset outward with a height profile (looseness); optional shaping
        for v in bm.verts:
            z=v.co.z-(hipz if P.get('rel','hip')=='hip' else 0)
            off=interp(P['offset'],z) if P['kind']=='region' else P['offset']
            v.co+=v.normal*off
        if P['kind']=='cap':
            top=max(v.co.z for v in bm.verts); hc=B('mixamorigHead')
            for v in bm.verts:
                t=max(0.0,(v.co.z-zring))/(top-zring)
                v.co.z=zring+(v.co.z-zring)*P.get('zscale',1.0)
                v.co.x+=P.get('flop',0.0)*t*t; v.co.y+=P.get('back',0.0)*t*t
        # smooth a little so it reads as cloth not skin
        for it in range(P.get('smooth',4)):
            bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=0.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bm.to_mesh(ob.data); bm.free()
        if P['kind']=='cap':
            for vg in ob.vertex_groups:
                if vg.name!='mixamorigHead': vg.remove(range(len(ob.data.vertices)))
            ob.vertex_groups['mixamorigHead'].add(range(len(ob.data.vertices)),1.0,'REPLACE')
    sol=ob.modifiers.new('sol','SOLIDIFY'); sol.thickness=P.get('thick',0.003); sol.offset=1
    # move solidify before armature
    bpy.context.view_layer.objects.active=ob
    while ob.modifiers[0].name!='sol': bpy.ops.object.modifier_move_up(modifier='sol')
    bpy.ops.object.modifier_apply(modifier='sol')
    # UVs: fresh projection so fabric tiles evenly
    ob.data.materials.clear(); ob.data.materials.append(material(P['material']))
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0.01,scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    uvs=ob.data.uv_layers.active.data; sc=P.get('uvscale',3.0)
    for l in uvs: l.uv=l.uv*sc
    for p_ in ob.data.polygons: p_.use_smooth=True
    log(P['name'],'faces',len(ob.data.polygons)); made.append(ob)

for im in bpy.data.images:
    if im.size[0]>1024: k=1024/im.size[0]; im.scale(int(im.size[0]*k),int(im.size[1]*k))
for ob in made:
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); rig.select_set(True)
    glb=os.path.join(r'C:\Users\user\Documents\NiZ_tools\import','outfit_'+ob.name+'.glb')
    bpy.ops.export_scene.gltf(filepath=glb,use_selection=True,export_format='GLB',export_animations=False,export_skins=True,export_yup=True,export_image_format='JPEG',export_image_quality=88)
    log('exported',ob.name,os.path.getsize(glb))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(D,'outfits',CFG['name']+'_fit.blend'))
log('done')
