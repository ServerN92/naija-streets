# The new people: Tunde, Amaka and Ada

How `assets/people/p_tunde.glb`, `p_amaka.glb`, `p_ada.glb` and `moves2.glb` were made.

- `char/make_humans.py` (here `make_humans.py`) runs inside Blender with the MPFB (MakeHuman) add-on: bodies, faces, hair and renders.
- `cloth/` builds the eight outfits around each body (`outfits.py`, `garments.py`) and their fabrics (`gen_textures.py`).
- `charbuild/build_char.py Tunde Amaka Ada` writes one game file per person: body, eyes, hair, the four outfits and shoes on a
  Mixamo-named skeleton whose bones are turned like Mixamo's (so the game's moves play on it as they are).
- `anim/make_moves2.py <folder of Mixamo FBX> moves2.glb` turns the Mixamo moves (Idle, Walking, Swagger Walk, Female Walking,
  Running, Jump, Female Jump; Y Bot, without skin, 30 fps) into `moves2.glb`.
- Shrink for the game: `gltfpack -i out/tunde.glb -o p_tunde.glb -tc -tl 1024 -cc -kn -km -ke` and
  `gltfpack -i moves2_raw.glb -o moves2.glb -cc -kn -af 30`, then `python3 tools/manifest.py`.

In the game, `src/char2.js` fits moves onto them and switches outfits; `src/game.js` (look for `V2`) wears them.
The scripts still point at the folders they were made in; change the paths at the top before running them again.

## Mixamo people (Dayo, Tobi, Emeka, Femi, Mike, Chris, Lin)

`mixamo/mxconvert.py OUT_DIR` turns Mixamo FBX files (character with skin) into `assets/people/p_<name>.glb`: the browser
(three.js) does the shape and skin from a copy of the FBX without pictures (`fbxstrip.py`), and Python adds each material's
diffuse, normal and roughness pictures (`fbxtex.py`). Then `gltfpack -i out/mx_x.glb -o p_x.glb -tc -tl 1024 -cc -kn -km`.
Women's body shape (slim / curvy / thick) is made in the game (`shapeBody` in `src/char2.js`).

## The second make of the people (December 2026)

The first men and women wore a sculpted head swapped onto the MakeHuman body. It had no eyelids (the men's eyeballs were
scaled up to fill the hole, which is why they stared), a pencil neck on the women, and one face for everyone. The second
make keeps each person's own MakeHuman head and shapes it with MakeHuman's face targets:

- `men/men_v2.py` (`build2`, `native_head`, `paint_layers`, `FACE2`, `TONE2`): every man his own head shape, nose, lips,
  jaw, brow and age; eyes a little smaller, inside his own lids; skin from deep to light brown with the MakeHuman skin's
  detail kept under his tone; brows and beard painted on (Baba Sule's beard white, on the lip and chin). Also Tobi, the
  schoolboy, who takes the old scanned schoolboy's part.
- `women/women_v2.py` (`build2w`): the same for the nine women (one approved face, plus each woman's own changes), with her
  hair, gele or scarf as before.
- `v2_full.py`: one background Blender run per sex builds, dresses (EFCC only for the officers), exports to `export_v2/`
  and then runs `hair_job.py`, so every salon style is fitted to the new heads.
- `people_ship.py` (outside Blender): `women/women_glb.py` for each person, then `gltfpack -tc -tl 1024 -cc -kn -km -ke`
  (about 1.8 MB a person). `hair_update.py` puts the new hair fits, caps and thumbnails into `assets/models/hair`.

In the game the hawker is now Iya Basira or Mama Nkechi with a tomato tray on her head (`trayOn` in `src/game.js`) and the
schoolboy is Tobi (`ROLE_W` / `ROLE_M`); the old scanned files stay only as a fallback if a person can't load.

Things learned on the way (so the next make doesn't repeat them):
- A beard placed by fixed sculpt coordinates lands on the nose and lips of a MakeHuman head. `native_head` places it from
  the head's own `mk_lips` mask (top, bottom, middle and width of the mouth), in metres, and keeps it off the lips.
- A woman's brows come from her MakeHuman brow cards (`mk_brow2`, band `BROW_BAND`), painted thin and dark; the cards
  themselves stay hidden.
- In `src/hair.js` a woman with no hair of her own showing (a gele or scarf person) gets her own dark low cut under any
  style, so no scalp shows between the strands.
- Files sent to the PC through the bridge can arrive stale if sent the moment they are written: check the md5 on the PC
  before a long run.
