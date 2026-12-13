"""Second make of the people, all in one background Blender run (the .blend is never saved):
  blender -b naija_men.blend   -P v2_full.py -- men   [names]
  blender -b naija_women.blend -P v2_full.py -- women [names]
Builds each person (men_v2 / women_v2), dresses them in every outfit (the EFCC uniform only for the officers), exports them to
export_v2/, keeps them all in the scene, then runs the hair job (hair/hair_job.py) so every salon style is fitted to the new heads."""
import bpy, os, sys, time, traceback
R0 = r'C:\Users\user\Documents\naija_rooms'; M0 = os.path.join(R0, 'men'); W0 = os.path.join(R0, 'women')
args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['men']
MODE_V2 = args[0]; only = args[1:]
FLOG = os.path.join(R0, 'v2_full_log.txt')
def flog(*a):
    with open(FLOG, 'a', encoding='utf8') as f: f.write(time.strftime('%H:%M:%S ') + MODE_V2 + ' ' + ' '.join(str(x) for x in a) + '\n')
try:
    male = MODE_V2 == 'men'
    ld = os.path.join(M0, 'mload.py') if male else os.path.join(W0, 'wload.py')
    exec(compile(open(ld, encoding='utf8').read(), os.path.basename(ld), 'exec'), globals())
    exec(compile(open(os.path.join(R0, 'efcc_cloth.py'), encoding='utf8').read(), 'efcc_cloth.py', 'exec'), globals())
    exec(compile(open(os.path.join(M0, 'men_v2.py'), encoding='utf8').read(), 'men_v2.py', 'exec'), globals())
    exec(compile(open(os.path.join(R0, 'face_units.py'), encoding='utf8').read(), 'face_units.py', 'exec'), globals())
    if not male: exec(compile(open(os.path.join(W0, 'women_v2.py'), encoding='utf8').read(), 'women_v2.py', 'exec'), globals())
    if male: EXP_M = os.path.join(M0, 'export_v2')
    else: EXP = os.path.join(W0, 'export_v2')
    OFFICERS = ('Sgt Okon', 'Chidi', 'Musa') if male else ('Sgt Halima', 'Bisi')
    names = only or [n for n in (MEN if male else WOMEN) if n != 'Tobi']
    flog('start', names)
    for i, name in enumerate(names):
        try:
            t = time.time(); x = (i - len(names) / 2) * 1.6
            (build2 if male else build2w)(name, x)
            keys = [k for k in OUTFITS if k != 'efcc'] + (['efcc'] if name in OFFICERS else [])
            if name == 'Tobi': keys = TOBI_KEYS
            (dress_m if male else dress)(name, keys)
            if name in OFFICERS: add_prints(name)
            (export_m if male else export)(name); flog(name, 'exported', round(time.time() - t), 's')
            for o in list(bpy.data.objects):   # (the clothes go: the hair job only needs heads)
                if o.get('nw') == name and o.get('nw_cloth'): bpy.data.objects.remove(o, do_unlink=True)
        except Exception: flog('FAIL', name, traceback.format_exc()[-2500:])
    if not only:
        flog('hair job')
        sys.argv = [sys.argv[0], '--', MODE_V2]
        exec(compile(open(os.path.join(R0, 'hair', 'hair_job.py'), encoding='utf8').read(), 'hair_job.py', 'exec'), globals())
except Exception:
    flog('FAIL', traceback.format_exc()[-2500:])
flog('done')
