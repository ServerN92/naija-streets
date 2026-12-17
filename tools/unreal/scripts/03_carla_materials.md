# Step 2b: Carla materials (done live via PythonScriptingTools, 2026-12-16)
- Shared masters in /Game/Characters/Shared: M_Skin (Preintegrated Skin: BaseColor tex*Tint, Roughness, Specular, SSS->Opacity, SubsurfaceColor),
  M_Eye (BaseColor, low roughness, Glow emissive), M_Hair (masked, two-sided), M_Cloth (two-sided, rough .85, spec .18).
- Carla MIs: Skin (T_Carla_Skin 2K, R .64 S .3), Face (T_Carla_Face 2K, R .6 S .3), Eye (Glow .35), Hair (R .62 S .22), Croptop, Jeans.
- Full-res textures imported from Documents/naija_rooms/replica/export/Carla (face/skin 2048) into /Game/Characters/Carla/Textures, LOD group Character.
- Waistband/pockets/cuffs/sneakers keep the glTF MIs (their UVs don't map to the jeans texture).
- Lookdev level /Game/Dev/Lvl_Lookdev: floor, Key directional (10 lux, rot -35,-25), real-time SkyLight 1.0, SkyAtmosphere. Carla at origin, yaw 90 (faces -X).
- Capture tool: SceneCaptureToolset.Capture world=/Game/Dev/Lvl_Lookdev.Lvl_Lookdev mode=Lit (offscreen, works when editor is behind other windows).

## Hair strands pass (v3)
- tools/unreal/hair_strand_normal.py: from the scan hair albedo, structure-tensor flow (sigma 22) + LIC of fine noise (L 44) -> strand normal (tilt ~0.25) + strand AO. 2048 px, shipped as JPG q95 (PNG 8 MB timed out over the bridge).
- New master /Game/Characters/Shared/M_HairStrand (two-sided, opaque, default lit): BaseColor*Tint*Brightness*lerp(AODark .7,1,AO); Roughness lerp(.75 cavity,.42 strand,AO); Specular .35; Normal*(s,s,1).
- AO sampler must be Linear Grayscale (TC_GRAYSCALE, sRGB off) or the material fails silently -> grey checker. Check with EditorToolset.MaterialToolset.GetStatistics.
- MI_Carla_Hair now parents M_HairStrand, uses T_Carla_Hair_N2 / T_Carla_Hair_AO2.
