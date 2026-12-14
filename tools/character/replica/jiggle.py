"""Jiggle bones for a woman's export (parts.json + parts.npz), container side, before women_glb.py.
Adds jiggle_BreastL/R (children of Spine2) and jiggle_ButtL/R (children of Hips). Each vertex near a breast or a buttock
hands part of its OWN parent-bone weight to the jiggle bone, so at rest nothing moves; in the game (src/char2.js
jiggleSetup) a spring drives the jiggle bones from the body's motion and that share of the skin and clothes follows.
python3 jiggle.py <export dir of one person>"""
import json, os, sys, numpy as np

# Blender axes, metres: front is -y, her left is +x
SPOTS = [  # name, parent, bone head (inside), skin centre (surface peak), radius, strength, side mask (axis, sign, from)
    ('jiggle_BreastL', 'Spine2', (.07, -.085, 1.19), (.068, -.139, 1.197), .062, .95, (1, -1, -.07)),
    ('jiggle_BreastR', 'Spine2', (-.07, -.085, 1.19), (-.068, -.139, 1.197), .062, .95, (1, -1, -.07)),
    ('jiggle_ButtL', 'Hips', (.07, .11, .85), (.072, .17, .855), .085, .9, (1, 1, .08)),
    ('jiggle_ButtR', 'Hips', (-.07, .11, .85), (-.072, .17, .855), .085, .9, (1, 1, .08)),
]
CLOTH_OK = {'croptop', 'top', 'jeans', 'pockets', 'waistband', 'dress', 'skirt', 'leggings', 'shorts'}

def smooth(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def run(d):
    m = json.load(open(os.path.join(d, 'parts.json'))); z = dict(np.load(os.path.join(d, 'parts.npz')))
    bones = m['bones']; names = [b['name'] for b in bones]
    pref = names[0].split(':')[0] + ':' if ':' in names[0] else ''
    bones[:] = [b for b in bones if not b['name'].startswith('jiggle_')]; names = [b['name'] for b in bones]
    idx = {}
    for nm, par, head, *_ in SPOTS:
        bones.append(dict(name=nm, parent=pref + par, head=list(head), tail=[head[0], head[1], head[2] + .03])); idx[nm] = len(bones) - 1
    report = {}
    for p in m['parts']:
        if not (p['kind'] == 'body' or (p['kind'] == 'cloth' and p.get('piece') in CLOTH_OK)): continue
        k = p['key']; V = z[k + '_V'].astype(float); JI = z[k + '_JI'].astype(np.int64); JW = z[k + '_JW'].astype(float)
        moved = 0
        for nm, par, head, c, r, s, (ax, sg, frm) in SPOTS:
            pi = names.index(pref + par)
            w = s * np.exp(-(np.linalg.norm(V - np.array(c), axis=1) / r) ** 2) * smooth(sg * V[:, ax], sg * frm, sg * frm + .03)
            w *= (np.sign(V[:, 0]) == np.sign(head[0]))
            for i in np.nonzero(w > .02)[0]:
                slots = np.nonzero(JI[i] == pi)[0]
                if not len(slots): continue
                ps = slots[0]; a = JW[i, ps] * w[i]
                if a < .01: continue
                free = np.nonzero(JW[i] <= 0)[0]
                if not len(free):   # no free slot: the smallest other influence goes to the parent first
                    o = [j for j in np.argsort(JW[i]) if j != ps][0]; JW[i, ps] += JW[i, o]; JW[i, o] = 0; free = [o]; a = JW[i, ps] * w[i]
                f = free[0]; JI[i, f] = idx[nm]; JW[i, f] = a; JW[i, ps] -= a; moved += 1
        JW /= JW.sum(1, keepdims=True)
        z[k + '_JI'] = JI.astype(np.uint8); z[k + '_JW'] = JW.astype(np.float32); report[p.get('piece', p['kind'])] = moved
    m['jiggle'] = 1
    json.dump(m, open(os.path.join(d, 'parts.json'), 'w'), indent=1); np.savez(os.path.join(d, 'parts.npz'), **z)
    print('jiggle bones', list(idx), 'verts', report)

if __name__ == '__main__': run(sys.argv[1])
