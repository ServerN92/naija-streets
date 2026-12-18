"""The v2 men again, with the shoulder fix (shoulder_lib.py) and the new singlet / rags fabric. Same as v2_run.py otherwise.
blender -b naija_men.blend -P v2_fix_run.py -- [names]      DEMO=1: Tunde only, no export, saved to v2_demo.blend for a look"""
import bpy, os, sys, time, traceback
R0 = r'C:\Users\user\Documents\naija_rooms'; M0 = os.path.join(R0, 'men')
exec(compile(open(os.path.join(M0, 'mload.py'), encoding='utf8').read(), 'mload.py', 'exec'), globals())
exec(compile(open(os.path.join(R0, 'efcc_cloth.py'), encoding='utf8').read(), 'efcc_cloth.py', 'exec'), globals())
exec(compile(open(os.path.join(M0, 'men_v2.py'), encoding='utf8').read(), 'men_v2.py', 'exec'), globals())
exec(compile(open(os.path.join(M0, 'shoulder_lib.py'), encoding='utf8').read(), 'shoulder_lib.py', 'exec'), globals())
EXP_M = os.path.join(M0, 'export_v2')
OFFICERS = ('Sgt Okon', 'Chidi', 'Musa')
DEMO = os.environ.get('DEMO') == '1'
names = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else list(MEN)
if DEMO: names = names[:1] if '--' in sys.argv else ['Tunde']
log('v2 fix run start', names)
for name in names:
    try:
        t = time.time(); build2(name, 20.)
        if os.environ.get('NOFIX') != '1':
            log('shoulders', name, shape_body(name)); log('weights', name, len(smooth_weights(name)))
        body = [o.name for o in parts_of(name, rig_of(name))]
        keys = [k for k in OUTFITS if k != 'efcc'] + (['efcc'] if name in OFFICERS else [])
        dress_m(name, keys)
        if name in OFFICERS: add_prints(name)
        if os.environ.get('NOFIX') != '1':
            smooth_weights(name, [o for o in parts_of(name, rig_of(name)) if o.name not in body])
        if DEMO:
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(M0, os.environ.get('DEMO_OUT', 'v2_demo.blend'))); break
        export_m(name); log('v2 fix run', name, 'done', round(time.time() - t), 's')
        for o in list(bpy.data.objects):
            if o.get('nw') == name: bpy.data.objects.remove(o, do_unlink=True)
    except Exception: log('v2 fix run failed', name, traceback.format_exc())
log('v2 fix run done')
