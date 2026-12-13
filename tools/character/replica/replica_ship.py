"""Container side for the replica: staged export -> game GLB (women_glb.py) -> gltfpack -> viewer copy.
python3 replica_ship.py [Name]"""
import json, os, subprocess, sys, shutil
import numpy as np
from PIL import Image
NAME = sys.argv[1] if len(sys.argv) > 1 else 'Carla'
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
json.dump(m, open(os.path.join(dst, 'parts.json'), 'w'), indent=1)
# the scan's hair reads too black under the game's light: lift it a little, keep its strands
hp = os.path.join(dst, 'hair.png')
if os.path.exists(hp):
    a = np.asarray(Image.open(hp).convert('RGB'), np.float32)/255; a = np.clip(a*1.35 + .012, 0, 1)
    Image.fromarray((a*255+.5).astype(np.uint8)).save(hp)
r = subprocess.run(['python3', GLB, WORK, '/tmp', RAW, NAME], capture_output=True, text=True, cwd=os.path.dirname(GLB))
print([l for l in r.stdout.split('\n') if '->' in l], r.stderr[-600:])
pid = m['id']; q = subprocess.run([GP, '-i', os.path.join(RAW, pid + '.glb'), '-o', os.path.join(VIEW, pid + '.glb'), '-tc', '-tl', '1024', '-cc', '-kn', '-km', '-ke'], capture_output=True, text=True)
print(pid, round(os.path.getsize(os.path.join(VIEW, pid + '.glb'))/1e6, 2), 'MB', q.stderr[-200:])
