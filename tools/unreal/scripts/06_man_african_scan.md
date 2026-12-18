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

## Structure fix (2026-12-17) — "he bends sideways"
Found: skeleton asymmetric (spine 2 cm off centre, L/R shoulder/knee/ankle mismatch) and the LEFT arm (bent 97 deg in the scan)
stretched ~10 cm when unbent (upper 36.5 vs 31 cm, forearm 27 vs 22 cm), measured by tracking elbow/wrist rings from scan pose to
final via UV. man_resym.py: spine on midline, L/R joints mirrored, heat re-skin in the A-pose. man_arm.py: shrink left arm mesh
along its axis to match the right (weighted by arm weights), elbows/wrists placed at the real rings, re-skin; then man_feet.py.
Unreal: reimport with update_skeleton_reference_pose=True, IKRigController.set_skeletal_mesh to refresh the IK rig cache,
reset + auto-align retarget pose, batch retarget (overwrite) -> redo ABP foot-IK removal + BS speeds (walk .719 / jog .936).
Idle: hands level (92.7 / 93.4 cm), spine/head centred.

## Swappable clothes base (2026-12-17)
- man/seg2.py: texture-space masks (blue shorts, white/stripe tank via closing, vivid red + dilation shoes). man/seg3.py: per-face votes,
  height/torso priors (shoes y<.20, shorts .38-.94 & front <.915, tank torso only), graph smoothing, islands <350 faces absorbed.
- man_parts.py (Blender): labels matched by face centroid; copies top_tank / bottom_shorts / shoes_red keep only their faces + weights;
  body keeps all faces, covered region inset (13-16 mm, 7 mm under shoes) ramped by geodesic distance from the skin boundary
  (watertight at neck/armholes/leg openings), Taubin-smoothed, own material UnderSkin (T_Man_UnderSkin = tile of his back skin,
  colour-matched to neck/upper arm/thigh).
- Unreal: /Game/Characters/Man/G2 (own skeleton root_Skeleton — SkeletalMesh.skeleton is read-only, so animations re-retargeted:
  IK_Man2 / RTG_Quinn_to_Man2 -> /Game/Characters/Man/AnimsB *_ManB, ABP foot IK removed, BS walk 215/.719 jog 560/.936).
  BP_Man: Mesh=body + ABP_Unarmed_ManB; Part_o0_croptop=top_tank, Part_o0_jeans=bottom_shorts, Part_shoe0_sneakers=shoes_red.
- PIE: full outfit walks clean; hiding parts shows body underneath (simplified skin, not meant to be seen bare).
Known: thin striped slivers at armhole edges on the body (skin-labelled border faces) — recolour later.

## Real body (replaces the fake "clothes pushed in" base)
- MPFB male base mesh (subsurf 1, 75k verts) fitted to our skeleton per segment (`fit.py`, surface-smoothed weights: no joint/midline creases).
- `wrap.py`: non-rigid wrap (point-to-plane ICP + membrane regulariser, stiffness 60 -> 1). Where the scan shows skin the body
  conforms to it (median gap 0.5 mm), where it is clothed the body keeps MPFB anatomy and sits >= 9 mm inside the fabric.
  Hands excluded (scan fists kept), feet scaled inside the shoes (`feet.py`).
- Seams only at neck and wrists, where the wrapped body and the scan coincide; bridged in Blender (`man_body.py`).
- `tex.py`: body texture in MPFB UV = real scan skin where visible (colour-gated so tank print/hem never copy) +
  Mindfront African skin tone-matched (Lab) under the clothes. Normal = Mindfront NRM.
- Boxers = body pelvis offset 4 mm. Output african_man_body.blend / .glb (body, boxers, tank, shorts, shoes, ManRig).
- Rejected approaches (all left fabric imprints or bands): cloth-contact snap, slice/sector shrink, cloth-boundary keep mask.
- Seams stitched exactly (imprint + weld, no strip, 0 open edges); custom normals from the continuous wrapped surface in a 2 cm band.
- Body texture (`tex2.py`): Mindfront detail on an even skin tone (Lab 108/140.5/139.5 = face/hands), low-frequency blotches removed,
  detail faded at UV borders; `scanfix.py` blends the scan head/hand texture into it over 3 cm at the joins. Normal map at 45 %.
- Garments get the body's skin weights; `hidemask.py` -> T_ManBody_HideMask (body hidden under tank/shorts/shoes).
- Unreal: /Game/Characters/Man/G3 (body, boxers, tank, shorts, shoes), IK_Man3 / RTG_Quinn_to_Man3 -> AnimsC (*_ManC),
  foot IK removed, BS walk 215/.719 jog 560/.936 (set via BlendSpaceScriptingLibrary.setup, snap off).
  Materials /Game/Characters/Man/Materials: M_SkinN (M_Skin + Normal, used_with_skeletal_mesh!), MI_Man_Body, MI_Man_Body_Clothed
  (masked), MI_Man_HeadHands. Normal textures need flip_green_channel=True with M_SkinN.
- Arm fix: the scan's right arm was bent (rubbery). Right half of the body below the neck = mirror of the left
  (MPFB mirror vertex pairs, 5 cm blend at the midline, neck kept for the head join); right hand = mirrored left scan hand;
  right arm bones mirrored from the left before skinning. Re-imported, IK_Man3/RTG refreshed, AnimsC re-retargeted.
- Spaghetti-arm diagnosis: the elbow joint sat ~4 cm behind the arm's centre (on the skin of the back of the arm), so the
  arm bent like rubber. Fix in man_body.py: left elbow moved to (0.426, 0.039, 1.245) before mirroring to the right;
  arm weights rebuilt with crisp elbow (6 cm) and wrist (3.6 cm) blends instead of smeared heat weights.
  Done: re-imported, IK_Man3/RTG refreshed, AnimsC re-retargeted, BS speeds re-applied (retarget overwrites the BS).
- Arm rebuild by measurement (newarm.py): forearm was 22.3 cm vs upper arm 33.6 (ratio 0.67, anatomy ~0.79) and the arm's
  centreline wandered up to 2.5 cm off the bone. New arm: upper 33.5 cm (0.186 H), forearm 26.3 cm (0.146 H), MPFB arm
  mapped per segment onto the straight bones, centreline on the bone, girth profile 31.5/32.5/27.2 (elbow)/29/26/20.5/17.5 cm,
  smoothed (smootharm.py). Scan hand + hand bone moved 3.8 cm with the longer forearm; right side mirrored.
- Shoulder "smashed rubber" + boxers sagging: cause = heat weights. Fix: MPFB's own professional mixamo skin weights
  (data/rigs/standard/weights.mixamo.json, copied to men/body) mapped onto the wrapped MPFB body (same topology),
  seam-ring weight blend, spine-chain weights diffused; garments get weights from the body. Root weights -> Hips.
- Chest: crease under the pecs smoothed (pecfix2.py, Gaussian band at y 1.31); painted muscle shading removed from the
  body texture/normal (high-pass sig 8). UE virtual-shadow artifacts on the torso come from the skeletal mesh shadow cache.
- Tools: man_uepose_test.py poses the Blender rig with Unreal bone transforms (ue_pose.json) for clay checks.

## v2 — rebuilt from scratch from the reference photo (body2/)
- pb_fit.py: MPFB male fitted to photo silhouette widths (all within 1.3%).
- pb_build.py: MPFB mixamo rig + weights, subdiv x1, 1.80 m, scan head stitched at neck (side fins trimmed, cut 38 mm above MPFB neck), boxers. Out: african_man_v2.glb.
- UE: /Game/Characters/Man/G4, MI_Man4_Body/Head (M_SkinN), IK_Man4 (+finger chains), RTG_Quinn_to_Man4 (reset pose, auto-align arms+legs only — spine align caused a hunch), AnimsD, BP_Man uses G4 body + boxers in waistband slot, override mats cleared of old HideMask MI.

## Outfits (man v2) — tools/unreal/man/outfits
- of_fit.py + cfg_*.json: Sketchfab garment -> scale/align, arms-down pose, push out of body, nearest-surface weights with falloff to spine/hips, inverse-skin to rest, export outfit_<name>.glb. Overlay mats (embroidery) pushed above base cloth; seams welded first (cracks otherwise).
- of_derive.py: body-derived garments (trousers via height offset profile) + parametric fila cap.
- UE: /Game/Characters/Man/Outfits/<Set>; normals flip green, two-sided, metallic 0. BP_Man slots: croptop=top, jeans=bottom, hair=cap.
- Credits: "Agbada Cloth" by Prostudios (CC-BY) https://sketchfab.com/3d-models/659ca408ce8748819e448fe5857205f6

## In-game wardrobe (Dec 18)
- BP_Man: custom events `Dress(Top,Bottom,Cap,Inner)` and `WearOutfit(Index 0-8)` (switch with outfit asset paths). BeginPlay (locally controlled) creates /Game/UI/WBP_Wardrobe, AddToViewport(10), shows cursor, GameAndUI input.
- WBP_Wardrobe: top-right WARDROBE button toggles a right-side panel with 9 outfit buttons + Close; each calls WearOutfit on the owning pawn. Touch-friendly.
- Clothes components (Part_*) cast_shadow off.
