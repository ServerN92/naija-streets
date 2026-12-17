import numpy as np, cv2, sys
from glb import *
j,B=load(sys.argv[1]); want=sys.argv[3].split(',')
def tex_of(mi):
    m=j['materials'][mi]; ti=m['pbrMetallicRoughness']['baseColorTexture']['index']; img=j['images'][j['textures'][ti]['source']]
    bv=j['bufferViews'][img['bufferView']]; o=bv.get('byteOffset',0); return cv2.resize(cv2.imdecode(np.frombuffer(B[o:o+bv['byteLength']],np.uint8),1),(1024,1024))
tris=[]
for n in j['nodes']:
    if 'mesh' not in n: continue
    m=j['meshes'][n['mesh']]
    if m['name'] not in want: continue
    for p in m['primitives']:
        P=acc(j,B,p['attributes']['POSITION']).astype(float); I=acc(j,B,p['indices']).reshape(-1,3); UV=acc(j,B,p['attributes']['TEXCOORD_0']); T=tex_of(p['material'])
        tris.append((P,I,UV,T))
def render(view,S=800):
    out=np.full((S,S,3),60,np.uint8); allf=[]
    for P,I,UV,T in tris:
        X=P[:,0] if view=='front' else (-P[:,0] if view=='back' else P[:,2]); Dp=P[:,2] if view=='front' else (-P[:,2] if view=='back' else -P[:,0])
        sc=(S-20)/1.9; px=np.stack([S/2+X*sc,S-10-P[:,1]*sc],1)
        fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
        Lv={'front':np.array([0.3,0.5,0.8]),'back':np.array([0.3,0.5,-0.8]),'side':np.array([-0.6,0.5,0.6])}[view]; sh=np.clip(0.45+0.55*(fn@Lv),0.3,1)
        uv=UV[I].mean(1)
        for t in range(len(I)): allf.append((Dp[I[t]].mean(), px[I[t]], T[int(np.clip(uv[t,1],0,1)*1023),int(np.clip(uv[t,0],0,1)*1023)]*sh[t]))
    allf.sort(key=lambda a:a[0])
    for d,pp,c in allf: cv2.fillConvexPoly(out,pp.astype(np.int32),c.tolist(),lineType=cv2.LINE_AA)
    return out
cv2.imwrite(sys.argv[2],np.hstack([render(v)[:,150:650] for v in ('front','side','back')]))
