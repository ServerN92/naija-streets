import numpy as np, cv2, json, sys
from glb import *
d=np.load('mb_body_sub.npz'); F=d['F']
bm=np.load('body_sub_mask.npy')
import os
if os.path.exists('use_keep'): bm=bm&np.load('mb_keep.npy')
MP=np.load(sys.argv[1]) if len(sys.argv)>1 else np.load('mb_fit.npy')
Fq=F[np.all(np.where(F>=0,bm[np.maximum(F,0)],True),1)]
tris=[]
for f in Fq:
    if f[3]<0: tris.append(f[:3])
    else: tris.append(f[[0,1,2]]); tris.append(f[[0,2,3]])
MT=np.array(tris)
j,B=load('/mnt/user-data/uploads/Documents/NiZ_tools/import/african_man_rigged.glb')
n=[n for n in j['nodes'] if 'mesh' in n][0]; p=j['meshes'][n['mesh']]['primitives'][0]
SP=acc(j,B,p['attributes']['POSITION']).astype(float); SI=acc(j,B,p['indices']).reshape(-1,3); SUV=acc(j,B,p['attributes']['TEXCOORD_0'])
img=j['images'][0]; bv=j['bufferViews'][img['bufferView']]; o=bv.get('byteOffset',0)
tex=cv2.resize(cv2.imdecode(np.frombuffer(B[o:o+bv['byteLength']],np.uint8),1),(1024,1024))
def render(view,show_scan,show_mb,S=800):
    out=np.full((S,S,3),50,np.uint8); zb=np.full((S,S),-1e9,np.float32); polys=[]
    def proj(P):
        if view=='front': X,Dp=P[:,0],P[:,2]
        elif view=='back': X,Dp=-P[:,0],-P[:,2]
        else: X,Dp=P[:,2],-P[:,0]
        sc=(S-20)/1.9; return np.stack([S/2+X*sc,S-10-P[:,1]*sc],1),Dp
    Lv={'front':np.array([0.3,0.5,0.8]),'back':np.array([0.3,0.5,-0.8]),'side':np.array([-0.6,0.5,0.6])}[view]
    if show_scan:
        px,Dp=proj(SP); fn=np.cross(SP[SI[:,1]]-SP[SI[:,0]],SP[SI[:,2]]-SP[SI[:,0]]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
        sh=np.clip(0.45+0.55*(fn@Lv),0.3,1); uv=SUV[SI].mean(1)
        for t in range(len(SI)): polys.append((Dp[SI[t]].mean(),px[SI[t]],tex[int(np.clip(uv[t,1],0,1)*1023),int(np.clip(uv[t,0],0,1)*1023)]*sh[t]))
    if show_mb:
        px,Dp=proj(MP); fn=np.cross(MP[MT[:,1]]-MP[MT[:,0]],MP[MT[:,2]]-MP[MT[:,0]]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
        sh=np.clip(0.45+0.55*(fn@Lv),0.25,1)
        for t in range(len(MT)): polys.append((Dp[MT[t]].mean()+0.0005,px[MT[t]],np.array([255,150,60])*sh[t]))
    polys.sort(key=lambda a:a[0])
    for dd,pp,c in polys: cv2.fillConvexPoly(out,pp.astype(np.int32),c.tolist(),lineType=cv2.LINE_AA)
    return out
row1=np.hstack([render(v,False,True)[:,150:650] for v in ('front','side','back')])
row2=np.hstack([render(v,True,True)[:,150:650] for v in ('front','side','back')])
cv2.imwrite(sys.argv[2] if len(sys.argv)>2 else 'fitview.jpg',np.vstack([row1,row2]))
