import bpy, os, math
from mathutils import Vector, Matrix
LOG=r'C:\Users\user\Documents\naija_rooms\men\man_apose_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
s=0.7071
T={'Hips':(0,0,1),'Spine':(0,0,1),'Spine1':(0,0,1),'Spine2':(0,0,1),'Neck':(0,-0.12,1),'Head':(0,0,1),
   'LeftUpLeg':(0.07,0,-1),'LeftLeg':(0.02,0.02,-1),'LeftFoot':(0,-0.9,-0.42),'LeftToeBase':(0,-1,-0.08),
   'RightUpLeg':(-0.07,0,-1),'RightLeg':(-0.02,0.02,-1),'RightFoot':(0,-0.9,-0.42),'RightToeBase':(0,-1,-0.08),
   'LeftArm':(0.72,0.05,-0.69),'LeftForeArm':(0.66,-0.08,-0.74),'LeftHand':(0.66,-0.08,-0.74),
   'RightArm':(-0.72,0.05,-0.69),'RightForeArm':(-0.66,-0.08,-0.74),'RightHand':(-0.66,-0.08,-0.74)}
ORDER=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand']
try:
    ao=bpy.data.objects['ManRig']; o=bpy.data.objects['african_man']
    # --- reweight left forearm+fist (was partly bound to chest)
    import numpy as np
    def g2b(p): return Vector((p[0],-p[2],p[1]))
    E=g2b((0.235,1.11,-0.01)); W=g2b((0.11,1.21,0.29)); HC=g2b((0.10,1.23,0.33))
    names=['mixamorigLeftArm','mixamorigLeftForeArm','mixamorigLeftHand']
    for nm in names:
        if nm not in o.vertex_groups: o.vertex_groups.new(name=nm)
    cnt=0
    for v in o.data.vertices:
        p=v.co; d=W-E; t=max(0,min(1,(p-E).dot(d)/d.length_squared)); dist=(p-(E+d*t)).length
        inhand=(p-HC).length<0.085
        if inhand or (dist<0.055 and t>0.08):
            for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
            if inhand or t>0.9: o.vertex_groups['mixamorigLeftHand'].add([v.index],1.0,'REPLACE')
            elif t<0.2:
                a=(t-0.08)/0.12; o.vertex_groups['mixamorigLeftArm'].add([v.index],1-a,'REPLACE'); o.vertex_groups['mixamorigLeftForeArm'].add([v.index],a,'REPLACE')
            elif t>0.8:
                a=(t-0.8)/0.1; o.vertex_groups['mixamorigLeftForeArm'].add([v.index],1-a,'REPLACE'); o.vertex_groups['mixamorigLeftHand'].add([v.index],a,'REPLACE')
            else: o.vertex_groups['mixamorigLeftForeArm'].add([v.index],1.0,'REPLACE')
            cnt+=1
    log('reweighted forearm/fist verts',cnt)
    # --- legs: in the walk pose the two legs are separate mesh pieces below the shorts; each leg may only follow its own bones
    import bmesh
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    low=set(v.index for v in bm.verts if v.co.z<0.55)
    comp={}; cid=0
    for v in bm.verts:
        if v.index not in low or v.index in comp: continue
        stack=[v.index]; comp[v.index]=cid
        while stack:
            i=stack.pop()
            for e in bm.verts[i].link_edges:
                k=e.other_vert(bm.verts[i]).index
                if k in low and k not in comp: comp[k]=cid; stack.append(k)
        cid+=1
    from collections import Counter
    sizes=Counter(comp.values()); big=[c for c,_ in sizes.most_common(2)]
    sidec={}
    for c in big:
        pts=[bm.verts[i].co for i,cc in comp.items() if cc==c and 0.35<bm.verts[i].co.z<0.55]
        mx=sum(p.x for p in pts)/len(pts); sidec[c]='Left' if mx>0 else 'Right'
    log('leg components',[(c,sizes[c],sidec[c]) for c in big])
    bm.free()
    fixed=0
    gname={g.index:g.name for g in o.vertex_groups}
    for i,c in comp.items():
        if c not in sidec: continue
        side=sidec[c]; wrong='Right' if side=='Left' else 'Left'
        v=o.data.vertices[i]
        for g in list(v.groups):
            nm=gname[g.group]
            if wrong in nm:
                tgt=nm.replace(wrong,side); w=g.weight
                o.vertex_groups[nm].remove([i]); o.vertex_groups[tgt].add([i],w,'ADD'); fixed+=1
    log('leg weights moved to own side',fixed)
    # --- nothing deforms with 'root'
    if 'root' in o.vertex_groups:
        gr=o.vertex_groups['root']; moved=0
        for v in o.data.vertices:
            w=[g.weight for g in v.groups if g.group==gr.index]
            if not w or w[0]<=0: continue
            p=v.co
            side=('Left' if p.x>0 else 'Right')
            if v.index in comp and comp[v.index] in sidec: side=sidec[comp[v.index]]
            tgt='mixamorig'+side+('Foot' if p.z<0.3 else 'Leg') if p.z<0.6 else 'mixamorigHips'
            o.vertex_groups[tgt].add([v.index],w[0],'ADD'); moved+=1
        o.vertex_groups.remove(gr); log('moved root weights',moved)
    bpy.context.view_layer.objects.active=ao
    bpy.ops.object.mode_set(mode='POSE')
    for k in ORDER:
        pb=ao.pose.bones['mixamorig'+k]
        bpy.context.view_layer.update()
        h=pb.head.copy(); cur=(pb.tail-pb.head).normalized(); tgt=Vector(T[k]).normalized()
        R=cur.rotation_difference(tgt).to_matrix().to_4x4()
        pb.matrix=Matrix.Translation(h)@R@Matrix.Translation(-h)@pb.matrix
        bpy.context.view_layer.update()
        log(k,'angle',round(math.degrees(cur.angle(tgt)),1))
    # --- level the soles: twist Foot about its axis so sole plane normal is vertical
    dg=bpy.context.evaluated_depsgraph_get()
    for side in ('Left','Right'):
        pb=ao.pose.bones['mixamorig'+side+'Foot']; gi=o.vertex_groups['mixamorig'+side+'Foot'].index
        bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
        me=o.evaluated_get(dg).to_mesh()
        pts=[]
        for v,ve in zip(o.data.vertices, me.vertices):
            w=[g.weight for g in v.groups if g.group==gi]
            if w and w[0]>0.5: pts.append(tuple(o.matrix_world@ve.co))
        o.evaluated_get(dg).to_mesh_clear()
        P=np.array(pts); zmin=P[:,2].min(); sole=P[P[:,2]<zmin+0.02]
        c=sole.mean(0); u,sv,vt=np.linalg.svd(sole-c); nrm=Vector(vt[2]); 
        if nrm.z<0: nrm=-nrm
        axis=(pb.tail-pb.head).normalized()
        # rotate around axis to bring nrm toward up
        up=Vector((0,0,1)); n_p=(nrm-axis*nrm.dot(axis)).normalized(); u_p=(up-axis*up.dot(axis)).normalized()
        ang=n_p.angle(u_p); 
        if n_p.cross(u_p).dot(axis)<0: ang=-ang
        h=pb.head.copy(); R=Matrix.Rotation(ang,4,axis)
        pb.matrix=Matrix.Translation(h)@R@Matrix.Translation(-h)@pb.matrix
        log(side,'foot level twist deg',round(math.degrees(ang),1),'sole pts',len(sole))
    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    mod=[m for m in o.modifiers if m.type=='ARMATURE'][0]
    with bpy.context.temp_override(object=o):
        bpy.ops.object.modifier_copy(modifier=mod.name)
    mods=[m for m in o.modifiers if m.type=='ARMATURE']
    with bpy.context.temp_override(object=o):
        bpy.ops.object.modifier_apply(modifier=mods[0].name)
    bpy.context.view_layer.objects.active=ao
    bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT'); bpy.ops.pose.armature_apply(selected=False); bpy.ops.object.mode_set(mode='OBJECT')
    # ground: lowest vertex to z=0
    zs=[ (o.matrix_world@v.co).z for v in o.data.vertices]; zmin=min(zs); log('zmin after',zmin,'height',max(zs)-zmin)
    for v in o.data.vertices: v.co.z-=zmin
    bpy.context.view_layer.objects.active=ao; bpy.ops.object.mode_set(mode='EDIT')
    for b in ao.data.edit_bones:
        if b.name!='root': b.head.z-=zmin; b.tail.z-=zmin
    bpy.ops.object.mode_set(mode='OBJECT')
    for im in bpy.data.images:
        if im.size[0]>2048: im.scale(2048,2048); im.pack(); log('rescaled',im.name)
    bpy.ops.wm.save_as_mainfile(filepath=r'C:\Users\user\Documents\naija_rooms\men\african_man_rigged_apose.blend')
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ao.select_set(True)
    out=r'C:\Users\user\Documents\NiZ_tools\import\african_man_rigged.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=90, export_def_bones=False)
    log('exported',os.path.getsize(out))
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
