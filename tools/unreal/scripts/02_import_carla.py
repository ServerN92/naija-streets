# NaijaStreets (UE 5.9) - step 2a: import Carla (game GLB, modular parts on one mixamo skeleton) and place a preview.
# GLB copied to ~/Documents/NiZ_tools/import/p_carla.glb (built by tools/character/replica/replica_ship.py).
import unreal, os
src = os.path.expanduser('~') + r'\Documents\NiZ_tools\import\p_carla.glb'
t = unreal.AssetImportTask(); t.filename = src; t.destination_path = '/Game/Characters/Carla'
t.automated = True; t.save = True; t.replace_existing = True
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([t])
es = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
for a in es.get_all_level_actors():
    if a.get_actor_label().startswith('Carla_'): es.destroy_actor(a)
parts = ['body','head','eyes','hair__001','o0_croptop','o0_jeans','o0_waistband','o0_pockets','o0_cuffs','shoe0_sneakers']
for p in parts:   # mesh faces +Y natively (UE standard); yaw 90 faces -X toward the player start
    a = es.spawn_actor_from_class(unreal.SkeletalMeshActor, unreal.Vector(300, 0, 212), unreal.Rotator(0, 0, 90))
    a.set_actor_label('Carla_' + p)
    a.skeletal_mesh_component.set_skinned_asset_and_update(unreal.load_asset('/Game/Characters/Carla/p_carla/SkeletalMeshes/' + p))
len(parts)
