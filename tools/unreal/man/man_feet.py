import bpy, os
from mathutils import Vector
LOG=r'C:\Users\user\Documents\naija_rooms\men\man_feet_log.txt'
def log(*a): open(LOG,'a').write(' '.join(str(x) for x in a)+'\n')
open(LOG,'w').write('start\n')
try:
    ao=bpy.data.objects['ManRig']; o=bpy.data.objects['african_man']
    B=ao.data.bones; mw=ao.matrix_world
    A={sd:(mw@B['mixamorig'+sd+'Foot'].head_local) for sd in ('Left','Right')}
    for side in ('Left','Right'):
        oth=A['Right' if side=='Left' else 'Left']
        ank=mw@B['mixamorig'+side+'Foot'].head_local; tb=mw@B['mixamorig'+side+'ToeBase'].head_local; te=mw@B['mixamorig'+side+'ToeBase'].tail_local
        fwd=Vector((te.x-ank.x, te.y-ank.y, 0)).normalized()
        gL=o.vertex_groups['mixamorig'+side+'Leg']; gF=o.vertex_groups['mixamorig'+side+'Foot']; gT=o.vertex_groups['mixamorig'+side+'ToeBase']
        tb_t=(tb-ank).dot(fwd); te_t=(te-ank).dot(fwd)
        n=0
        for v in o.data.vertices:
            p=o.matrix_world@v.co
            if p.z>ank.z+0.06: continue
            rel=p-ank; t=rel.dot(fwd); lat=(rel-fwd*t); lat.z=0
            if lat.length>0.10 or t<-0.14 or t>te_t+0.09: continue
            d1=Vector((p.x-ank.x,p.y-ank.y)).length; d2=Vector((p.x-oth.x,p.y-oth.y)).length
            if abs(p.x-ank.x) > abs(p.x-oth.x): continue
            for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
            wl=0.0
            if p.z>ank.z+0.015: wl=min(1.0,(p.z-ank.z-0.015)/0.045)
            wt=0.0
            if t>tb_t-0.015: wt=min(0.55,(t-(tb_t-0.015))/max(0.02,(te_t-tb_t))*0.55)
            wt*= (1-wl)
            wf=max(0.0,1-wl-wt)
            if wl>0: gL.add([v.index],wl,'REPLACE')
            if wf>0: gF.add([v.index],wf,'REPLACE')
            if wt>0: gT.add([v.index],wt,'REPLACE')
            n+=1
        log(side,'reweighted',n,'ankle',tuple(round(x,3) for x in ank),'tb_t',round(tb_t,3),'te_t',round(te_t,3))
    # --- nothing may deform with 'root': move its weight to the nearest real bone
    if 'root' in o.vertex_groups:
        gr=o.vertex_groups['root']; moved=0
        for v in o.data.vertices:
            w=[g.weight for g in v.groups if g.group==gr.index]
            if not w or w[0]<=0: continue
            p=o.matrix_world@v.co
            if p.z<0.3: tgt='mixamorig'+('Left' if p.x>0 else 'Right')+'Foot'
            elif p.z<0.6: tgt='mixamorig'+('Left' if p.x>0 else 'Right')+'Leg'
            else: tgt='mixamorigHips'
            o.vertex_groups[tgt].add([v.index],w[0],'ADD'); moved+=1
        o.vertex_groups.remove(gr); log('moved root weights',moved)
    bpy.ops.wm.save_as_mainfile(filepath=r'C:\Users\user\Documents\naija_rooms\men\african_man_final.blend')
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); ao.select_set(True)
    out=r'C:\Users\user\Documents\NiZ_tools\import\african_man_rigged.glb'
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_skins=True, export_animations=False, export_image_format='JPEG', export_jpeg_quality=90)
    log('exported',os.path.getsize(out))
except Exception:
    import traceback; log('ERR',traceback.format_exc())
log('done')
