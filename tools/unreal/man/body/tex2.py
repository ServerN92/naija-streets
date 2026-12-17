# Body texture = Mindfront African skin, tone-matched (Lab) to this man's real skin at the neck and wrists.
import numpy as np, cv2
from glb import *
S=2048
mf=cv2.resize(cv2.imread('/mnt/user-data/uploads/Documents/naija_rooms/men/tex_mindfront/skin_male_african_middleage.png')[:,:,:3],(S,S))
d=np.load('mb_body_sub.npz'); F,UV,fstart=d['F'],d['UV'],d['fstart']; M=np.load('mb_wrapf.npy'); bm=np.load('body_sub_mask.npy')
b2g=lambda q: np.array([q[0],q[2],-q[1]],float)
HAND={'L':(b2g((0.418,0.057,1.236)),b2g((0.576,0.054,1.08))),'R':(b2g((-0.414,0.102,1.257)),b2g((-0.56,0.09,1.09)))}
def wrist_f(X,S_):
    fo,h=HAND[S_]; ax=(h-fo)/np.linalg.norm(h-fo); return (X-(h-0.02*ax))@ax
nn=np.linalg.norm([1,0.22])
def zone(X,body_side):
    dn=(X[:,1]-(1.54-0.22*X[:,2]))/nn; z=np.zeros(len(X),bool)
    neckr=np.hypot(X[:,0],X[:,2]+0.03)<0.12
    z|=neckr&((dn<0)&(dn>-0.05) if body_side else (dn>0.0)&(dn<0.03))
    for S_,s in (('L',1),('R',-1)):
        w=wrist_f(X,S_); z|=(X[:,0]*s>0.3)&((w<0)&(w>-0.05) if body_side else (w>0)&(w<0.04))
    return z
# Mindfront texels in the seam zones (body side)
mcol=[]
rng=np.random.default_rng(0)
for i,f in enumerate(F):
    ff=f[f>=0]
    if not bm[ff].all(): continue
    if not zone(M[ff].mean(0)[None],True)[0]: continue
    uv=UV[fstart[i]:fstart[i]+len(ff)]
    for _ in range(6):
        w=rng.dirichlet(np.ones(len(ff))); u=w@uv; mcol.append(mf[int((1-u[1])*(S-1)),int(u[0]*(S-1))])
mcol=np.array(mcol)
# scan skin texels in the seam zones (head/hand side)
j,B=load('/mnt/user-data/uploads/Documents/NiZ_tools/import/african_man_rigged.glb')
n=[n for n in j['nodes'] if 'mesh' in n][0]; p=j['meshes'][n['mesh']]['primitives'][0]
SP=acc(j,B,p['attributes']['POSITION']).astype(float); SI=acc(j,B,p['indices']).reshape(-1,3); SUV=acc(j,B,p['attributes']['TEXCOORD_0']).astype(float)
img=j['images'][1]; bv=j['bufferViews'][img['bufferView']]; o=bv.get('byteOffset',0)
st=cv2.imdecode(np.frombuffer(B[o:o+bv['byteLength']],np.uint8),1); H=st.shape[0]
L=np.load('faceL.npy'); sel=np.where((L==0)&zone(SP[SI].mean(1),False))[0]
scol=[]
for t in sel:
    for _ in range(6):
        w=rng.dirichlet(np.ones(3)); u=w@SUV[SI[t]]; scol.append(st[int(np.clip(u[1],0,1)*(H-1)),int(np.clip(u[0],0,1)*(H-1))])
scol=np.array(scol)
lab=lambda x: cv2.cvtColor(x.reshape(-1,1,3).astype(np.uint8),cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
Ls,Lm=lab(scol),lab(mcol)
mu_s,sd_s=np.median(Ls,0),Ls.std(0); mu_m,sd_m=np.median(Lm,0),Lm.std(0)
k=np.clip(sd_s/(sd_m+1e-6),0.7,1.2)
Lall=(lab(mf)-mu_m)*k+mu_s
out=cv2.cvtColor(np.clip(Lall,0,255).astype(np.uint8).reshape(-1,1,3),cv2.COLOR_LAB2BGR).reshape(S,S,3)
print('scan seam skin Lab',mu_s.round(1),sd_s.round(1),'mindfront',mu_m.round(1),sd_m.round(1),'n',len(scol),len(mcol))
cv2.imwrite('T_ManBody_D.jpg',out,[cv2.IMWRITE_JPEG_QUALITY,94])
# normal map: plain Mindfront NRM flattened near seams already handled by tex.py output (keep T_ManBody_N.png)
# ---- flatten Mindfront's low-frequency blotches (dark knees/elbows, lit back half): keep detail, set an even skin tone
cov=np.zeros((S,S),np.uint8)
for i,f in enumerate(F):
    ff=f[f>=0]
    if not bm[ff].all(): continue
    uv=UV[fstart[i]:fstart[i]+len(ff)]; pts=np.stack([uv[:,0]*S,(1-uv[:,1])*S],1).astype(np.int32)
    cv2.fillConvexPoly(cov,pts,1)
labimg=lab(mf).reshape(S,S,3); m=cov.astype(np.float32)
sig=8
low=cv2.GaussianBlur(labimg*m[...,None],(0,0),sig)/np.maximum(cv2.GaussianBlur(m,(0,0),sig),1e-4)[...,None]
detail=labimg-low
target=np.array([108.0,140.5,139.5],np.float32)     # the man's own skin tone (face/hands median, Lab)
target_img=np.broadcast_to(target,(S,S,3)).copy()
# keep 25% of the anatomical low-frequency shading (nipples, lips of navel etc are high-freq anyway)
dist=cv2.distanceTransform(cov,cv2.DIST_L2,5); ew=np.clip((dist-1)/3,0,1)[...,None]   # fade detail near UV island borders
low_c=cv2.GaussianBlur(np.where(cov[...,None]>0,low,0),(0,0),30)/np.maximum(cv2.GaussianBlur(m,(0,0),30),1e-4)[...,None]
newlab=target_img+0.0*(low_c-np.median(low[cov>0],0))*np.clip((dist[...,None]-2)/30,0,1)+np.array([0.7,1,1],np.float32)*detail*ew
o2=cv2.cvtColor(np.clip(newlab,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
# pad outside islands
img=o2.astype(np.float32); mm=m.copy()
for _ in range(16):
    k=np.ones((3,3),np.float32); num=cv2.filter2D(img*mm[...,None],-1,k); den=cv2.filter2D(mm,-1,k)
    nw=(den>0)&(mm==0); img[nw]=num[nw]/den[nw][:,None]; mm[nw]=1
img[mm==0]=img[mm>0].mean(0)
cv2.imwrite('T_ManBody_D.jpg',np.clip(img,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,94])
print('flattened; coverage',cov.mean().round(3))
# ---- normal map: Mindfront NRM, flattened toward island borders (no seam lines) and near the neck/wrist joins, padded
nrm=cv2.resize(cv2.imread('/mnt/user-data/uploads/Documents/naija_rooms/men/tex_mindfront/skin_male_african_middleage_NRM.png')[:,:,:3],(S,S)).astype(np.float32)
flat=np.array([255,128,128],np.float32)
ewn=np.clip((dist-1)/4,0,1)[...,None]
old=cv2.imread('T_ManBody_N.png').astype(np.float32)          # from tex.py: already flattened near the seams
seamflat=np.clip(1-np.abs(old-nrm).sum(2,keepdims=True)/30,0,1)  # 1 where tex.py left it unflattened
w=ewn*seamflat*0.7          # softer relief (the full Mindfront NRM is too deep in Unreal)
lowf=cv2.GaussianBlur(nrm,(0,0),5)
nrm=np.clip(nrm-lowf+flat,0,255)          # keep only skin-scale detail (pores, hair); drop painted muscle lines
nn_=nrm*w+flat*(1-w)
nn_[cov==0]=flat
cv2.imwrite('T_ManBody_N.png',np.clip(nn_,0,255).astype(np.uint8))
print('normal map rebuilt')
