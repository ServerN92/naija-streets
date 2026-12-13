"""Container side of the people's second make: from the staged Blender exports to packed game files.
python3 people_ship.py [men|women|all] [names...]"""
import json, os, shutil, subprocess, sys
U = '/mnt/user-data/uploads/Documents/naija_rooms'
GLB = '/home/claude/naija-streets/tools/character/women/women_glb.py'
RAW, PACK = '/tmp/claude-0/v2out', '/tmp/claude-0/v2pack'
GP = '/tmp/claude-0/meshoptimizer/build/gltfpack'
os.makedirs(RAW, exist_ok=True); os.makedirs(PACK, exist_ok=True)
which = sys.argv[1] if len(sys.argv) > 1 else 'all'; only = sys.argv[2:]
EYE = dict(k=1.38, white=[.3, .28, .265])
for sex in ('men', 'women'):
    if which not in ('all', sex): continue
    exp = f'{U}/{sex}/export_v2'
    if not os.path.isdir(exp): print('no', exp); continue
    names = [n for n in sorted(os.listdir(exp)) if not only or n in only]
    shoes = next((os.path.join(exp, n) for n in names if any(f.startswith('shoes') for f in os.listdir(os.path.join(exp, n)))), None)
    for n in names:
        d = os.path.join(exp, n)
        if shoes:
            for f in os.listdir(shoes):
                if f.startswith('shoes') and not os.path.exists(os.path.join(d, f)): shutil.copy(os.path.join(shoes, f), d)
        m = json.load(open(os.path.join(d, 'parts.json')))
        used = {p.get('outfit') for p in m['parts'] if p['kind'] == 'cloth'}
        while m['outfits'] and len(m['outfits']) - 1 not in used and m['outfits'][-1]['id'] == 'efcc': m['outfits'].pop()
        m['eye'] = m.get('eye') or EYE
        json.dump(m, open(os.path.join(d, 'parts.json'), 'w'), indent=1)
    r = subprocess.run(['python3', GLB, exp, f'{U}/women/tex_cloth', RAW] + names, capture_output=True, text=True)
    print('\n'.join(l[:110] for l in r.stdout.split('\n') if '->' in l)); print(r.stderr[-800:])
    for n in names:
        pid = json.load(open(os.path.join(exp, n, 'parts.json')))['id']
        src, dst = os.path.join(RAW, pid + '.glb'), os.path.join(PACK, pid + '.glb')
        q = subprocess.run([GP, '-i', src, '-o', dst, '-tc', '-tl', '1024', '-cc', '-kn', '-km', '-ke'], capture_output=True, text=True)
        print(pid, round(os.path.getsize(dst) / 1e6, 2), 'MB', q.stderr[-200:].strip())
