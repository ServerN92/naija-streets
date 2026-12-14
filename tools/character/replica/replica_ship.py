"""Container side for the replica: staged export -> game GLB (women_glb.py) -> gltfpack -> viewer copy.
python3 replica_ship.py [Name]"""
import json, os, subprocess, sys, shutil
import numpy as np
from PIL import Image
NAME = next((a for a in sys.argv[1:] if not a.startswith('--')), 'Carla')
EXP = '/mnt/user-data/uploads/Documents/naija_rooms/replica/export'
WORK = '/tmp/claude-0/replica_work'; RAW = '/tmp/claude-0/replica_out'; VIEW = '/tmp/claude-0/viewer/rep'
GLB = '/home/claude/naija-streets/tools/character/women/women_glb.py'; GP = '/tmp/claude-0/meshoptimizer/build/gltfpack'
for d in (WORK, RAW, VIEW): os.makedirs(d, exist_ok=True)
src = os.path.join(EXP, NAME); dst = os.path.join(WORK, NAME)
shutil.rmtree(dst, ignore_errors=True); shutil.copytree(src, dst)
m = json.load(open(os.path.join(dst, 'parts.json')))
m['eye'] = dict(k=1.15, white=[.4, .37, .34])
for p in m['parts']:
    if p['kind'] == 'eyes': p['mats'][0]['iris'] = [.05, .025, .012]
    if p['kind'] == 'hair':
        for mt in p['mats']: mt['rough'] = .82
    # sleeves lift off the arm when it swings: keep the arm skin under the sleeve rim (no see-through gap)
    if p.get('piece') == 'croptop': p['cover'] = dict(edge=.06)
json.dump(m, open(os.path.join(dst, 'parts.json'), 'w'), indent=1)
for f in os.listdir(dst): os.chmod(os.path.join(dst, f), 0o644)
if '--nojiggle' not in sys.argv:   # spring bones for bust and bum (src/char2.js drives them)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import jiggle; jiggle.run(dst)
# the scan's hair reads too black under the game's light: lift it a little, keep its strands
hp = os.path.join(dst, 'hair.png')
if os.path.exists(hp):
    a = np.asarray(Image.open(hp).convert('RGB'), np.float32)/255; a = np.clip(a*1.35 + .012, 0, 1)
    Image.fromarray((a*255+.5).astype(np.uint8)).save(hp)
# the blazer must carry no skin: scan patches of skin colour (armpits, wrists) become blazer black
bp = os.path.join(dst, 'blazer.png')
if os.path.exists(bp):
    import cv2
    a = cv2.imread(bp); hsv = cv2.cvtColor(a, cv2.COLOR_BGR2HSV)
    skin = ((hsv[..., 0] < 22) | (hsv[..., 0] > 170)) & (hsv[..., 1] > 70) & (hsv[..., 2] > 60)
    mk = cv2.dilate(skin.astype(np.uint8), np.ones((7, 7), np.uint8))
    base = np.median(a[(hsv[..., 2] > 8) & (hsv[..., 2] < 60) & ~skin], 0)
    noise = cv2.GaussianBlur(a, (0, 0), 3).astype(np.float32); lum = noise.mean(2, keepdims=True)
    fill = np.clip(base[None, None, :] * (0.9 + 0.2*np.random.default_rng(0).random(a.shape[:2])[..., None]), 0, 255)
    k = cv2.GaussianBlur(mk.astype(np.float32), (0, 0), 1.5)[..., None]
    cv2.imwrite(bp, (a*(1-k) + fill*k).astype(np.uint8)); print('blazer skin px', int(skin.sum()))
# knit top: nothing white at the sleeve rims (bake margin)
tp = os.path.join(dst, 'croptop.png')
if os.path.exists(tp):
    import cv2
    a = cv2.imread(tp); hsv = cv2.cvtColor(a, cv2.COLOR_BGR2HSV); bad = (hsv[..., 1] < 90) & (hsv[..., 2] > 40)
    good = ~bad & (hsv[..., 2] > 20); med = np.median(a[good], 0)
    a[bad] = med.astype(np.uint8); cv2.imwrite(tp, a); print('top fixed px', int(bad.sum()))
r = subprocess.run(['python3', GLB, WORK, '/tmp', RAW, NAME], capture_output=True, text=True, cwd=os.path.dirname(GLB))
print([l for l in r.stdout.split('\n') if '->' in l], r.stderr[-600:])
pid = m['id']; q = subprocess.run([GP, '-i', os.path.join(RAW, pid + '.glb'), '-o', os.path.join(VIEW, pid + '.glb'), '-tc', '-tl', '1024', '-cc', '-kn', '-km', '-ke'], capture_output=True, text=True)
print(pid, round(os.path.getsize(os.path.join(VIEW, pid + '.glb'))/1e6, 2), 'MB', q.stderr[-200:])
