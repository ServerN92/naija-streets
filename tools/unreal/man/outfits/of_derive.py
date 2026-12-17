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
        m=b.materials[0]; m.name=spec.get('rename',m.name)
        if 'image' in spec:  # printed fabric (e.g. Ankara): image as base colour, keep the weave normal
            m=m.copy(); m.name=spec['rename']; nt=m.node_tree
            bsdf=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
            for l in list(bsdf.inputs['Base Color'].links): nt.links.remove(l)
            tx=nt.nodes.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(spec['image'])
            nt.links.new(tx.outputs['Color'],bsdf.inputs['Base Color'])
            for k in ('Roughness','Metallic'):
                for l in list(bsdf.inputs[k].links): nt.links.remove(l)
            bsdf.inputs['Roughness'].default_value=spec.get('rough',0.7); bsdf.inputs['Metallic'].default_value=0.0
        if 'tint' in spec:   # keep the weave normal, replace the colour
            m=m.copy(); m.name=spec['rename']
            bsdf=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
            for l in list(bsdf.inputs['Base Color'].links): m.node_tree.links.remove(l)
            bsdf.inputs['Base Color'].default_value=(*spec['tint'],1)
            bsdf.inputs['Roughness'].default_value=spec.get('rough',0.75)
            for l in list(bsdf.inputs['Roughness'].links): m.node_tree.links.remove(l)
            for l in list(bsdf.inputs['Metallic'].links): m.node_tree.links.remove(l)
            bsdf.inputs['Metallic'].default_value=0.0
        return m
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

def build_tunic(P):
    """Knee/ankle-length tunic: torso+sleeves copied from the body, a one-piece skirt lofted below the hips, stand collar, front trim."""
    ob=body.copy(); ob.data=body.data.copy(); ob.name=P['name']; ob.data.name=P['name']
    bpy.context.scene.collection.objects.link(ob)
    me=ob.data; hidx=[i for i,m in enumerate(me.materials) if m and 'Head' in m.name]
    gname={vg.index:vg.name for vg in ob.vertex_groups}
    handw=np.zeros(len(me.vertices))
    for v in me.vertices:
        for g in v.groups:
            n=gname[g.group]
            if 'Hand' in n: handw[v.index]+=g.weight
    zcut=hipz+P.get('hem_top',-0.06); zneck=B('mixamorigNeck').z+P.get('neck',-0.005)
    bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    def keep(f):
        if f.material_index in hidx: return False
        for v in f.verts:
            if v.co.z<zcut or v.co.z>zneck+v.co.y*P.get('neck_front',0.25) or handw[v.index]>P.get('cuff',0.35): return False
        return True
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if not keep(f)],context='FACES')
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    # clean sleeve ends: cut with a plane across each wrist
    for sd in ('Left','Right'):
        hh=B('mixamorig%sHand'%sd); fh=B('mixamorig%sForeArm'%sd); dv=(hh-fh).normalized()
        co=hh-dv*P.get('cuff_back',0.015)
        if P.get('short'):
            ah=B('mixamorig%sArm'%sd); dv=(fh-ah).normalized(); co=fh-dv*P.get('short',0.07)
        sx=1 if sd=='Left' else -1
        side=[f for f in bm.faces if all(v.co.x*sx>0.25 for v in f.verts)]
        sv={v for f in side for v in f.verts}; se={e for f in side for e in f.edges}
        bmesh.ops.bisect_plane(bm,geom=list(sv)+list(se)+side,plane_co=co,plane_no=dv,dist=1e-5)
        bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if all(v.co.x*sx>0.24 for v in f.verts) and (f.calc_center_median()-co).dot(dv)>0],context='FACES')
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    # keep the biggest connected piece (drops stray islands)
    bm.verts.ensure_lookup_table(); seen=set(); best=[]
    for v0 in bm.verts:
        if v0 in seen: continue
        comp=[]; st=[v0]; seen.add(v0)
        while st:
            v=st.pop(); comp.append(v)
            for e in v.link_edges:
                o=e.other_vert(v)
                if o not in seen: seen.add(o); st.append(o)
        if len(comp)>len(best): best=comp
    bs=set(best); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in bs],context='VERTS')
    bm.normal_update()
    for v in bm.verts: v.co+=v.normal*interp(P['offset'],v.co.z-hipz)
    if P.get('drape',True):
        # cloth hangs straight down from the chest/shoulder blades: no undercut below pecs or lats
        zchest=B('mixamorigSpine2').z+0.06; bw=0.02
        tors=[v for v in bm.verts if abs(v.co.x)<0.2 and zcut+0.09<v.co.z<zchest+0.04 and handw[v.index]<0.01 and not v.is_boundary]
        for side in (-1,1):                     # -1 front (y<0), +1 back
            prof={}
            for v in tors:
                if (v.co.y-(B('mixamorigSpine1').y))*side<=0: continue
                k=int(round(v.co.x/bw)); prof.setdefault(k,[]).append(v)
            for k,vs in prof.items():
                vs.sort(key=lambda v:-v.co.z); ey=None; ez=None
                slope=P.get('drape_slope',0.12)          # cloth falls back 12 cm per metre below the peak
                for v in vs:
                    y=v.co.y*side
                    lim=None if ey is None else ey-slope*(ez-v.co.z)
                    if lim is None or y>=lim: ey,ez=y,v.co.z
                    else:
                        t=min(1.0,max(0.0,(zchest+0.04-v.co.z)/0.05))
                        v.co.y=side*(y+(lim-y)*t*P.get('drape_k',0.95))
    for it in range(P.get('smooth',6)):
        bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=0.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    for v in bm.verts:
        if v.is_boundary and handw[v.index]>0.05 and v.co.z>zcut+0.06:
            v.co-= v.normal*P.get('cuff_in',0.0)
    dl=bm.verts.layers.deform.verify()
    # ---- order the bottom boundary loop
    bed=[e for e in bm.edges if e.is_boundary and all(v.co.z<zcut+0.06 and abs(v.co.x)<0.3 for v in e.verts)]
    adj={}
    for e in bed:
        a,b=e.verts; adj.setdefault(a,[]).append(b); adj.setdefault(b,[]).append(a)
    bv=list(adj.keys()); c0=sum((v.co for v in bv),Vector())/len(bv)
    import math
    loop=sorted(bv,key=lambda v: math.atan2(v.co.y-c0.y,v.co.x-c0.x))
    # order around a center so the skirt is a clean tube
    cen=sum((v.co for v in loop),Vector())/len(loop)
    log('tunic hem loop',len(loop),'of',len(adj),'zspan',round(min(v.co.z for v in loop),3),round(max(v.co.z for v in loop),3))
    # body leg silhouette per height to keep the skirt clear of the legs
    BVt=np.array([v.co for v in body.data.vertices])
    def leg_extent(z):
        m=(BVt[:,2]>z-0.02)&(BVt[:,2]<z+0.02)&(np.abs(BVt[:,0])<0.32)
        return (np.abs(BVt[m,0]).max() if m.sum() else 0.2, BVt[m,1].min() if m.sum() else -0.1, BVt[m,1].max() if m.sum() else 0.1)
    zbot=hipz+P['hem']; rings=P.get('skirt_rings',10)
    deform=lambda: None
    hips=ob.vertex_groups['mixamorigHips'].index; lu=ob.vertex_groups['mixamorigLeftUpLeg'].index; ru=ob.vertex_groups['mixamorigRightUpLeg'].index
    prevring=loop
    for j in range(1,rings+1):
        t=j/rings; z0=sum(v.co.z for v in loop)/len(loop); z=z0+(zbot-z0)*t
        ring=[]
        m=(BVt[:,2]>z-0.03)&(BVt[:,2]<z+0.03)&(np.abs(BVt[:,0])<0.32)
        sec=BVt[m][:,:2]-np.array([cen.x,cen.y]) if m.sum() else np.zeros((0,2))
        fl=1+P.get('flare',0.10)*t
        base=[Vector(((v.co.x-cen.x)*fl,(v.co.y-cen.y)*fl,0)) for v in loop]
        sreq=1.0
        if len(sec):
            ang=np.arctan2(sec[:,1],sec[:,0]); rad=np.linalg.norm(sec,axis=1)
            for d in base:
                th=np.arctan2(d.y,d.x); dd=np.abs((ang-th+np.pi)%(2*np.pi)-np.pi)<0.12
                if dd.any(): sreq=max(sreq,(rad[dd].max()+P.get('ease',0.04))/max(d.length,1e-3))
        for d in base:
            p=Vector((cen.x+d.x*sreq,cen.y+d.y*sreq,z))
            nv=bm.verts.new(p); k=P.get('skirt_legs',0.3)
            sxw=max(0.0,min(1.0,0.5+0.5*(p.x-cen.x)/P.get('side_blend',0.12)))   # 1 = fully on the left-leg side
            kk=k*(0.6+0.4*t)
            nv[dl][hips]=1-kk; nv[dl][lu]=kk*sxw; nv[dl][ru]=kk*(1-sxw)
            ring.append(nv)
        n=len(loop)
        for i in range(n):
            a,b=prevring[i],prevring[(i+1)%n]; c,d_=ring[(i+1)%n],ring[i]
            try: bm.faces.new((a,b,c,d_))
            except ValueError: pass
        prevring=ring
    # blend the top body rows of weights toward the skirt so the waist doesn't split
    for v in bm.verts:
        if zcut<=v.co.z<zcut+0.08:
            t=1-(v.co.z-zcut)/0.08; k=P.get('skirt_legs',0.3)
            legsum=sum(w for g,w in v[dl].items() if 'Leg' in gname.get(g,'') or 'Foot' in gname.get(g,''))
            for g in list(v[dl].keys()):
                if 'Leg' in gname.get(g,'') or 'Foot' in gname.get(g,''): v[dl][g]*= (1-t)
            v[dl][hips]=v[dl].get(hips,0)+legsum*t*(1-k); v[dl][lu]=v[dl].get(lu,0)+legsum*t*k/2; v[dl][ru]=v[dl].get(ru,0)+legsum*t*k/2
    # ---- stand collar on the neck opening
    ned=[e for e in bm.edges if e.is_boundary and all(v.co.z>zneck-0.08 for v in e.verts) and all(abs(v.co.x)<0.12 for v in e.verts)]
    nv_=list({v for e in ned for v in e.verts})
    if nv_:
        zc=sum(v.co.z for v in nv_)/len(nv_); ncen=sum((v.co for v in nv_),Vector())/len(nv_)
        for v in nv_:
            v.co.z=zc+(v.co.y-ncen.y)*0.35   # clean ring, slightly lower at the front
    if nv_ and P.get('collar',0.03)>0:
        r=bmesh.ops.extrude_edge_only(bm,edges=ned); newv=[g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]
        nc=sum((v.co for v in nv_),Vector())/len(nv_)
        for v in newv:
            v.co.z+=P.get('collar',0.03); d=Vector((v.co.x-nc.x,v.co.y-nc.y,0)); v.co-=d*0.12
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    # ---- trim: front placket stripe + hem/cuff/collar bands
    tl=bm.faces.layers.int.new('trim')
    for f in bm.faces:
        c=f.calc_center_median()
        front=(abs(c.x)<P.get('placket',0.018) and c.y<cen.y and c.z>zneck-P.get('placket_len',0.30))
        hemb=P.get('hem_band',False) and c.z<zbot+0.03; coll=c.z>zneck-0.005 and abs(c.x)<0.12
        cuff=False
        if 'cuff_band' in P:
            cuff=all(handw[v.index]>0.02 for v in f.verts if v.index<len(handw)) if False else False
        f[tl]=1 if (front or hemb or coll) else 0
    bm.to_mesh(me); bm.free()
    return ob

made=[]
for P in CFG['pieces']:
    if P['kind']=='tunic':
        ob=build_tunic(P)
    elif P['kind']=='fila':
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
        if P.get('straight_leg'):
            # trousers hang straight from the knee: widen each lower leg to a tube of the knee's width
            sl=P['straight_leg']
            for sd,sx in (('Left',1),('Right',-1)):
                k=B('mixamorig%sLeg'%sd); a=B('mixamorig%sFoot'%sd); ax=(a-k); th=B('mixamorig%sUpLeg'%sd)
                side=[v for v in bm.verts if v.co.x*sx>0.01 and v.co.z<th.z-0.05]
                def rad(v):
                    t=max(0.0,min(1.0,(v.co-k).dot(ax)/ax.length_squared)); c=k+ax*t
                    d=v.co-c; d.z=0; return t,d
                kr=[rad(v)[1].length for v in side if abs(v.co.z-(k.z+0.02))<0.03]
                R=(sorted(kr)[int(len(kr)*0.8)] if kr else 0.06)+sl.get('ease',0.006)
                n=0
                for v in side:
                    t,d=rad(v)
                    if v.co.z>k.z+0.06 or d.length<1e-5: continue
                    blend=min(1.0,(k.z+0.06-v.co.z)/0.12)
                    target=R*(1-sl.get('taper',0.12)*t)
                    if d.length<target: v.co+=d.normalized()*(target-d.length)*blend; n+=1
                log('straight leg',sd,'R',round(R,3),'moved',n)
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
    if 'trim' in P and 'trim' in ob.data.attributes:
        ob.data.materials.append(material(P['trim']))
        tv=ob.data.attributes['trim'].data
        for p_ in ob.data.polygons: p_.material_index=1 if tv[p_.index].value else 0
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    if P.get('uvproj')=='cube':
        bpy.ops.object.mode_set(mode='OBJECT')
        # straight-grain print: per-face axis projection, never rotated (motifs stay upright)
        me_=ob.data
        if not me_.uv_layers: me_.uv_layers.new(name='UVMap')
        uvl=me_.uv_layers.active.data; k=P.get('uv_per_m',6.0)
        for p_ in me_.polygons:
            n=p_.normal; ax=max(range(3),key=lambda i:abs(n[i]))
            for li in p_.loop_indices:
                c=me_.vertices[me_.loops[li].vertex_index].co
                if ax==2: uv=(c.x,c.y)
                elif ax==0: uv=(c.y*(1 if n.x>0 else -1),c.z)
                else: uv=(c.x*(-1 if n.y>0 else 1),c.z)
                uvl[li].uv=(uv[0]*k,uv[1]*k)
        P['_uvdone']=True
    else:
        bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0.01,scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')
    # texel density: 1 UV unit = 1/uv_per_m metres, same on every garment
    uvs=ob.data.uv_layers.active.data; me_=ob.data
    a3=sum(p_.area for p_ in me_.polygons); a2=0.0
    for p_ in me_.polygons:
        lo=list(p_.loop_indices); u=[uvs[i].uv for i in lo]
        for k in range(1,len(u)-1): a2+=abs((u[k]-u[0]).cross(u[k+1]-u[0]))/2
    sc=(a3/max(a2,1e-9))**0.5*P.get('uv_per_m',6.0)
    if not P.get('_uvdone'):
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
