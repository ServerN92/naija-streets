# Step 2b: Carla materials (done live via PythonScriptingTools, 2026-12-16)
- Shared masters in /Game/Characters/Shared: M_Skin (Preintegrated Skin: BaseColor tex*Tint, Roughness, Specular, SSS->Opacity, SubsurfaceColor),
  M_Eye (BaseColor, low roughness, Glow emissive), M_Hair (masked, two-sided), M_Cloth (two-sided, rough .85, spec .18).
- Carla MIs: Skin (T_Carla_Skin 2K, R .64 S .3), Face (T_Carla_Face 2K, R .6 S .3), Eye (Glow .35), Hair (R .62 S .22), Croptop, Jeans.
- Full-res textures imported from Documents/naija_rooms/replica/export/Carla (face/skin 2048) into /Game/Characters/Carla/Textures, LOD group Character.
- Waistband/pockets/cuffs/sneakers keep the glTF MIs (their UVs don't map to the jeans texture).
- Lookdev level /Game/Dev/Lvl_Lookdev: floor, Key directional (10 lux, rot -35,-25), real-time SkyLight 1.0, SkyAtmosphere. Carla at origin, yaw 90 (faces -X).
- Capture tool: SceneCaptureToolset.Capture world=/Game/Dev/Lvl_Lookdev.Lvl_Lookdev mode=Lit (offscreen, works when editor is behind other windows).
