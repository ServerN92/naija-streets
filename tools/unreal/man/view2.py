import numpy as np, cv2, sys
from glb import *
f=sys.argv[1]; j,B=load(f)
n=[n for n in j['nodes'] if 'mesh' in n][0]
p=j['meshes'][n['mesh']]['primitives'][0]
P=acc(j,B,p['attributes']['POSITION']).astype(np.float64); I=acc(j,B,p['indices']).reshape(-1,3); UV=acc(j,B,p['attributes']['TEXCOORD_0'])
mat=j['materials'][p['material']]; ti=mat['pbrMetallicRoughness']['baseColorTexture']['index']; img=j['images'][j['textures'][ti]['source']]
bv=j['bufferViews'][img['bufferView']]; o=bv.get('byteOffset',0)
tex=cv2.imdecode(np.frombuffer(B[o:o+bv['byteLength']],np.uint8),1); tex=cv2.resize(tex,(1024,1024))
print('bbox',P.min(0).round(3),P.max(0).round(3),'tex',img.get('mimeType'),bv['byteLength'])
def render(view,S=900,crop=None):
    if view=='front': X=P[:,0]; D=P[:,2]
    elif view=='back': X=-P[:,0]; D=-P[:,2]
    else: X=P[:,2]; D=-P[:,0]
    Y=P[:,1]; sc=(S-40)/1.9; ox=S/2
    px=np.stack([ox+X*sc, S-20-Y*sc],1)
    out=np.full((S,S,3),60,np.uint8)
    a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]]; fn=np.cross(b-a,c-a); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
    L=np.array([0.3,0.6,0.75]) if view!='back' else np.array([-0.3,0.6,-0.75])
    if view=='side': L=np.array([-0.5,0.6,0.6])
    shade=np.clip(0.45+0.55*(fn@L),0.25,1)
    order=np.argsort(D[I].mean(1)); uvc=UV[I].mean(1)
    for t in order:
        col=tex[int(np.clip(uvc[t,1],0,1)*1023),int(np.clip(uvc[t,0],0,1)*1023)].astype(np.float32)*shade[t]
        cv2.fillConvexPoly(out,px[I[t]].astype(np.int32),col.tolist(),lineType=cv2.LINE_AA)
    return out
ims=[render(v) for v in ('front','side','back')]
cv2.imwrite(sys.argv[2],np.hstack([im[:,150:750] for im in ims]))
