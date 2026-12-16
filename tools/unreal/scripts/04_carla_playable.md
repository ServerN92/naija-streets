# Step 2c: playable Carla (2026-12-16)
- Retarget: /Game/Characters/Carla/Retarget/IK_Quinn (auto, from SKM_Quinn_Simple), IK_Carla (manual chains on mixamorig*,
  root mixamorigHips; Spine/Neck/Head, Leg, Foot, Clavicle, Arm, 5 fingers per side), RTG_Quinn_to_Carla (default ops,
  exact chain map, auto-align target bones). Validation: ready, no errors.
- Batch retarget of ABP_Unarmed + referenced anims (22 assets) -> /Game/Characters/Carla/Anims (*_Carla).
- BP_Carla = copy of BP_ThirdPersonCharacter: Mesh = body + ABP_Unarmed_Carla; Part_* SkeletalMeshComponents
  (head, eyes, hair, croptop, jeans, waistband, pockets, cuffs, sneakers) under Mesh, NoCollision,
  bounds from leader; construction script: SetLeaderPoseComponent(Part_*, Mesh).
- BP_ThirdPersonGameMode default pawn = BP_Carla.
- Test 1 (PIE + InputToolset + viewport recording): runs, jumps, clothes follow. Bug: dark sheet between legs
  (two-sided cloth backfaces) -> M_Cloth set one-sided. Parts had collision (camera pulled in) -> NoCollision.
- PIE ticks only while the Unreal window is in front (world time stays 0 in background).
