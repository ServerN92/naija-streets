import bpy, bmesh, json, os, heapq
from mathutils import Vector, kdtree
D=r'C:\Users\user\Documents\naija_rooms\men'
LOG=D+r'\man_parts_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
try:
    lab=json.load(open(D+r'\man_labels.json'))
    kd=kdtree.KDTree(len(lab['c']))
    for i,c in enumerate(lab['c']): kd.insert(c,i)
    kd.balance()
    ao=bpy.data.objects['ManRig']; o=bpy.data.objects['african_man']; me=o.data
    FL=[]; far=0
    for f in me.polygons:
        co,i,d=kd.find(f.center); FL.append(lab['l'][i]); far+=d>0.004
    log('faces',len(FL),'far matches',far,'counts',[FL.count(k) for k in range(4)])
    NAMES={1:'top_tank',2:'bottom_shorts',3:'shoes_red'}
    # ---- clothes objects (copies keeping only their faces)
    for k,nm in NAMES.items():
        c=o.copy(); c.data=me.copy(); c.name=nm; c.data.name=nm
        bpy.context.scene.collection.objects.link(c)
        bm=bmesh.new(); bm.from_mesh(c.data); bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if FL[f.index]!=k],context='FACES')
        bm.to_mesh(c.data); bm.free(); log(nm,'faces',len(c.data.polygons))
    # ---- body: inset the covered region to make skin underneath
    bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table()
    vlab={}
    for f in bm.faces:
        for v in f.verts: vlab.setdefault(v.index,set()).add(FL[f.index])
    covered=[i for i,s in vlab.items() if 0 not in s]
    boundary=[i for i,s in vlab.items() if 0 in s and len(s)>1]
    # geodesic distance from skin boundary (Dijkstra over edges)
    dist={i:0.0 for i in boundary}; pq=[(0.0,i) for i in boundary]; cov=set(covered)
    while pq:
        d,i=heapq.heappop(pq)
        if d>dist.get(i,9): continue
        for e in bm.verts[i].link_edges:
            j=e.other_vert(bm.verts[i]).index
            if j not in cov: continue
            nd=d+e.calc_length()
            if nd<dist.get(j,9): dist[j]=nd; heapq.heappush(pq,(nd,j))
    bm.normal_update()
    inset={}
    for i in covered:
        s=vlab[i]; depth=0.007 if s=={3} else 0.016
        w=min(1.0,dist.get(i,0.05)/0.03)
        inset[i]=depth*w
    for i,d in inset.items():
        v=bm.verts[i]; v.co-=v.normal*d
    cv=[bm.verts[i] for i in covered if dist.get(i,1)>0.01]
    for it in range(40):
        bmesh.ops.smooth_vert(bm,verts=cv,factor=0.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bmesh.ops.smooth_vert(bm,verts=cv,factor=-0.25,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    # under-skin material
    mat=bpy.data.materials.new('UnderSkin'); mat.use_nodes=True
    img=bpy.data.images.load(D+r'\T_Man_UnderSkin.jpg'); img.pack()
    nt=mat.node_tree; bsdf=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
    tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=img; nt.links.new(tn.outputs['Color'],bsdf.inputs['Base Color']); bsdf.inputs['Roughness'].default_value=0.6
    me.materials.append(mat); mi=len(me.materials)-1
    for f in bm.faces:
        if FL[f.index]!=0: f.material_index=mi
    bm.to_mesh(me); bm.free()
    o.name='body'; me.name='body'
    log('body covered verts',len(covered),'boundary',len(boundary))
    bpy.ops.wm.save_as_mainfile(filepath=D+r'\african_man_parts.blend')
    bpy.ops.object.select_all(action='DESELECT')
    for x in [o,ao]+[bpy.data.objects[n] for n in NAMES.values()]: x.select_set(True)
    out=r'C:\Users\user\Documents\NiZ_tools\import\african_man_parts.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=90)
    log('exported',os.path.getsize(out))
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
