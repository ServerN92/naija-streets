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

## Fix (same day): "skirt"/sheet between legs
Cause: Carla's skeleton had no root bone; the retargeter's Root Motion op used mixamorigHips as root and pinned it to
the floor (children absorbed the height), so every vertex skinned to Hips was dragged to the ground.
Fix: tools/unreal/glb_add_root.py adds a 'root' node at the origin above Hips (joint 0, identity-world IBM, JOINTS_0+1)
-> p_carla_root.glb -> /Game/Characters/Carla/G3. New IK_Carla4 / RTG_Quinn_to_Carla4 (default ops incl. Root Motion
on 'root'), batch -> /Game/Characters/Carla/Anims4. BP_Carla now uses G3 meshes + Anims4/ABP_Unarmed_Carla.
Ruled out on the way: weights (thigh 94% UpLeg), bind matrices (exact), joint order (DFS reorder made no difference),
FBX route (Blender FBX changes bone axes - don't reuse the GLB skeleton with it).
Old folders to delete later: p_carla, G2, Parts, Anims, Anims2, Anims3, retargeters 1-3.
PIE test: editor must be the active window (full control click on the PIE window), else the game pauses.

## Walk / sprint / jiggle (2026-12-17)
- Walk anim authored at ~268 cm/s (root). BS_Idle_Walk_Run_Carla: Speed axis grid 30, walk samples at 200 with rate 0.75,
  jog samples at 540. CharacterMovement MaxWalkSpeed 200.
- IA_Sprint (LeftShift, Gamepad_LeftThumbstick) in IMC_Default.default_key_mappings; BP_Carla: Started -> 540, Completed/Canceled -> 200.
- ABP_Unarmed_Carla AnimGraph: Slot -> LocalToComponent -> AnimDynamics x4 (jiggle_BreastL/R k2600, jiggle_ButtL/R k2400;
  component space, damping .9, gravity .15, acc scale .35, linear limit +-0.6 cm, angular +-5..6 deg) -> ComponentToLocal -> Root.
  Removed CR_Mannequin_FootIK (mannequin bone names; doesn't fit mixamo skeleton). Foot IK for Carla = later.
