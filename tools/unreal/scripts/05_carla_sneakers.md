# Carla sneakers (real scan) — pipeline
Source: "White Sneakers" by trinhstudios (Sketchfab 39e9539d89b943c0a7b149d71a61583d, CC Attribution — credit in README). 40k-face photo scan, 8K textures.
1. Import via Blender MCP into a TMP_SHOE collection in whatever file is open, `bpy.data.libraries.write` to naija_rooms/shoes/*_src.blend, remove everything again (never save the user's file).
   Never copy blendermcp_* scene props between scenes (contains API keys). Import only works in the scene where the user enabled Sketchfab.
2. shoes/shoe_prep2.py (background Blender): WELD first (Sketchfab gles meshes are triangle soup -> decimate shreds them), decimate to 9k, textures 2048, GLB.
3. shoes/fit2.py FLOOR MIRROR: orient toe->+Z, scale to Carla's body foot (+3.4cm length, +2.6cm width), insole at 24% height, weights = nearest body-foot verts (6-NN), mirror for right foot, writes GLB with Carla's full skeleton+IBMs and only the shoe mesh.
   Surface push-out was tried and crumples scans — don't.
4. shoes/mask.py TOL: body-skin hide mask in body UV space (foot inside shoe; toe/vamp zone hides up to TOL above shoe surface, collar zone only below). M_Skin has HideMask->OpacityMask; MI_Carla_Skin overrides blend Masked (clip .5). One mask per shoe set.
5. Unreal: Interchange import (own skeleton copy; leader pose maps by bone name). BP_Carla Part_shoe0_sneakers -> carla_sneakers_leopard; CharacterMesh0 z -89 -> -86.2 (2.8cm platform sole). Lookdev actors z +2.8.
Checked: lookdev 4 views + PIE walk close-ups (tracking SceneCapture on the pawn), no poke-through.
