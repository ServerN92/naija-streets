import numpy as np, cv2, sys, importlib.util
exec(open('deform.py').read().split('# MPFB edges')[0])   # imports + constants (P, I, L, planes...)
src=open('deform.py').read()
for name in ('def neck_f','ARM','def arm_f','THY','ANK'):
    pass
ns={}
code=src[src.index('# ---- seams'):src.index('# ---- ring matching')]
exec(code,globals())
d=np.load('mb_body_sub.npz'); F=d['F']; bm=np.load('body_sub_mask.npy')
MP=np.load(sys.argv[1])
b2g=lambda p: np.array([p[0],p[2],-p[1]],float)
HAND={'L':(b2g((0.418,0.057,1.236)),b2g((0.576,0.054,1.08))),'R':(b2g((-0.414,0.102,1.257)),b2g((-0.56,0.09,1.09)))}
def wrist_f(X,S):
    fo,h=HAND[S]; ax=(h-fo)/np.linalg.norm(h-fo); return (X-(h-0.02*ax))@ax
def keepside(X):  # True = MPFB side
    k=neck_f(X)<=0
    for S,s in (('L',1),('R',-1)): k&=~((wrist_f(X,S)>0)&(X[:,0]*s>0.3))
    return k
import os
keepv=bm&(keepside(MP) if not os.environ.get('ALLMB') else True)
tris=[]; tuv=[]
UVm=d['UV']; fst=d['fstart']; BT=cv2.imread('T_ManBody_D.jpg'); BS=BT.shape[0]
for fidx,f in enumerate(F):
    ff=f[f>=0]
    if not keepv[ff].all(): continue
    uvm=UVm[fst[fidx]:fst[fidx]+len(ff)].mean(0)
    c_=BT[int(np.clip(1-uvm[1],0,1)*(BS-1)),int(np.clip(uvm[0],0,1)*(BS-1))].astype(float)
    tris.append(ff[[0,1,2]]); tuv.append(c_)
    if len(ff)==4: tris.append(ff[[0,2,3]]); tuv.append(c_)
MT=np.array(tris); TC=np.array(tuv)
fc=P[I].mean(1); SI=I[~keepside(fc)] if not os.environ.get('NOSCAN') else I[:0]
from glb import *
j,B=load('/mnt/user-data/uploads/Documents/NiZ_tools/import/african_man_rigged.glb')
n=[n for n in j['nodes'] if 'mesh' in n][0]; p=j['meshes'][n['mesh']]['primitives'][0]
SUV=acc(j,B,p['attributes']['TEXCOORD_0']); img=j['images'][1]; bv=j['bufferViews'][img['bufferView']]; o=bv.get('byteOffset',0)
tex=cv2.resize(cv2.imdecode(np.frombuffer(B[o:o+bv['byteLength']],np.uint8),1),(1024,1024))
uvI=np.load('fUV.npy') if False else None
SP=acc(j,B,p['attributes']['POSITION']).astype(float)
assert len(SP)==len(P) and np.abs(SP-P).max()<1e-4, 'scan arrays differ'
skin=np.array([90,110,150.]) if True else tex[[int(np.clip(u[1],0,1)*1023) for u in SUV[SI[:,0]]],[int(np.clip(u[0],0,1)*1023) for u in SUV[SI[:,0]]]].mean(0)
def render(view,c,half,S=700):
    out=np.full((S,S,3),50,np.uint8); polys=[]
    def proj(Q):
        if view=='front': X,Dp=Q[:,0],Q[:,2]
        elif view=='back': X,Dp=-Q[:,0],-Q[:,2]
        elif view=='left': X,Dp=-Q[:,2],Q[:,0]
        else: X,Dp=Q[:,2],-Q[:,0]
        sc=S/(2*half); cx={'front':c[0],'back':-c[0],'left':-c[2],'right':c[2]}[view]
        return np.stack([S/2+(X-cx)*sc,S/2-(Q[:,1]-c[1])*sc],1),Dp
    Lv={'front':np.array([0.3,0.5,0.8]),'back':np.array([0.3,0.5,-0.8]),'left':np.array([0.8,0.5,0.2]),'right':np.array([-0.8,0.5,0.2])}[view]
    px,Dp=proj(P); fn=np.cross(P[SI[:,1]]-P[SI[:,0]],P[SI[:,2]]-P[SI[:,0]]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
    sh=np.clip(0.45+0.55*(fn@Lv),0.3,1); uv=SUV[SI].mean(1)
    for t in range(len(SI)): polys.append((Dp[SI[t]].mean(),px[SI[t]],tex[int(np.clip(uv[t,1],0,1)*1023),int(np.clip(uv[t,0],0,1)*1023)]*(0.35+0.65*sh[t])))
    px,Dp=proj(MP); fn=np.cross(MP[MT[:,1]]-MP[MT[:,0]],MP[MT[:,2]]-MP[MT[:,0]]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
    sh=np.clip(0.45+0.55*(fn@Lv),0.3,1)
    for t in range(len(MT)): polys.append((Dp[MT[t]].mean(),px[MT[t]],TC[t]*(0.35+0.65*sh[t])))
    polys.sort(key=lambda a:a[0])
    for dd,pp,cc in polys:
        q=pp.astype(np.int32)
        if (q<-50).all() or (q>S+50).all(): continue
        cv2.fillConvexPoly(out,q,cc.tolist(),lineType=cv2.LINE_AA)
    return out
shots=[('front',(0,1.0,0),0.95),('back',(0,1.0,0),0.95),('right',(0,1.0,0),0.95),
       ('front',(0,1.42,0),0.2),('back',(0,1.42,0),0.2),('front',(0.5,1.12,0),0.14)]
ims=[render(v,np.array(c),h) for v,c,h in shots]
cv2.imwrite(sys.argv[2],np.vstack([np.hstack(ims[:3]),np.hstack(ims[3:])]),[cv2.IMWRITE_JPEG_QUALITY,88])
print('mpfb tris',len(MT),'scan skin tris',len(SI))
