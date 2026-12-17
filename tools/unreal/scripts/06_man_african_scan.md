# Man v1 — real African scan made playable (2026-12-17)
Source: "Athletic African man walking 223" by deep3dstudio (Sketchfab f9a8e3b108f04e998815593f78f163b1, CC Attribution — credit in README). Clothes fused (tank top, shorts, red sneakers), mid-walk pose, no rig.
Pipeline (background Blender, files in naija_rooms/men):
1. man_prep.py: weld, height 1.78 (stooped), decimate 36k faces, 2K textures -> african_man_work.blend
2. Joints picked from front/side renders (man/joints.py, skel.json). man_rig.py: mixamorig-named armature + root, ARMATURE_AUTO heat weights.
3. man_apose.py (on the walk-pose rig): re-skin left forearm+fist (was bound to chest); legs split by mesh components; REMOVE 'root' weights (895 verts were bound to root -> smeared shoes); pose to A-pose (min-rotation per bone), level soles, apply pose as rest, ground, textures repacked at 2K.
4. man_final.py: smooth left inner elbow, scale to 1.80 m.  5. man_feet.py: shoes rigid on Foot (toe up to .55 ToeBase, ankle blend to Leg).
Unreal: /Game/Characters/Man/G1 (Interchange), IK_Man (chains like Carla, no fingers), RTG_Quinn_to_Man (default ops, valid),
Anims -> /Game/Characters/Man/Anims (*_Man), ABP foot-IK removed, BS walk 215 (rate .719) jog 560 (rate .936),
BP_Man (copy of BP_Carla, parts empty, capsule 90, mesh z -90, walk 215 / sprint 560). GameMode default pawn = BP_Man (switch back to BP_Carla as needed).
Test: PIE walk/sprint/jump/back + foot close-ups both sides: shoes solid.
