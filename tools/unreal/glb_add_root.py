"""Add a floor-level 'root' bone above Hips in a skinned GLB (needed for Unreal retargeting / root motion).
usage: python3 glb_add_root.py in.glb out.glb   (joint 0 becomes 'root'; IBM = inverse of its world; JOINTS_0 += 1)"""
import json, struct, sys, numpy as np
src, dst = sys.argv[1], sys.argv[2]
b = bytearray(open(src, 'rb').read()); l = struct.unpack('<I', b[12:16])[0]; j = json.loads(bytes(b[20:20+l]))
binstart = 20 + l; off0 = binstart + 8; binlen = struct.unpack('<I', b[binstart:binstart+4])[0]; BIN = bytearray(b[off0:off0+binlen])
nodes = j['nodes']; sk = j['skins'][0]; jset = set(sk['joints'])
hips = [k for k in sk['joints'] if not any(k in nodes[i].get('children', []) for i in jset)][0]
par = [i for i, n in enumerate(nodes) if hips in n.get('children', [])]
root = len(nodes); nodes.append({'name': 'root', 'children': [hips]})
if par: nodes[par[0]]['children'] = [root if c == hips else c for c in nodes[par[0]]['children']]
else: j['scenes'][0]['nodes'] = [root if c == hips else c for c in j['scenes'][0]['nodes']]
def local(n):
    M = np.eye(4); t = n.get('translation', [0, 0, 0]); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1])
    R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    M[:3, :3] = R * np.array(s); M[:3, 3] = t; return M
parent = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}
def glob(i):
    M = local(nodes[i])
    while i in parent: i = parent[i]; M = local(nodes[i]) @ M
    return M
a = j['accessors'][sk['inverseBindMatrices']]; bv = j['bufferViews'][a['bufferView']]; o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
newibm = np.linalg.inv(glob(root)).T.astype(np.float32).tobytes() + bytes(BIN[o:o+64*a['count']])
BIN += b'\0' * ((-len(BIN)) % 4); newoff = len(BIN); BIN += newibm
j['bufferViews'].append({'buffer': 0, 'byteOffset': newoff, 'byteLength': len(newibm)})
a2 = dict(a); a2['bufferView'] = len(j['bufferViews']) - 1; a2.pop('byteOffset', None); a2['count'] = a['count'] + 1
j['accessors'].append(a2); sk['inverseBindMatrices'] = len(j['accessors']) - 1; sk['joints'] = [root] + sk['joints']
done = set()
for m in j['meshes']:
    for p in m['primitives']:
        ai = p['attributes'].get('JOINTS_0')
        if ai is None or ai in done: continue
        done.add(ai); aa = j['accessors'][ai]; bb = j['bufferViews'][aa['bufferView']]; oo = bb.get('byteOffset', 0) + aa.get('byteOffset', 0)
        assert aa['componentType'] == 5121, 'expects uint8 joints'
        n = aa['count'] * 4; J = np.frombuffer(bytes(BIN[oo:oo+n]), np.uint8).copy(); BIN[oo:oo+n] = (J + 1).astype(np.uint8).tobytes()
j['buffers'][0]['byteLength'] = len(BIN)
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4); BIN += b'\0' * ((-len(BIN)) % 4)
open(dst, 'wb').write(b'glTF' + struct.pack('<II', 2, 12+8+len(js)+8+len(BIN)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(BIN)) + b'BIN\0' + bytes(BIN))
print('ok', len(sk['joints']), 'joints')
